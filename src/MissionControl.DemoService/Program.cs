using Microsoft.AspNetCore.Server.Kestrel.Core;

using MissionControl.Contracts;
using MissionControl.DemoService.Services;
using MissionControl.DemoService.Simulation;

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

var app = builder.Build();

app.MapGrpcService<RobotGrpcService>();

app.MapGrpcService<TransferGrpcService>();

app.Run();