using Microsoft.AspNetCore.Server.Kestrel.Core;
using MissionControl.DemoService.Services;
using MissionControl.DemoService.Simulation;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options =>
{
    // server host port 7101
    options.ListenLocalhost(7101, endpoint =>
    {
        endpoint.Protocols = HttpProtocols.Http2;
        endpoint.UseHttps();
    });
});

builder.Services.AddGrpc();

// A single shared simulation state
builder.Services.AddSingleton<RobotEngine>();

// Runs independently of gRPC calls
builder.Services.AddHostedService<RobotWorker>();

var app = builder.Build();

app.MapGrpcService<RobotGrpcService>();

app.Run();