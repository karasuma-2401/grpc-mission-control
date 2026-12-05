import type { ReactNode } from "react";

export type LabPage =
  | "unary"
  | "server-streaming"
  | "bidirectional-streaming"
  | "client-streaming"
  | "data-transfer"
  | "performance";

type LabShellProps = {
  children: ReactNode;
  page: LabPage;
  onNavigate: (page: LabPage) => void;
};

const rpcItems: {
  label: string;
  page?: LabPage;
}[] = [
  {
    label: "Unary RPC",
    page: "unary",
  },
  {
    label: "Server Streaming",
    page: "server-streaming",
  },
  {
    label: "Client Streaming",
    page: "client-streaming",
  },
  {
    label: "Bidirectional Streaming",
    page: "bidirectional-streaming",
  },
];

const experimentItems: {
  label: string;
  page?: LabPage;
}[] = [
  {
    label: "Data Transfer Lab",
    page: "data-transfer",
  },
  {
    label: "Performance Lab",
    page: "performance",
  },
];

export default function LabShell({
  children,
  page,
  onNavigate,
}: LabShellProps) {
  return (
    <div className="min-h-screen bg-paper font-mono text-ink">
      {/* Header */}
      <header className="border-b border-line bg-surface">
        <div
          className="mx-auto flex max-w-[1600px]
                        flex-wrap items-center justify-between
                        gap-4 px-6 py-4"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex size-10 items-center
                            justify-center rounded-lg
                            border border-ink bg-lavender
                            text-sm font-bold shadow-hard"
            >
              gR
            </div>

            <div>
              <h1 className="text-lg font-bold">gRPC Mission Control</h1>

              <p className="text-xs text-muted">
                Interactive .NET Learning Lab
              </p>
            </div>
          </div>

          <span
            className="rounded-lg border border-ink
                           bg-sage px-3 py-2 text-xs
                           font-semibold shadow-hard"
          >
            SE310 · gRPC in .NET
          </span>
        </div>
      </header>

      <div
        className="mx-auto grid max-w-[1600px]
                      gap-5 p-4
                      lg:grid-cols-[230px_minmax(0,1fr)]
                      lg:p-6"
      >
        {/* Sidebar */}
        <aside
          className="rounded-panel border border-line
                          bg-surface p-4 shadow-paper"
        >
          <h2
            className="mb-6 text-sm font-bold
                         tracking-wider"
          >
            EXPLORER
          </h2>

          <nav aria-label="Các bài thực hành gRPC">
            <p className="mb-3 text-xs font-bold text-muted">
              01. COMMUNICATION
            </p>

            <div className="space-y-2">
              {rpcItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={!item.page}
                  aria-current={item.page === page ? "page" : undefined}
                  onClick={() => {
                    if (item.page) {
                      onNavigate(item.page);
                    }
                  }}
                  className={`flex w-full items-center
                justify-between gap-2 rounded-lg
                px-3 py-3 text-left text-sm ${
                  item.page === page
                    ? "border border-ink bg-sage font-semibold shadow-hard"
                    : item.page
                      ? "text-ink hover:bg-paper"
                      : "cursor-not-allowed text-muted opacity-60"
                }`}
                >
                  <span>{item.label}</span>

                  {!item.page && <span className="text-[10px]">SOON</span>}
                </button>
              ))}
            </div>

            <div className="my-6 border-t border-line" />

            <p className="mb-3 text-xs font-bold text-muted">02. EXPERIMENTS</p>

            <div className="space-y-2">
              {experimentItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={!item.page}
                  aria-current={item.page === page ? "page" : undefined}
                  onClick={() => {
                    if (item.page) {
                      onNavigate(item.page);
                    }
                  }}
                  className={`flex w-full items-center
                justify-between gap-2 rounded-lg
                px-3 py-3 text-left text-sm ${
                  item.page === page
                    ? "border border-ink bg-sage font-semibold shadow-hard"
                    : item.page
                      ? "text-ink hover:bg-paper"
                      : "cursor-not-allowed text-muted opacity-60"
                }`}
                >
                  <span>{item.label}</span>

                  {!item.page && <span className="text-[10px]">SOON</span>}
                </button>
              ))}
            </div>
          </nav>

          <div
            className="mt-8 rounded-lg border
                          border-line bg-paper p-3"
          >
            <p className="text-xs font-bold">DEVELOPMENT PHASE</p>

            <p className="mt-2 text-sm text-muted">P5 · Performance Lab</p>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
