# Kiến trúc hệ thống & Hướng dẫn đọc Source Code — gRPC Mission Control

Tài liệu này mô tả chính xác kiến trúc triển khai hiện tại trong repository và cung cấp lộ trình đọc mã nguồn để mọi thành viên trong nhóm có thể tự giải thích cơ chế kỹ thuật khi trình bày seminar SE310.R11.

---

## 1. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart LR
    Browser["React Dashboard\nVite :5173\n(VI/EN · Paper Light/Dark)"]
    Host["MissionControl.DemoHost\nASP.NET Core :5100\n(Minimal API + SignalR Hubs)"]
    Service["MissionControl.DemoService\nASP.NET Core :7101\n(Kestrel HTTP/2 + TLS)"]
    Engine["RobotEngine + RobotWorker\nTransferGrpcService\nBenchmarkDataset"]
    Cli["MissionControl.BenchmarkCli\n(.NET Console)"]
    Runner["MissionControl.BenchmarkRunner\n(Shared BenchmarkEngine)"]

    Browser -- "HTTP/JSON (/api/*)\nSignalR WS (/hubs/*)" --> Host
    Host -- "Native gRPC over HTTP/2 + TLS\n(Reused GrpcChannel)" --> Service
    Service --> Engine

    Host --> Runner
    Cli --> Runner
    Runner -- "REST/JSON (HTTP/2 exact + TLS)\n/api/benchmark/robots" --> Service
    Runner -- "gRPC/Protobuf (HTTP/2 + TLS)\nBenchmarkService.GetRobotBatch" --> Service
```

### Nguyên tắc ranh giới quan trọng

1. **Browser không gọi native gRPC trực tiếp:** Trình duyệt không cho phép JavaScript kiểm soát trực tiếp HTTP/2 framing/trailers của native gRPC. Do đó, React giao tiếp với `DemoHost` qua HTTP/JSON và SignalR, còn toàn bộ native gRPC (.NET client ↔ .NET server) diễn ra giữa `DemoHost` và `DemoService`.
2. **Không đo đường React → DemoHost làm REST đối chứng:** Cả `PerformanceLab` (qua `DemoHost`) lẫn `BenchmarkCli` đều gọi cùng một thư viện `MissionControl.BenchmarkRunner.BenchmarkEngine`, gửi request trực tiếp tới `MissionControl.DemoService` trên cùng endpoint `https://localhost:7101` (HTTP/2 + TLS).
3. **Phân tách tuyệt đối giữa Live RPC và Guided Learning / Recorded Mode:**
   - **Live Labs** (`Unary`, `ServerStreaming`, `Bidirectional`, `DataTransfer`, `Performance Live`) luôn phản ánh dữ liệu, bộ đếm và lỗi thật từ server.
   - **Guided Learning** (`LessonSteps`) và **Protobuf Inspector** chạy hoàn toàn cục bộ trên trình duyệt, không phát RPC mạng.
   - **Recorded Benchmark Mode** đọc báo cáo JSON đã thu từ chiến dịch Release hoặc do người dùng nhập, gắn băng rôn `ĐÃ GHI — Không phải phép đo hiện tại` rõ ràng.

---

## 2. Bản đồ Hợp đồng Protobuf & Endpoints thực tế

