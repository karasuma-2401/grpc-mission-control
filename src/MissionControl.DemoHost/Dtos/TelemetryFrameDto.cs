namespace MissionControl.DemoHost.Dtos;

// define more information for ui
public sealed record TelemetryFrameDto(
    string StreamId,
    long GrpcMessagesReceived,
    RobotSnapshotDto Robot
);