using System.Runtime.CompilerServices;
using System.Security.Cryptography;

using Google.Protobuf;
using Grpc.Core;
using Microsoft.AspNetCore.SignalR;

using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;

namespace MissionControl.DemoHost.Hubs;

public sealed class TransferHub : Hub
{
    private readonly TransferService.TransferServiceClient _grpcClient;

    private readonly ILogger<TransferHub> _logger;

    public TransferHub(
        TransferService.TransferServiceClient grpcClient, ILogger<TransferHub> logger)
    {
        _grpcClient = grpcClient;
        _logger = logger;
    }

    public async IAsyncEnumerable<TransferFrameDto> RunExperiment(string mode, [EnumeratorCancellation]CancellationToken cancellationToken)
    {
        using var lifetime =
            CancellationTokenSource.CreateLinkedTokenSource(
                cancellationToken,
                Context.ConnectionAborted
            );

        var ct = lifetime.Token;

        // Restrict the lab to four known experiments.
        var plan = mode switch
        {
            "small-unary" => (
                Streaming: false,
                DataBytes: TransferLabLimits.SmallPayload,
                ChunkBytes: TransferLabLimits.SmallPayload
            ),

            "oversized-unary" => (
                Streaming: false,
                DataBytes: TransferLabLimits.LargePayload,
                ChunkBytes: TransferLabLimits.LargePayload
            ),

            "chunked" => (
                Streaming: true,
                DataBytes: TransferLabLimits.LargePayload,
                ChunkBytes: TransferLabLimits.ChunkSize
            ),

            "oversized-stream" => (
                Streaming: true,
                DataBytes: TransferLabLimits.LargePayload,
                ChunkBytes: TransferLabLimits.LargePayload
            ),

            _ => throw new HubException(
                "Unknown transfer experiment."
            )
        };

        ct.ThrowIfCancellationRequested();

        var transferId =
            Guid.NewGuid().ToString("N");

        var data = CreatePayload(plan.DataBytes);

        var expectedSha256 = Convert.ToHexString(
            SHA256.HashData(data)
        );

        var plannedMessages =
            (plan.DataBytes + plan.ChunkBytes - 1)
            / plan.ChunkBytes;

        var frame = new TransferFrameDto(
            TransferId: transferId,

            Mode: mode,

            RpcType: plan.Streaming
                ? "Client Streaming"
                : "Unary",

            Phase: "prepared",

            DataBytes: plan.DataBytes,

            ChunkBytes: plan.ChunkBytes,

            PlannedMessages: plannedMessages,

            ServerLimitBytes:
                TransferLabLimits.ServerReceiveLimit,

            GrpcMessagesWritten:
                plan.Streaming ? 0 : null,

            PayloadBytesWritten:
                plan.Streaming ? 0 : null,

            LastMessageBytes: null,

            ExpectedSha256: expectedSha256,

            GrpcStatus: null,
            Detail: null,
            Result: null,
            Verified: null
        );

        _logger.LogInformation(
            "Transfer started. Transfer={TransferId}, " +
            "Mode={Mode}, Bytes={Bytes}, SHA256={Hash}",
            transferId,
            mode,
            data.Length,
            expectedSha256
        );

        yield return frame;

        var headers = new Metadata
        {
            { "x-transfer-id", transferId }
        };

        var deadline =
            DateTime.UtcNow.AddSeconds(30);

        // Experiment A or B: Unary RPC.
        if (!plan.Streaming)
        {
            var request = new UploadUnaryRequest
            {
                Data = ByteString.CopyFrom(data)
            };

            frame = frame with
            {
                Phase = "sending",

                LastMessageBytes =
                    request.CalculateSize()
            };

            yield return frame;

            using var call = _grpcClient.UploadUnaryAsync(
                request,
                headers: headers,
                deadline: deadline,
                cancellationToken: ct
            );

            var outcome = await ReadOutcomeAsync(
                call.ResponseAsync,
                ct
            );

            yield return Finish(frame, outcome);

            yield break;
        }

        // Experiment C or D: Client Streaming RPC.
        using var streamCall = _grpcClient.UploadChunks(
            headers: headers,
            deadline: deadline,
            cancellationToken: ct
        );

        int index = 0;

        for (
            int offset = 0;
            offset < data.Length;
            offset += plan.ChunkBytes)
        {
            ct.ThrowIfCancellationRequested();

            int length = Math.Min(
                plan.ChunkBytes,
                data.Length - offset
            );

            var chunk = new DataChunk
            {
                Index = index,

                Data = ByteString.CopyFrom(
                    data,
                    offset,
                    length
                )
            };

            frame = frame with
            {
                Phase = "sending",

                LastMessageBytes =
                    chunk.CalculateSize()
            };

            bool written = await TrySendAsync(
                () => streamCall.RequestStream
                    .WriteAsync(chunk),
                ct
            );

            if (!written)
            {
                // The server may have rejected the call
                // while the client was still writing.
                // Read the actual final RPC outcome.
                var failure = await ReadOutcomeAsync(
                    streamCall.ResponseAsync,
                    ct
                );

                yield return Finish(
                    frame,
                    failure
                );

                yield break;
            }

            index++;

            frame = frame with
            {
                GrpcMessagesWritten = index,

                PayloadBytesWritten =
                    offset + length
            };

            yield return frame;

            // Artificial pacing for classroom visualization.
            // Not part of a performance benchmark.
            if (mode == "chunked" &&
                index < plannedMessages)
            {
                await Task.Delay(25, ct);
            }
        }

        // Tell the server there are no more requests.
        bool completed = await TrySendAsync(
            () => streamCall.RequestStream
                .CompleteAsync(),
            ct
        );

        if (completed)
        {
            frame = frame with
            {
                Phase = "awaiting-result"
            };

            yield return frame;
        }

        // Client streaming returns one final response.
        var finalOutcome = await ReadOutcomeAsync(
            streamCall.ResponseAsync,
            ct
        );

        yield return Finish(
            frame,
            finalOutcome
        );
    }