| Contract / Service | RPC / Endpoint | Loại | Đường dẫn Gateway / Direct |
|---|---|---|---|
| `Protos/robot.proto` (`RobotService`) | `GetRobotSnapshot(RobotRequest) -> RobotState` | Unary | `GET /api/robots/{robotId}` (DemoHost, deadline 5s) |
| `Protos/robot.proto` (`RobotService`) | `StartMission(RobotRequest) -> RobotState` | Unary | `POST /api/robots/{robotId}/mission/start` (DemoHost) |
| `Protos/robot.proto` (`RobotService`) | `ResetMission(RobotRequest) -> RobotState` | Unary | `POST /api/robots/{robotId}/mission/reset` (DemoHost) |
| `Protos/robot.proto` (`RobotService`) | `WatchTelemetry(RobotRequest) -> stream RobotState` | Server Streaming | SignalR `/hubs/telemetry` → `WatchTelemetry` |
| `Protos/robot.proto` (`RobotService`) | `ControlRobot(stream ControlCommand) -> stream RobotEvent` | Bidirectional Streaming | SignalR `/hubs/control` → `ControlRobot` |
| `Protos/transfer.proto` (`TransferService`) | `UploadUnary(UploadUnaryRequest) -> UploadResult` | Unary | SignalR `/hubs/transfer` → `RunExperiment("small-unary" \| "oversized-unary")` |
| `Protos/transfer.proto` (`TransferService`) | `UploadChunks(stream DataChunk) -> UploadResult` | Client Streaming | SignalR `/hubs/transfer` → `RunExperiment("chunked" \| "oversized-stream")` |
| `Protos/benchmark.proto` (`BenchmarkService`) | `GetRobotBatch(BenchmarkRequest) -> BenchmarkReply` | Unary (gRPC) | Direct `BenchmarkEngine` → `DemoService` (`https://localhost:7101`) |
| REST đối chứng | `GET /api/benchmark/robots?count=100\|1000\|10000` | HTTP/2 JSON | Direct `BenchmarkEngine` → `DemoService` (`https://localhost:7101`) |
| Benchmark Gateway | `POST /api/benchmark/run?count=100\|1000\|10000` | HTTP Gateway | `DemoHost` → `BenchmarkEngine.RunAsync` (409 nếu đang bận) |
| Health probes | `GET /health/live`, `GET /health/ready` | Diagnostic | `DemoService` (`/health/live`), `DemoHost` (`/health/live`, `/health/ready` gọi Unary 2s) |

---

## 3. Lộ trình đọc mã nguồn theo luồng chạy (Code Walkthrough)

### Bước 1 — Hợp đồng Protobuf & Codegen (`src/MissionControl.Contracts/`)
- `Protos/robot.proto`, `Protos/transfer.proto`, `Protos/benchmark.proto` định nghĩa message, enum và service bằng `proto3`.
- `MissionControl.Contracts.csproj` cấu hình `Grpc.Tools` với `GrpcServices="Both"`, tự sinh lớp server base (`RobotServiceBase`, `TransferServiceBase`, `BenchmarkServiceBase`) và client stub (`RobotServiceClient`, `TransferServiceClient`, `BenchmarkServiceClient`) ngay lúc biên dịch.
- `TransferLabLimits.cs` khóa hằng số thí nghiệm: `ServerReceiveLimit = 4 MiB`, `ClientSendLimit = 16 MiB`, `SmallPayload = 1 MiB`, `LargePayload = 8 MiB`, `ChunkSize = 64 KiB`, `MaxTotalUpload = 8 MiB`.
- `BenchmarkData.cs` định nghĩa tập dữ liệu tất định `robot-batch-v1` (100 / 1.000 / 10.000 bản ghi) và hàm `ToProtobuf` đảm bảo JSON và Protobuf chứa cùng dữ liệu logic theo đúng thứ tự.

### Bước 2 — Mô phỏng Robot phía Server (`src/MissionControl.DemoService/Simulation/`)
- `RobotEngine.cs`: nguồn sự thật duy nhất (authoritative singleton) bảo vệ bằng `lock (_gate)`.
  - Tuyến đường cố định 4 điểm: `(20,30) -> (80,30) -> (80,48) -> (20,48)`, tốc độ khi di chuyển `6.0`, tổng quãng đường `138` (pin giảm từ `100%` còn `87%`).
  - `GetSnapshot()` luôn tạo bản sao `RobotState` mới kèm `Timestamp.FromDateTime(DateTime.UtcNow)` — tránh rò rỉ tham chiếu nội bộ.
  - `ApplyControl(ControlCommand)` xử lý nghiệp vụ bằng `CommandAck` (`Accepted = true/false`, giữ nguyên `CommandId` và `Action`); lỗi nghiệp vụ như *Pause khi Idle* trả ACK bị từ chối thay vì làm vỡ stream bằng `RpcException`.
- `RobotWorker.cs`: `BackgroundService` dùng `PeriodicTimer(100ms)` gọi `_engine.Advance(0.1)` liên tục — do đó robot vẫn tiếp tục chạy ngay cả khi không còn client nào mở stream theo dõi.

