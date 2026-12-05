using Google.Protobuf;
using MissionControl.Contracts;
using MissionControl.DemoService.Simulation;

namespace MissionControl.Tests;

public sealed class RobotEngineTests
{
    [Fact]
    public void BE01_DefaultAndReset_KeepExpectedDefaultsNonDecreasingSequenceAndSnapshotIsolation()
    {
        var engine = new RobotEngine();

        var initial = engine.GetSnapshot();
        Assert.Equal("R1", initial.RobotId);
        Assert.Equal(RobotStatus.Idle, initial.Status);
        Assert.Equal(20.0, initial.X);
        Assert.Equal(30.0, initial.Y);
        Assert.Equal(0.0, initial.Speed);
        Assert.Equal(100, initial.BatteryPercent);
        Assert.Equal(1L, initial.Sequence);
        Assert.NotNull(initial.ObservedAt);
        var observedUtc = initial.ObservedAt.ToDateTime();
        Assert.Equal(DateTimeKind.Utc, observedUtc.Kind);
        Assert.True((DateTime.UtcNow - observedUtc).Duration() < TimeSpan.FromMinutes(1));

        // Mutating a returned snapshot must not mutate engine state.
        initial.X = 999.0;
        initial.Y = 999.0;
        initial.BatteryPercent = 1;
        initial.Status = RobotStatus.Completed;
        var recheck = engine.GetSnapshot();
        Assert.Equal(20.0, recheck.X);
        Assert.Equal(30.0, recheck.Y);
        Assert.Equal(100, recheck.BatteryPercent);
        Assert.Equal(RobotStatus.Idle, recheck.Status);

        // Start, move, then reset: sequence must strictly increase (never roll back).
        var started = engine.StartMission();
        Assert.True(started.Sequence > initial.Sequence);
        engine.Advance(2.0);
        var moving = engine.GetSnapshot();
        Assert.True(moving.Sequence > started.Sequence);

        var reset = engine.ResetMission();
        Assert.Equal(RobotStatus.Idle, reset.Status);
        Assert.Equal(20.0, reset.X);
        Assert.Equal(30.0, reset.Y);
        Assert.Equal(0.0, reset.Speed);
        Assert.Equal(100, reset.BatteryPercent);
        Assert.True(reset.Sequence > moving.Sequence);
    }

    [Fact]
    public void BE02_StartAdvancePauseResumeToCompletion_FollowsWaypointsWithoutOvershoot()
    {
        var engine = new RobotEngine();

        var startAck = engine.ApplyControl(new ControlCommand
        {
            CommandId = "cmd-start-1",
            RobotId = "R1",
            Action = ControlAction.Start
        });
        Assert.True(startAck.Accepted);
        Assert.Equal(RobotStatus.Moving, startAck.Robot.Status);
        Assert.Equal(6.0, startAck.Robot.Speed);

        // Leg 1: (20,30) -> (80,30), length 60, at speed 6 => 10s. Advance 5s => (50,30).
        engine.Advance(5.0);
        var midLeg1 = engine.GetSnapshot();
        Assert.Equal(50.0, midLeg1.X, precision: 6);
        Assert.Equal(30.0, midLeg1.Y, precision: 6);
        Assert.Equal(6.0, midLeg1.Speed);
        Assert.Equal(97, midLeg1.BatteryPercent); // 30 units / 10 = 3%

        // Pause: preserves coordinates, speed = 0, battery unchanged while paused.
        var pauseAck = engine.ApplyControl(new ControlCommand
        {
            CommandId = "cmd-pause-1",
            RobotId = "R1",
            Action = ControlAction.Pause
        });
        Assert.True(pauseAck.Accepted);
        Assert.Equal(RobotStatus.Paused, pauseAck.Robot.Status);
        Assert.Equal(0.0, pauseAck.Robot.Speed);
        var seqAtPause = pauseAck.Robot.Sequence;

        engine.Advance(10.0);
        var stillPaused = engine.GetSnapshot();
        Assert.Equal(RobotStatus.Paused, stillPaused.Status);
        Assert.Equal(50.0, stillPaused.X, precision: 6);
        Assert.Equal(30.0, stillPaused.Y, precision: 6);
        Assert.Equal(0.0, stillPaused.Speed);
        Assert.Equal(97, stillPaused.BatteryPercent);
        Assert.Equal(seqAtPause, stillPaused.Sequence);

        // Resume and advance across waypoint (80,30) -> (80,48) (30 + 18 = 48 units = 8s).
        var resumeAck = engine.ApplyControl(new ControlCommand
        {
            CommandId = "cmd-resume-1",
            RobotId = "R1",
            Action = ControlAction.Resume
        });
        Assert.True(resumeAck.Accepted);
        Assert.Equal(RobotStatus.Moving, resumeAck.Robot.Status);
        Assert.Equal(6.0, resumeAck.Robot.Speed);

        engine.Advance(8.0);
        var atCorner2 = engine.GetSnapshot();
        Assert.Equal(80.0, atCorner2.X, precision: 6);
        Assert.Equal(48.0, atCorner2.Y, precision: 6);
        Assert.Equal(RobotStatus.Moving, atCorner2.Status);

        // Advance past final leg (80,48) -> (20,48) (60 units = 10s) with excess delta 25s => no overshoot.
        engine.Advance(25.0);
        var done = engine.GetSnapshot();
        Assert.Equal(RobotStatus.Completed, done.Status);
        Assert.Equal(20.0, done.X, precision: 6);
        Assert.Equal(48.0, done.Y, precision: 6);
        Assert.Equal(0.0, done.Speed);
        // Total path length: 60 + 18 + 60 = 138 => 100 - 13 = 87%
        Assert.Equal(87, done.BatteryPercent);
    }

