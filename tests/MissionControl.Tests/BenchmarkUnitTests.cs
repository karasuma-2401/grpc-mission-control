using MissionControl.BenchmarkRunner;
using MissionControl.Contracts;

namespace MissionControl.Tests;

public sealed class BenchmarkUnitTests
{
    [Theory]
    [InlineData(100)]
    [InlineData(1_000)]
    [InlineData(10_000)]
    public void BE14_DatasetDeterministic_JsonAndProtobufCarryIdenticalRecordsInOrder(int count)
    {
        Assert.True(BenchmarkData.IsSupported(count));

        var batchA = BenchmarkData.Create(count);
        var batchB = BenchmarkData.Create(count);
        var proto = BenchmarkData.ToProtobuf(batchA);

        Assert.Equal(count, batchA.Records.Length);
        Assert.Equal(batchA.Records, batchB.Records);
        Assert.Equal(count, proto.Records.Count);

        for (int i = 0; i < count; i++)
        {
            var row = batchA.Records[i];
            var rec = proto.Records[i];
            Assert.Equal(row.RobotId, rec.RobotId);
            Assert.Equal(row.X, rec.X);
            Assert.Equal(row.Y, rec.Y);
            Assert.Equal(row.Speed, rec.Speed);
            Assert.Equal(row.BatteryPercent, rec.BatteryPercent);
            Assert.Equal(row.Status, rec.Status);
            Assert.Equal(row.Sequence, rec.Sequence);
        }
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(500)]
    [InlineData(20_000)]
    public void BE14_UnsupportedDatasetCounts_Rejected(int count)
    {
        Assert.False(BenchmarkData.IsSupported(count));
        Assert.Throws<ArgumentOutOfRangeException>(() => BenchmarkData.Create(count));
    }

    [Fact]
    public void BE15_Summarize_ComputesMedianNearestRankP95EffectiveRateAndHandlesErrors()
    {
        // Even sample count (20 samples: 1..20 ms)
        var samples20 = Enumerable.Range(1, 20)
            .Select(i => new BenchmarkSample("gRPC", 1, i, i * 1.0, 4817, null))
            .ToArray();

        var metrics20 = BenchmarkEngine.Summarize(samples20);
        Assert.Equal(20, metrics20.Attempts);
        Assert.Equal(20, metrics20.Successful);
        Assert.Equal(0, metrics20.Errors);
        Assert.Equal(4817, metrics20.ResponseBytes);
        Assert.Equal(10.5, metrics20.MeanMs!.Value, precision: 6);
        Assert.Equal(10.5, metrics20.P50Ms!.Value, precision: 6); // (10 + 11) / 2
        Assert.Equal(19.0, metrics20.P95Ms!.Value, precision: 6); // ceil(0.95 * 20) = 19th => 19.0
        // Total latency = 210 ms = 0.21 s => 20 / 0.21 = 95.238095...
        Assert.Equal(20.0 / 0.21, metrics20.EffectiveRequestsPerSecond, precision: 6);

        // Odd sample count (5 samples with 1 failure excluded from percentiles, included in total duration)
        var mixed = new[]
        {
            new BenchmarkSample("REST", 1, 1, 10.0, 9992, null),
            new BenchmarkSample("REST", 1, 2, 30.0, 9992, null),
            new BenchmarkSample("REST", 1, 3, 20.0, 9992, null),
            new BenchmarkSample("REST", 1, 4, 40.0, 9992, null),
            new BenchmarkSample("REST", 1, 5, 50.0, 9992, null),
            new BenchmarkSample("REST", 1, 6, 500.0, null, "Timeout, \"aborted\""),
        };

        var mixedMetrics = BenchmarkEngine.Summarize(mixed);
        Assert.Equal(6, mixedMetrics.Attempts);
        Assert.Equal(5, mixedMetrics.Successful);
        Assert.Equal(1, mixedMetrics.Errors);
        Assert.Equal(9992, mixedMetrics.ResponseBytes);
        Assert.Equal(30.0, mixedMetrics.MeanMs!.Value, precision: 6);
        Assert.Equal(30.0, mixedMetrics.P50Ms!.Value, precision: 6);
        Assert.Equal(50.0, mixedMetrics.P95Ms!.Value, precision: 6); // ceil(0.95 * 5) = 5th => 50.0
        // Total duration includes failed attempt: (150 + 500) ms = 0.65 s
        Assert.Equal(5.0 / 0.65, mixedMetrics.EffectiveRequestsPerSecond, precision: 6);

        // Unstable response bytes across successful samples => ResponseBytes null => Report invalid.
        var unstable = new[]
        {
            new BenchmarkSample("REST", 1, 1, 10.0, 9992, null),
            new BenchmarkSample("REST", 1, 2, 12.0, 9993, null),
        };
        var unstableMetrics = BenchmarkEngine.Summarize(unstable);
        Assert.Null(unstableMetrics.ResponseBytes);

        var invalidReport = CreateReport(mixedMetrics, metrics20, mixed);
        Assert.False(invalidReport.Valid);

        var unstableReport = CreateReport(unstableMetrics, metrics20, unstable);
        Assert.False(unstableReport.Valid);

        var validReport = CreateReport(metrics20, metrics20, samples20);
        Assert.True(validReport.Valid);
    }

    [Fact]
    public void BE15_ExportCsv_UsesInvariantCultureAndEscapesQuotesAndCommas()
    {
        var samples = new[]
        {
            new BenchmarkSample("REST", 1, 1, 1.25, 9992, null),
            new BenchmarkSample("gRPC", 2, 3, 0.5, null, "Status \"Unavailable\", retry"),
        };

        var report = CreateReport(
            BenchmarkEngine.Summarize(samples.Where(s => s.Protocol == "REST")),
            BenchmarkEngine.Summarize(samples.Where(s => s.Protocol == "gRPC")),
            samples
        );

        var csv = BenchmarkExport.ToCsv(report);
        var lines = csv.Split(["\r\n", "\n"], StringSplitOptions.RemoveEmptyEntries);

        Assert.Equal(3, lines.Length);
        Assert.Equal("protocol,round,iteration,latency_ms,response_bytes,success,error", lines[0]);
        Assert.Equal("\"REST\",1,1,1.25,9992,true,\"\"", lines[1]);
        Assert.Equal("\"gRPC\",2,3,0.5,,false,\"Status \"\"Unavailable\"\", retry\"", lines[2]);
    }

    private static BenchmarkReport CreateReport(
        BenchmarkMetrics rest,
        BenchmarkMetrics grpc,
        BenchmarkSample[] samples)
    {
        return new BenchmarkReport(
            RunId: "test-run-001",
            StartedAtUtc: DateTimeOffset.UtcNow,
            Endpoint: "https://localhost:7101/",
            Runtime: ".NET 11.0.0",
            OperatingSystem: "TestOS",
            ProcessorCount: 4,
            BuildConfiguration: "Non-Debug (use Release)",
            DatasetVersion: BenchmarkData.DatasetVersion,
            DatasetSha256: "ABC",
            RecordCount: 100,
            Rounds: 4,
            RequestsPerRound: 25,
            WarmupsPerBlock: 5,
            CallTimeoutSeconds: 10,
            Transport: "HTTP/2 over TLS",
            Compression: "No payload compression configured",
            Concurrency: 1,
            Rest: rest,
            Grpc: grpc,
            Samples: samples
        );
    }
}
