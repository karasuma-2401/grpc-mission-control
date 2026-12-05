type MetricComparisonProps = {
  title: string;

  description: string;

  rest: number | null;
  grpc: number | null;

  format: (value: number) => string;
};

export default function MetricComparison({
  title,
  description,
  rest,
  grpc,
  format,
}: MetricComparisonProps) {
  const max = Math.max(rest ?? 0, grpc ?? 0);

  const rows = [
    {
      name: "REST / JSON",
      value: rest,
      color: "bg-apricot",
    },
    {
      name: "gRPC / Protobuf",
      value: grpc,
      color: "bg-sage",
    },
  ];

  return (
    <section
      className="rounded-panel border
                        border-line bg-paper p-4"
    >
      <h3 className="font-bold">{title}</h3>

      <p className="mt-1 text-xs text-muted">{description}</p>

      <div className="mt-5 space-y-4">
        {rows.map((row) => {
          const width =
            row.value !== null && max > 0 ? (row.value / max) * 100 : 0;

          return (
            <div key={row.name}>
              <div
                className="mb-2 flex
                              justify-between
                              gap-2 text-xs"
              >
                <span>{row.name}</span>

                <span
                  className="font-bold
                                 tabular-nums"
                >
                  {row.value !== null ? format(row.value) : "—"}
                </span>
              </div>

              <div
                className="h-8 overflow-hidden
                              rounded-md border
                              border-line bg-surface"
              >
                <div
                  style={{ width: `${width}%` }}
                  className={`h-full
                              border-r border-line
                              transition-all
                              motion-reduce:transition-none
                              ${row.color}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
