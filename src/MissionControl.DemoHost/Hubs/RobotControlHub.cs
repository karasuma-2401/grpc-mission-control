using System.Runtime.CompilerServices;
using System.Threading.Channels;

using Grpc.Core;
using Microsoft.AspNetCore.SignalR;

using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;

namespace MissionControl.DemoHost.Hubs;

public sealed class RobotControlHub : Hub
{
    private readonly RobotService.RobotServiceClient _grpcClient;

    private readonly ILogger<RobotControlHub> _logger;

    public RobotControlHub(RobotService.RobotServiceClient grpcClient, ILogger<RobotControlHub> logger)
    {
        _grpcClient = grpcClient;
        _logger = logger;
    }

    public async IAsyncEnumerable<ControlFrameDto> ControlRobot(ChannelReader<ControlInputDto> commands, [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var sessionId = Guid.NewGuid().ToString("N");

        // Cancellation from SignalR or browser disconnect.
        using var clientGone = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, Context.ConnectionAborted);

        // Internal lifetime for both gRPC directions.
        using var lifetime = CancellationTokenSource.CreateLinkedTokenSource(clientGone.Token);

        var ct = lifetime.Token;

        long commandsWritten = 0;
        long eventsRead = 0;
        long telemetryRead = 0;

        var writeFailure =
            new TaskCompletionSource<Exception>(
                TaskCreationOptions.RunContinuationsAsynchronously
            );

        using var call = _grpcClient.ControlRobot(
            headers: new Metadata
            {
                { "x-demo-session", sessionId }
            },
            cancellationToken: ct
        );

        _logger.LogInformation(
            "Control session opened: {Session}",
            sessionId
        );

        // Run the command forwarding loop concurrently.
        var writerTask = ForwardCommandsAsync();

        try
        {
            while (await ReadNextAsync())
            {
                var message =
                    call.ResponseStream.Current;

                eventsRead++;

                switch (message.PayloadCase)
                {
                    case RobotEvent.PayloadOneofCase.Telemetry:

                        telemetryRead++;

                        yield return new ControlFrameDto(
                            SessionId: sessionId,
                            GrpcCommandsWritten:
                                Interlocked.Read(
                                    ref commandsWritten
                                ),
                            GrpcEventsRead: eventsRead,
                            GrpcTelemetryRead: telemetryRead,
                            Kind: "telemetry",
                            Robot: RobotSnapshotDto.FromState(
                                message.Telemetry
                            ),
                            Ack: null
                        );

                        break;

                    case RobotEvent.PayloadOneofCase.Ack:

                        var ack = message.Ack;

                        yield return new ControlFrameDto(
                            SessionId: sessionId,
                            GrpcCommandsWritten:
                                Interlocked.Read(
                                    ref commandsWritten
                                ),
                            GrpcEventsRead: eventsRead,
                            GrpcTelemetryRead: telemetryRead,
                            Kind: "ack",
                            Robot: RobotSnapshotDto.FromState(
                                ack.Robot
                            ),
                            Ack: new CommandAckDto(
                                CommandId: ack.CommandId,
                                Action: ack.Action.ToString(),
                                Accepted: ack.Accepted,
                                Detail: ack.Detail
                            )
                        );

                        break;

                    default:

                        throw new HubException(
                            "Unknown RobotEvent payload."
                        );
                }
            }
        }
        finally
        {
            lifetime.Cancel();

            // Wait for the writer before disposing the call.
            await writerTask;

            _logger.LogInformation(
                "Control session closed: {Session}. " +
                "CommandsWritten={Commands}, EventsRead={Events}",
                sessionId,
                Interlocked.Read(ref commandsWritten),
                eventsRead
            );
        }

        // Browser -> SignalR -> gRPC RequestStream.
        async Task ForwardCommandsAsync()
        {
            try
            {
                await foreach (
                    var input in commands.ReadAllAsync(ct))
                {
                    var action = input.Action switch
                    {
                        "Start" => ControlAction.Start,
                        "Pause" => ControlAction.Pause,
                        "Resume" => ControlAction.Resume,
                        "Reset" => ControlAction.Reset,
                        _ => ControlAction.Unspecified
                    };

                    var command = new ControlCommand
                    {
                        CommandId = input.CommandId
                            ?? string.Empty,

                        RobotId = input.RobotId
                            ?? string.Empty,

                        Action = action
                    };

                    await call.RequestStream.WriteAsync(
                        command
                    );

                    Interlocked.Increment(
                        ref commandsWritten
                    );
                }

                // Graceful half-close of gRPC request stream.
                await call.RequestStream.CompleteAsync();
            }
            catch (Exception ex)
            {
                if (!ct.IsCancellationRequested)
                {
                    writeFailure.TrySetResult(ex);

                    // Unblock the response reader.
                    lifetime.Cancel();
                }
            }
        }

        // gRPC ResponseStream -> SignalR -> browser.
        async Task<bool> ReadNextAsync()
        {
            bool hasNext;

            try
            {
                hasNext = await call.ResponseStream
                    .MoveNext(ct);
            }
            catch (Exception ex)
            {
                if (clientGone.IsCancellationRequested)
                    return false;

                var failure =
                    writeFailure.Task.IsCompletedSuccessfully
                        ? writeFailure.Task.Result
                        : ex;

                throw ToHubException(failure);
            }

            if (clientGone.IsCancellationRequested)
                return false;

            if (writeFailure.Task.IsCompletedSuccessfully)
            {
                throw ToHubException(
                    writeFailure.Task.Result
                );
            }

            return hasNext;
        }
    }

    private HubException ToHubException(
        Exception exception)
    {
        _logger.LogWarning(
            exception,
            "Robot control stream failed."
        );

        if (exception is RpcException rpc)
        {
            return new HubException(
                $"gRPC: {rpc.StatusCode} - " +
                $"{rpc.Status.Detail}"
            );
        }

        return new HubException(
            "Robot control stream failed."
        );
    }
}