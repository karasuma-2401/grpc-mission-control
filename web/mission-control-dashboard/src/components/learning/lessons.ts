import type { LocalizedText } from "../../i18n/types";
import type { PacketTone } from "../illustrations/RpcScene";

export type LessonKind = "unary" | "server" | "client" | "bidi" | "transfer";

export type LessonCue =
  | {
      id: string;
      kind: "node-focus";
      target: "client" | "server" | "both";
      atMs: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: "message";
      lane: "request" | "response";
      tone: PacketTone;
      label: LocalizedText;
      atMs: number;
      durationMs: number;
      /** Optional max progress (0..1), e.g., 0.88 when hitting the 4 MiB barrier. */
      endProgress?: number;
      /** Keep packet visible at final position after duration ends. */
      persist?: boolean;
      offsetY?: number;
    }
  | {
      id: string;
      kind: "processing";
      atMs: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: "half-close";
      atMs: number;
    }
  | {
      id: string;
      kind: "limit-barrier";
      atMs: number;
    }
  | {
      id: string;
      kind: "reject";
      atMs: number;
      label: LocalizedText;
    };

export type LessonStep = {
  id: string;
  shortLabel: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  takeaway: LocalizedText;
  code: string;
  durationMs: number;
  requestLaneLabel?: LocalizedText;
  responseLaneLabel?: LocalizedText;
  cues: readonly LessonCue[];
};

