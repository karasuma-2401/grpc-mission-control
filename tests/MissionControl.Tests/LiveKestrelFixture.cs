using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text;
using Grpc.Net.Client;
using MissionControl.Contracts;

namespace MissionControl.Tests;

[CollectionDefinition(Name, DisableParallelization = true)]
public sealed class LiveMissionControlCollection : ICollectionFixture<LiveKestrelFixture>
{
    public const string Name = "LiveMissionControl";
}

/// <summary>
/// Launches real Kestrel MissionControl.DemoService (HTTP/2 + TLS with trusted dev cert)
/// and MissionControl.DemoHost processes on dedicated free ports for true end-to-end tests.
/// Never disables TLS verification and only disposes child processes it spawned.
/// </summary>
public sealed class LiveKestrelFixture : IAsyncLifetime
{
    public int ServicePort { get; private set; }
    public int HostPort { get; private set; }

    public bool UseContainerEndpoints { get; init; }
    public string? WebRoot { get; init; }
    public string EnvironmentName { get; init; } = "Development";

    public Uri ServiceUri => new($"{(UseContainerEndpoints ? "http" : "https")}://localhost:{ServicePort}");
    public Uri HostUri => new($"http://localhost:{HostPort}");

    private Process? _serviceProcess;
    private Process? _hostProcess;

    private readonly StringBuilder _serviceLogs = new();
    private readonly StringBuilder _hostLogs = new();
    private readonly object _logLock = new();

    public string ServiceLogs
    {
        get { lock (_logLock) return _serviceLogs.ToString(); }
    }

    public string HostLogs
    {
        get { lock (_logLock) return _hostLogs.ToString(); }
    }

    public async Task InitializeAsync()
    {
        ServicePort = ReserveFreePort();
        HostPort = ReserveFreePort();

        await StartServiceAsync();
        await StartHostAsync();
    }

    public async Task DisposeAsync()
    {
        await StopProcessAsync(_hostProcess);
        _hostProcess = null;
        await StopProcessAsync(_serviceProcess);
        _serviceProcess = null;
    }

    public async Task StartServiceAsync()
    {
        var dll = LocateProjectDll("MissionControl.DemoService");
        _serviceProcess = LaunchDotnet(
            dll,
            UseContainerEndpoints
                ? $"--Kestrel:Endpoints:Grpc:Url=http://0.0.0.0:{ServicePort} --Kestrel:Endpoints:Grpc:Protocols=Http2"
                : $"--Server:Port={ServicePort}",
            _serviceLogs
        );

        await WaitForServiceReadyAsync(ServiceUri, TimeSpan.FromSeconds(20));
    }

    public async Task StopServiceAsync()
    {
        await StopProcessAsync(_serviceProcess);
        _serviceProcess = null;
    }

    public async Task StartHostAsync()
    {
        var dll = LocateProjectDll("MissionControl.DemoHost");
        _hostProcess = LaunchDotnet(
            dll,
            (UseContainerEndpoints ? "" : $"--Server:Url=http://localhost:{HostPort}") +
                $" --Grpc:ServiceUrl={ServiceUri}" +
                (WebRoot is null ? "" : $" --webroot=\"{WebRoot}\""),
            _hostLogs,
            UseContainerEndpoints ? $"http://0.0.0.0:{HostPort}" : null
        );

        await WaitForHostReadyAsync(HostUri, TimeSpan.FromSeconds(20));
    }

    public static int ReserveFreePort()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        return port;
    }

    public static string LocateProjectDll(string projectName)
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "MissionControl.sln")))
        {
            dir = dir.Parent;
        }

        if (dir is null)
        {
            throw new InvalidOperationException("Unable to locate MissionControl.sln root.");
        }

        var config =
#if DEBUG
            "Debug";
#else
            "Release";
