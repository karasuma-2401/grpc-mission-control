using Grpc.Core;
using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;
using MissionControl.DemoHost.Hubs;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://localhost:5100");

var grpcServiceUrl =
    builder.Configuration["Grpc:ServiceUrl"]
    ?? throw new InvalidOperationException(
        "Thiếu cấu hình Grpc:ServiceUrl.");

builder.Services.AddGrpcClient<
    RobotService.RobotServiceClient>(
    options =>
    {
        options.Address = new Uri(grpcServiceUrl);
    });

builder.Services.AddGrpcClient<
        TransferService.TransferServiceClient>(
        options =>
        {
            options.Address =
                new Uri(grpcServiceUrl);
        }
    )
    .ConfigureChannel(options =>
    {
        options.MaxSendMessageSize =
            TransferLabLimits.ClientSendLimit;
    });

// Register SignalR.
builder.Services.AddSignalR();

var app = builder.Build();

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