using Grpc.Core;
using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;
using MissionControl.DemoHost.Hubs;
using MissionControl.BenchmarkRunner;

var builder = WebApplication.CreateBuilder(args);

var configuredUrl = builder.Configuration["Server:Url"];
var envUrls = builder.Configuration["ASPNETCORE_URLS"];
if (!string.IsNullOrWhiteSpace(configuredUrl))
{
    builder.WebHost.UseUrls(configuredUrl);
}
else if (string.IsNullOrWhiteSpace(envUrls))
{
    builder.WebHost.UseUrls("http://localhost:5100");
}

var grpcServiceUrl =
    builder.Configuration["Grpc:ServiceUrl"]
    ?? throw new InvalidOperationException(
        "Thiếu cấu hình Grpc:ServiceUrl.");

var grpcServiceUri = new Uri(grpcServiceUrl);

builder.Services.AddGrpcClient<
    RobotService.RobotServiceClient>(
    options =>
    {
        options.Address = grpcServiceUri;
    })
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
    {
        UseProxy = !grpcServiceUri.IsLoopback
    });

builder.Services.AddGrpcClient<
        TransferService.TransferServiceClient>(
        options =>
        {
            options.Address = grpcServiceUri;
        }
    )
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
    {
        UseProxy = !grpcServiceUri.IsLoopback
    })
    .ConfigureChannel(options =>
    {
        options.MaxSendMessageSize =
            TransferLabLimits.ClientSendLimit;
    });

// Register SignalR.
builder.Services.AddSignalR();

builder.Services.AddSingleton(
    new BenchmarkEngine(grpcServiceUri)
);

var app = builder.Build();

// The container places the React production build in wwwroot.
app.UseDefaultFiles();
app.UseStaticFiles();

// Existing P1 endpoint.
app.MapGet(
    "/api/robots/{robotId}",
    (
        string robotId,
        RobotService.RobotServiceClient client,
        CancellationToken ct
    ) => InvokeUnary(() =>
        client.GetRobotSnapshotAsync(
            new RobotRequest { RobotId = robotId },
            deadline: DateTime.UtcNow.AddSeconds(5),
            cancellationToken: ct
        )
    )
);

// Start the simulation.
app.MapPost(
    "/api/robots/{robotId}/mission/start",
    (
        string robotId,
        RobotService.RobotServiceClient client,
        CancellationToken ct
    ) => InvokeUnary(() =>
        client.StartMissionAsync(
            new RobotRequest { RobotId = robotId },
            deadline: DateTime.UtcNow.AddSeconds(5),
            cancellationToken: ct
        )
    )
);

// Reset the simulation.
app.MapPost(
    "/api/robots/{robotId}/mission/reset",
    (
        string robotId,
        RobotService.RobotServiceClient client,
        CancellationToken ct
    ) => InvokeUnary(() =>
        client.ResetMissionAsync(
            new RobotRequest { RobotId = robotId },
            deadline: DateTime.UtcNow.AddSeconds(5),
            cancellationToken: ct
        )
    )
);

app.MapPost(
    "/api/benchmark/run",
    RunBenchmark
);

app.MapGet(
    "/health/live",
    () => Results.Ok(new
    {
        status = "ok",
        service = "MissionControl.DemoHost"
    })
);

app.MapGet(
    "/health/ready",
    async (
        RobotService.RobotServiceClient client,
        CancellationToken ct
    ) =>
    {
        try
        {
            using var call = client.GetRobotSnapshotAsync(
                new RobotRequest { RobotId = "R1" },
                deadline: DateTime.UtcNow.AddSeconds(2),
                cancellationToken: ct
            );

            var state = await call.ResponseAsync;

            return Results.Ok(new
            {
                status = "ready",
                service = "MissionControl.DemoHost",
                dependency = "MissionControl.DemoService",
                robotId = state.RobotId
            });
        }
        catch (RpcException ex)
        {
            return Results.Json(
                new
                {
                    status = "unavailable",
                    service = "MissionControl.DemoHost",
                    dependency = "MissionControl.DemoService",
                    grpcStatus = ex.StatusCode.ToString()
                },
                statusCode: StatusCodes.Status503ServiceUnavailable
            );
        }
    }
);

// Streaming gateway.
app.MapHub<TelemetryHub>("/hubs/telemetry");

app.MapHub<RobotControlHub>("/hubs/control");

app.MapHub<TransferHub>("/hubs/transfer");

app.Run();

static async Task<IResult> InvokeUnary(
    Func<AsyncUnaryCall<RobotState>> invoke)
{
    try
    {
        using var call = invoke();

        var state = await call.ResponseAsync;

        return Results.Ok(
            RobotSnapshotDto.FromState(state)
        );
    }
    catch (RpcException ex)
    {
        var httpStatus = ex.StatusCode switch
        {
            StatusCode.NotFound =>
                StatusCodes.Status404NotFound,

            StatusCode.Unavailable =>
                StatusCodes.Status503ServiceUnavailable,

            StatusCode.DeadlineExceeded =>
                StatusCodes.Status504GatewayTimeout,

            _ =>
                StatusCodes.Status502BadGateway
        };

        return Results.Problem(
            statusCode: httpStatus,
            title: $"gRPC: {ex.StatusCode}",
            detail: ex.Status.Detail
        );
    }
}

static async Task<IResult> RunBenchmark(
    int count,
    BenchmarkEngine runner,
    CancellationToken cancellationToken)
{
    if (!BenchmarkData.IsSupported(count))
    {
        return Results.BadRequest(
            new
            {
                message =
                    "Supported counts: 100, 1000, 10000."
            }
        );
    }

    try
    {
        var report = await runner.RunAsync(
            count,
            cancellationToken
        );

        return Results.Ok(report);
    }
    catch (BenchmarkBusyException ex)
    {
        return Results.Problem(
            title: "Benchmark busy",

            detail: ex.Message,

            statusCode:
                StatusCodes.Status409Conflict
        );
    }
    catch (InvalidOperationException ex)
    {
        return Results.Problem(
            title: "Benchmark execution failed",

            detail: ex.Message,

            statusCode:
                StatusCodes.Status502BadGateway
        );
    }
}

public partial class Program;
