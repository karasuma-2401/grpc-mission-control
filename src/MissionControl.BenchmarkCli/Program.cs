using System.Text.Json;

using MissionControl.BenchmarkRunner;

string? countArg = null;
string endpointArg = "https://localhost:7101";
string outputDirectory = "benchmark-results";

for (int i = 0; i < args.Length; i++)
{
    switch (args[i])
    {
        case "--output" when i + 1 < args.Length:
            outputDirectory = args[++i];
            break;
        case "--endpoint" when i + 1 < args.Length:
            endpointArg = args[++i];
            break;
        case "--output":
        case "--endpoint":
            Console.Error.WriteLine($"Missing value for option '{args[i]}'.");
            return 1;
        default:
            if (args[i].StartsWith("--", StringComparison.Ordinal))
            {
                Console.Error.WriteLine($"Unknown option: {args[i]}");
                return 1;
            }
            if (countArg is not null)
            {
                Console.Error.WriteLine("Unexpected positional argument. Usage: BenchmarkCli [100|1000|10000] [--output <dir>] [--endpoint <url>]");
                return 1;
            }
            countArg = args[i];
            break;
    }
}

if (!int.TryParse(
        countArg ?? "1000",
        out var count)
    || count is not (100 or 1_000 or 10_000))
{
    Console.Error.WriteLine(
        "Supported counts: 100, 1000, 10000."
    );

    return 1;
}

if (!Uri.TryCreate(endpointArg, UriKind.Absolute, out var endpointUri))
{
    Console.Error.WriteLine($"Invalid endpoint URI: {endpointArg}");
    return 1;
}

using var cancellation =
    new CancellationTokenSource();

Console.CancelKeyPress += (_, eventArgs) =>
{
    eventArgs.Cancel = true;
    cancellation.Cancel();
};

var runner = new BenchmarkEngine(endpointUri);

Console.WriteLine(
    $"Running benchmark with {count} records against {endpointUri}..."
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

    Directory.CreateDirectory(outputDirectory);

    string prefix = Path.Combine(
        outputDirectory,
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