export const lessons: Record<LessonKind, readonly LessonStep[]> = {
  unary: [
    {
      id: "unary-prepare",
      shortLabel: ["Tạo yêu cầu", "Create request"],
      title: ["Khởi tạo RobotRequest", "Prepare the RobotRequest"],
      description: [
        "Client tạo đối tượng RobotRequest theo hợp đồng Protobuf (robot.proto) với trường robot_id = \"R1\" trước khi gửi đi.",
        "The client builds a strongly typed RobotRequest from robot.proto with robot_id = \"R1\" before invoking the RPC.",
      ],
      takeaway: [
        "Ở bước chuẩn bị cục bộ, chưa có dữ liệu nào đi qua HTTP/2; kiểu dữ liệu được kiểm tra ngay khi biên dịch C#.",
        "Nothing has crossed HTTP/2 yet; the Protobuf schema validates fields at compile time.",
      ],
      code: 'var request = new RobotRequest { RobotId = "R1" };',
      durationMs: 1400,
      requestLaneLabel: ["RobotRequest × 1", "RobotRequest × 1"],
      responseLaneLabel: ["RobotState × 1", "RobotState × 1"],
      cues: [
        {
          id: "u1-client",
          kind: "node-focus",
          target: "client",
          atMs: 0,
          durationMs: 1400,
        },
        {
          id: "u1-prep",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["RobotRequest", "RobotRequest"],
          atMs: 350,
          durationMs: 700,
          endProgress: 0.14,
          persist: true,
        },
      ],
    },
    {
      id: "unary-send",
      shortLabel: ["Gửi RPC", "Invoke RPC"],
      title: ["Gửi một yêu cầu Unary", "Send one Unary request"],
      description: [
        "Client gọi GetRobotSnapshotAsync và tuần tự hóa RobotRequest sang byte nhị phân Protobuf gửi tới DemoService.",
        "The client invokes GetRobotSnapshotAsync, serializing RobotRequest to Protobuf bytes and sending it to DemoService.",
      ],
      takeaway: [
        "Trạng thái chờ trên UI chỉ cho biết yêu cầu đã được khởi tạo tại client, chưa chứng minh server đã xử lý xong.",
        "A pending UI state only indicates the call started locally—it does not prove server completion.",
      ],
      code: "using var call = client.GetRobotSnapshotAsync(request);",
      durationMs: 1700,
      requestLaneLabel: ["RobotRequest × 1", "RobotRequest × 1"],
      responseLaneLabel: ["RobotState × 1", "RobotState × 1"],
      cues: [
        {
          id: "u2-client",
          kind: "node-focus",
          target: "client",
          atMs: 0,
          durationMs: 650,
        },
        {
          id: "u2-req",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["RobotRequest", "RobotRequest"],
          atMs: 150,
          durationMs: 1050,
          endProgress: 0.94,
          persist: true,
        },
        {
          id: "u2-server",
          kind: "node-focus",
          target: "server",
          atMs: 1150,
          durationMs: 550,
        },
      ],
    },
    {
      id: "unary-respond",
      shortLabel: ["Nhận phản hồi", "Receive reply"],
      title: ["Server xử lý và trả RobotState", "Server processes & returns RobotState"],
      description: [
        "DemoService đọc trạng thái hiện tại từ RobotEngine và trả về đúng một thông điệp RobotState trên chiều phản hồi.",
        "DemoService reads the current snapshot from RobotEngine and returns exactly one RobotState message.",
      ],
      takeaway: [
        "Unary RPC chỉ có một phản hồi duy nhất; sau khi hoàn tất cuộc gọi, server không đẩy thêm cập nhật nào nữa.",
        "Unary RPC produces a single response; once completed, the server cannot push later state changes.",
      ],
      code: "RobotState state = await call.ResponseAsync;",
      durationMs: 2000,
      requestLaneLabel: ["RobotRequest × 1", "RobotRequest × 1"],
      responseLaneLabel: ["RobotState × 1", "RobotState × 1"],
      cues: [
        {
          id: "u3-proc",
          kind: "processing",
          atMs: 0,
          durationMs: 650,
        },
        {
          id: "u3-res",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["RobotState", "RobotState"],
          atMs: 650,
          durationMs: 1050,
          endProgress: 0.94,
          persist: true,
        },
        {
          id: "u3-client",
          kind: "node-focus",
          target: "client",
          atMs: 1650,
          durationMs: 350,
        },
      ],
    },
    {
      id: "unary-done",
      shortLabel: ["Hoàn tất", "Completed"],
      title: ["Cuộc gọi khép lại", "Call completes cleanly"],
      description: [
        "Client nhận trạng thái OK và đối tượng RobotState đã giải tuần tự hóa. Muốn xem vị trí mới, client phải gọi lại RPC.",
        "The client receives status OK with the deserialized RobotState. To observe future movement, it must issue another RPC.",
      ],
      takeaway: [
        "Đơn giản và dễ kiểm soát cho đọc/ghi một lần, nhưng không hiệu quả nếu cần theo dõi trạng thái liên tục.",
        "Simple and predictable for one-shot reads or mutations, but inefficient for continuous real-time updates.",
      ],
      code: "// Call finished (StatusCode.OK) — no further messages arrive",
      durationMs: 1200,
      requestLaneLabel: ["RobotRequest × 1 (xong)", "RobotRequest × 1 (done)"],
      responseLaneLabel: ["RobotState × 1 (xong)", "RobotState × 1 (done)"],
      cues: [
        {
          id: "u4-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "u4-both",
          kind: "node-focus",
          target: "both",
          atMs: 0,
          durationMs: 1200,
        },
      ],
    },
  ],

  server: [
    {
      id: "srv-open",
      shortLabel: ["Mở luồng", "Open stream"],
      title: ["Gửi một yêu cầu mở luồng", "Send one request to open stream"],
      description: [
        "Client gửi duy nhất một RobotRequest tới WatchTelemetry. Chỉ cần một yêu cầu này để thiết lập luồng phản hồi.",
        "The client sends a single RobotRequest to WatchTelemetry—one request is all it takes to open the response stream.",
      ],
      takeaway: [
        "Khác với polling HTTP, client không phải gửi lại yêu cầu trước mỗi lần nhận dữ liệu mới.",
        "Unlike HTTP polling, the client does not send a new request for each incoming update.",
      ],
      code: 'using var call = client.WatchTelemetry(new RobotRequest { RobotId = "R1" });',
      durationMs: 1600,
      requestLaneLabel: ["RobotRequest × 1", "RobotRequest × 1"],
      responseLaneLabel: ["stream RobotState", "stream RobotState"],
      cues: [
        {
          id: "s1-client",
          kind: "node-focus",
          target: "client",
          atMs: 0,
          durationMs: 550,
        },
        {
          id: "s1-req",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["Watch R1", "Watch R1"],
          atMs: 150,
          durationMs: 1000,
          endProgress: 0.94,
          persist: true,
        },
        {
          id: "s1-server",
          kind: "node-focus",
          target: "server",
          atMs: 1100,
          durationMs: 500,
        },
      ],
    },
    {
      id: "srv-push",
      shortLabel: ["Đẩy telemetry", "Push telemetry"],
      title: ["Server đẩy nhiều RobotState liên tiếp", "Server streams multiple RobotStates"],
      description: [
        "DemoService liên tục gọi WriteAsync(state) đẩy các bản ghi trạng thái mới (ví dụ minh họa #1, #2, #3) trên cùng chiều phản hồi.",
        "DemoService repeatedly calls WriteAsync(state), pushing multiple snapshots (illustrative #1, #2, #3) over the same response lane.",
      ],
      takeaway: [
        "Các số #1, #2, #3 ở đây chỉ mang tính minh họa cho luồng nhiều phản hồi trong cùng một cuộc gọi.",
        "Numbers #1, #2, #3 here are illustrative counters showing multiple responses on a single call.",
      ],
      code: "await responseStream.WriteAsync(state, cancellationToken);",
      durationMs: 2400,
      requestLaneLabel: ["Đã gửi 1 yêu cầu", "1 opening request sent"],
      responseLaneLabel: ["stream RobotState (#1, #2, #3)", "stream RobotState (#1, #2, #3)"],
      cues: [
        {
          id: "s2-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "s2-proc",
          kind: "processing",
          atMs: 0,
          durationMs: 1500,
        },
        {
          id: "s2-m1",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["State #1", "State #1"],
          atMs: 150,
          durationMs: 1050,
          endProgress: 0.88,
          persist: true,
          offsetY: -14,
        },
        {
          id: "s2-m2",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["State #2", "State #2"],
          atMs: 700,
          durationMs: 1050,
          endProgress: 0.56,
          persist: true,
          offsetY: 0,
        },
        {
          id: "s2-m3",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["State #3", "State #3"],
          atMs: 1250,
          durationMs: 1000,
          endProgress: 0.24,
          persist: true,
          offsetY: 14,
        },
      ],
    },
    {
      id: "srv-read",
      shortLabel: ["Đọc liên tục", "Read loop"],
      title: ["Client đọc tuần tự bằng MoveNext", "Client consumes with MoveNext"],
      description: [
        "Client lặp đọc từng thông điệp từ ResponseStream khi chúng tới mà không mở kết nối hay gọi lại RPC.",
        "The client iterates over ResponseStream as messages arrive, without opening new connections or repeating the RPC.",
      ],
      takeaway: [
        "Chiều yêu cầu đã khép lại sau lời mở đầu, trong khi chiều phản hồi vẫn giữ mở để nhận dữ liệu theo thời gian thực.",
        "The request direction is already closed while the response stream stays open for live updates.",
      ],
      code: "while (await call.ResponseStream.MoveNext(ct))\n{\n  var state = call.ResponseStream.Current;\n}",
      durationMs: 1900,
      requestLaneLabel: ["Không gửi thêm yêu cầu", "No extra requests sent"],
      responseLaneLabel: ["ResponseStream.MoveNext(ct)", "ResponseStream.MoveNext(ct)"],
      cues: [
        {
          id: "s3-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "s3-m4",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["State #4", "State #4"],
          atMs: 150,
          durationMs: 950,
          endProgress: 0.92,
          persist: true,
        },
        {
          id: "s3-client",
          kind: "node-focus",
          target: "client",
          atMs: 950,
          durationMs: 950,
        },
      ],
    },
    {
      id: "srv-stop",
      shortLabel: ["Ngừng theo dõi", "Stop watching"],
      title: ["Hủy theo dõi không dừng Robot Engine", "Stopping the stream leaves Robot Engine running"],
      description: [
        "Khi client hủy CancellationToken hoặc Dispose cuộc gọi, chỉ riêng luồng theo dõi này đóng lại. Robot trên server vẫn tiếp tục nhiệm vụ.",
        "Cancelling or disposing the call closes only this observation stream. The server-side Robot Engine keeps executing its mission.",
      ],
      takeaway: [
        "Tách biệt vòng đời của luồng quan sát (WatchTelemetry) với vòng đời nghiệp vụ của Robot Engine trên server.",
        "The telemetry subscription lifecycle is independent from the server's Robot Engine state.",
      ],
      code: "cts.Cancel();\ncall.Dispose(); // Robot Engine keeps moving on server",
      durationMs: 1400,
      requestLaneLabel: ["Stream đã hủy", "Stream cancelled"],
      responseLaneLabel: ["Đã ngừng nhận", "Stopped receiving"],
      cues: [
        {
          id: "s4-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "s4-server",
          kind: "node-focus",
          target: "server",
          atMs: 200,
          durationMs: 1200,
        },
      ],
    },
  ],

  client: [
    {
      id: "cli-open",
      shortLabel: ["Mở upload", "Open upload"],
      title: ["Mở cuộc gọi UploadChunks()", "Open a Client Streaming call"],
      description: [
        "Client khởi tạo một Client Streaming RPC duy nhất. Chiều yêu cầu được giữ mở để gửi liên tiếp nhiều mảnh dữ liệu.",
        "The client opens a single Client Streaming RPC, keeping the request stream open for multiple consecutive data chunks.",
      ],
      takeaway: [
        "Một cuộc gọi gRPC duy nhất sẽ mang toàn bộ chuỗi DataChunk và cuối cùng trả đúng một UploadResult.",
        "One gRPC call carries the entire sequence of DataChunk messages and returns a single UploadResult.",
      ],
      code: "using var call = client.UploadChunks(cancellationToken: ct);",
      durationMs: 1300,
      requestLaneLabel: ["stream DataChunk", "stream DataChunk"],
      responseLaneLabel: ["UploadResult × 1", "UploadResult × 1"],
      cues: [
        {
          id: "c1-both",
          kind: "node-focus",
          target: "both",
          atMs: 0,
          durationMs: 1300,
        },
      ],
    },
    {
      id: "cli-chunks",
      shortLabel: ["Ghi nhiều chunk", "Write chunks"],
      title: ["Ghi nhiều DataChunk liên tiếp", "Stream multiple DataChunk messages"],
      description: [
        "Client gửi từng mảnh 64 KiB qua RequestStream.WriteAsync(). Lưu ý không có thông điệp ACK ứng dụng riêng lẻ cho từng chunk.",
        "The client writes each 64 KiB chunk via RequestStream.WriteAsync(). Note there is no separate per-chunk application ACK.",
      ],
      takeaway: [
        "WriteAsync hoàn tất chỉ phản ánh ghi vào luồng phía client, không đồng nghĩa server đã xác nhận riêng từng chunk.",
        "WriteAsync completion reflects client-side stream writes, not individual server ACKs per chunk.",
      ],
      code: "foreach (var chunk in chunks)\n  await call.RequestStream.WriteAsync(chunk, ct);",
      durationMs: 2400,
      requestLaneLabel: ["DataChunk #1, #2, #3 (minh họa)", "DataChunk #1, #2, #3 (illustrative)"],
      responseLaneLabel: ["Chưa trả phản hồi", "No response yet"],
      cues: [
        {
          id: "c2-ch1",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["Chunk #1", "Chunk #1"],
          atMs: 100,
          durationMs: 1050,
          endProgress: 0.88,
          persist: true,
          offsetY: -14,
        },
        {
          id: "c2-ch2",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["Chunk #2", "Chunk #2"],
          atMs: 650,
          durationMs: 1050,
          endProgress: 0.56,
          persist: true,
          offsetY: 0,
        },
        {
          id: "c2-ch3",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["Chunk #3", "Chunk #3"],
          atMs: 1200,
          durationMs: 1000,
          endProgress: 0.24,
          persist: true,
          offsetY: 14,
        },
        {
          id: "c2-proc",
          kind: "processing",
          atMs: 900,
          durationMs: 1400,
        },
      ],
    },
    {
      id: "cli-complete",
      shortLabel: ["Half-close", "CompleteAsync"],
      title: ["Đóng chiều gửi bằng CompleteAsync()", "Half-close with CompleteAsync()"],
      description: [
        "Sau chunk cuối cùng, client gọi CompleteAsync(). Đây là tín hiệu trạng thái đóng chiều gửi (half-close), không phải thêm một bản tin dữ liệu.",
        "After the last chunk, the client calls CompleteAsync(). This half-closes the request stream rather than sending another data message.",
      ],
      takeaway: [
        "Server dựa vào tín hiệu kết thúc luồng yêu cầu để chốt quá trình băm SHA-256 và chuẩn bị kết quả trả về.",
        "The server detects end-of-stream to finalize the incremental SHA-256 hash and prepare the response.",
      ],
      code: "await call.RequestStream.CompleteAsync();",
      durationMs: 1600,
      requestLaneLabel: ["Half-close (CompleteAsync)", "Half-close (CompleteAsync)"],
      responseLaneLabel: ["Đang chờ UploadResult", "Awaiting UploadResult"],
      cues: [
        {
          id: "c3-half",
          kind: "half-close",
          atMs: 350,
        },
        {
          id: "c3-proc",
          kind: "processing",
          atMs: 500,
          durationMs: 1100,
        },
      ],
    },
    {
      id: "cli-result",
      shortLabel: ["1 kết quả", "Final result"],
      title: ["Nhận một UploadResult duy nhất", "Receive one final UploadResult"],
      description: [
        "Server trả đúng một thông điệp UploadResult chứa tổng byte, số chunk đã nhận và mã băm SHA-256 để client đối chiếu.",
        "The server returns a single UploadResult containing total bytes, message count, and SHA-256 digest for client verification.",
      ],
      takeaway: [
        "Dữ liệu chỉ được đánh dấu Đã xác minh (Verified) sau khi kết quả cuối cùng từ server khớp hoàn toàn với dữ liệu nguồn.",
        "Transfer integrity is only marked Verified after the final UploadResult matches source size, count, and SHA-256.",
      ],
      code: "UploadResult result = await call.ResponseAsync;",
      durationMs: 1800,
      requestLaneLabel: ["Chiều gửi đã đóng", "Request stream closed"],
      responseLaneLabel: ["UploadResult × 1", "UploadResult × 1"],
      cues: [
        {
          id: "c4-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "c4-res",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["UploadResult", "UploadResult"],
          atMs: 250,
          durationMs: 1100,
          endProgress: 0.92,
          persist: true,
        },
        {
          id: "c4-client",
          kind: "node-focus",
          target: "client",
          atMs: 1300,
          durationMs: 500,
        },
      ],
    },
  ],

  bidi: [
    {
      id: "bidi-open",
      shortLabel: ["Mở song công", "Open duplex"],
      title: ["Mở phiên ControlRobot() hai chiều", "Open a duplex ControlRobot() call"],
      description: [
        "Một lời gọi ControlRobot() tạo đồng thời hai luồng độc lập: client gửi ControlCommand và server gửi RobotEvent.",
        "One ControlRobot() call opens two independent streams: client writes ControlCommand while server streams RobotEvent.",
      ],
      takeaway: [
        "Hai chiều hoạt động song song, không bị khóa cứng theo nhịp gửi-một-chờ-một như Unary.",
        "Both directions run concurrently—neither side is forced into strict request-then-response lockstep.",
      ],
      code: "using var call = client.ControlRobot(cancellationToken: ct);",
      durationMs: 1400,
      requestLaneLabel: ["stream ControlCommand", "stream ControlCommand"],
      responseLaneLabel: ["stream RobotEvent", "stream RobotEvent"],
      cues: [
        {
          id: "b1-both",
          kind: "node-focus",
          target: "both",
          atMs: 0,
          durationMs: 1400,
        },
      ],
    },
    {
      id: "bidi-telemetry",
      shortLabel: ["Telemetry trước", "Telemetry first"],
      title: ["Nhận telemetry trước cả lệnh đầu tiên", "Receive telemetry before any command"],
      description: [
        "Ngay khi phiên mở, DemoService đã có thể gửi các bản tin RobotEvent (payload = Telemetry) mà không cần đợi client gửi lệnh.",
        "As soon as the session opens, DemoService can stream RobotEvent (Telemetry) frames even before the client sends a command.",
      ],
      takeaway: [
        "Chiều phản hồi hoàn toàn độc lập với chiều yêu cầu trong Bidirectional Streaming.",
        "The response lane operates independently from the request lane in Bidirectional Streaming.",
      ],
      code: "if (ev.PayloadCase == RobotEvent.PayloadOneofCase.Telemetry)\n  UpdateRobot(ev.Telemetry);",
      durationMs: 2000,
      requestLaneLabel: ["Chưa gửi lệnh nào", "No commands sent yet"],
      responseLaneLabel: ["RobotEvent (Telemetry)", "RobotEvent (Telemetry)"],
      cues: [
        {
          id: "b2-t1",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["Telemetry #1", "Telemetry #1"],
          atMs: 150,
          durationMs: 1000,
          endProgress: 0.85,
          persist: true,
          offsetY: -10,
        },
        {
          id: "b2-t2",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["Telemetry #2", "Telemetry #2"],
          atMs: 750,
          durationMs: 1000,
          endProgress: 0.42,
          persist: true,
          offsetY: 10,
        },
      ],
    },
    {
      id: "bidi-command",
      shortLabel: ["Gửi lệnh", "Send command"],
      title: ["Gửi lệnh Pause kèm CommandId", "Send Pause command with CommandId"],
      description: [
        "Trong lúc telemetry vẫn chạy, client ghi một ControlCommand (ví dụ Pause kèm command_id duy nhất) vào RequestStream hiện có.",
        "While telemetry flows, the client writes a ControlCommand (e.g., Pause with a unique command_id) on the existing RequestStream.",
      ],
      takeaway: [
        "Tạm dừng robot (ControlAction.Pause) là lệnh điều khiển thật gửi tới RobotEngine, khác hoàn toàn với nút tạm dừng minh họa.",
        "ControlAction.Pause is a real command sent to RobotEngine—distinct from pausing visual playback.",
      ],
      code: "await call.RequestStream.WriteAsync(new ControlCommand {\n  CommandId = id, RobotId = \"R1\", Action = ControlAction.Pause\n});",
      durationMs: 2000,
      requestLaneLabel: ["ControlCommand (Pause)", "ControlCommand (Pause)"],
      responseLaneLabel: ["Telemetry vẫn tiếp tục", "Telemetry continues"],
      cues: [
        {
          id: "b3-cmd",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["Pause · #cmd", "Pause · #cmd"],
          atMs: 150,
          durationMs: 1050,
          endProgress: 0.92,
          persist: true,
        },
        {
          id: "b3-tel",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["Telemetry", "Telemetry"],
          atMs: 400,
          durationMs: 1100,
          endProgress: 0.72,
          persist: true,
        },
      ],
    },
    {
      id: "bidi-ack",
      shortLabel: ["ACK & Telemetry", "ACK + Telemetry"],
      title: ["Khớp CommandAck theo ID và vẫn nhận telemetry", "Match CommandAck by ID while telemetry continues"],
      description: [
        "Server trả về RobotEvent (Ack) gắn đúng command_id để xác nhận lệnh được chấp nhận hay từ chối, đồng thời vẫn tiếp tục phát telemetry.",
        "The server replies with a RobotEvent (Ack) correlated by command_id (accepted or rejected), while telemetry continues to stream.",
      ],
      takeaway: [
        "Trường oneof payload trong RobotEvent cho phép ghép cả Telemetry và CommandAck trên cùng response stream.",
        "RobotEvent's oneof payload multiplexes both Telemetry and CommandAck cleanly on the same response stream.",
      ],
      code: "if (ev.PayloadCase == RobotEvent.PayloadOneofCase.Ack)\n  HandleAck(ev.Ack.CommandId, ev.Ack.Accepted);",
      durationMs: 2200,
      requestLaneLabel: ["Chiều gửi vẫn sẵn sàng", "Request stream open"],
      responseLaneLabel: ["ACK (tím) + Telemetry (xanh)", "ACK (lavender) + Telemetry (sage)"],
      cues: [
        {
          id: "b4-proc",
          kind: "processing",
          atMs: 0,
          durationMs: 550,
        },
        {
          id: "b4-ack",
          kind: "message",
          lane: "response",
          tone: "ack",
          label: ["ACK Pause", "ACK Pause"],
          atMs: 450,
          durationMs: 1050,
          endProgress: 0.86,
          persist: true,
          offsetY: -12,
        },
        {
          id: "b4-tel",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["Telemetry", "Telemetry"],
          atMs: 950,
          durationMs: 1050,
          endProgress: 0.45,
          persist: true,
          offsetY: 12,
        },
      ],
    },
    {
      id: "bidi-finish",
      shortLabel: ["Kết thúc phiên", "End session"],
      title: ["Đóng êm (End Session) vs Hủy (Cancel)", "Graceful half-close vs Cancel"],
      description: [
        "End Session gọi RequestStream.CompleteAsync() để đóng chiều gửi và chờ server hoàn tất chiều nhận. Cancel hủy toàn bộ phiên ngay lập tức.",
        "End Session calls RequestStream.CompleteAsync() to half-close and drain server responses, whereas Cancel aborts the call immediately.",
      ],
      takeaway: [
        "Luôn phân biệt hoàn tất êm (half-close) và hủy ngang (cancellation) khi quản lý vòng đời stream song công.",
        "Always distinguish graceful half-close completion from abrupt cancellation in duplex streams.",
      ],
      code: "await call.RequestStream.CompleteAsync();\n// Drain remaining ResponseStream events until MoveNext() == false",
      durationMs: 1500,
      requestLaneLabel: ["CompleteAsync() (half-close)", "CompleteAsync() (half-close)"],
      responseLaneLabel: ["Đóng sau khi đọc hết", "Closes after draining"],
      cues: [
        {
          id: "b5-half",
          kind: "half-close",
          atMs: 200,
        },
        {
          id: "b5-both",
          kind: "node-focus",
          target: "both",
          atMs: 450,
          durationMs: 1050,
        },
      ],
    },
  ],

  transfer: [
    {
      id: "tr-prepare",
      shortLabel: ["Tính SHA-256", "Hash payload"],
      title: ["Chuẩn bị dữ liệu 8 MiB & tính SHA-256", "Prepare 8 MiB payload & compute SHA-256"],
      description: [
        "DemoHost tạo cùng một nguồn dữ liệu 8 MiB xác định trước và tính mã băm SHA-256 gốc để đối chiếu độ toàn vẹn sau khi tải lên.",
        "DemoHost prepares a deterministic 8 MiB payload and computes its baseline SHA-256 digest for end-to-end verification.",
      ],
      takeaway: [
        "Cả thí nghiệm B (Unary vượt ngưỡng) và C (Chunked Streaming) đều dùng chung dữ liệu nguồn với SHA-256 giống hệt nhau.",
        "Both Scenario B (Oversized Unary) and Scenario C (Chunked Streaming) send identical bytes with matching source SHA-256.",
      ],
      code: "string expectedSha256 = Convert.ToHexString(SHA256.HashData(payload));",
      durationMs: 1400,
      requestLaneLabel: ["Payload nguồn: 8 MiB", "Source payload: 8 MiB"],
      responseLaneLabel: ["Giới hạn nhận: 4 MiB / message", "Receive limit: 4 MiB / message"],
      cues: [
        {
          id: "t1-client",
          kind: "node-focus",
          target: "client",
          atMs: 0,
          durationMs: 1400,
        },
        {
          id: "t1-barrier",
          kind: "limit-barrier",
          atMs: 250,
        },
      ],
    },
    {
      id: "tr-reject",
      shortLabel: ["Vượt 4 MiB", "4 MiB limit"],
      title: ["Một thông điệp 8 MiB bị từ chối (ResourceExhausted)", "Single 8 MiB message rejected (ResourceExhausted)"],
      description: [
        "Server cấu hình giới hạn nhận 4 MiB trên mỗi thông điệp Protobuf. Gửi gói 8 MiB (kèm overhead Protobuf) chạm rào chắn và bị trả về ResourceExhausted.",
        "The server enforces a 4 MiB per-message Protobuf receive limit. An 8 MiB message hits that barrier and fails with ResourceExhausted.",
      ],
      takeaway: [
        "Giới hạn 4 MiB áp dụng cho từng thông điệp riêng lẻ, không phải tổng dung lượng luồng — kể cả một chunk streaming 8 MiB (kịch bản D) vẫn bị từ chối.",
        "The 4 MiB limit is per message, not per stream—even an oversized 8 MiB streaming chunk (Scenario D) is rejected.",
      ],
      code: "options.MaxReceiveMessageSize = 4 * 1024 * 1024; // Per gRPC message",
      durationMs: 2200,
      requestLaneLabel: ["UploadUnaryRequest (8 MiB + overhead)", "UploadUnaryRequest (8 MiB + overhead)"],
      responseLaneLabel: ["StatusCode.ResourceExhausted", "StatusCode.ResourceExhausted"],
      cues: [
        {
          id: "t2-barrier",
          kind: "limit-barrier",
          atMs: 0,
        },
        {
          id: "t2-big",
          kind: "message",
          lane: "request",
          tone: "error",
          label: ["8 MiB (> 4 MiB)", "8 MiB (> 4 MiB)"],
          atMs: 150,
          durationMs: 1050,
          endProgress: 0.86,
          persist: true,
        },
        {
          id: "t2-reject",
          kind: "reject",
          atMs: 1180,
          label: [
            "ResourceExhausted — Vượt giới hạn 4 MiB trên mỗi thông điệp",
            "ResourceExhausted — Exceeded 4 MiB per-message limit",
          ],
        },
        {
          id: "t2-err-back",
          kind: "message",
          lane: "response",
          tone: "error",
          label: ["ResourceExhausted", "ResourceExhausted"],
          atMs: 1220,
          durationMs: 900,
          endProgress: 0.9,
          persist: true,
        },
      ],
    },
    {
      id: "tr-chunked",
      shortLabel: ["128 × 64 KiB", "128 × 64 KiB"],
      title: ["Chia nhỏ thành 128 chunk × 64 KiB qua Client Streaming", "Split into 128 × 64 KiB chunks via Client Streaming"],
      description: [
        "Thay vì dồn 8 MiB vào một gói, client cắt thành 128 DataChunk (mỗi gói 64 KiB, nhỏ hơn nhiều so với ngưỡng 4 MiB) và xử lý dần trên server.",
        "Instead of one 8 MiB message, the client streams 128 DataChunks (64 KiB each, well under 4 MiB) processed incrementally by the server.",
      ],
      takeaway: [
        "Server dùng IncrementalHash.AppendData() cho từng chunk ngay khi đọc, không cần gom toàn bộ 8 MiB vào một thông điệp khổng lồ.",
        "The server calls IncrementalHash.AppendData() per chunk as it arrives rather than buffering one giant message.",
      ],
      code: "await foreach (var chunk in requestStream.ReadAllAsync(ct))\n  hash.AppendData(chunk.Data.Span);",
      durationMs: 2400,
      requestLaneLabel: ["128 × DataChunk (64 KiB mỗi gói)", "128 × DataChunk (64 KiB each)"],
      responseLaneLabel: ["Xử lý tăng dần trên server", "Incremental server hashing"],
      cues: [
        {
          id: "t3-barrier",
          kind: "limit-barrier",
          atMs: 0,
        },
        {
          id: "t3-c1",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["64 KiB #1", "64 KiB #1"],
          atMs: 100,
          durationMs: 1050,
          endProgress: 0.94,
          persist: true,
          offsetY: -14,
        },
        {
          id: "t3-c2",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["64 KiB #2", "64 KiB #2"],
          atMs: 650,
          durationMs: 1050,
          endProgress: 0.6,
          persist: true,
          offsetY: 0,
        },
        {
          id: "t3-c3",
          kind: "message",
          lane: "request",
          tone: "request",
          label: ["64 KiB #128", "64 KiB #128"],
          atMs: 1200,
          durationMs: 1000,
          endProgress: 0.28,
          persist: true,
          offsetY: 14,
        },
        {
          id: "t3-proc",
          kind: "processing",
          atMs: 850,
          durationMs: 1500,
        },
      ],
    },
    {
      id: "tr-verify",
      shortLabel: ["Xác minh SHA-256", "Verify SHA-256"],
      title: ["Đối chiếu kết quả cuối cùng & xác minh SHA-256", "Verify final UploadResult & SHA-256"],
      description: [
        "Sau CompleteAsync(), server trả về UploadResult với tổng 8 MiB, 128 thông điệp và mã băm SHA-256. Client đối chiếu khớp 100%.",
        "After CompleteAsync(), the server returns UploadResult with 8 MiB total, 128 messages, and the SHA-256 hash—verified end-to-end by the client.",
      ],
      takeaway: [
        "Cùng 8 MiB dữ liệu: Unary 1 gói bị từ chối, còn Client Streaming 128 × 64 KiB thành công và đảm bảo toàn vẹn.",
        "Same 8 MiB payload: single oversized Unary fails, while 128 × 64 KiB Client Streaming succeeds with verified integrity.",
      ],
      code: "bool verified = result.BytesReceived == dataBytes\n  && result.MessagesReceived == 128\n  && result.Sha256 == expectedSha256;",
      durationMs: 1900,
      requestLaneLabel: ["CompleteAsync() · 128/128", "CompleteAsync() · 128/128"],
      responseLaneLabel: ["UploadResult · SHA-256 khớp", "UploadResult · SHA-256 verified"],
      cues: [
        {
          id: "t4-half",
          kind: "half-close",
          atMs: 0,
        },
        {
          id: "t4-res",
          kind: "message",
          lane: "response",
          tone: "response",
          label: ["SHA-256 OK", "SHA-256 OK"],
          atMs: 250,
          durationMs: 1150,
          endProgress: 0.92,
          persist: true,
        },
        {
          id: "t4-client",
          kind: "node-focus",
          target: "client",
          atMs: 1350,
          durationMs: 550,
        },
      ],
    },
  ],
};