### Bước 3 — Dịch vụ gRPC trên Kestrel HTTP/2 + TLS (`src/MissionControl.DemoService/`)
- `Program.cs`: mặc định Kestrel lắng nghe `localhost:7101` (hoặc `Server:Port` khi test) với `HttpProtocols.Http2` + `UseHttps()`. Khi có `Kestrel:Endpoints`, sử dụng endpoint cấu hình để container nhận HTTP/2 cleartext từ ACA ingress đã terminate TLS. Cấu hình riêng `AddServiceOptions<TransferGrpcService>(o => o.MaxReceiveMessageSize = 4 MiB)`.
- `Services/RobotGrpcService.cs`:
  - `WatchTelemetry`: dùng `PeriodicTimer(250ms)` gửi snapshot ngay lập tức rồi lặp tới khi `context.CancellationToken` bị hủy.
  - `ControlRobot`: tuân thủ kỷ luật **một reader (`requestStream.MoveNext`), một writer (`responseStream.WriteAsync`)** tuần tự trong vòng lặp `Task.WhenAny(readTask, tickTask)`. Gửi telemetry ban đầu trước cả lệnh đầu tiên; khi client gọi half-close (`MoveNext` trả `false`), vòng lặp thoát gọn gàng mà **không dừng robot**.
- `Services/TransferGrpcService.cs`:
  - `UploadUnary`: kiểm tra payload không rỗng (`InvalidArgument`), tính `SHA256.HashData`.
  - `UploadChunks`: kiểm tra tuần tự `chunk.Index == messagesReceived`, `chunk.Data.Length > 0`, tổng byte `<= 8 MiB` (`OutOfRange`), tính băm **tăng dần (`IncrementalHash.CreateHash(SHA256)`)** trên từng chunk mà không ghép toàn bộ file vào một mảng lớn rồi trả về đúng một `UploadResult`.
- `Benchmarking/BenchmarkDataset.cs` & `Services/BenchmarkGrpcService.cs`: khởi tạo sẵn object bộ nhớ cho 100 / 1.000 / 10.000 bản ghi (không cache byte đã serialize) để cả REST và gRPC đều thực hiện tuần tự hóa thật trên từng request.

### Bước 4 — Gateway DemoHost & SignalR Hubs (`src/MissionControl.DemoHost/`)
- `Program.cs`:
  - Phục vụ React production từ `wwwroot` bằng `UseDefaultFiles()` và `UseStaticFiles()` khi đóng gói Docker; API và SignalR dùng cùng origin. Xem [triển khai Azure Container Apps](deployment/azure-container-apps.md).
  - Đăng ký `AddGrpcClient<RobotServiceClient>` và `AddGrpcClient<TransferServiceClient>` (cấu hình `MaxSendMessageSize = 16 MiB` để client có thể gửi thông điệp 8 MiB tới server và chứng minh lỗi `ResourceExhausted` xuất phát từ giới hạn 4 MiB phía server).
  - Tái sử dụng kênh gRPC (`GrpcClientFactory`) và đặt `SocketsHttpHandler { UseProxy = !grpcServiceUri.IsLoopback }` để tránh lỗi proxy hệ thống can thiệp kết nối loopback.
  - Chuyển mã lỗi gRPC Unary sang HTTP status tương ứng (`NotFound -> 404`, `Unavailable -> 503`, `DeadlineExceeded -> 504`, khác `-> 502`).
- `Hubs/TelemetryHub.cs`: cầu nối `WatchTelemetry` sang `IAsyncEnumerable<TelemetryFrameDto>` kèm `StreamId` và bộ đếm `GrpcMessagesReceived` thật.
- `Hubs/RobotControlHub.cs`: đọc `ChannelReader<ControlInputDto>` từ SignalR trong `ForwardCommandsAsync()` (1 writer duy nhất sang `call.RequestStream.WriteAsync`, gọi `CompleteAsync()` khi half-close) song song với vòng đọc `ReadNextAsync()` từ `call.ResponseStream`, liên kết `CancellationToken` với `Context.ConnectionAborted`.
- `Hubs/TransferHub.cs`: thực thi 4 kịch bản A/B/C/D với payload tất định `new Random(42)`. Ở kịch bản C có nhịp 25 ms giữa các chunk để học viên quan sát trực quan (được chú thích rõ không phải benchmark). Khi `WriteAsync` ném `RpcException`/`InvalidOperationException` (như kịch bản D), không tự bịa mã lỗi mà luôn đọc kết quả thật từ `streamCall.ResponseAsync`.

