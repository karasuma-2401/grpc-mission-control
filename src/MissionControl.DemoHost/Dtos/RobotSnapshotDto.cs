namespace MissionControl.DemoHost.Dtos;

public sealed record RobotSnapshotDto(
    string RobotId,
    double X,
    double Y,
    double Speed,
    int BatteryPercent,
    string Status,
    long Sequence,
    DateTime ObservedAtUtc
);