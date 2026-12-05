using System.Text.Json;

using MissionControl.BenchmarkRunner;

if (!int.TryParse(
        args.FirstOrDefault() ?? "1000",
        out var count)
    || count is not (100 or 1_000 or 10_000))
{
    Console.Error.WriteLine(
        "Supported counts: 100, 1000, 10000."
    );

    return 1;
}

using var cancellation =
    new CancellationTokenSource();

Console.CancelKeyPress += (_, eventArgs) =>
{
    eventArgs.Cancel = true;
    cancellation.Cancel();
};

var runner = new BenchmarkEngine(
    new Uri("https://localhost:7101")
);

Console.WriteLine(
    $"Running benchmark with {count} records..."
);

try
{
    var report = await runner.RunAsync(
        count,
        cancellation.Token
    );

    var options = new JsonSerializerOptions(
        JsonSerializerDefaults.Web)
    {
        WriteIndented = true
    };

    string directory = "benchmark-results";

    Directory.CreateDirectory(directory);

    string prefix = Path.Combine(
        directory,
        $"benchmark-{count}-{report.RunId}"
    );

    await File.WriteAllTextAsync(
        $"{prefix}.json",
        JsonSerializer.Serialize(report, options),
        cancellation.Token
    );

    await File.WriteAllTextAsync(
        $"{prefix}.csv",
        BenchmarkExport.ToCsv(report),
        cancellation.Token
    );

    Console.WriteLine();

    PrintMetrics("REST / JSON", report.Rest);

    PrintMetrics("gRPC / Protobuf", report.Grpc);

    Console.WriteLine();
    Console.WriteLine($"Valid run: {report.Valid}");
    Console.WriteLine($"JSON: {prefix}.json");
    Console.WriteLine($"CSV:  {prefix}.csv");

    return report.Valid ? 0 : 2;
}
catch (OperationCanceledException)
{
    Console.WriteLine("Benchmark cancelled.");

    return 1;
}
catch (Exception ex)
{
    Console.Error.WriteLine(ex.Message);

    return 1;
}

static void PrintMetrics(
    string name,
    BenchmarkMetrics metrics)
{
    Console.WriteLine(name);

    Console.WriteLine(
        $"  Successful: {metrics.Successful}/{metrics.Attempts}"
    );

    Console.WriteLine(
        $"  Errors: {metrics.Errors}"
    );

    Console.WriteLine(
        $"  Response: {metrics.ResponseBytes} bytes"
    );

    Console.WriteLine(
        $"  Mean: {metrics.MeanMs:F3} ms"
    );

    Console.WriteLine(
        $"  p50: {metrics.P50Ms:F3} ms"
    );

    Console.WriteLine(
        $"  p95: {metrics.P95Ms:F3} ms"
    );

    Console.WriteLine(
        $"  Effective req/s: " +
        $"{metrics.EffectiveRequestsPerSecond:F2}"
    );
}