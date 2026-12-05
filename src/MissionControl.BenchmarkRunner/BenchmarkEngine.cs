using System.Diagnostics;
using System.Net;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text.Json;

using Grpc.Core;
using Grpc.Net.Client;

using MissionControl.Contracts;

namespace MissionControl.BenchmarkRunner;

public sealed class BenchmarkBusyException : Exception
{
    public BenchmarkBusyException() : base("A benchmark is already running.")
    {   
    }
}

/// <summary>
/// Runs controlled sequential REST/JSON vs gRPC/Protobuf benchmarks over HTTP/2 + TLS.
/// </summary>
public sealed class BenchmarkEngine
{
    private const int Rounds = 4;
    private const int RequestsPerRound = 25;
    private const int WarmupsPerBlock = 5;
    private const int CallTimeoutSeconds = 10;

    private readonly Uri _address;

    // Prevent overlapping runs inside this runner instance.
    private readonly SemaphoreSlim _gate = new(1, 1);

    public BenchmarkEngine(Uri address)
    {
        _address = address;
    }

    public async Task<BenchmarkReport> RunAsync(
        int count,
        CancellationToken cancellationToken = default)
    {
        if (!BenchmarkData.IsSupported(count))
        {
            throw new ArgumentOutOfRangeException(
                nameof(count)
            );
        }

        if (!await _gate.WaitAsync(
                0,
                cancellationToken))
        {
            throw new BenchmarkBusyException();
        }

        try
        {
            return await RunCoreAsync(
                count,
                cancellationToken
            );
        }
        finally
        {
            _gate.Release();
        }
    }

    private async Task<BenchmarkReport> RunCoreAsync(
        int count,
        CancellationToken ct)
    {
        var runId = Guid.NewGuid().ToString("N");

        var startedAt = DateTimeOffset.UtcNow;

        // Generate the expected dataset outside measurement.
        var expected = BenchmarkData.Create(count);

        var datasetSha256 = Convert.ToHexString(
            SHA256.HashData(
                JsonSerializer.SerializeToUtf8Bytes(
                    expected,
                    BenchmarkData.JsonOptions
                )
            )
        );

        using var restClient = new HttpClient(
            CreateHandler()
        )
        {
            BaseAddress = _address,

            DefaultRequestVersion =
                HttpVersion.Version20,

            DefaultVersionPolicy =
                HttpVersionPolicy.RequestVersionExact,

            Timeout = Timeout.InfiniteTimeSpan
        };

        using var grpcChannel = GrpcChannel.ForAddress(
            _address,
            new GrpcChannelOptions
            {
                HttpHandler = CreateHandler(),

                DisposeHttpClient = true,

                MaxReceiveMessageSize =
                    4 * 1024 * 1024
            }
        );

        var grpcClient =
            new BenchmarkService.BenchmarkServiceClient(
                grpcChannel
            );

        var restPath =
            $"/api/benchmark/robots?count={count}";

        var samples = new List<BenchmarkSample>();

        for (int round = 1; round <= Rounds; round++)
        {
            ct.ThrowIfCancellationRequested();

            // AB, BA, AB, BA.
            string[] order = round % 2 == 1
                ? ["REST", "gRPC"]
                : ["gRPC", "REST"];

            foreach (string protocol in order)
            {
                // Warm-up: not included in samples.
                for (int i = 1; i <= WarmupsPerBlock; i++)
                {
                    var warmup = await MeasureAsync(
                        protocol,
                        round,
                        i
                    );

                    if (!warmup.Success)
                    {
                        throw new InvalidOperationException(
                            $"Warm-up failed for {protocol}: " +
                            $"{warmup.Error}"
                        );
                    }
                }

                // Measured requests.
                for (int i = 1; i <= RequestsPerRound; i++)
                {
                    ct.ThrowIfCancellationRequested();

                    samples.Add(
                        await MeasureAsync(
                            protocol,
                            round,
                            i
                        )
                    );
                }
            }
        }

        return new BenchmarkReport(
            RunId: runId,
            StartedAtUtc: startedAt,

            Endpoint: _address.ToString(),

            Runtime:
                RuntimeInformation.FrameworkDescription,

            OperatingSystem:
                RuntimeInformation.OSDescription,

            ProcessorCount:
                Environment.ProcessorCount,

            BuildConfiguration: GetBuildConfiguration(),

            DatasetVersion: BenchmarkData.DatasetVersion,
            DatasetSha256: datasetSha256,

            RecordCount: count,
            Rounds: Rounds,
            RequestsPerRound: RequestsPerRound,
            WarmupsPerBlock: WarmupsPerBlock,
            CallTimeoutSeconds: CallTimeoutSeconds,

            Transport: "HTTP/2 over TLS",
            Compression: "No payload compression configured",
            Concurrency: 1,

            Rest: Summarize(
                samples.Where(s => s.Protocol == "REST")
            ),

            Grpc: Summarize(
                samples.Where(s => s.Protocol == "gRPC")
            ),

            Samples: samples.ToArray()
        );

        // Measure one end-to-end request.
        async Task<BenchmarkSample> MeasureAsync(
            string protocol,
            int round,
            int iteration)
        {
            ct.ThrowIfCancellationRequested();

            using var timeout =
                CancellationTokenSource
                    .CreateLinkedTokenSource(ct);

            timeout.CancelAfter(
                TimeSpan.FromSeconds(CallTimeoutSeconds)
            );

            double? elapsed = null;

            var started = Stopwatch.GetTimestamp();

            try
            {
                int responseBytes;

                if (protocol == "REST")
                {
                    using var response =
                        await restClient.GetAsync(
                            restPath,
                            HttpCompletionOption
                                .ResponseHeadersRead,
                            timeout.Token
                        );

                    response.EnsureSuccessStatusCode();

                    if (response.Version !=
                        HttpVersion.Version20)
                    {
                        throw new InvalidDataException(
                            "REST did not use HTTP/2."
                        );
                    }

                    if (response.Content.Headers
                        .ContentEncoding.Count != 0)
                    {
                        throw new InvalidDataException(
                            "Unexpected REST payload compression."
                        );
                    }

                    var body = await response.Content
                        .ReadAsByteArrayAsync(timeout.Token);

                    var batch = JsonSerializer
                        .Deserialize<BenchmarkBatchDto>(
                            body,
                            BenchmarkData.JsonOptions
                        );

                    // Stop timer after deserialization.
                    elapsed = Stopwatch
                        .GetElapsedTime(started)
                        .TotalMilliseconds;

                    // Validation outside the measured time.
                    ValidateJson(batch, expected);

                    responseBytes = body.Length;
                }
                else
                {
                    using var call =
                        grpcClient.GetRobotBatchAsync(
                            new BenchmarkRequest
                            {
                                Count = count
                            },
                            cancellationToken: timeout.Token
                        );

                    var batch = await call.ResponseAsync;

                    // ResponseAsync has returned
                    // the deserialized Protobuf message.
                    elapsed = Stopwatch
                        .GetElapsedTime(started)
                        .TotalMilliseconds;

                    // Validation and size calculation
                    // outside the measured time.
                    ValidateProtobuf(batch, expected);

                    responseBytes = batch.CalculateSize();
                }

                return new BenchmarkSample(
                    Protocol: protocol,
                    Round: round,
                    Iteration: iteration,
                    LatencyMs: elapsed.Value,
                    ResponseBytes: responseBytes,
                    Error: null
                );
            }
            catch (Exception ex)
                when (ex is RpcException
                      or HttpRequestException
                      or JsonException
                      or InvalidDataException
                      or OperationCanceledException)
            {
                // User cancellation aborts the entire run.
                ct.ThrowIfCancellationRequested();

                elapsed ??= Stopwatch
                    .GetElapsedTime(started)
                    .TotalMilliseconds;

                var error = ex switch
                {
                    RpcException rpc =>
                        $"{rpc.StatusCode}: {rpc.Status.Detail}",

                    OperationCanceledException =>
                        "Request timed out.",

                    _ => ex.Message
                };

                return new BenchmarkSample(
                    Protocol: protocol,
                    Round: round,
                    Iteration: iteration,
                    LatencyMs: elapsed.Value,
                    ResponseBytes: null,
                    Error: error
                );
            }
        }
    }

