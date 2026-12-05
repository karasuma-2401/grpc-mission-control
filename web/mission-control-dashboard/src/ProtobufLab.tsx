import { useState } from "react";

import Panel from "./components/ui/Panel";
import LabIntro from "./components/ui/LabIntro";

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

export default function ProtobufLab() {
  const [robotId, setRobotId] = useState("R1");

  const utf8 = Array.from(new TextEncoder().encode(robotId));

  // RobotRequest has one implicit-presence
  // proto3 string field, numbered 1.
  const tag = utf8.length > 0 ? encodeVarint((1 << 3) | 2) : [];

  const length = utf8.length > 0 ? encodeVarint(utf8.length) : [];

  const proto = [...tag, ...length, ...utf8];

  const json = JSON.stringify({
    robotId,
  });

  const jsonBytes = new TextEncoder().encode(json).length;

  const groups = [
    {
      name: "Field tag",
      bytes: tag,
      color: "bg-lavender",
    },
    {
      name: "Length prefix",
      bytes: length,
      color: "bg-apricot",
    },
    {
      name: "UTF-8 payload",
      bytes: utf8,
      color: "bg-sage",
    },
  ];

  return (
    <div className="space-y-5">
      <Panel>
        <LabIntro
          chapter="01 / GET STARTED"
          title="Inside a Protobuf message"
          description="Khám phá cách field number, wire type
                       và giá trị được mã hóa thành byte."
        />

        <div className="mt-6">
          <label htmlFor="robot-id" className="font-mono text-xs font-bold">
            RobotRequest.robot_id
          </label>

          <input
            id="robot-id"
            value={robotId}
            maxLength={128}
            onChange={(e) => setRobotId(e.target.value)}
            className="mt-2 w-full rounded-lg
                       border border-ink bg-paper
                       p-3 font-mono"
          />
        </div>

        <div
          className="mt-5 grid gap-3
                        sm:grid-cols-2"
        >
          <div
            className="rounded-lg border
                          border-line bg-apricot p-4"
          >
            <p className="text-xs">JSON example</p>
            <p className="mt-2 font-mono text-3xl">{jsonBytes} B</p>
          </div>

          <div
            className="rounded-lg border
                          border-line bg-sage p-4"
          >
            <p className="text-xs">Protobuf message</p>
            <p className="mt-2 font-mono text-3xl">{proto.length} B</p>
          </div>
        </div>
      </Panel>

      <Panel>
        <h3 className="font-bold">Inspect the wire format</h3>

        {groups.map((group) => (
          <div key={group.name} className="mt-5">
            <p className="mb-2 text-xs font-bold">{group.name}</p>

            <div className="flex flex-wrap gap-1">
              {group.bytes.map((byte, i) => (
                <span
                  key={i}
                  title={`Decimal: ${byte}`}
                  className={`grid size-11
                    place-items-center rounded-md
                    border border-line font-mono
                    font-bold ${group.color}`}
                >
                  {hex(byte)}
                </span>
              ))}

              {group.bytes.length === 0 && (
                <span className="text-sm text-muted">Field omitted</span>
              )}
            </div>
          </div>
        ))}

        <p
          className="mt-5 text-xs
                      leading-6 text-muted"
        >
          Local educational encoder for this specific RobotRequest schema. These
          bytes are not captured from a network connection.
        </p>
      </Panel>

      <div className="grid gap-5 md:grid-cols-2">
        <Panel>
          <h3 className="font-bold">Protobuf contract</h3>

          <pre
            className="mt-4 overflow-x-auto
                          rounded-lg bg-paper
                          p-4 font-mono text-sm"
          >
            <code>{`message RobotRequest {
  string robot_id = 1;
}`}</code>
          </pre>

          <p
            className="mt-4 text-sm
                        leading-6 text-muted"
          >
            Field number 1, wire type 2. Chuỗi sử dụng UTF-8 và có length prefix
            được mã hóa bằng varint.
          </p>
        </Panel>

        <Panel>
          <h3 className="font-bold">Equivalent JSON example</h3>

          <pre
            className="mt-4 overflow-x-auto
                          rounded-lg bg-paper
                          p-4 font-mono text-sm"
          >
            <code>{json}</code>
          </pre>

          <p
            className="mt-4 text-sm
                        leading-6 text-muted"
          >
            JSON lưu tên trường dưới dạng text. Đây là biểu diễn JSON minh họa,
            không phải toàn bộ HTTP response.
          </p>
        </Panel>
      </div>
    </div>
  );
}
