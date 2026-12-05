export type LessonKind = "unary" | "server" | "client" | "bidi" | "transfer";

type LessonStep = {
  title: string;
  description: string;
  code: string;
  direction: "out" | "in" | "neutral";
};

export const lessons: Record<LessonKind, LessonStep[]> = {
  unary: [
    {
      title: "Create a request",
      description: "Client tạo RobotRequest từ contract đã định nghĩa.",
      code: 'new RobotRequest { RobotId = "R1" }',
      direction: "neutral",
    },
    {
      title: "Invoke the RPC",
      description: "Client thực hiện một Unary RPC.",
      code: "client.GetRobotSnapshotAsync(request)",
      direction: "out",
    },
    {
      title: "Receive the response",
      description: "Server xử lý request và trả về một RobotState.",
      code: "var state = await call.ResponseAsync;",
      direction: "in",
    },
  ],

  server: [
    {
      title: "Open a response stream",
      description: "Client gửi một RobotRequest để mở Server Streaming.",
      code: "client.WatchTelemetry(request)",
      direction: "out",
    },
    {
      title: "Send telemetry",
      description: "Server gửi nhiều snapshot trong cùng một lời gọi.",
      code: "await responseStream.WriteAsync(state);",
      direction: "in",
    },
    {
      title: "Read continuously",
      description: "Client đọc từng message mà không gọi lại RPC.",
      code: "await call.ResponseStream.MoveNext(ct)",
      direction: "in",
    },
    {
      title: "Stop watching",
      description: "Hủy stream theo dõi không làm Robot Engine dừng.",
      code: "call.Dispose();",
      direction: "neutral",
    },
  ],

  client: [
    {
      title: "Open an upload stream",
      description: "Client mở một Client Streaming RPC.",
      code: "client.UploadChunks()",
      direction: "neutral",
    },
    {
      title: "Write many chunks",
      description: "Mỗi chunk là một request message riêng.",
      code: "await call.RequestStream.WriteAsync(chunk);",
      direction: "out",
    },
    {
      title: "Complete the request stream",
      description: "Client thông báo không còn message cần gửi.",
      code: "await call.RequestStream.CompleteAsync();",
      direction: "out",
    },
    {
      title: "Receive one result",
      description: "Server trả một UploadResult khi hoàn thành thành công.",
      code: "var result = await call.ResponseAsync;",
      direction: "in",
    },
  ],

  bidi: [
    {
      title: "Open a duplex RPC",
      description:
        "Client và server có hai chiều stream trong cùng một lời gọi.",
      code: "client.ControlRobot()",
      direction: "neutral",
    },
    {
      title: "Receive independent telemetry",
      description:
        "Server có thể gửi telemetry ngay cả trước command đầu tiên.",
      code: "await call.ResponseStream.MoveNext(ct)",
      direction: "in",
    },
    {
      title: "Send a control command",
      description: "Client gửi Pause hoặc Resume trên request stream hiện có.",
      code: "await call.RequestStream.WriteAsync(command);",
      direction: "out",
    },
    {
      title: "Read the acknowledgement",
      description:
        "Server gửi ACK tương ứng với command ID, đồng thời vẫn gửi telemetry.",
      code: "RobotEvent.PayloadOneofCase.Ack",
      direction: "in",
    },
    {
      title: "Finish the session",
      description: "Hoàn tất chiều gửi và chờ chiều nhận kết thúc.",
      code: "await call.RequestStream.CompleteAsync();",
      direction: "neutral",
    },
  ],

  transfer: [
    {
      title: "Prepare the payload",
      description: "DemoHost tạo dữ liệu nguồn và tính SHA-256.",
      code: "SHA256.HashData(data)",
      direction: "neutral",
    },
    {
      title: "Respect message limits",
      description: "Một message vượt giới hạn nhận 4 MiB có thể bị từ chối.",
      code: "options.MaxReceiveMessageSize = 4 * 1024 * 1024;",
      direction: "out",
    },
    {
      title: "Process incrementally",
      description: "Server xử lý từng chunk thay vì gom toàn bộ payload.",
      code: "hash.AppendData(chunk.Data.Span);",
      direction: "neutral",
    },
    {
      title: "Verify the final result",
      description: "Đối chiếu số byte, số message và SHA-256 của server.",
      code: "result.Sha256 == expectedSha256",
      direction: "in",
    },
  ],
};