#endif

        var preferred = Path.Combine(
            dir.FullName, "src", projectName, "bin", config, "net11.0", $"{projectName}.dll"
        );
        if (File.Exists(preferred))
        {
            return preferred;
        }

        var fallbackConfig = config == "Debug" ? "Release" : "Debug";
        var fallback = Path.Combine(
            dir.FullName, "src", projectName, "bin", fallbackConfig, "net11.0", $"{projectName}.dll"
        );
        if (File.Exists(fallback))
        {
            return fallback;
        }

        throw new FileNotFoundException($"Compiled assembly not found for {projectName}.", preferred);
    }

    private Process LaunchDotnet(string dllPath, string extraArgs, StringBuilder logTarget, string? urls = null)
    {
        var psi = new ProcessStartInfo
        {
            FileName = "dotnet",
            Arguments = $"exec \"{dllPath}\" {extraArgs}",
            WorkingDirectory = Path.GetDirectoryName(dllPath)!,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        psi.Environment["DOTNET_ENVIRONMENT"] = EnvironmentName;
        psi.Environment["ASPNETCORE_ENVIRONMENT"] = EnvironmentName;
        if (urls is not null)
        {
            psi.Environment["ASPNETCORE_URLS"] = urls;
        }

        var proc = new Process { StartInfo = psi, EnableRaisingEvents = true };
        proc.OutputDataReceived += (_, e) =>
        {
            if (e.Data is not null)
            {
                lock (_logLock) logTarget.AppendLine(e.Data);
            }
        };
        proc.ErrorDataReceived += (_, e) =>
        {
            if (e.Data is not null)
            {
                lock (_logLock) logTarget.AppendLine("[ERR] " + e.Data);
            }
        };

        if (!proc.Start())
        {
            throw new InvalidOperationException($"Failed to start {dllPath}");
        }

        proc.BeginOutputReadLine();
        proc.BeginErrorReadLine();
        return proc;
    }

    private async Task WaitForServiceReadyAsync(Uri uri, TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        using var channel = GrpcChannel.ForAddress(uri, new GrpcChannelOptions
        {
            HttpHandler = new SocketsHttpHandler { UseProxy = false },
            DisposeHttpClient = true
        });
        var client = new RobotService.RobotServiceClient(channel);
        Exception? lastException = null;

        while (sw.Elapsed < timeout)
        {
            if (_serviceProcess?.HasExited == true)
            {
                throw new InvalidOperationException(
                    $"DemoService exited prematurely (code {_serviceProcess.ExitCode}):\n{ServiceLogs}"
                );
            }

            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(2));
                var state = await client.GetRobotSnapshotAsync(
                    new RobotRequest { RobotId = "R1" },
                    deadline: DateTime.UtcNow.AddSeconds(2),
                    cancellationToken: cts.Token
                );
                if (state.RobotId == "R1")
                {
                    return;
                }
            }
            catch (Exception ex)
            {
                lastException = ex;
                await Task.Delay(150);
            }
        }

        throw new TimeoutException(
            $"Timed out waiting for DemoService at {uri}. Last error: {lastException}\n{ServiceLogs}"
        );
    }

    private async Task WaitForHostReadyAsync(Uri uri, TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        using var http = new HttpClient(new SocketsHttpHandler { UseProxy = false })
        {
            BaseAddress = uri,
            Timeout = TimeSpan.FromSeconds(2)
        };

        while (sw.Elapsed < timeout)
        {
            if (_hostProcess?.HasExited == true)
            {
                throw new InvalidOperationException(
                    $"DemoHost exited prematurely (code {_hostProcess.ExitCode}):\n{HostLogs}"
                );
            }

            try
            {
                using var resp = await http.GetAsync("/health/ready");
                if (resp.IsSuccessStatusCode)
                {
                    return;
                }
            }
            catch
            {
                await Task.Delay(150);
            }
        }

        throw new TimeoutException($"Timed out waiting for DemoHost at {uri}.\n{HostLogs}");
    }

    private static async Task StopProcessAsync(Process? process)
    {
        if (process is null) return;
        try
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
                await process.WaitForExitAsync(cts.Token);
            }
        }
        catch
        {
            // Process may have already exited.
        }
        finally
        {
            process.Dispose();
        }
    }
}
