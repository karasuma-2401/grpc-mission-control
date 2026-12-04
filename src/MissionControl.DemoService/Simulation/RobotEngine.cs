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
            if (_status == RobotStatus.Idle)
            {
                _status = RobotStatus.Moving;
                _speed = MovingSpeed;
                _sequence++;
            }

            return CreateSnapshot();
        }
    }

    public RobotState ResetMission()
    {
        lock (_gate)
        {
            _x = Route[0].X;
            _y = Route[0].Y;

            _speed = 0;
            _distanceTravelled = 0;
            _batteryPercent = 100;

            _nextWaypoint = 1;
            _status = RobotStatus.Idle;

            _sequence++;

            return CreateSnapshot();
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