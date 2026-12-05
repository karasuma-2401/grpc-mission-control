using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace MissionControl.Tests;

public sealed class ContainerHostingTests
{
    [Fact]
    public async Task ProductionHost_ServesFrontendAndGateway_WithConfiguredHttp2Service()
    {
        var webRoot = Path.Combine(Path.GetTempPath(), $"mission-control-web-{Guid.NewGuid():N}");
        Directory.CreateDirectory(Path.Combine(webRoot, "assets"));
        const string html = "<!doctype html><title>Container dashboard</title>";
        await File.WriteAllTextAsync(Path.Combine(webRoot, "index.html"), html);
        await File.WriteAllTextAsync(Path.Combine(webRoot, "assets", "app.js"), "console.log('dashboard');");

        var stack = new LiveKestrelFixture
        {
            UseContainerEndpoints = true,
            WebRoot = webRoot,
            EnvironmentName = "Production"
        };
        try
        {
            await stack.InitializeAsync();
            using var http = new HttpClient(new SocketsHttpHandler { UseProxy = false });
            Assert.Equal(html, await http.GetStringAsync(stack.HostUri));
            using var asset = await http.GetAsync(new Uri(stack.HostUri, "/assets/app.js"));
            Assert.Equal(HttpStatusCode.OK, asset.StatusCode);
            Assert.Contains("javascript", asset.Content.Headers.ContentType!.MediaType!);

            var snapshot = await http.GetFromJsonAsync<JsonElement>(new Uri(stack.HostUri, "/api/robots/R1"));
            Assert.Equal("R1", snapshot.GetProperty("robotId").GetString());
            foreach (var path in new[] { "/api/robots/R9", "/api/missing", "/hubs/missing", "/health/missing", "/assets/missing.js" })
            {
                using var missing = await http.GetAsync(new Uri(stack.HostUri, path));
                Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
            }

            // The same HTTP/2-only backend endpoint serves REST as well as native gRPC.
            using var request = new HttpRequestMessage(HttpMethod.Get, new Uri(stack.ServiceUri, "/api/benchmark/robots?count=100"))
            {
                Version = HttpVersion.Version20,
                VersionPolicy = HttpVersionPolicy.RequestVersionExact
            };
            using var rest = await http.SendAsync(request);
            Assert.Equal(HttpStatusCode.OK, rest.StatusCode);
            Assert.Equal(HttpVersion.Version20, rest.Version);
        }
        finally
        {
            await stack.DisposeAsync();
            Directory.Delete(webRoot, recursive: true);
        }
    }
}
