import { useState } from "react";

import { useI18n } from "./i18n/useI18n";
import Panel from "./components/ui/Panel";
import LabIntro from "./components/ui/LabIntro";

type GroupId = "tag" | "length" | "payload";

function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  let remaining = value;

  do {
    const low = remaining % 128;
    remaining = Math.floor(remaining / 128);
    bytes.push(low + (remaining > 0 ? 128 : 0));
  } while (remaining > 0);

  return bytes;
}

function hex(value: number) {
  return value.toString(16).padStart(2, "0").toUpperCase();
}

function bin(value: number) {
  return value.toString(2).padStart(8, "0");
}

const samplePresets = [
  { id: "r1", value: "R1", label: "R1" },
  { id: "robot01", value: "ROBOT-01", label: "ROBOT-01" },
  { id: "unicode", value: "Rô-bốt-1", label: "Rô-bốt-1" },
  { id: "empty", value: "", label: null },
] as const;

export default function ProtobufLab() {
  const { t, formatNumber } = useI18n();
  const [robotId, setRobotId] = useState("R1");
  const [selectedGroup, setSelectedGroup] = useState<GroupId>("tag");

  const utf8 = Array.from(new TextEncoder().encode(robotId));

  // RobotRequest has one implicit-presence proto3 string field, numbered 1.
  const tag = utf8.length > 0 ? encodeVarint((1 << 3) | 2) : [];
  const length = utf8.length > 0 ? encodeVarint(utf8.length) : [];
  const proto = [...tag, ...length, ...utf8];

  const json = JSON.stringify({ robotId });
  const jsonBytes = new TextEncoder().encode(json).length;

  const groups: {
    id: GroupId;
    name: string;
    bytes: number[];
    chipClass: string;
    ringClass: string;
    detail: string;
  }[] = [
    {
      id: "tag",
      name: t("protobuf.group.tag"),
      bytes: tag,
      chipClass: "bg-lavender text-on-lavender border-ack/50",
      ringClass: "border-ack bg-lavender-soft",
      detail:
        utf8.length === 0
          ? t("protobuf.detail.omitted")
          : t("protobuf.detail.tag"),
    },
    {
      id: "length",
      name: t("protobuf.group.length"),
      bytes: length,
      chipClass: "bg-apricot text-on-apricot border-request/50",
      ringClass: "border-request bg-apricot-soft",
      detail:
        utf8.length === 0
          ? t("protobuf.detail.omitted")
          : t("protobuf.detail.length", { count: formatNumber(utf8.length) }),
    },
    {
      id: "payload",
      name: t("protobuf.group.payload"),
      bytes: utf8,
      chipClass: "bg-sage text-on-sage border-response/50",
      ringClass: "border-response bg-sage-soft",
      detail:
        utf8.length === 0
          ? t("protobuf.detail.omitted")
          : t("protobuf.detail.payload"),
    },
  ];

  const activeGroup =
    groups.find((g) => g.id === selectedGroup) ?? groups[0];

  return (
    <div className="space-y-5">
      <Panel>
        <LabIntro
          chapter={t("nav.group.start")}
          title={t("protobuf.title")}
          description={t("protobuf.description")}
        />

        <div className="mt-6">
          <label
            htmlFor="robot-id"
            className="font-mono text-xs font-bold text-ink"
          >
            RobotRequest.robot_id
          </label>

          <input
            id="robot-id"
            value={robotId}
            maxLength={128}
            onChange={(e) => setRobotId(e.target.value)}
            className="mt-2 w-full rounded-lg border border-control-border bg-paper p-3 font-mono text-ink focus:border-ink"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">
              {t("protobuf.presetsLabel")}
            </span>
            {samplePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setRobotId(preset.value)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                  robotId === preset.value
                    ? "border-ink bg-sage font-bold text-on-sage"
                    : "border-line bg-paper text-muted hover:border-control-border hover:text-ink"
                }`}
              >
                {preset.label ?? t("protobuf.presetEmpty")}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-apricot p-4 text-on-apricot">
            <p className="text-xs font-semibold">{t("protobuf.jsonCard")}</p>
            <p className="mt-2 font-mono text-3xl font-bold tabular-nums">
              {t("protobuf.bytesUnit", { count: formatNumber(jsonBytes) })}
            </p>
          </div>

          <div className="rounded-lg border border-line bg-sage p-4 text-on-sage">
            <p className="text-xs font-semibold">{t("protobuf.protoCard")}</p>
            <p className="mt-2 font-mono text-3xl font-bold tabular-nums">
              {t("protobuf.bytesUnit", { count: formatNumber(proto.length) })}
            </p>
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">{t("protobuf.wireTitle")}</h3>
          <span className="text-xs text-muted">{t("protobuf.wireHint")}</span>
        </div>

        {/* Interactive field-group selector + explanation banner */}
        <div className="mt-4 flex flex-wrap gap-2">
          {groups.map((group) => {
            const active = group.id === selectedGroup;
            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedGroup(group.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? `${group.chipClass} shadow-xs`
                    : "border-line bg-paper text-muted hover:border-control-border hover:text-ink"
                }`}
              >
                {group.name} ({formatNumber(group.bytes.length)} B)
              </button>
            );
          })}
        </div>

        <p
          className={`mt-3 rounded-lg border p-3 text-xs leading-5 text-ink transition-colors duration-150 ${activeGroup.ringClass}`}
        >
          {activeGroup.detail}
        </p>

        {/* Byte groups */}
        <div className="mt-4 space-y-4">
          {groups.map((group) => {
            const isSelected = group.id === selectedGroup;
            return (
              <div
                key={group.id}
                onMouseEnter={() => setSelectedGroup(group.id)}
                className={`rounded-lg border p-3 transition-colors duration-150 ${
                  isSelected
                    ? group.ringClass
                    : "border-transparent bg-transparent"
                }`}
              >
                <p className="mb-2 text-xs font-bold text-ink">{group.name}</p>

                <div className="flex flex-wrap gap-1.5">
                  {group.bytes.map((byte, i) => (
                    <span
                      key={i}
                      title={t("protobuf.byteTooltip", {
                        dec: byte,
                        bin: bin(byte),
                      })}
                      className={`grid size-11 place-items-center rounded-md border font-mono text-sm font-bold transition-transform duration-150 ${
                        group.chipClass
                      } ${isSelected ? "motion-safe:-translate-y-0.5 shadow-xs" : ""}`}
                    >
                      {hex(byte)}
                    </span>
                  ))}

                  {group.bytes.length === 0 && (
                    <span className="text-sm text-muted">
                      {t("protobuf.omitted")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-xs leading-6 text-muted">
          {t("protobuf.localNotice")}
        </p>
      </Panel>

      <div className="grid gap-5 md:grid-cols-2">
        <Panel>
          <h3 className="font-bold">{t("protobuf.contractTitle")}</h3>

          <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-paper p-4 font-mono text-sm text-ink">
            <code>{`message RobotRequest {
  string robot_id = 1;
}`}</code>
          </pre>

          <p className="mt-4 text-sm leading-6 text-muted">
            {t("protobuf.contractNote")}
          </p>
        </Panel>

        <Panel>
          <h3 className="font-bold">{t("protobuf.jsonTitle")}</h3>

          <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-paper p-4 font-mono text-sm text-ink">
            <code>{json}</code>
          </pre>

          <p className="mt-4 text-sm leading-6 text-muted">
            {t("protobuf.jsonNote")}
          </p>
        </Panel>
      </div>
    </div>
  );
}
