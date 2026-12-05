using Grpc.Core;
using Microsoft.AspNetCore.WebUtilities;
using MissionControl.Contracts;
using MissionControl.DemoService.Simulation;

namespace MissionControl.DemoService.Services;

public sealed class RobotGrpcService : RobotService.RobotServiceBase // inherit class generate from contract
{
    private readonly RobotEngine _engine;
    private readonly ILogger<RobotGrpcService> _logger;

    public RobotGrpcService(RobotEngine engine, ILogger<RobotGrpcService> logger)
    {
        _engine = engine;
        _logger = logger;
    }

    public override Task<RobotState> GetRobotSnapshot (
        RobotRequest request,
        ServerCallContext context )
    {
        _logger.LogInformation(
            "GetRobotSnapshot: RobotId={RobotId}, Protocol={Protocol}",
            request.RobotId,
            context.GetHttpContext().Request.Protocol
        );

        EnsureRobotExists(request);

        return Task.FromResult(_engine.GetSnapshot());
    }

    public override Task<RobotState> StartMission(
        RobotRequest request,
        ServerCallContext context
    )
    {
        EnsureRobotExists(request);

        return Task.FromResult(_engine.StartMission());
    }

    public override async Task WatchTelemetry(
        RobotRequest request,
        IServerStreamWriter<RobotState> responseStream,
        ServerCallContext context
    )
    {
        EnsureRobotExists(request);

        var cancellationToken = context.CancellationToken;

        long messagesWritten = 0;

        _logger.LogInformation(
            "WatchTelemetry opened: RobotId={RobotId}, Protocol={Protocol}",
            request.RobotId,
            context.GetHttpContext().Request.Protocol
        );

        using var timer = new PeriodicTimer(
            TimeSpan.FromMilliseconds(250)
        );

        try
        {
            // send initial snapshot immediately
            do
            {
                cancellationToken.ThrowIfCancellationRequested();

                var snapshot = _engine.GetSnapshot();

                await responseStream.WriteAsync(snapshot);

                messagesWritten++;
            } while (
                await timer.WaitForNextTickAsync(cancellationToken)
            );
        } 
        catch (OperationCanceledException)
            when(cancellationToken.IsCancellationRequested) 
        {
            // The subcriber stopped watching
        }
        finally
        {
            _logger.LogInformation(
                "WatchTelemetry closed. MessagesWritten={Count}, CancellationRequested={Cancelled}",
                messagesWritten,
                cancellationToken.IsCancellationRequested
            );
        }
    }

    public override Task<RobotState> ResetMission(
        RobotRequest request,
        ServerCallContext context
    )
    {
        EnsureRobotExists(request);

        return Task.FromResult(_engine.ResetMission());
    }

    private static void EnsureRobotExists(
        RobotRequest request
    )
    {
        if (request.RobotId != "R1")
        {
            throw new RpcException(
                new Status(
                    StatusCode.NotFound,
                    $"Không tìm thấy robot '{request.RobotId}'."
                )
            );
        }
    }

    public override async Task ControlRobot (
        IAsyncStreamReader<ControlCommand> requestStream,
        IServerStreamWriter<RobotEvent> responseStream,
        ServerCallContext context
    )
    {
        // var sessionId = Guid.NewGuid().ToString("N");

        var sessionId = context.RequestHeaders
            .FirstOrDefault(
                header => header.Key == "x-demo-session"
            )?.Value
            ?? Guid.NewGuid().ToString("N");
        
        using var lifetime = CancellationTokenSource.CreateLinkedTokenSource(
            context.CancellationToken
        );

        var ct = lifetime.Token;

        using var timer = new PeriodicTimer(
            TimeSpan.FromMilliseconds(250)
        );

        long commandsRead = 0;
        long eventsWritten = 0;

        _logger.LogInformation(
            "ControlRobot opened. Session={Session}, Protocol={Protocol}",
            sessionId,
            context.GetHttpContext().Request.Protocol
        );
        
        // One Outstanding read from the request stream
        var readTask = requestStream.MoveNext(ct);

        // One outstanding wait for the telemetry timer
        var tickTask = timer
            .WaitForNextTickAsync(ct)
            .AsTask();

        try
        {
            // Send telemetry without waiting for a command
            await SendTelemetryAsync();

            while(!ct.IsCancellationRequested)
            {
                await Task.WhenAny(
                    readTask,
                    tickTask
                );

                ct.ThrowIfCancellationRequested();

                // Process a command if one is available
                if (readTask.IsCompleted)
                {
                    if (!await readTask)
                    {
                        // client has completed its request stream
                        break;
                    }

                    var command = requestStream.Current;

                    commandsRead++;

                    var ack = _engine.ApplyControl(command);

                    _logger.LogInformation(
                        "Control command. Session={Session}, " +
                        "CommandId={CommandId}, Action={Action}, " +
                        "Accepted={Accepted}",
                        sessionId,
                        command.CommandId,
                        command.Action,
                        ack.Accepted
                    );

                    await responseStream.WriteAsync(
                        new RobotEvent
                        {
                            Ack = ack
                        }
                    );

                    eventsWritten++;

                    readTask = requestStream.MoveNext(ct);
                }

                // Send telemetry independent of commands
                if (tickTask.IsCompleted)
                {
                    if (!await tickTask)
                    {
                        break;
                    }

                    await SendTelemetryAsync();

                    tickTask = timer
                        .WaitForNextTickAsync(ct)
                        .AsTask();
                }
            }
        }

        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            // normal cancellation
        }
        finally
        {
            lifetime.Cancel();

            // do not leave pending reads/timer waits behind
            try
            {
                await Task.WhenAll(
                    readTask,
                    tickTask
                );
            }
            catch (Exception ex)
            {
                _logger.LogDebug(
                    ex,
                    "ControlRobot cleanup."
                );
            }

            _logger.LogInformation(
                "ControlRobot closed. Session={Session}, " +
                "CommandsRead={Commands}, EventsWritten={Events}",
                sessionId,
                commandsRead,
                eventsWritten
            );
        }

        async Task SendTelemetryAsync()
        {
            await responseStream.WriteAsync(
                new RobotEvent
                {
                    Telemetry = _engine.GetSnapshot()
                }
            );
            eventsWritten++;
        }
    }
}