### Bước 5 — Động cơ Benchmark P5 (`src/MissionControl.BenchmarkRunner/BenchmarkEngine.cs`)
- `SemaphoreSlim(1, 1)` ngăn chạy chồng chéo trong cùng một instance `DemoHost` (request thứ hai nhận `409 Conflict`).
- Tạo `HttpClient` với `DefaultRequestVersion = HttpVersion.Version20` và `HttpVersionPolicy.RequestVersionExact`, tắt `AutomaticDecompression`, và `GrpcChannel` với `MaxReceiveMessageSize = 4 MiB`.
- Thực thi 4 vòng xen kẽ **AB–BA–AB–BA** (`REST → gRPC`, `gRPC → REST`, ...), mỗi block gồm **5 warm-up** (nếu warm-up lỗi thì hủy cả run) + **25 lượt đo chính thức** (`concurrency = 1`, `timeout = 10s/call`).
- **Ranh giới đồng hồ (`Stopwatch.GetTimestamp`):**
  - REST: từ trước `restClient.GetAsync` đến sau `ReadAsByteArrayAsync` + `JsonSerializer.Deserialize<BenchmarkBatchDto>`.
  - gRPC: từ trước `grpcClient.GetRobotBatchAsync` đến sau `await call.ResponseAsync` (đã giải tuần tự hóa Protobuf).
  - Kiểm tra khớp dữ liệu từng bản ghi (`ValidateJson`/`ValidateProtobuf`) và `CalculateSize()` nằm **ngoài** khoảng đo thời gian.
- `Summarize()` tính `MeanMs`, trung vị `P50Ms`, bách phân vị nearest-rank `P95Ms` (`ceil(0.95 * n) - 1`), `EffectiveRequestsPerSecond = successful / totalMeasuredSeconds`, và kiểm tra tính ổn định của `ResponseBytes`. `BenchmarkExport.ToCsv` xuất CSV theo `CultureInfo.InvariantCulture`.

### Bước 6 — Giao diện React (`web/mission-control-dashboard/src/`)
- `hooks/useTelemetry.ts`, `useRobotControl.ts`, `useTransfer.ts`, `useBenchmark.ts`: quản lý kết nối SignalR / `AbortController`, dùng ref kiểm tra run hiện hành để callback cũ không bao giờ ghi đè run mới, dọn dẹp kết nối khi rời trang.
- `components/rpc/useLivePacketQueue.ts` & `diagramState.ts`:
  - Hàng đợi packet tối đa 6 mục/làn, dedupe theo `eventKey` thật để đổi ngôn ngữ/theme không phát lại packet giả.
  - `observe(eventKey)` cập nhật watermark khi tạm dừng minh họa → Resume không xả burst cũ.
  - `deriveTransferDiagramState` tách biệt vòng đời hook (`active`, `phase`) khỏi `lastFrame` để khi hủy giữa chừng, hình minh họa dừng ngay nhưng vẫn hiển thị trung thực số chunk cuối đã ghi.
  - `deriveBidirectionalOutgoingLabel` chỉ gán nhãn action xác nhận khi ACK khớp 1:1 với `commandsWritten`, còn lại dùng nhãn trung tính `Lệnh #n`.
- `api/benchmarkValidation.ts`: kiểm định runtime mọi tệp JSON Recorded (giới hạn 5 MiB, schema, SHA-256, unique keys, tính lại chỉ số và đối chiếu cờ `valid`).
- `i18n/` & `theme/`: lưu `localStorage` an toàn kèm script pre-paint trong `index.html`; không đặt `key={language}` hay `key={theme}` trên root để không remount các Lab đang mở stream.
