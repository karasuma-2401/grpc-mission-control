using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Google.Protobuf;
using Grpc.Core;
using Grpc.Net.Client;
using MissionControl.Contracts;

namespace MissionControl.Tests;

[Collection(LiveMissionControlCollection.Name)]
public sealed class NativeGrpcIntegrationTests
{
    private readonly LiveKestrelFixture _fixture;

    public NativeGrpcIntegrationTests(LiveKestrelFixture fixture)
    {
        _fixture = fixture;
    }

    private GrpcChannel CreateChannel(int? maxSendMessageSize = null)
    {
        var options = new GrpcChannelOptions
        {
            HttpHandler = new SocketsHttpHandler { UseProxy = false },
            DisposeHttpClient = true
        };
        if (maxSendMessageSize.HasValue)
        {
            options.MaxSendMessageSize = maxSendMessageSize.Value;
        }
        return GrpcChannel.ForAddress(_fixture.ServiceUri, options);
    }

    private static HttpClient CreateLoopbackHttpClient(Uri baseAddress, TimeSpan timeout, bool exactHttp2 = false)
    {
        var client = new HttpClient(new SocketsHttpHandler { UseProxy = false })
        {
            BaseAddress = baseAddress,
            Timeout = timeout
        };
        if (exactHttp2)
        {
            client.DefaultRequestVersion = HttpVersion.Version20;
            client.DefaultVersionPolicy = HttpVersionPolicy.RequestVersionExact;
        }
        return client;
    }

    private static byte[] CreateDeterministicPayload(int size)
    {
        var data = new byte[size];
        new Random(42).NextBytes(data);
        return data;
    }

