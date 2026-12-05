import type { LabPage } from "./components/layout/LabShell";

import Button from "./components/ui/Button";
import Panel from "./components/ui/Panel";
import RpcScene from "./components/illustrations/RpcScene";

type CourseCard = {
  page: LabPage;
  number: string;
  title: string;
  description: string;
  requests: number;
  responses: number;
};

const courses: CourseCard[] = [
  {
    page: "unary",
    number: "01",
    title: "Unary RPC",
    description: "Một request, một response.",
    requests: 1,
    responses: 1,
  },
  {
    page: "server-streaming",
    number: "02",
    title: "Server Streaming",
    description: "Một request, nhiều response.",
    requests: 1,
    responses: 3,
  },
  {
    page: "client-streaming",
    number: "03",
    title: "Client Streaming",
    description: "Nhiều request, một response.",
    requests: 3,
    responses: 1,
  },
  {
    page: "bidirectional-streaming",
    number: "04",
    title: "Bidirectional Streaming",
    description: "Hai chiều stream độc lập.",
    requests: 3,
    responses: 3,
  },
];

function MiniFlow({
  requests,
  responses,
}: {
  requests: number;
  responses: number;
}) {
  return (
    <svg viewBox="0 0 260 100" className="w-full font-mono" aria-hidden="true">
      <rect
        x="4"
        y="12"
        width="48"
        height="76"
        rx="7"
        fill="#e7ded0"
        stroke="var(--color-ink)"
      />

      <rect
        x="208"
        y="12"
        width="48"
        height="76"
        rx="7"
        fill="var(--color-lavender)"
        stroke="var(--color-ink)"
      />

      <text
        x="28"
        y="55"
        textAnchor="middle"
        fontSize="10"
        fill="var(--color-ink)"
      >
        C
      </text>

      <text
        x="232"
        y="55"
        textAnchor="middle"
        fontSize="10"
        fill="var(--color-ink)"
      >
        S
      </text>

      <path d="M57 32H202" stroke="var(--color-request)" strokeWidth="1.5" />

      <path d="M202 32L194 28V36Z" fill="var(--color-request)" />

      <path d="M202 68H57" stroke="var(--color-response)" strokeWidth="1.5" />

      <path d="M57 68L65 64V72Z" fill="var(--color-response)" />

      {Array.from({ length: requests }, (_, i) => (
        <rect
          key={`request-${i}`}
          x={requests === 1 ? 117 : 75 + i * 40}
          y="21"
          width="26"
          height="22"
          rx="4"
          fill="var(--color-apricot)"
          stroke="var(--color-request)"
        />
      ))}

      {Array.from({ length: responses }, (_, i) => (
        <rect
          key={`response-${i}`}
          x={responses === 1 ? 117 : 75 + i * 40}
          y="57"
          width="26"
          height="22"
          rx="4"
          fill="var(--color-sage)"
          stroke="var(--color-response)"
        />
      ))}
    </svg>
  );
}

export default function HomeLab({
  onNavigate,
}: {
  onNavigate: (page: LabPage) => void;
}) {
  return (
    <div className="space-y-8">
      {/* Editorial hero */}
      <section
        className="rounded-panel border
                          border-line bg-surface
                          p-6 shadow-paper sm:p-8"
      >
        <p
          className="font-mono text-xs
                      font-bold tracking-widest
                      text-muted"
        >
          SE310 / THE ENGINEERING HANDBOOK
        </p>

        <h1
          className="mt-5 max-w-4xl
                       font-display text-5xl
                       leading-[1.05] tracking-tight
                       sm:text-6xl"
        >
          Understand gRPC,
          <br />
          one message at a time.
        </h1>

        <p
          className="mt-5 max-w-2xl
                      text-sm leading-7 text-muted"
        >
          Một không gian học tập tương tác về gRPC trong .NET. Khám phá các mô
          hình giao tiếp, điều khiển robot, truyền dữ liệu và đo hiệu năng bằng
          những thí nghiệm thật.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("unary")}>Start exploring →</Button>

          <Button variant="secondary" onClick={() => onNavigate("protobuf")}>
            Explore Protobuf
          </Button>
        </div>

        <div className="mt-8">
          <RpcScene
            requestLabel="Request messages"
            responseLabel="Response messages"
          />
        </div>

        <p className="mt-3 font-mono text-xs text-muted">
          Architecture overview · Native gRPC in .NET
        </p>
      </section>

      {/* Course chapters */}
      <section>
        <p
          className="font-mono text-xs
                      font-bold text-muted"
        >
          01 / CORE CONCEPTS
        </p>

        <h2 className="mt-2 font-display text-4xl">Four ways to communicate</h2>

        <div
          className="mt-5 grid gap-4
                        sm:grid-cols-2"
        >
          {courses.map((course) => (
            <button
              key={course.page}
              type="button"
              onClick={() => onNavigate(course.page)}
              className="rounded-panel border
                         border-line bg-surface
                         p-5 text-left shadow-paper
                         transition-all
                         hover:border-ink
                         hover:shadow-hard
                         motion-safe:hover:-translate-y-1"
            >
              <p
                className="font-mono
                            text-xs text-muted"
              >
                CHAPTER {course.number}
              </p>

              <div
                className="my-4 rounded-lg
                              border border-line
                              bg-paper p-3"
              >
                <MiniFlow
                  requests={course.requests}
                  responses={course.responses}
                />
              </div>

              <h3 className="text-lg font-bold">{course.title}</h3>

              <p className="mt-2 text-sm text-muted">{course.description}</p>

              <p className="mt-4 text-xs font-bold">Explore chapter →</p>
            </button>
          ))}
        </div>
      </section>

      {/* Engineering experiments */}
      <section>
        <p
          className="font-mono text-xs
                      font-bold text-muted"
        >
          02 / ENGINEERING EXPERIMENTS
        </p>

        <h2 className="mt-2 font-display text-4xl">Learn by experimenting</h2>

        <div
          className="mt-5 grid gap-4
                        sm:grid-cols-2"
        >
          <Panel className="bg-apricot/30">
            <p className="font-mono text-xs">EXPERIMENT 01</p>

            <h3 className="mt-3 text-xl font-bold">Data Transfer Lab</h3>

            <p className="mt-3 text-sm leading-6 text-muted">
              Tái hiện ResourceExhausted và kiểm chứng giải pháp chia nhỏ
              message bằng streaming.
            </p>

            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => onNavigate("data-transfer")}
            >
              Run experiment →
            </Button>
          </Panel>

          <Panel className="bg-lavender/50">
            <p className="font-mono text-xs">EXPERIMENT 02</p>

            <h3 className="mt-3 text-xl font-bold">Performance Lab</h3>

            <p className="mt-3 text-sm leading-6 text-muted">
              So sánh REST và gRPC bằng dữ liệu thực, latency distribution và
              response size.
            </p>

            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => onNavigate("performance")}
            >
              Run benchmark →
            </Button>
          </Panel>
        </div>
      </section>

      <footer
        className="border-t border-line
                         py-6 text-xs text-muted"
      >
        gRPC Mission Control · SE310 · Built with ASP.NET Core, React and
        Tailwind CSS.
      </footer>
    </div>
  );
}
