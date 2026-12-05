using Microsoft.AspNetCore.Server.Kestrel.Core;

using MissionControl.Contracts;
using MissionControl.DemoService.Services;
using MissionControl.DemoService.Simulation;
using MissionControl.DemoService.Benchmarking;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options =>
{
    options.ListenLocalhost(7101, endpoint =>
    {
        endpoint.Protocols = HttpProtocols.Http2;
        endpoint.UseHttps();
    });
});

// Configure message limit specifically
// for the transfer experiment.
builder.Services
    .AddGrpc()
    .AddServiceOptions<TransferGrpcService>(
        options =>
        {
            options.MaxReceiveMessageSize =
                TransferLabLimits.ServerReceiveLimit;
        }
    );

// Existing robot simulation.
builder.Services.AddSingleton<RobotEngine>();

builder.Services.AddHostedService<RobotWorker>();

builder.Services.AddSingleton<BenchmarkDataset>();

var app = builder.Build();

app.MapGrpcService<RobotGrpcService>();

app.MapGrpcService<TransferGrpcService>();

app.MapGrpcService<BenchmarkGrpcService>();

app.MapGet(
    "/api/benchmark/robots",
    (int count, BenchmarkDataset dataset) =>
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

        return Results.Json(
            dataset.Get(count).Json,
            BenchmarkData.JsonOptions
        );
    }
);

_ = app.Services.GetRequiredService<BenchmarkDataset>();


app.Run();