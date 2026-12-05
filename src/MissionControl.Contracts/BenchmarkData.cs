using System.Text.Json;

namespace MissionControl.Contracts;

public sealed record BenchmarkRobotRow(
    string RobotId,
    double X,
    double Y,
    double Speed,
    int BatteryPercent,
    string Status,
    long Sequence
);

public sealed record BenchmarkBatchDto(
    BenchmarkRobotRow[] Records
);

public static class BenchmarkData
{
    public const string DatasetVersion = "robot-batch-v1";

    public static JsonSerializerOptions JsonOptions { get; } = new(JsonSerializerDefaults.Web);

    public static bool IsSupported(int count)
    {
        return count is 100 or 1_000 or 10_000;
    }

    public static BenchmarkBatchDto Create(int count)
    {
        if (!IsSupported(count))
        {
            throw new ArgumentOutOfRangeException(nameof(count));
        }

        var records = new BenchmarkRobotRow[count];

        for (int i = 0; i < count; i++)
        {
            records[i] = new BenchmarkRobotRow(RobotId: FormattableString.Invariant($"R{i + 1:D5}"),
                X: (i % 200) * 0.5,
                Y: (i % 120) * 0.5,
                Speed: (i % 10) * 0.5,
                BatteryPercent: 100 - (i % 80),
                Status: (i % 4) switch
                {
                    0 => "Idle",
                    1 => "Moving",
                    2 => "Paused",
                    _ => "Completed"
                },

                Sequence: i + 1L
            );
        }
        return new BenchmarkBatchDto(records);
    }

    public static BenchmarkReply ToProtobuf(BenchmarkBatchDto batch)
    {
        var reply = new BenchmarkReply();
        foreach (var row in batch.Records)
        {
            reply.Records.Add(new BenchmarkRobotRecord
            {
                RobotId = row.RobotId,
                X = row.X,
                Y = row.Y,
                Speed = row.Speed,
                BatteryPercent = row.BatteryPercent,
                Status = row.Status,
                Sequence = row.Sequence
            });
        }
        return reply;
    }
}