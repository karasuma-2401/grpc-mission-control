using Grpc.Core;
using MissionControl.Contracts;
using MissionControl.DemoHost.Dtos;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://localhost:5100");

var grpcServiceUrl = builder.Configuration["Grpc:ServiceUrl"]
    ?? throw new InvalidOperationException(
        "Thiếu cấu hình Grpc:ServiceUrl.");

builder.Services.AddGrpcClient<RobotService.RobotServiceClient>(
    options =>
    {
        options.Address = new Uri(grpcServiceUrl);
    });

var app = builder.Build();

app.MapGet("/api/robots/{robotId}", GetRobotSnapshot);

app.Run();

static async Task<IResult> GetRobotSnapshot(
    string robotId,
    RobotService.RobotServiceClient grpcClient,
    CancellationToken cancellationToken)
{
    try
    {
        using var call = grpcClient.GetRobotSnapshotAsync(
            new RobotRequest
            {
                RobotId = robotId
            },
            deadline: DateTime.UtcNow.AddSeconds(5),
            cancellationToken: cancellationToken);

        var state = await call.ResponseAsync;

        var dto = new RobotSnapshotDto(
            RobotId: state.RobotId,
            X: state.X,
            Y: state.Y,
            Speed: state.Speed,
            BatteryPercent: state.BatteryPercent,
            Status: state.Status.ToString(),
            Sequence: state.Sequence,
            ObservedAtUtc: state.ObservedAt.ToDateTime());

        return Results.Ok(dto);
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
            detail: ex.Status.Detail);
    }
}