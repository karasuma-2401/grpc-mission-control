namespace MissionControl.DemoService.Simulation;

public sealed class RobotWorker : BackgroundService
{
    private static readonly TimeSpan TickInterval = TimeSpan.FromMilliseconds(100);

    private readonly RobotEngine _engine;

    public RobotWorker (RobotEngine engine)
    {
        _engine = engine;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken
    )
    {
        using var timer = new PeriodicTimer(TickInterval);

        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                _engine.Advance(
                        TickInterval.TotalSeconds
                );
            }
        }
        catch (OperationCanceledException)
            when (stoppingToken.IsCancellationRequested)
        {
            // normal shutdown
        }
    }
}