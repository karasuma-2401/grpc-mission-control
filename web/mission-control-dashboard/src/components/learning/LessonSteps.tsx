import { useState } from "react";

import Panel from "../ui/Panel";
import Button from "../ui/Button";
import RpcScene from "../illustrations/RpcScene";

import { lessons, type LessonKind } from "./lessons";

export default function LessonSteps({ kind }: { kind: LessonKind }) {
  const [step, setStep] = useState(0);

  const steps = lessons[kind];
  const current = steps[step];

  return (
    <Panel>
      <div
        className="flex flex-wrap
                      items-center justify-between gap-3"
      >
        <h3 className="font-bold">The journey of a message</h3>

        <span className="font-mono text-xs text-muted">
          STEP {step + 1} / {steps.length}
        </span>
      </div>

      <div className="mt-4 flex gap-1">
        {steps.map((item, index) => (
          <button
            key={item.title}
            type="button"
            aria-label={`Step ${index + 1}: ${item.title}`}
            aria-current={index === step ? "step" : undefined}
            onClick={() => setStep(index)}
            className={`flex-1 rounded-full py-2
              ${index <= step ? "bg-sage-dark" : "bg-line"}`}
          />
        ))}
      </div>

      <div className="mt-5">
        <RpcScene
          requestLabel="Request direction"
          responseLabel="Response direction"
          outgoing={
            current.direction === "out"
              ? {
                  key: `lesson-${step}`,
                  label: "Request",
                }
              : undefined
          }
          incoming={
            current.direction === "in"
              ? {
                  key: `lesson-${step}`,
                  label: "Response",
                }
              : undefined
          }
        />
      </div>

      <h4 className="mt-5 font-display text-3xl">{current.title}</h4>

      <p
        className="mt-3 text-sm
                    leading-6 text-muted"
      >
        {current.description}
      </p>

      <pre
        className="mt-4 overflow-x-auto
                      rounded-lg border border-line
                      bg-paper p-4 font-mono text-xs"
      >
        <code>{current.code}</code>
      </pre>

      <div className="mt-5 flex justify-between gap-3">
        <Button
          variant="secondary"
          disabled={step === 0}
          onClick={() => setStep((i) => i - 1)}
        >
          Previous
        </Button>

        <Button onClick={() => setStep((i) => (i + 1) % steps.length)}>
          {step === steps.length - 1 ? "Restart" : "Next step"}
        </Button>
      </div>

      <p className="mt-3 text-xs text-muted">
        Guided illustration only. No live RPC is executed by these steps.
      </p>
    </Panel>
  );
}
