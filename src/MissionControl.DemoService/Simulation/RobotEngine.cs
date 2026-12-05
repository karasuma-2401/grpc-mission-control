using Google.Protobuf.WellKnownTypes;
using MissionControl.Contracts;

namespace MissionControl.DemoService.Simulation;

public sealed class RobotEngine
{
    private const double MovingSpeed = 6.0;

    private static readonly (double X, double Y)[] Route =
    [
        (20, 30),
        (80, 30),
        (80, 48),
        (20, 48)
    ];

    private readonly object _gate = new();

    private double _x = Route[0].X;
    private double _y = Route[0].Y;

    private double _speed;
    private double _distanceTravelled;

    private int _batteryPercent = 100;
    private int _nextWaypoint = 1;

    private long _sequence = 1;

    private RobotStatus _status = RobotStatus.Idle;

    public RobotState GetSnapshot()
    {
        lock (_gate)
        {
            return CreateSnapshot();
        }
    }

    public RobotState StartMission()
    {
        lock (_gate)
        {
            TryApply(ControlAction.Start);

            return CreateSnapshot();
        }
    }

    public RobotState ResetMission()
    {
        lock (_gate)
        {
            TryApply(ControlAction.Reset);

            return CreateSnapshot();
        }
    }

    public CommandAck ApplyControl(ControlCommand command)
    {
        lock(_gate)
        {
            (bool Accepted, string Detail) result;

            if (command.RobotId != "R1")
            {
                result = (
                    false,
                    "Robot not found."
                );
            }
            else if (string.IsNullOrWhiteSpace(command.CommandId))
            {
                result = (
                    false,
                    "Command ID is required."
                );
            }
            else
            {
                result = TryApply(command.Action);
            }


            return new CommandAck
            {
                CommandId = command.CommandId,
                Action = command.Action,
                Accepted = result.Accepted,
                Detail = result.Detail,
                Robot = CreateSnapshot()
            };
        }
    }

    // Only call this method while holding _gate.
private (bool Accepted, string Detail) TryApply(
    ControlAction action)
{
    switch (action)
    {
        case ControlAction.Start
            when _status == RobotStatus.Idle:

            _status = RobotStatus.Moving;
            _speed = MovingSpeed;
            _sequence++;

            return (true, "Mission started.");

        case ControlAction.Pause
            when _status == RobotStatus.Moving:

            _status = RobotStatus.Paused;
            _speed = 0;
            _sequence++;

            return (true, "Robot paused.");

        case ControlAction.Resume
            when _status == RobotStatus.Paused:

            _status = RobotStatus.Moving;
            _speed = MovingSpeed;
            _sequence++;

            return (true, "Robot resumed.");

        case ControlAction.Reset:

            _x = Route[0].X;
            _y = Route[0].Y;

            _speed = 0;
            _distanceTravelled = 0;
            _batteryPercent = 100;

            _nextWaypoint = 1;
            _status = RobotStatus.Idle;

            _sequence++;

            return (true, "Mission reset.");

        case ControlAction.Start:
        case ControlAction.Pause:
        case ControlAction.Resume:

            return (
                false,
                $"Cannot execute {action} " +
                $"while robot is {_status}."
            );

        default:

            return (
                false,
                "Unsupported control action."
            );
    }
}

    public void Advance (double deltaSeconds)
    {
        lock (_gate)
        {
            if (_status != RobotStatus.Moving)
                return;

            var remaining = _speed * deltaSeconds;

            while (remaining > 0 && _nextWaypoint < Route.Length)
            {
                var target = Route[_nextWaypoint];

                var dx = target.X - _x;
                var dy = target.Y - _y;

                var distance = Math.Sqrt(dx * dx + dy * dy);

                if (distance <= remaining)
                {
                    _x = target.X;
                    _y = target.Y;

                    _distanceTravelled += distance;
                    remaining -= distance;

                    _nextWaypoint++;
                }
                else
                {
                    var ratio =  remaining / distance;

                    _x += dx * ratio;
                    _y += dy * ratio;

                    _distanceTravelled += remaining;
                    remaining = 0;
                }
            }

            _batteryPercent = Math.Max(
                0,
                100 - (int)(_distanceTravelled /10)
            );

            if (_nextWaypoint >= Route.Length)
            {
                _status = RobotStatus.Completed;
                _speed = 0;
            }

            _sequence++;
        }
    }

    private RobotState CreateSnapshot()
    {
        return new RobotState
        {
            RobotId = "R1",
            X = _x,
            Y = _y,
            Speed = _speed,
            BatteryPercent = _batteryPercent,
            Status = _status,
            Sequence = _sequence,
            ObservedAt = Timestamp.FromDateTime(DateTime.UtcNow)
        };
    }
}
