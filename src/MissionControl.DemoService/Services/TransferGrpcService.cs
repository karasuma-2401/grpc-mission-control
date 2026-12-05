using System.Security.Cryptography;

using Grpc.Core;

using MissionControl.Contracts;

namespace MissionControl.DemoService.Services;

public sealed class TransferGrpcService
    : TransferService.TransferServiceBase
{
    private readonly ILogger<TransferGrpcService> _logger;

    public TransferGrpcService(ILogger<TransferGrpcService> logger)
    {
        _logger = logger;
    }

    public override Task<UploadResult> UploadUnary(UploadUnaryRequest request,ServerCallContext context)
    {
        context.CancellationToken.ThrowIfCancellationRequested();

        var transferId = GetTransferId(context);

        if (request.Data.Length == 0)
        {
            throw new RpcException(
                new Status(
                    StatusCode.InvalidArgument,
                    "Payload must not be empty."
                )
            );
        }

        var result = new UploadResult
        {
            BytesReceived = request.Data.Length,

            MessagesReceived = 1,

            Sha256 = Convert.ToHexString(
                SHA256.HashData(request.Data.Span)
            )
        };

        _logger.LogInformation(
            "UploadUnary completed. " +
            "Transfer={TransferId}, Bytes={Bytes}, " +
            "Messages={Messages}, Protocol={Protocol}",
            transferId,
            result.BytesReceived,
            result.MessagesReceived,
            context.GetHttpContext().Request.Protocol
        );

        return Task.FromResult(result);
    }

    public override async Task<UploadResult> UploadChunks(IAsyncStreamReader<DataChunk> requestStream,ServerCallContext context)
    {
        var ct = context.CancellationToken;

        var transferId = GetTransferId(context);

        long totalBytes = 0;

        int messagesReceived = 0;

        using var hash =IncrementalHash.CreateHash(HashAlgorithmName.SHA256);

        _logger.LogInformation("UploadChunks opened. Transfer={TransferId}, " +"Protocol={Protocol}",transferId, context.GetHttpContext().Request.Protocol);

        try
        {
            while (await requestStream.MoveNext(ct))
            {
                ct.ThrowIfCancellationRequested();

                var chunk = requestStream.Current;

                if (chunk.Index != messagesReceived)
                {
                    throw new RpcException(
                        new Status(
                            StatusCode.InvalidArgument,
                            $"Expected chunk index " +
                            $"{messagesReceived}, " +
                            $"received {chunk.Index}."
                        )
                    );
                }

                if (chunk.Data.Length == 0)
                {
                    throw new RpcException(
                        new Status(
                            StatusCode.InvalidArgument,
                            "Chunk must not be empty."
                        )
                    );
                }

                if (totalBytes + chunk.Data.Length >
                    TransferLabLimits.MaxTotalUpload)
                {
                    throw new RpcException(
                        new Status(
                            StatusCode.OutOfRange,
                            "Total upload exceeds lab limit."
                        )
                    );
                }

                // Process the current chunk directly.
                hash.AppendData(chunk.Data.Span);

                totalBytes += chunk.Data.Length;

                messagesReceived++;
            }

            ct.ThrowIfCancellationRequested();

            if (messagesReceived == 0)
            {
                throw new RpcException(
                    new Status(
                        StatusCode.InvalidArgument,
                        "No chunks received."
                    )
                );
            }

            var result = new UploadResult
            {
                BytesReceived = totalBytes,

                MessagesReceived = messagesReceived,

                Sha256 = Convert.ToHexString(
                    hash.GetHashAndReset()
                )
            };

            _logger.LogInformation(
                "UploadChunks completed. " +
                "Transfer={TransferId}, Bytes={Bytes}, " +
                "Messages={Messages}",
                transferId,
                totalBytes,
                messagesReceived
            );

            // Exactly one final response.
            return result;
        }
        finally
        {
            _logger.LogInformation(
                "UploadChunks closed. " +
                "Transfer={TransferId}, " +
                "ProcessedBytes={Bytes}, " +
                "ProcessedMessages={Messages}, " +
                "Cancelled={Cancelled}",
                transferId,
                totalBytes,
                messagesReceived,
                ct.IsCancellationRequested
            );
        }
    }

    private static string GetTransferId(
        ServerCallContext context)
    {
        return context.RequestHeaders
            .FirstOrDefault(
                header =>
                    header.Key == "x-transfer-id"
            )?.Value
            ?? Guid.NewGuid().ToString("N");
    }
}