    private SocketsHttpHandler CreateHandler()
    {
        return new SocketsHttpHandler
        {
            AutomaticDecompression =
                DecompressionMethods.None,

            AllowAutoRedirect = false,

            UseProxy = !_address.IsLoopback
        };
    }

    private static void ValidateJson(
        BenchmarkBatchDto? actual,
        BenchmarkBatchDto expected)
    {
        if (actual?.Records is null ||
            !actual.Records.SequenceEqual(
                expected.Records))
        {
            throw new InvalidDataException(
                "REST dataset mismatch."
            );
        }
    }

    private static void ValidateProtobuf(
        BenchmarkReply actual,
        BenchmarkBatchDto expected)
    {
        if (actual.Records.Count !=
            expected.Records.Length)
        {
            throw new InvalidDataException(
                "gRPC record count mismatch."
            );
        }

        for (int i = 0; i < actual.Records.Count; i++)
        {
            var a = actual.Records[i];

            var e = expected.Records[i];

            if (a.RobotId != e.RobotId ||
                a.X != e.X ||
                a.Y != e.Y ||
                a.Speed != e.Speed ||
                a.BatteryPercent != e.BatteryPercent ||
                a.Status != e.Status ||
                a.Sequence != e.Sequence)
            {
                throw new InvalidDataException(
                    $"gRPC dataset mismatch at index {i}."
                );
            }
        }
    }

    internal static BenchmarkMetrics Summarize(
        IEnumerable<BenchmarkSample> source)
    {
        var all = source.ToArray();

        var successful = all
            .Where(s => s.Success)
            .ToArray();

        var latencies = successful
            .Select(s => s.LatencyMs)
            .OrderBy(ms => ms)
            .ToArray();

        var sizes = successful
            .Select(s => s.ResponseBytes)
            .Distinct()
            .ToArray();

        // Response size must be stable for the same dataset.
        int? responseBytes =
            sizes.Length == 1 ? sizes[0] : null;

        double totalSeconds =
            all.Sum(s => s.LatencyMs) / 1000.0;

        return new BenchmarkMetrics(
            Attempts: all.Length,

            Successful: successful.Length,

            Errors: all.Length - successful.Length,

            ResponseBytes: responseBytes,

            MeanMs: latencies.Length > 0
                ? latencies.Average()
                : null,

            P50Ms: Median(latencies),

            P95Ms: Percentile95(latencies),

            EffectiveRequestsPerSecond:
                totalSeconds > 0
                    ? successful.Length / totalSeconds
                    : 0
        );
    }

    private static double? Median(
        double[] sorted)
    {
        if (sorted.Length == 0)
            return null;

        int middle = sorted.Length / 2;

        return sorted.Length % 2 == 1
            ? sorted[middle]
            : (sorted[middle - 1] + sorted[middle]) / 2;
    }

    private static double? Percentile95(
        double[] sorted)
    {
        if (sorted.Length == 0)
            return null;

        int index = (int)Math.Ceiling(
            0.95 * sorted.Length
        ) - 1;

        return sorted[index];
    }

    private static string GetBuildConfiguration()
    {
#if DEBUG
        return "Debug";
#else
        return "Non-Debug (use Release)";
#endif
    }
}