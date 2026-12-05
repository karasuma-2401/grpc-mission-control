export type EncodedRobotRequest = {
  tag: number[];
  length: number[];
  utf8: number[];
  proto: number[];
  json: string;
  jsonBytes: number;
};

export function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  let remaining = value;

  do {
    const low = remaining % 128;
    remaining = Math.floor(remaining / 128);
    bytes.push(low + (remaining > 0 ? 128 : 0));
  } while (remaining > 0);

  return bytes;
}

/**
 * Encodes `RobotRequest { string robot_id = 1; }` using proto3 implicit presence rules.
 */
export function encodeRobotRequest(robotId: string): EncodedRobotRequest {
  const utf8 = Array.from(new TextEncoder().encode(robotId));
  const tag = utf8.length > 0 ? encodeVarint((1 << 3) | 2) : [];
  const length = utf8.length > 0 ? encodeVarint(utf8.length) : [];
  const proto = [...tag, ...length, ...utf8];

  const json = JSON.stringify({ robotId });
  const jsonBytes = new TextEncoder().encode(json).length;

  return { tag, length, utf8, proto, json, jsonBytes };
}

export function formatHexByte(value: number): string {
  return value.toString(16).padStart(2, "0").toUpperCase();
}

export function formatBinaryByte(value: number): string {
  return value.toString(2).padStart(8, "0");
}
