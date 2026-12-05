namespace MissionControl.DemoHost.Dtos;

public sealed record ControlInputDto(
    string CommandId,
    string RobotId,
    string Action
);

public sealed record CommandAckDto(
    string CommandId,
    string Action,
    bool Accepted,
    string Detail
);

public sealed record ControlFrameDto(
    string SessionId,
    long GrpcCommandsWritten, // number of finished WriteAsync() command at gRPC client
    long GrpcEventsRead, // sum of RobotEvent DemoHost read from response stream
    long GrpcTelemetryRead,
    string Kind,
    RobotSnapshotDto Robot,
    CommandAckDto? Ack
);