using System.Globalization;
using System.Text;

namespace MissionControl.BenchmarkRunner;

public static class BenchmarkExport
{
    public static string ToCsv(BenchmarkReport report)
    {
        var builder = new StringBuilder();

        builder.AppendLine(
            "protocol,round,iteration,latency_ms," +
            "response_bytes,success,error"
        );

        foreach (var sample in report.Samples)
        {
            builder.AppendLine(
                string.Join(",",
                    Escape(sample.Protocol),

                    sample.Round.ToString(
                        CultureInfo.InvariantCulture
                    ),

                    sample.Iteration.ToString(
                        CultureInfo.InvariantCulture
                    ),

                    sample.LatencyMs.ToString(
                        "G17",
                        CultureInfo.InvariantCulture
                    ),

                    sample.ResponseBytes?.ToString(
                        CultureInfo.InvariantCulture
                    ) ?? "",

                    sample.Success ? "true" : "false",

                    Escape(sample.Error ?? "")
                )
            );
        }

        return builder.ToString();
    }

    private static string Escape(string value)
    {
        return "\"" +
            value.Replace("\"", "\"\"") +
            "\"";
    }
}