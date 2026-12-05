# Bộ Câu hỏi & Trả lời Kỹ thuật Seminar (Technical Q&A)

Tài liệu đối chiếu trực tiếp với mã nguồn thực tế của **gRPC Mission Control** để mọi thành viên trả lời chính xác câu hỏi phản biện từ giảng viên và sinh viên.

---

### Q1. Tại sao trình duyệt React trong demo không gọi thẳng native gRPC tới `DemoService`?
**Trả lời:**  
Native gRPC dựa trên các tính năng tầng thấp của **HTTP/2** (như HTTP/2 trailing headers để gửi `grpc-status` và luồng nhị phân hai chiều đầy đủ) mà các API chuẩn của trình duyệt (`fetch`, `XMLHttpRequest`) không phơi bày trực tiếp cho JavaScript. Để gọi từ trình duyệt thường cần proxy **gRPC-Web** (chỉ hỗ trợ Unary và Server Streaming chuẩn, cần chuyển đổi framing). Trong demo này, nhóm muốn chứng minh **native .NET gRPC đầy đủ cả 4 mô hình** (bao gồm Client Streaming và Bidirectional Streaming thật), nên dùng `MissionControl.DemoHost` làm gateway HTTP/SignalR cho trình duyệt, còn đường `DemoHost → DemoService` chạy **100% native gRPC over HTTP/2 + TLS**.

---

### Q2. HTTP/2 multiplexing hoạt động thế nào? Có phải REST chỉ dùng HTTP/1.1 không?
**Trả lời:**  
**Không.** REST/HTTP hoàn toàn chạy được trên HTTP/2 (và trong thực tế ASP.NET Core Kestrel hỗ trợ HTTP/2 cho REST rất tốt). HTTP/2 cho phép ghép kênh (multiplexing) nhiều stream song song trên cùng một kết nối TCP/TLS và nén header bằng HPACK, giúp giảm tắc nghẽn head-of-line ở tầng HTTP. Chính vì vậy, trong `BenchmarkEngine.cs`, nhóm **ép cả REST lẫn gRPC cùng chạy HTTP/2 + TLS** (`HttpVersion.Version20` + `HttpVersionPolicy.RequestVersionExact`) để tránh so sánh thiếu công bằng kiểu "gRPC HTTP/2 vs REST HTTP/1.1".

---

### Q3. Protobuf làm thế nào để gọn hơn JSON? Field number và default presence trong `proto3` có ý nghĩa gì?
**Trả lời:**  
- Thay vì gửi tên thuộc tính dạng văn bản lặp lại ở mỗi bản ghi (như `"robotId"`, `"batteryPercent"`), Protobuf định danh trường bằng **field number** (số nguyên nhỏ mã hóa cùng wire type trong **Tag byte**, ví dụ trường `1` kiểu chuỗi trong `RobotRequest` là `(1 << 3) | 2 = 0x0A`), kèm độ dài dạng **varint** (ví dụ `128` byte thành `80 01`) và dữ liệu nhị phân/UTF-8.
- Vì hợp đồng `.proto` được chia sẻ giữa client và server, **không bao giờ tái sử dụng field number** cho kiểu dữ liệu khác khi tiến hóa schema.
- Với **implicit presence** trong `proto3`, trường mang giá trị mặc định (`""`, `0`, `false`) bị **lược bỏ khỏi wire bytes** (ví dụ `robot_id = ""` chiếm `0 byte` trong Protobuf Inspector).

---

### Q4. Khác biệt thực tế giữa 4 mô hình RPC trong mã nguồn dự án?
**Trả lời:**
1. **Unary (`GetRobotSnapshot`, `UploadUnary`):** 1 request → 1 response, kết thúc cuộc gọi.
2. **Server Streaming (`WatchTelemetry`):** Client gửi 1 `RobotRequest`, server giữ mở cuộc gọi và đẩy liên tục nhiều `RobotState` qua `IServerStreamWriter` theo chu kỳ 250 ms cho tới khi client hủy.
3. **Client Streaming (`UploadChunks`):** Client ghi nhiều `DataChunk` qua `RequestStream.WriteAsync(...)`, gọi `CompleteAsync()` báo hết dữ liệu, rồi nhận **đúng 1** `UploadResult` tổng hợp.
4. **Bidirectional Streaming (`ControlRobot`):** Hai chiều `stream ControlCommand` và `stream RobotEvent` (`oneof { RobotState telemetry; CommandAck ack; }`) chảy hoàn toàn độc lập trong cùng một cuộc gọi RPC; tuân thủ kỷ luật tối đa 1 reader và 1 writer đồng thời trên mỗi stream.

---

### Q5. Tại sao nên tái sử dụng `GrpcChannel` thay vì tạo mới cho mỗi lời gọi RPC?
**Trả lời:**  
Tạo mới `GrpcChannel` cho từng lời gọi tốn chi phí thiết lập TCP handshake, TLS handshake và đàm phán HTTP/2 lặp lại, đồng thời gây rò rỉ socket/port nếu không quản lý vòng đời. Trong dự án, `DemoHost` đăng ký `AddGrpcClient<T>()` (tái sử dụng channel và `SocketsHttpHandler` được quản lý bởi `GrpcClientFactory`), còn `BenchmarkEngine` tạo đúng 1 `HttpClient` và 1 `GrpcChannel` tái sử dụng xuyên suốt 4 vòng đo.

---

