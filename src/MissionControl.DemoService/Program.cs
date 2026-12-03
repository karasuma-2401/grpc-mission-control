using Microsoft.AspNetCore.Server.Kestrel.Core;
using MissionControl.DemoService.Services;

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
var app = builder.Build();

app.MapGrpcService<RobotGrpcService>();

app.Run();