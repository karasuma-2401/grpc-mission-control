using MissionControl.Contracts;

namespace MissionControl.DemoHost.Dtos;

public sealed record RobotSnapshotDto(
    string RobotId,
    double X,
    double Y,
    double Speed,
    int BatteryPercent,
    string Status,
    long Sequence,
    DateTime ObservedAtUtc)
{
    public static RobotSnapshotDto FromState(
        RobotState state
    )
    {
        return new RobotSnapshotDto(
            RobotId: state.RobotId,
            X: state.X,
            Y: state.Y,
            Speed: state.Speed,
            BatteryPercent: state.BatteryPercent,
            Status: state.Status.ToString(),
            Sequence: state.Sequence,
            ObservedAtUtc: state.ObservedAt.ToDateTime()
        );
    }
}