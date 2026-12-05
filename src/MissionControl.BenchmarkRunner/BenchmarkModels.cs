namespace MissionControl.BenchmarkRunner;

public sealed record BenchmarkSample(
    string Protocol,
    int Round,
    int Iteration,
    double LatencyMs,
    int? ResponseBytes,
    string? Error
)
{
    public bool Success => Error is null;
}

public sealed record BenchmarkMetrics(
    int Attempts,
    int Successful,
    int Errors,

    int? ResponseBytes,

    double? MeanMs,
    double? P50Ms,
    double? P95Ms,

    double EffectiveRequestsPerSecond
);

public sealed record BenchmarkReport(
    string RunId,
    DateTimeOffset StartedAtUtc,

    string Endpoint,
    string Runtime,
    string OperatingSystem,
    int ProcessorCount,
    string BuildConfiguration,

    string DatasetVersion,
    string DatasetSha256,

    int RecordCount,
    int Rounds,
    int RequestsPerRound,
    int WarmupsPerBlock,
    int CallTimeoutSeconds,

    string Transport,
    string Compression,
    int Concurrency,

    BenchmarkMetrics Rest,
    BenchmarkMetrics Grpc,

    BenchmarkSample[] Samples
)
{
    public bool Valid =>
        Rest.Errors == 0 &&
        Grpc.Errors == 0 &&
        Rest.ResponseBytes.HasValue &&
        Grpc.ResponseBytes.HasValue;
}