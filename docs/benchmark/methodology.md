# Phương pháp Benchmark (Benchmark Methodology)

Tài liệu này mô tả chính xác thiết kế thực nghiệm đối chứng giữa **REST/JSON** và **gRPC/Protobuf** trong `MissionControl.BenchmarkRunner` (`BenchmarkEngine.cs`), dùng chung cho cả `MissionControl.BenchmarkCli` và `PerformanceLab` (thông qua `MissionControl.DemoHost`).

---

## 1. Các biến kiểm soát (Controlled Conditions)

| Yếu tố | Cấu hình thực tế trong mã nguồn |
|---|---|
| Tập dữ liệu | `robot-batch-v1` tất định (`BenchmarkData.Create(count)`), 3 mức kích thước: `100`, `1.000`, `10.000` bản ghi |
| Đảm bảo tương đương dữ liệu | Cả REST (`BenchmarkBatchDto`) và gRPC (`BenchmarkReply`) được dựng sẵn từ cùng một danh sách `BenchmarkRobotRow[]` trong `BenchmarkDataset`, giữ nguyên mọi trường và thứ tự; không cache byte đã tuần tự hóa |
| Server | Cùng một tiến trình `MissionControl.DemoService` chạy ở cấu hình **Release**, không gắn debugger |
| Giao thức truyền tải | **HTTP/2 over TLS** bắt buộc cho cả hai (`HttpVersion.Version20` + `HttpVersionPolicy.RequestVersionExact` ở REST; `GrpcChannel` HTTP/2 ở gRPC) |
| Nén payload | Tắt nén payload (`AutomaticDecompression = DecompressionMethods.None`; không cấu hình gRPC compression; kiểm tra `ContentEncoding.Count == 0`) |
| Kết nối | Tái sử dụng một `HttpClient` và một `GrpcChannel` trong suốt lượt chạy (không tạo kết nối mới cho từng request) |
| Mức độ đồng thời | `concurrency = 1` (tuần tự) |
| Thứ tự thực thi | 4 vòng xen kẽ **AB–BA–AB–BA** (`R1: REST→gRPC`, `R2: gRPC→REST`, `R3: REST→gRPC`, `R4: gRPC→REST`) để giảm thiên lệch theo thời gian/JIT/GC |
| Warm-up & Mẫu đo | Mỗi block gồm **5 lượt warm-up** (không lưu vào `samples`; lỗi warm-up hủy ngay lượt chạy) + **25 lượt đo chính thức** → tổng **100 mẫu/giao thức** (200 mẫu/run) |
| Timeout mỗi lời gọi | `10 giây` (`CallTimeoutSeconds = 10`) |

---

## 2. Ranh giới đo lường (Measurement Boundaries)

### Độ trễ (`latencyMs`)
Đo bằng `Stopwatch.GetTimestamp()` / `Stopwatch.GetElapsedTime(started).TotalMilliseconds`:
- **REST/JSON:** Từ ngay trước `restClient.GetAsync(...)` đến ngay sau khi đọc xong body (`ReadAsByteArrayAsync`) và giải tuần tự hóa xong (`JsonSerializer.Deserialize<BenchmarkBatchDto>`).
- **gRPC/Protobuf:** Từ ngay trước `grpcClient.GetRobotBatchAsync(...)` đến ngay sau khi `await call.ResponseAsync` trả về đối tượng `BenchmarkReply` đã giải tuần tự hóa.
- **Nằm ngoài đồng hồ đo:** Xác thực dữ liệu (`ValidateJson`, `ValidateProtobuf`), tính kích thước `batch.CalculateSize()`, dựng biểu đồ và xuất JSON/CSV.

### Kích thước phản hồi (`responseBytes`)
- **REST/JSON:** `body.Length` (số byte UTF-8 JSON body).
- **gRPC/Protobuf:** `batch.CalculateSize()` (số byte Protobuf đã tuần tự hóa).
- **Lưu ý quan trọng:** Đây là **kích thước payload đã tuần tự hóa**, **không phải** tổng lưu lượng mạng (không bao gồm TCP/TLS/HTTP/2 frame headers hay gRPC 5-byte length-prefixed frame header).

---

## 3. Công thức thống kê & Điều kiện hợp lệ

- **Mean (`meanMs`):** Trung bình cộng của các mẫu thành công (`success == true`).
- **p50 (`p50Ms`):** Trung vị (median) của danh sách độ trễ mẫu thành công đã sắp xếp; với `n` chẵn là trung bình hai phần tử giữa `(sorted[n/2 - 1] + sorted[n/2]) / 2`.
- **p95 (`p95Ms`):** Bách phân vị thứ 95 theo phương pháp **nearest-rank**: `sorted[Math.Ceiling(0.95 * n) - 1]` (với `n = 100` là giá trị lớn thứ 95, tức chỉ số `94`).
- **Tốc độ xử lý hiệu dụng (`effectiveRequestsPerSecond`):** `successful / (sum(allSamples.latencyMs) / 1000.0)` ở `concurrency = 1` — **không phải** thông lượng tối đa khi chạy đồng thời nhiều luồng (max concurrent throughput).
- **Tính hợp lệ của một lượt chạy (`Valid`):**
  `Rest.Errors == 0 && Grpc.Errors == 0 && Rest.ResponseBytes.HasValue && Grpc.ResponseBytes.HasValue` (trong đó `ResponseBytes` chỉ có giá trị khi kích thước phản hồi đồng nhất tuyệt đối trên mọi mẫu thành công).
- **Thống kê giữa nhiều lượt chạy (Campaign Summary):**
  Khi tổng hợp nhiều lượt độc lập (ví dụ 3 lượt cho mỗi dataset), báo cáo trình bày riêng từng lượt cùng **trung vị của các `p50` từng lượt** và khoảng **min–max**, phân biệt rõ với bách phân vị gộp (pooled percentile) trên toàn bộ mẫu.

---

## 4. Quy trình cô lập môi trường khi thu chiến dịch chính thức

1. Biên dịch cả `MissionControl.DemoService` và `MissionControl.BenchmarkCli` ở cấu hình **Release** (`dotnet build -c Release`).
2. Dừng toàn bộ tiến trình demo, tab trình duyệt, stream telemetry/control và không chạy trình gỡ lỗi.
3. Giữ `RobotEngine` ở trạng thái mặc định `Idle`.
4. Chạy tuần tự từng lượt CLI bằng `scripts/run-benchmark-campaign.ps1`, lưu nguyên trạng toàn bộ JSON/CSV thô (kể cả khi có lượt lỗi/không hợp lệ) và kiểm tra tính toàn vẹn: 200 mẫu, khóa `(protocol, round, iteration)` duy nhất, `datasetSha256` khớp giữa các run cùng `count`, tính lại `p50`/`p95` khớp mẫu thô.

---

## 5. Giới hạn diễn giải

- Kết quả đo trên **loopback Windows localhost** với `concurrency = 1` phản ánh chi phí tuần tự hóa, giải tuần tự hóa và stack HTTP/2 cục bộ; không có độ trễ WAN/mất gói và không kiểm thử giới hạn chịu tải đa kết nối.
- Với tải nhỏ (`100` bản ghi), nhiễu từ bộ lập lịch OS/GC có thể chiếm tỉ trọng lớn hơn chênh lệch định dạng — hoàn toàn bình thường nếu có lượt REST có `p95` thấp hơn gRPC.
- Không suy diễn từ benchmark này rằng gRPC luôn nhanh hơn REST trong mọi kiến trúc hoặc hệ thống thực tế.
