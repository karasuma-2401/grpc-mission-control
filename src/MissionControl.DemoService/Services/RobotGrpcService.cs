using Grpc.Core;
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
}
