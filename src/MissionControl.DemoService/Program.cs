using Microsoft.AspNetCore.Server.Kestrel.Core;

using MissionControl.Contracts;
using MissionControl.DemoService.Services;
using MissionControl.DemoService.Simulation;
using MissionControl.DemoService.Benchmarking;

var builder = WebApplication.CreateBuilder(args);

// Containers supply Kestrel:Endpoints for HTTP/2 behind the TLS-terminating ingress.
// Keep the existing localhost HTTPS endpoint for local demos and tests.
if (!builder.Configuration.GetSection("Kestrel:Endpoints").GetChildren().Any())
{
    var serverPort = builder.Configuration.GetValue<int?>("Server:Port") ?? 7101;

    builder.WebHost.ConfigureKestrel(options =>
    {
        options.ListenLocalhost(serverPort, endpoint =>
        {
            endpoint.Protocols = HttpProtocols.Http2;
            endpoint.UseHttps();
        });
    });
}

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

app.MapGet(
    "/health/live",
    () => Results.Ok(new
    {
        status = "ok",
        service = "MissionControl.DemoService"
    })
);

_ = app.Services.GetRequiredService<BenchmarkDataset>();


app.Run();

public partial class Program;
