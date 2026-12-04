using System.Runtime.CompilerServices;
using Grpc.Core;
using Microsoft.AspNetCore.SignalR;
using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;

namespace MissionControl.DemoHost.Hubs;

public sealed class TelemetryHub : Hub
{
    private readonly RobotService.RobotServiceClient _grpcClient;

    private readonly ILogger<TelemetryHub> _logger;

    public TelemetryHub(
        RobotService.RobotServiceClient grpcClient,
        ILogger<TelemetryHub> logger
    )
    {
        _grpcClient = grpcClient;
        _logger = logger;
    }

    public async IAsyncEnumerable<TelemetryFrameDto> WatchTelemetry(
        string robotId,
        [EnumeratorCancellation]
        CancellationToken cancellationToken
    )
    {
        var streamId = Guid.NewGuid().ToString("N");

        long received = 0;
        _logger.LogInformation(
            "Starting gRPC telemetry stream {StreamId}",
            streamId
        );

        using var call = _grpcClient.WatchTelemetry(
            new RobotRequest
            {
                RobotId = robotId
            },
            cancellationToken: cancellationToken
        );

        try
        {
            while (await MoveNextAsync(
                call.ResponseStream,
                cancellationToken
            ))
            {
                var state = call.ResponseStream.Current;

                received++;

                yield return new TelemetryFrameDto(
                    StreamId: streamId,
                    GrpcMessagesReceived: received,
                    Robot: RobotSnapshotDto.FromState(state)
                );
            }
        }
        finally
        {
            _logger.LogInformation(
                "Closing stream {StreamId}. GrpcMessagesRead={Count}",
                streamId,
                received
            );
        }
    }

    private static async Task<bool> MoveNextAsync(
        IAsyncStreamReader<RobotState> reader,
        CancellationToken cancellationToken
    )
    {
        try
        {
            return await reader.MoveNext(cancellationToken);
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            return false;
        }
        catch (RpcException)
            when (cancellationToken.IsCancellationRequested)
        {
            return false;
        }
        catch (RpcException ex)
        {
            throw new HubException(
                $"gRPC: {ex.StatusCode} - {ex.Status.Detail}"
            );
        }
    }
}