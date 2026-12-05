using Grpc.Core;
using MissionControl.Contracts;
using MissionControl.DemoService.Benchmarking;

namespace MissionControl.DemoService.Services;

public sealed class BenchmarkGrpcService : BenchmarkService.BenchmarkServiceBase
{
    private readonly BenchmarkDataset _dataset;

    public BenchmarkGrpcService(BenchmarkDataset dataset)
    {
        _dataset = dataset;
    }

    public override Task<BenchmarkReply> GetRobotBatch(BenchmarkRequest request, ServerCallContext context)
    {
        context.CancellationToken.ThrowIfCancellationRequested();

        if (!BenchmarkData.IsSupported(request.Count))
        {
            throw new RpcException(
                new Status(
                    StatusCode.InvalidArgument,
                    "Supported counts: 100, 1000, 10000."
                )
            );
        }

        return Task.FromResult(_dataset.Get(request.Count).Protobuf);
    }
}