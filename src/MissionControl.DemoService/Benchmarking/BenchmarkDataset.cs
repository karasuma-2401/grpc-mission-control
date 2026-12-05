using MissionControl.Contracts;

namespace MissionControl.DemoService.Benchmarking;

public sealed class BenchmarkDataset
{
    public sealed record Entry(BenchmarkBatchDto Json, BenchmarkReply Protobuf);

    private readonly Dictionary<int, Entry> _datasets;

    public BenchmarkDataset()
    {
        _datasets = new Dictionary<int, Entry>();

        foreach (int count in new[] { 100, 1_000, 10_000})
        {
            var batch = BenchmarkData.Create(count);

            _datasets[count] = new Entry(
                Json: batch,
                Protobuf: BenchmarkData.ToProtobuf(batch)
            );
        }
    }

    public Entry Get(int count)
    {
        return _datasets[count];
    }
}