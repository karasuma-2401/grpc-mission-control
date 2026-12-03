using Google.Protobuf.WellKnownTypes;
using Grpc.Core;
using MissionControl.Contracts;

namespace MissionControl.DemoService.Services;

public sealed class RobotGrpcService : RobotService.RobotServiceBase // inherit class generate from contract
{
    private readonly ILogger<RobotGrpcService> _logger;

    public RobotGrpcService(ILogger<RobotGrpcService> logger)
    {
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

        if (request.RobotId != "R1")
        {
            throw new RpcException(
                new Status( 
                    StatusCode.NotFound,
                    $"Không tìm thấy robot '{request.RobotId}'."
                )
            );
        }

        var state = new RobotState
        {
            RobotId = "R1",
            X = 20,
            Y = 30,
            Speed = 0,
            BatteryPercent = 100,
            Status = RobotStatus.Idle,
            Sequence = 1,
            ObservedAt = Timestamp.FromDateTime(DateTime.UtcNow)
        };

        return Task.FromResult(state);
    }
}