    [Fact]
    public void BE02_LargeSingleDelta_CutsAcrossAllWaypointsCleanlyToDestination()
    {
        var engine = new RobotEngine();
        engine.StartMission();

        // Single huge delta covering entire 138-unit route (23s needed, pass 100s).
        engine.Advance(100.0);

        var done = engine.GetSnapshot();
        Assert.Equal(RobotStatus.Completed, done.Status);
        Assert.Equal(20.0, done.X, precision: 6);
        Assert.Equal(48.0, done.Y, precision: 6);
        Assert.Equal(0.0, done.Speed);
        Assert.Equal(87, done.BatteryPercent);
    }

    [Fact]
    public void BE03_InvalidControlCommands_ReturnRejectedAckPreservingStateAndCommandId()
    {
        var engine = new RobotEngine();

        // Pause while Idle => rejected.
        var pauseIdle = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-pause-idle",
            RobotId = "R1",
            Action = ControlAction.Pause
        });
        Assert.False(pauseIdle.Accepted);
        Assert.Equal("id-pause-idle", pauseIdle.CommandId);
        Assert.Equal(ControlAction.Pause, pauseIdle.Action);
        Assert.Equal(RobotStatus.Idle, pauseIdle.Robot.Status);

        // Unknown robot ID => rejected.
        var wrongRobot = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-wrong-robot",
            RobotId = "R9",
            Action = ControlAction.Start
        });
        Assert.False(wrongRobot.Accepted);
        Assert.Equal("id-wrong-robot", wrongRobot.CommandId);
        Assert.Equal(RobotStatus.Idle, wrongRobot.Robot.Status);

        // Empty CommandId => rejected.
        var emptyId = engine.ApplyControl(new ControlCommand
        {
            CommandId = "   ",
            RobotId = "R1",
            Action = ControlAction.Start
        });
        Assert.False(emptyId.Accepted);
        Assert.Equal("   ", emptyId.CommandId);
        Assert.Equal(RobotStatus.Idle, emptyId.Robot.Status);

        // Unsupported action => rejected.
        var unsupported = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-unspecified",
            RobotId = "R1",
            Action = ControlAction.Unspecified
        });
        Assert.False(unsupported.Accepted);
        Assert.Equal("id-unspecified", unsupported.CommandId);
        Assert.Equal(ControlAction.Unspecified, unsupported.Action);
        Assert.Equal(RobotStatus.Idle, unsupported.Robot.Status);

        // Start cleanly, then test Resume while Moving and Start while Moving.
        var started = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-start-ok",
            RobotId = "R1",
            Action = ControlAction.Start
        });
        Assert.True(started.Accepted);

        var resumeMoving = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-resume-moving",
            RobotId = "R1",
            Action = ControlAction.Resume
        });
        Assert.False(resumeMoving.Accepted);
        Assert.Equal("id-resume-moving", resumeMoving.CommandId);
        Assert.Equal(RobotStatus.Moving, resumeMoving.Robot.Status);

        var startAgain = engine.ApplyControl(new ControlCommand
        {
            CommandId = "id-start-again",
            RobotId = "R1",
            Action = ControlAction.Start
        });
        Assert.False(startAgain.Accepted);
        Assert.Equal("id-start-again", startAgain.CommandId);
        Assert.Equal(RobotStatus.Moving, startAgain.Robot.Status);
    }

    [Fact]
    public void UI09_CrossCheck_GoogleProtobufMatchesFrontendInspectorWireBytes()
    {
        Assert.Equal(
            "0A025231",
            Convert.ToHexString(new RobotRequest { RobotId = "R1" }.ToByteArray())
        );

        Assert.Equal(
            "0A02C490",
            Convert.ToHexString(new RobotRequest { RobotId = "Đ" }.ToByteArray())
        );

        Assert.Empty(new RobotRequest { RobotId = "" }.ToByteArray());

        var ascii128 = new string('a', 128);
        var encoded128 = new RobotRequest { RobotId = ascii128 }.ToByteArray();
        Assert.Equal(131, encoded128.Length);
        Assert.Equal(0x0A, encoded128[0]); // field 1, wire type 2
        Assert.Equal(0x80, encoded128[1]); // varint 128 low byte
        Assert.Equal(0x01, encoded128[2]); // varint 128 high byte
    }
}