### Q6. Cơ chế Cancellation và Deadline hoạt động ra sao trong dự án?
**Trả lời:**  
- **Cancellation** trong gRPC .NET là **cooperative (hợp tác)**: khi client hủy `CancellationToken` (ví dụ bấm Stop Watching, Cancel upload, hoặc đóng trình duyệt làm kích hoạt `Context.ConnectionAborted` ở SignalR), HTTP/2 gửi khung `RST_STREAM`, kích hoạt `context.CancellationToken` phía `DemoService` để dừng vòng lặp đọc/ghi và giải phóng `PeriodicTimer`/`IncrementalHash` trong khối `finally`.
- **Deadline** đặt giới hạn thời gian kết thúc tuyệt đối (UTC): `DemoHost` đặt `deadline: DateTime.UtcNow.AddSeconds(5)` cho Unary robot APIs, `2s` cho `/health/ready`, `30s` cho `TransferHub`, và `BenchmarkEngine` đặt timeout `10s` cho mỗi lời gọi đo.
- *Phân biệt lý thuyết vs phạm vi đã triển khai:* Trong hệ thống microservice nhiều tầng (A → B → C), **deadline propagation** giúp truyền phần thời gian còn lại xuyên chuỗi gọi để tránh cascading timeout. Đây là kiến thức quan trọng của seminar, nhưng dự án hiện tại là kiến trúc 2 hop (`DemoHost → DemoService`) nên chưa xây dựng một Lab riêng cho chuỗi cascading failure nhiều tầng.

---

### Q7. Lỗi `ResourceExhausted` trong Demo 1 xuất phát từ đâu và tại sao kịch bản D vẫn lỗi?
**Trả lời:**  
- ASP.NET Core gRPC mặc định giới hạn nhận mỗi thông điệp là **4 MiB** (`TransferGrpcService` cấu hình rõ `options.MaxReceiveMessageSize = TransferLabLimits.ServerReceiveLimit = 4 * 1024 * 1024`). Phía `DemoHost` đặt `MaxSendMessageSize = 16 MiB` để client thực sự gửi được payload 8 MiB lên cho server kiểm tra.
- **B (8 MiB Unary)** vượt 4 MiB ngay ở một thông điệp → `StatusCode.ResourceExhausted`.
- **C (128 × 64 KiB Chunked)** chia nhỏ mỗi `DataChunk` (~65.542 B sau tuần tự hóa, gồm 64 KiB data + field tag/index/length) nhỏ hơn rất nhiều so với 4 MiB → thành công `OK`, server tính SHA-256 tăng dần qua `IncrementalHash` mà không cần gộp toàn bộ 8 MiB vào một mảng liên tục.
- **D (1 chunk 8 MiB qua Client Streaming)** chứng minh giới hạn áp dụng cho **từng thông điệp gRPC riêng lẻ**, không phải tổng kích thước của cả stream — đổi sang streaming nhưng không chia nhỏ message vẫn gặp `ResourceExhausted`.
- Lưu ý: thanh tiến trình ở giao diện đo số lượt `WriteAsync` đã hoàn tất ở client, **không phải** ACK từ server cho từng chunk; xác nhận toàn vẹn chỉ đến ở `UploadResult` cuối cùng.

---

### Q8. Trong Bidirectional Streaming, tại sao lệnh không hợp lệ (như Pause lúc Idle) không ném `RpcException`?
**Trả lời:**  
Nếu ném `RpcException` trên một stream song công đang mở, toàn bộ cuộc gọi RPC sẽ bị chấm dứt (terminated) ngay lập tức. Thay vào đó, `RobotEngine.ApplyControl` tách rõ **lỗi nghiệp vụ** khỏi **lỗi giao thức**: lệnh không hợp lệ (sai trạng thái, `RobotId` khác `R1`, `CommandId` rỗng, action không hỗ trợ) trả về `CommandAck` với `Accepted = false`, giữ nguyên `CommandId` để client đối chiếu chính xác lệnh nào bị từ chối mà vẫn giữ phiên stream sống.

---

### Q9. Tại sao không so sánh `responseBytes` như tổng lưu lượng mạng (wire traffic)?
**Trả lời:**  
`BenchmarkEngine` đo `body.Length` (JSON UTF-8 body) và `batch.CalculateSize()` (Protobuf serialized payload). Con số này đo chính xác hiệu quả biểu diễn dữ liệu giữa hai định dạng, nhưng **chưa bao gồm** tiêu đề HTTP/2 (HEADERS/DATA frames), gRPC 5-byte length-prefixed framing, TLS record overhead và TCP/IP headers. Vì vậy giao diện và báo cáo luôn ghi rõ *"kích thước phản hồi đã tuần tự hóa, không phải tổng lưu lượng mạng"*.

---

### Q10. Ý nghĩa của `p50`, `p95`, `Mean`, `Effective req/s` và hạn chế của benchmark này?
**Trả lời:**
- **`p50` (trung vị):** 50% lời gọi hoàn tất nhanh hơn giá trị này — ít bị kéo lệch bởi vài mẫu đột biến hơn `Mean`.
- **`p95` (nearest-rank):** 95% lời gọi hoàn tất trong ngưỡng này — phản ánh độ trễ đuôi (tail latency, rất nhạy với GC/OS scheduling).
- **`Effective req/s`:** bằng `số lượt thành công / tổng thời gian các lượt đo` ở **`concurrency = 1`** (chạy tuần tự từng request). Đây là tốc độ tuần tự hiệu dụng, **không phải** công suất tối đa khi nhiều client gọi song song.
- **Hạn chế:** Chạy trên cùng một máy Windows (`localhost`), không có độ trễ mạng thật, chỉ kiểm thử 1 schema bảng đồng nhất `robot-batch-v1` với `concurrency = 1`, tắt nén payload. Nếu bật gzip/brotli hoặc truyền dữ liệu nhỏ (như `100` bản ghi), chênh lệch có thể rất nhỏ hoặc đảo chiều tùy tải máy.
