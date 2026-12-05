import { useState, type ReactNode } from "react";

import Button from "../ui/Button";

export type LabPage =
  | "home"
  | "unary"
  | "server-streaming"
  | "client-streaming"
  | "bidirectional-streaming"
  | "data-transfer"
  | "performance"
  | "protobuf";

type LabShellProps = {
  children: ReactNode;
  page: LabPage;
  onNavigate: (page: LabPage) => void;
};

const groups: {
  title: string;
  items: {
    page: LabPage;
    label: string;
    number: string;
  }[];
}[] = [
  {
    title: "01 / GET STARTED",
    items: [
      { page: "home", label: "Overview", number: "00" },
      { page: "protobuf", label: "Protobuf Inspector", number: "01" },
    ],
  },
  {
    title: "02 / COMMUNICATION",
    items: [
      { page: "unary", label: "Unary RPC", number: "01" },
      { page: "server-streaming", label: "Server Streaming", number: "02" },
      { page: "client-streaming", label: "Client Streaming", number: "03" },
      { page: "bidirectional-streaming", label: "Bidirectional", number: "04" },
    ],
  },
  {
    title: "03 / EXPERIMENTS",
    items: [
      { page: "data-transfer", label: "Data Transfer Lab", number: "01" },
      { page: "performance", label: "Performance Lab", number: "02" },
    ],
  },
];

export default function LabShell({
  children,
  page,
  onNavigate,
}: LabShellProps) {
  const [presentation, setPresentation] = useState(false);

  return (
    <div
      className={`min-h-screen bg-paper
      ${presentation ? "presentation" : ""}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only
                   focus:absolute focus:z-50
                   focus:bg-sage focus:p-3"
      >
        Skip to content
      </a>

      <header
        className="sticky top-0 z-30
                         border-b border-line
                         bg-surface/95 backdrop-blur-sm"
      >
        <div
          className="mx-auto flex max-w-[1600px]
                        flex-wrap items-center
                        justify-between gap-3
                        px-4 py-3 sm:px-8"
        >
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-3
                       text-left"
          >
            <span
              className="grid size-11
                             place-items-center
                             rounded-lg border
                             border-ink bg-sage
                             font-mono font-bold
                             shadow-hard"
            >
              gR
            </span>

            <span>
              <span className="block text-lg font-bold">mission/control.</span>

              <span className="block text-xs text-muted">
                An interactive guide to gRPC
              </span>
            </span>
          </button>

          <Button
            variant="secondary"
            aria-pressed={presentation}
            onClick={() => setPresentation((p) => !p)}
          >
            {presentation ? "Exit Presentation" : "Presentation Mode"}
          </Button>
        </div>
      </header>

      <div
        className={`mx-auto grid max-w-[1600px]
                      gap-6 p-4 sm:p-8
        ${presentation ? "grid-cols-1" : "lg:grid-cols-[220px_minmax(0,1fr)]"}`}
      >
        <aside
          className={
            presentation ? "hidden" : "lg:sticky lg:top-24 lg:self-start"
          }
        >
          <nav aria-label="Course navigation" className="space-y-6">
            {groups.map((group) => (
              <section key={group.title}>
                <p
                  className="mb-3 font-mono
                              text-[11px]
                              font-bold tracking-wider
                              text-muted"
                >
                  {group.title}
                </p>

                <div className="space-y-1">
                  {group.items.map((item) => (
                    <button
                      key={item.page}
                      type="button"
                      aria-current={item.page === page ? "page" : undefined}
                      onClick={() => onNavigate(item.page)}
                      className={`flex w-full
                        items-center gap-3
                        rounded-lg border px-3 py-3
                        text-left text-sm
                        ${
                          item.page === page
                            ? "border-ink bg-sage font-bold shadow-hard"
                            : "border-transparent hover:border-line hover:bg-surface"
                        }`}
                    >
                      <span
                        className="font-mono
                                       text-xs text-muted"
                      >
                        {item.number}
                      </span>

                      {item.label}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </nav>

          <div
            className="mt-8 border-t
                          border-line pt-4
                          font-mono text-xs text-muted"
          >
            SE310 · .NET Learning Lab
          </div>
        </aside>

        <main id="main-content" className="min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