    private static byte[] CreatePayload(int size)
    {
        var data = new byte[size];

        // Repeatable binary data for this experiment.
        var random = new Random(42);

        random.NextBytes(data);

        return data;
    }

    private async Task<bool> TrySendAsync(
        Func<Task> send,
        CancellationToken cancellationToken)
    {
        try
        {
            await send();

            return true;
        }
        catch (Exception ex)
            when (ex is RpcException
                  or InvalidOperationException)
        {
            cancellationToken
                .ThrowIfCancellationRequested();

            _logger.LogWarning(
                ex,
                "Request stream write or completion failed."
            );

            // Do not manufacture a ResourceExhausted status.
            // The caller will inspect ResponseAsync.
            return false;
        }
    }

    private static async Task<RpcOutcome>
        ReadOutcomeAsync(
            Task<UploadResult> responseTask,
            CancellationToken cancellationToken)
    {
        try
        {
            var result = await responseTask;

            return new RpcOutcome(
                StatusCode.OK,
                "gRPC call completed successfully.",
                result
            );
        }
        catch (RpcException ex)
        {
            cancellationToken
                .ThrowIfCancellationRequested();

            return new RpcOutcome(
                ex.StatusCode,
                ex.Status.Detail,
                null
            );
        }
    }

    private TransferFrameDto Finish(
        TransferFrameDto frame,
        RpcOutcome outcome)
    {
        _logger.LogInformation(
            "Transfer finished. Transfer={TransferId}, " +
            "Status={Status}, Detail={Detail}",
            frame.TransferId,
            outcome.Status,
            outcome.Detail
        );

        if (outcome.Result is not { } result)
        {
            return frame with
            {
                Phase = "failed",

                GrpcStatus =
                    outcome.Status.ToString(),

                Detail = outcome.Detail
            };
        }

        bool verified =
            result.BytesReceived == frame.DataBytes
            &&
            result.MessagesReceived ==
                frame.PlannedMessages
            &&
            string.Equals(
                result.Sha256,
                frame.ExpectedSha256,
                StringComparison.OrdinalIgnoreCase
            );

        return frame with
        {
            Phase = verified
                ? "success"
                : "failed",

            GrpcStatus = outcome.Status.ToString(),

            Detail = verified
                ? "Upload verified successfully."
                : "Upload result does not match source data.",

            Result = new UploadSummaryDto(
                result.BytesReceived,
                result.MessagesReceived,
                result.Sha256
            ),

            Verified = verified
        };
    }

    private sealed record RpcOutcome(
        StatusCode Status,
        string Detail,
        UploadResult? Result
    );
}