    private async Task ResetRobotAsync(RobotService.RobotServiceClient client)
    {
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        await client.ResetMissionAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5),
            cancellationToken: cts.Token
        );
    }

    [Fact]
    public async Task BE04_NativeUnaryAndGateway_SnapshotNotFoundAndHealthEndpoints()
    {
        using var channel = CreateChannel();
        var client = new RobotService.RobotServiceClient(channel);
        await ResetRobotAsync(client);

        // Native Unary R1
        var snap = await client.GetRobotSnapshotAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5)
        );
        Assert.Equal("R1", snap.RobotId);
        Assert.Equal(RobotStatus.Idle, snap.Status);
        Assert.Equal(DateTimeKind.Utc, snap.ObservedAt.ToDateTime().Kind);

        // Native Unary R9 => NotFound
        var ex = await Assert.ThrowsAsync<RpcException>(async () =>
            await client.GetRobotSnapshotAsync(
                new RobotRequest { RobotId = "R9" },
                deadline: DateTime.UtcNow.AddSeconds(5)
            )
        );
        Assert.Equal(StatusCode.NotFound, ex.StatusCode);

        // Native Start / Reset
        var started = await client.StartMissionAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5)
        );
        Assert.Equal(RobotStatus.Moving, started.Status);

        var reset = await client.ResetMissionAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5)
        );
        Assert.Equal(RobotStatus.Idle, reset.Status);

        // DemoHost gateway checks (HTTP 200 for R1, HTTP 404 for R9, /health/live & /health/ready)
        using var http = CreateLoopbackHttpClient(_fixture.HostUri, TimeSpan.FromSeconds(5));

        using var liveResp = await http.GetAsync("/health/live");
        Assert.Equal(HttpStatusCode.OK, liveResp.StatusCode);

        using var readyResp = await http.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.OK, readyResp.StatusCode);

        using var okResp = await http.GetAsync("/api/robots/R1");
        Assert.Equal(HttpStatusCode.OK, okResp.StatusCode);

        using var notFoundResp = await http.GetAsync("/api/robots/R9");
        Assert.Equal(HttpStatusCode.NotFound, notFoundResp.StatusCode);
    }

    [Fact]
    public async Task BE05_NativeServerStreaming_WatchReceivesMultipleCancelStopsAndEngineContinues()
    {
        using var channel = CreateChannel();
        var client = new RobotService.RobotServiceClient(channel);
        await ResetRobotAsync(client);
        await client.StartMissionAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5)
        );

        var observed = new List<RobotState>();
        using (var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5)))
        using (var call = client.WatchTelemetry(
                   new RobotRequest { RobotId = "R1" },
                   cancellationToken: cts.Token))
        {
            while (observed.Count < 3 && await call.ResponseStream.MoveNext(cts.Token))
            {
                observed.Add(call.ResponseStream.Current);
            }
            cts.Cancel();
        }

        Assert.Equal(3, observed.Count);
        Assert.True(observed[^1].Sequence > observed[0].Sequence);
        Assert.True(observed[^1].X > observed[0].X);

        var lastSeqBeforeStop = observed[^1].Sequence;

        // Poll via a brand-new WatchTelemetry call (no Thread.Sleep guessing) until engine has advanced further.
        using var cts2 = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        using var call2 = client.WatchTelemetry(
            new RobotRequest { RobotId = "R1" },
            cancellationToken: cts2.Token
        );

        RobotState? later = null;
        while (await call2.ResponseStream.MoveNext(cts2.Token))
        {
            var current = call2.ResponseStream.Current;
            if (current.Sequence > lastSeqBeforeStop)
            {
                later = current;
                break;
            }
        }
        cts2.Cancel();

        Assert.NotNull(later);
        Assert.True(later!.Sequence > lastSeqBeforeStop);

        await ResetRobotAsync(client);
    }

    [Fact]
    public async Task BE06_BE07_NativeBidi_IndependentTelemetryCommandsAcksHalfCloseAndCancel()
    {
        using var channel = CreateChannel();
        var client = new RobotService.RobotServiceClient(channel);
        await ResetRobotAsync(client);

        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        using var call = client.ControlRobot(
            headers: new Metadata { { "x-demo-session", "test-bidi-session" } },
            cancellationToken: cts.Token
        );

        var receivedAcks = new List<CommandAck>();
        var telemetryEvents = new List<RobotState>();
        var firstTelemetry = new TaskCompletionSource<RobotState>(TaskCreationOptions.RunContinuationsAsynchronously);
        var ackWaiters = new Dictionary<string, TaskCompletionSource<CommandAck>>();
        var sync = new object();

        Task<CommandAck> RegisterAckWaiter(string commandId)
        {
            var tcs = new TaskCompletionSource<CommandAck>(TaskCreationOptions.RunContinuationsAsynchronously);
            lock (sync) ackWaiters[commandId] = tcs;
            return tcs.Task;
        }

        // Single concurrent reader
        var readerTask = Task.Run(async () =>
        {
            while (await call.ResponseStream.MoveNext(cts.Token))
            {
                var ev = call.ResponseStream.Current;
                if (ev.PayloadCase == RobotEvent.PayloadOneofCase.Telemetry)
                {
                    lock (sync) telemetryEvents.Add(ev.Telemetry);
                    firstTelemetry.TrySetResult(ev.Telemetry);
                }
                else if (ev.PayloadCase == RobotEvent.PayloadOneofCase.Ack)
                {
                    lock (sync)
                    {
                        receivedAcks.Add(ev.Ack);
                        if (ackWaiters.TryGetValue(ev.Ack.CommandId, out var waiter))
                        {
                            waiter.TrySetResult(ev.Ack);
                        }
                    }
                }
            }
        }, cts.Token);

        // Must receive telemetry BEFORE sending any command.
        var initialTelemetry = await firstTelemetry.Task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Equal("R1", initialTelemetry.RobotId);

        // Single sequential writer: Reset -> Start -> Pause -> verify telemetry continues while paused -> Resume.
        async Task<CommandAck> SendAndAwaitAckAsync(string cmdId, ControlAction action)
        {
            var waiter = RegisterAckWaiter(cmdId);
            await call.RequestStream.WriteAsync(new ControlCommand
            {
                CommandId = cmdId,
                RobotId = "R1",
                Action = action
            }, cts.Token);
            return await waiter.WaitAsync(TimeSpan.FromSeconds(5));
        }

        var resetAck = await SendAndAwaitAckAsync("bidi-reset", ControlAction.Reset);
        Assert.True(resetAck.Accepted);
        Assert.Equal(ControlAction.Reset, resetAck.Action);
        Assert.Equal(RobotStatus.Idle, resetAck.Robot.Status);

        var startAck = await SendAndAwaitAckAsync("bidi-start", ControlAction.Start);
        Assert.True(startAck.Accepted);
        Assert.Equal(RobotStatus.Moving, startAck.Robot.Status);

        var pauseAck = await SendAndAwaitAckAsync("bidi-pause", ControlAction.Pause);
        Assert.True(pauseAck.Accepted);
        Assert.Equal(RobotStatus.Paused, pauseAck.Robot.Status);

        // Confirm telemetry continues arriving while Paused.
        int pausedCountBefore;
        lock (sync) pausedCountBefore = telemetryEvents.Count(t => t.Status == RobotStatus.Paused);

        var sw = System.Diagnostics.Stopwatch.StartNew();
        int pausedCountAfter = pausedCountBefore;
        while (sw.Elapsed < TimeSpan.FromSeconds(3))
        {
            lock (sync) pausedCountAfter = telemetryEvents.Count(t => t.Status == RobotStatus.Paused);
            if (pausedCountAfter >= pausedCountBefore + 2) break;
            await Task.Delay(50);
        }
        Assert.True(pausedCountAfter >= pausedCountBefore + 2, "Expected telemetry to continue arriving while robot is Paused.");

        var resumeAck = await SendAndAwaitAckAsync("bidi-resume", ControlAction.Resume);
        Assert.True(resumeAck.Accepted);
        Assert.Equal(RobotStatus.Moving, resumeAck.Robot.Status);

        // BE-07: Graceful half-close — CompleteAsync on request stream, read until clean EOF.
        await call.RequestStream.CompleteAsync();
        await readerTask.WaitAsync(TimeSpan.FromSeconds(5));

        // Ending the session must NOT stop/reset the robot (it should remain Moving or Completed).
        var afterClose = await client.GetRobotSnapshotAsync(
            new RobotRequest { RobotId = "R1" },
            deadline: DateTime.UtcNow.AddSeconds(5)
        );
        Assert.True(afterClose.Status is RobotStatus.Moving or RobotStatus.Completed);

        // BE-07 Cancel path: open a second session and cancel mid-flight cleanly.
        using var cancelCts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        using var cancelCall = client.ControlRobot(cancellationToken: cancelCts.Token);
        Assert.True(await cancelCall.ResponseStream.MoveNext(cancelCts.Token));
        cancelCts.Cancel();
        await Assert.ThrowsAnyAsync<Exception>(async () =>
            await cancelCall.ResponseStream.MoveNext(cancelCts.Token)
        );

        await ResetRobotAsync(client);
    }

    [Fact]
    public async Task BE08_UploadA_1MiBUnarySucceedsWithVerifiedSha256()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        var data = CreateDeterministicPayload(TransferLabLimits.SmallPayload);
        var expectedHash = Convert.ToHexString(SHA256.HashData(data));

        var result = await client.UploadUnaryAsync(
            new UploadUnaryRequest { Data = ByteString.CopyFrom(data) },
            headers: new Metadata { { "x-transfer-id", "be08-unary-1mib" } },
            deadline: DateTime.UtcNow.AddSeconds(15)
        );

        Assert.Equal(TransferLabLimits.SmallPayload, result.BytesReceived);
        Assert.Equal(1, result.MessagesReceived);
        Assert.Equal(expectedHash, result.Sha256, ignoreCase: true);
    }

    [Fact]
    public async Task BE09_UploadB_8MiBUnaryRejectedWithResourceExhausted()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        var data = CreateDeterministicPayload(TransferLabLimits.LargePayload);

        var ex = await Assert.ThrowsAsync<RpcException>(async () =>
            await client.UploadUnaryAsync(
                new UploadUnaryRequest { Data = ByteString.CopyFrom(data) },
                headers: new Metadata { { "x-transfer-id", "be09-unary-8mib" } },
                deadline: DateTime.UtcNow.AddSeconds(15)
            )
        );

        Assert.Equal(StatusCode.ResourceExhausted, ex.StatusCode);
    }

    [Fact]
    public async Task BE10_UploadC_8MiBChunked128x64KiBSucceedsWithExactSha256()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        var data = CreateDeterministicPayload(TransferLabLimits.LargePayload);
        var expectedHash = Convert.ToHexString(SHA256.HashData(data));

        using var call = client.UploadChunks(
            headers: new Metadata { { "x-transfer-id", "be10-chunked-8mib" } },
            deadline: DateTime.UtcNow.AddSeconds(20)
        );

        int index = 0;
        for (int offset = 0; offset < data.Length; offset += TransferLabLimits.ChunkSize)
        {
            int length = Math.Min(TransferLabLimits.ChunkSize, data.Length - offset);
            var chunk = new DataChunk
            {
                Index = index++,
                Data = ByteString.CopyFrom(data, offset, length)
            };
            Assert.True(chunk.CalculateSize() < TransferLabLimits.ServerReceiveLimit);
            await call.RequestStream.WriteAsync(chunk);
        }

        await call.RequestStream.CompleteAsync();
        var result = await call.ResponseAsync;

        Assert.Equal(TransferLabLimits.LargePayload, result.BytesReceived);
        Assert.Equal(128, result.MessagesReceived);
        Assert.Equal(expectedHash, result.Sha256, ignoreCase: true);
    }

    [Fact]
    public async Task BE11_UploadD_Single8MiBChunkInClientStreamingRejectedWithResourceExhausted()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        var data = CreateDeterministicPayload(TransferLabLimits.LargePayload);

        using var call = client.UploadChunks(
            headers: new Metadata { { "x-transfer-id", "be11-oversized-stream" } },
            deadline: DateTime.UtcNow.AddSeconds(15)
        );

        try
        {
            await call.RequestStream.WriteAsync(new DataChunk
            {
                Index = 0,
                Data = ByteString.CopyFrom(data)
            });
            await call.RequestStream.CompleteAsync();
        }
        catch (Exception ex) when (ex is RpcException or InvalidOperationException)
        {
            // Server may terminate the stream while writing; inspect final ResponseAsync status below.
        }

        var finalEx = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
        Assert.Equal(StatusCode.ResourceExhausted, finalEx.StatusCode);
    }

    [Fact]
    public async Task BE12_InvalidTransferInputs_ReturnExpectedGrpcStatuses()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        // 1. Empty Unary => InvalidArgument
        var emptyUnary = await Assert.ThrowsAsync<RpcException>(async () =>
            await client.UploadUnaryAsync(
                new UploadUnaryRequest { Data = ByteString.Empty },
                deadline: DateTime.UtcNow.AddSeconds(5)
            )
        );
        Assert.Equal(StatusCode.InvalidArgument, emptyUnary.StatusCode);

        // 2. Empty Client Stream => InvalidArgument
        using (var call = client.UploadChunks(deadline: DateTime.UtcNow.AddSeconds(5)))
        {
            await call.RequestStream.CompleteAsync();
            var ex = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
            Assert.Equal(StatusCode.InvalidArgument, ex.StatusCode);
        }

        // 3. Empty chunk => InvalidArgument
        using (var call = client.UploadChunks(deadline: DateTime.UtcNow.AddSeconds(5)))
        {
            try
            {
                await call.RequestStream.WriteAsync(new DataChunk { Index = 0, Data = ByteString.Empty });
                await call.RequestStream.CompleteAsync();
            }
            catch (Exception ex) when (ex is RpcException or InvalidOperationException) { }
            var ex2 = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
            Assert.Equal(StatusCode.InvalidArgument, ex2.StatusCode);
        }

        // 4. Out-of-order / duplicate chunk index => InvalidArgument
        using (var call = client.UploadChunks(deadline: DateTime.UtcNow.AddSeconds(5)))
        {
            var payload = ByteString.CopyFrom(new byte[] { 1, 2, 3, 4 });
            try
            {
                await call.RequestStream.WriteAsync(new DataChunk { Index = 0, Data = payload });
                await call.RequestStream.WriteAsync(new DataChunk { Index = 0, Data = payload }); // duplicate index
                await call.RequestStream.CompleteAsync();
            }
            catch (Exception ex) when (ex is RpcException or InvalidOperationException) { }
            var ex3 = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
            Assert.Equal(StatusCode.InvalidArgument, ex3.StatusCode);
        }

        // 5. Total upload exceeding 8 MiB using valid-sized chunks => OutOfRange
        using (var call = client.UploadChunks(deadline: DateTime.UtcNow.AddSeconds(15)))
        {
            var oneMiB = ByteString.CopyFrom(new byte[TransferLabLimits.SmallPayload]);
            try
            {
                for (int i = 0; i < 9; i++) // 9 * 1 MiB = 9 MiB > 8 MiB limit
                {
                    await call.RequestStream.WriteAsync(new DataChunk { Index = i, Data = oneMiB });
                }
                await call.RequestStream.CompleteAsync();
            }
            catch (Exception ex) when (ex is RpcException or InvalidOperationException) { }
            var ex4 = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
            Assert.Equal(StatusCode.OutOfRange, ex4.StatusCode);
        }
    }

    [Fact]
    public async Task BE13_CancelMidChunkedUpload_DoesNotFakeSuccessAndSubsequentUploadSucceeds()
    {
        using var channel = CreateChannel(TransferLabLimits.ClientSendLimit);
        var client = new TransferService.TransferServiceClient(channel);

        var data = CreateDeterministicPayload(TransferLabLimits.LargePayload);
        var expectedHash = Convert.ToHexString(SHA256.HashData(data));
        var transferId = "be13-cancel-" + Guid.NewGuid().ToString("N");

        using (var cts = new CancellationTokenSource())
        using (var call = client.UploadChunks(
                   headers: new Metadata { { "x-transfer-id", transferId } },
                   deadline: DateTime.UtcNow.AddSeconds(15),
                   cancellationToken: cts.Token))
        {
            for (int i = 0; i < 10; i++)
            {
                await call.RequestStream.WriteAsync(new DataChunk
                {
                    Index = i,
                    Data = ByteString.CopyFrom(data, i * TransferLabLimits.ChunkSize, TransferLabLimits.ChunkSize)
                }, cts.Token);
            }

            cts.Cancel();

            var cancelEx = await Assert.ThrowsAsync<RpcException>(async () => await call.ResponseAsync);
            Assert.Equal(StatusCode.Cancelled, cancelEx.StatusCode);
        }

        // Verify a fresh Upload C immediately succeeds cleanly.
        using var freshCall = client.UploadChunks(
            headers: new Metadata { { "x-transfer-id", "be13-recovery" } },
            deadline: DateTime.UtcNow.AddSeconds(20)
        );
        int idx = 0;
        for (int offset = 0; offset < data.Length; offset += TransferLabLimits.ChunkSize)
        {
            int len = Math.Min(TransferLabLimits.ChunkSize, data.Length - offset);
            await freshCall.RequestStream.WriteAsync(new DataChunk
            {
                Index = idx++,
                Data = ByteString.CopyFrom(data, offset, len)
            });
        }
        await freshCall.RequestStream.CompleteAsync();
        var recovered = await freshCall.ResponseAsync;

        Assert.Equal(TransferLabLimits.LargePayload, recovered.BytesReceived);
        Assert.Equal(128, recovered.MessagesReceived);
        Assert.Equal(expectedHash, recovered.Sha256, ignoreCase: true);
    }

    [Fact]
    public async Task BE14_LiveBenchmarkEndpoints_EnforceHttp2TlsParityAndRejectUnsupportedCounts()
    {
        using var restHttp = CreateLoopbackHttpClient(_fixture.ServiceUri, TimeSpan.FromSeconds(15), exactHttp2: true);

        using var channel = CreateChannel();
        var grpcClient = new BenchmarkService.BenchmarkServiceClient(channel);

        foreach (int count in new[] { 100, 1_000, 10_000 })
        {
            using var restResp = await restHttp.GetAsync($"/api/benchmark/robots?count={count}");
            Assert.Equal(HttpStatusCode.OK, restResp.StatusCode);
            Assert.Equal(HttpVersion.Version20, restResp.Version);
            Assert.Empty(restResp.Content.Headers.ContentEncoding);

            var restBatch = await restResp.Content.ReadFromJsonAsync<BenchmarkBatchDto>(BenchmarkData.JsonOptions);
            Assert.NotNull(restBatch);

            var grpcReply = await grpcClient.GetRobotBatchAsync(
                new BenchmarkRequest { Count = count },
                deadline: DateTime.UtcNow.AddSeconds(15)
            );

            Assert.Equal(count, restBatch!.Records.Length);
            Assert.Equal(count, grpcReply.Records.Count);

            for (int i = 0; i < count; i++)
            {
                var r = restBatch.Records[i];
                var g = grpcReply.Records[i];
                Assert.Equal(r.RobotId, g.RobotId);
                Assert.Equal(r.X, g.X);
                Assert.Equal(r.Y, g.Y);
                Assert.Equal(r.Speed, g.Speed);
                Assert.Equal(r.BatteryPercent, g.BatteryPercent);
                Assert.Equal(r.Status, g.Status);
                Assert.Equal(r.Sequence, g.Sequence);
            }
        }

        // Unsupported count => REST 400, gRPC InvalidArgument
        using var badRest = await restHttp.GetAsync("/api/benchmark/robots?count=500");
        Assert.Equal(HttpStatusCode.BadRequest, badRest.StatusCode);

        var badGrpc = await Assert.ThrowsAsync<RpcException>(async () =>
            await grpcClient.GetRobotBatchAsync(
                new BenchmarkRequest { Count = 500 },
                deadline: DateTime.UtcNow.AddSeconds(5)
            )
        );
        Assert.Equal(StatusCode.InvalidArgument, badGrpc.StatusCode);
    }

    [Fact]
    public async Task BE16_BenchmarkGateway_OverlapReturns409AndRecoversAfterServiceRestart()
    {
        using var http = CreateLoopbackHttpClient(_fixture.HostUri, TimeSpan.FromSeconds(60));

        // Fire two overlapping benchmark requests against the same DemoHost instance.
        // Use 10000 records so the first call stays inside the SemaphoreSlim gate while the second arrives.
        var firstTask = http.PostAsync("/api/benchmark/run?count=10000", content: null);
        await Task.Delay(120);
        var secondTask = http.PostAsync("/api/benchmark/run?count=100", content: null);

        using var secondResp = await secondTask;
        using var firstResp = await firstTask;

        Assert.Equal(HttpStatusCode.OK, firstResp.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, secondResp.StatusCode);

        // Verify valid JSON report from the first run (no latency threshold assertion!).
        var json = await firstResp.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        Assert.True(doc.RootElement.GetProperty("valid").GetBoolean());
        Assert.Equal(10_000, doc.RootElement.GetProperty("recordCount").GetInt32());
        Assert.Equal(200, doc.RootElement.GetProperty("samples").GetArrayLength());

        // Stop DemoService and verify DemoHost reports real failure (never fake success).
        await _fixture.StopServiceAsync();

        using var downReady = await http.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, downReady.StatusCode);

        using var downBench = await http.PostAsync("/api/benchmark/run?count=100", content: null);
        Assert.Equal(HttpStatusCode.BadGateway, downBench.StatusCode);

        // Restart DemoService and verify full recovery.
        await _fixture.StartServiceAsync();

        using var recoveredSnap = await http.GetAsync("/api/robots/R1");
        Assert.Equal(HttpStatusCode.OK, recoveredSnap.StatusCode);

        using var recoveredBench = await http.PostAsync("/api/benchmark/run?count=100", content: null);
        Assert.Equal(HttpStatusCode.OK, recoveredBench.StatusCode);
    }
}
