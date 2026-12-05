# Kịch bản Live Demo Seminar (5–10 phút) — gRPC Mission Control

> **Học phần:** SE310.R11 — Seminar Công nghệ .NET  
> **Mục tiêu:** Trình bày trực quan 4 mô hình RPC, đi sâu chứng minh 2 thí nghiệm trọng tâm (**Demo 1: `ResourceExhausted` & Client Streaming Chunking**, **Demo 2: Benchmark đối chứng REST/JSON vs gRPC/Protobuf trên cùng HTTP/2 + TLS**).  
> **Nguyên tắc:** Không mở IDE trong luồng chính (dùng đoạn hợp đồng `.proto` hiển thị trực tiếp trên giao diện); đọc đúng số liệu thật tại thời điểm trình diễn; không bịa số hiệu năng hoặc nói gRPC luôn nhanh hơn REST.

---

## Chuẩn bị hiển thị trước khi bắt đầu

- Đã chạy `scripts/start-demo.ps1 -NoBuild` và `scripts/smoke-test.ps1` (9/9 PASS).
- Trình duyệt mở sẵn `http://localhost:5173`, mặc định **VI + Giao diện sáng** (hoặc chuyển **Giao diện tối** nếu máy chiếu phòng tối).
- Bật **Chế độ trình chiếu (Presentation Mode)** khi vào từng Lab cần không gian rộng (có nút thoát nhanh ngay góc trên phải để chuyển bài).

---

## Phân đoạn 1 — Giới thiệu kiến trúc & Protobuf (1–1,5 phút)

### 1.1. Màn hình `Tổng quan` (Home)
- **Thao tác:** Đứng tại trang `Tổng quan`.
- **Chỉ vào màn hình:** Sơ đồ 3 tầng (`React Dashboard → DemoHost → DemoService`) và 4 mô hình RPC.
- **Lời thoại gợi ý:**
  > *"Đây là hệ thống **gRPC Mission Control** nhóm xây dựng trên ASP.NET Core. Một điểm kỹ thuật quan trọng cần nói rõ ngay từ đầu: trình duyệt không gọi native gRPC/HTTP2 trực tiếp. Giao diện React nói chuyện với `DemoHost` qua HTTP/JSON và SignalR, còn toàn bộ kết nối **native gRPC over HTTP/2 + TLS** diễn ra giữa hai ứng dụng .NET là `DemoHost` và `DemoService`."*

### 1.2. Màn hình `Khám phá Protobuf` (Protobuf Inspector)
- **Thao tác:** Chuyển sang `Khám phá Protobuf`. Giữ mặc định `R1`, sau đó bấm preset `Chuỗi rỗng` rồi bấm lại `R1`.
- **Chỉ vào màn hình:** So sánh thẻ kích thước JSON (`16 byte`) vs Protobuf (`4 byte`) và 3 nhóm byte `0A` (Tag), `02` (Length), `52 31` (UTF-8).
- **Lời thoại gợi ý:**
  > *"Với `robot_id = "R1"`, JSON cần tên khóa lặp lại, còn Protobuf chỉ mã hóa **4 byte**: tag trường số 1 (`0A`), độ dài 2 byte (`02`) và 2 byte UTF-8 `52 31`. Nếu để chuỗi rỗng, proto3 lược bỏ hoàn toàn thành 0 byte. Lưu ý đây là kích thước payload đã tuần tự hóa, chưa tính tiêu đề mạng."*
- **Câu chuyển:** *"Bây giờ chúng ta xem các message này chạy thực tế qua các mô hình RPC của gRPC."*

---

## Phân đoạn 2 — Minh họa 4 mô hình RPC (1,5–2 phút)

> **Phương án rút gọn (bản 5 phút):** Nếu quỹ giờ còn ít, bỏ qua `Unary` + `Server Streaming` live và đi thẳng sang `Bidirectional Streaming` (vừa chứng minh stream hai chiều vừa giải thích ngắn Unary/Server trên thanh bên), hoặc dùng 1 lượt ngắn `Guided Learning`.

### 2.1. `Unary RPC` (nhanh — 20 giây)
- **Thao tác:** Bấm **Lấy Snapshot**.
- **Kết quả mong đợi:** Hiện trạng thái thật của robot `R1` (`Sẵn sàng`, tọa độ `20,0; 30,0`, HTTP 200 từ `DemoHost`).
- **Lời thoại gợi ý:** *"Unary là 1 yêu cầu – 1 phản hồi. Gọi xong là kết thúc, muốn có trạng thái mới phải gọi lại."*

### 2.2. `Bidirectional Streaming` (1 phút — nổi bật nhất cho streaming)
- **Thao tác:**
  1. Bấm **Mở phiên điều khiển** → chỉ vào **Mã phiên (Session ID)** và bộ đếm **Telemetry đã đọc** bắt đầu tăng ngay cả trước khi gửi lệnh nào.
  2. Bấm **Đặt lại** (nếu robot chưa ở `Sẵn sàng`) → bấm **Bắt đầu** → robot di chuyển trên bản đồ kho.
  3. Bấm **Tạm dừng** → chỉ vào thẻ **XÁC NHẬN TỪ SERVER (ACK): ĐÃ CHẤP NHẬN** (kèm `Command ID` khớp với lệnh vừa gửi) và chỉ vào bộ đếm **Telemetry đã đọc vẫn tiếp tục tăng dù robot đã đứng yên**.
  4. Bấm **Tiếp tục** → bấm **Kết thúc phiên** (`End Session`).
- **Lời thoại gợi ý:**
  > *"Trong một cuộc gọi `ControlRobot` duy nhất, chiều gửi lệnh và chiều nhận sự kiện hoạt động độc lập. Khi tôi bấm Tạm dừng, server trả về `CommandAck` khớp đúng `Command ID`, robot dừng lại nhưng telemetry vẫn tiếp tục chảy về. Khi bấm Kết thúc phiên, client đóng chiều gửi (half-close) để kết thúc luồng gọn gàng mà không reset robot."*
- **Câu chuyển:** *"Mô hình thứ tư là Client Streaming — nhóm sẽ chứng minh trực tiếp qua thí nghiệm thực tế rất hay gặp khi dùng gRPC: lỗi `ResourceExhausted`."*

---

## Phân đoạn 3 — DEMO 1: `ResourceExhausted` & Chunked Client Streaming (2,5–3 phút)

- **Màn hình:** `Thí nghiệm truyền dữ liệu` (`Data Transfer Lab`).
- **Thao tác theo đúng thứ tự B → C → (D nếu còn thời gian):**
  1. **Chọn kịch bản B — Unary vượt ngưỡng (8 MiB trong 1 thông điệp):** Bấm **Chạy thí nghiệm**.
     - **Chỉ vào màn hình:** Thẻ **TRẠNG THÁI gRPC THỰC TẾ: `ResourceExhausted`**, kích thước thông điệp vừa thử (`8.388.613 B` vượt giới hạn nhận `4 MiB` phía server), mã băm SHA-256 của dữ liệu nguồn và `Chưa có UploadResult cuối cùng`.
     - **Lời thoại gợi ý:** *"gRPC mặc định giới hạn kích thước nhận mỗi thông điệp là 4 MiB để bảo vệ bộ nhớ server. Client cố gửi 8 MiB trong một Unary call và server từ chối ngay bằng `ResourceExhausted`."*
  2. **Chọn kịch bản C — Streaming chia nhỏ (Chunked, 128 × 64 KiB):** Bấm **Chạy thí nghiệm**.
     - **Chỉ vào màn hình:** Lưới 128 chunk sáng dần theo số lượt ghi phía client (`DataChunk · x/128`), thanh tiến trình và kết quả cuối `OK` + `UploadResult × 1` + **ĐÃ XÁC MINH** (đủ `8,00 MiB`, `128` thông điệp, SHA-256 khớp tuyệt đối).
     - **Chỉ xuống bảng so sánh B vs C:** Khung **SO SÁNH UNARY VÀ CHUNKED STREAMING** xác nhận **SHA-256 dữ liệu nguồn: Giống hệt nhau**.
     - **Lời thoại gợi ý:** *"Cùng chính xác 8 MiB dữ liệu đó, nhưng khi chia nhỏ thành 128 chunk 64 KiB qua Client Streaming (`UploadChunks`), từng thông điệp đều nhỏ hơn 4 MiB nên tải lên thành công, server băm SHA-256 tăng dần và trả về đúng một `UploadResult`. Lưu ý thanh tiến trình là số lượt `WriteAsync` quan sát ở client, không phải ACK riêng cho từng chunk."*
  3. **(Tùy chọn nếu còn 30 giây) Chọn kịch bản D — Streaming vượt ngưỡng:** Bấm **Chạy thí nghiệm**.
     - **Kết quả mong đợi:** Vẫn trả `ResourceExhausted` dù đang dùng Client Streaming!
     - **Lời thoại gợi ý:** *"Kịch bản D chứng minh giới hạn 4 MiB áp dụng trên **từng thông điệp**, không phải tổng cả stream: dùng streaming mà vẫn nhồi 8 MiB vào 1 chunk thì vẫn bị từ chối."*
- **Câu chuyển:** *"Sau giới hạn thông điệp, câu hỏi lớn nhất mọi người thường đặt ra là: gRPC nhanh và gọn hơn REST đến mức nào khi đặt trên cùng mặt bằng công bằng?"*

---

## Phân đoạn 4 — DEMO 2: Benchmark đối chứng REST/JSON vs gRPC/Protobuf (2,5–3 phút)

- **Chuẩn bị trước khi bấm chạy:** Đảm bảo không còn stream nào đang mở ở các tab trước (khi rời Lab, React đã tự đóng kết nối SignalR).
- **Màn hình:** `Thí nghiệm hiệu năng` (`Performance Lab`), chế độ mặc định **Đo trực tiếp (Live benchmark)**.
- **Thao tác:**
  1. Chọn kích thước **1.000 bản ghi** (hoặc **100 bản ghi** nếu cần thời gian chạy rất nhanh ~3 giây).
  2. Chỉ nhanh vào 6 thẻ cấu hình: **HTTP/2**, **TLS**, **Đồng thời: 1**, **4 vòng**, **100 mẫu/giao thức**, **Nén payload: Tắt**, và thanh bên **Thứ tự thực thi AB–BA–AB–BA** có 5 lượt warm-up.
  3. Bấm **Chạy benchmark** và thuyết minh phương pháp trong lúc chờ kết quả (~4–8 giây).
  4. **Khi kết quả hiện ra (`HỢP LỆ`):** Đọc đúng số liệu vừa đo được tại chỗ:
     - Kích thước phản hồi tuần tự hóa (`REST` vs `gRPC`, mức giảm ~51%).
     - Độ trễ trung vị `p50`, độ trễ đuôi `p95` và biểu đồ phân phối **ECDF** bên dưới.
     - Kéo nhanh qua phần **Thông tin tái lập lượt đo** (`Run ID`, `Release`, `Dataset SHA-256`).
- **Kịch bản dự phòng minh bạch (nếu live benchmark lỗi hoặc quá chậm vì tải máy chiếu):**
  - Bấm **Hủy**, thông báo trung thực với giảng viên/lớp rằng máy đang bận hoặc kết nối gặp trục trặc.
  - Chủ động chuyển sang tab **Kết quả đã ghi (Recorded results)** và chọn báo cáo **1.000 bản ghi** (hoặc **10.000 bản ghi**) từ chiến dịch Release `p7-release-20261205`.
  - Chỉ rõ băng rôn **`ĐÃ GHI — Không phải phép đo hiện tại`** cùng `Run ID`, thời điểm UTC và thông số phần cứng ghi nhận — tuyệt đối không che giấu đó là số liệu đã ghi.

---

## Phân đoạn 5 — Tổng kết khách quan (30–45 giây)

- **Lời thoại gợi ý:**
  > *"Tóm lại, qua thực nghiệm trên hệ thống thật:
  > 1. gRPC mạnh ở giao tiếp nội bộ giữa các microservice cần hợp đồng kiểu chặt (`.proto`), truyền dữ liệu liên tục (streaming) và payload nhị phân gọn nhẹ.
  > 2. REST/JSON vẫn chạy được trên HTTP/2 và rất phù hợp cho API công khai, tương thích trình duyệt trực tiếp và dễ gỡ lỗi bằng công cụ văn bản.
  > 3. Không có giao thức nào thắng tuyệt đối mọi tình huống — benchmark của nhóm là phép đo cục bộ `concurrency = 1` trên một workload bảng dữ liệu cụ thể; ở mức 100 bản ghi, nhiễu hệ thống đôi khi làm REST có `p95` thấp hơn cả gRPC."*

---

## Bảng rút gọn thời lượng (Phiên bản 5 phút)

| Phút | Màn hình | Trọng tâm |
|---|---|---|
| 0:00–0:45 | Home + Protobuf (`R1`) | Kiến trúc 3 tầng + 4 byte Protobuf vs 16 byte JSON |
| 0:45–1:45 | Bidirectional Streaming | Mở phiên → Start → Pause (telemetry vẫn tăng + ACK) → End Session |
| 1:45–3:15 | Data Transfer Lab (B → C) | 8 MiB Unary `ResourceExhausted` vs 128×64 KiB Chunked `OK` + SHA-256 trùng khớp |
| 3:15–4:30 | Performance Lab (`1.000`) | Live benchmark cùng HTTP/2+TLS (hoặc Recorded fallback nếu gặp sự cố) |
| 4:30–5:00 | Tổng kết | Khi nào chọn gRPC vs REST + giới hạn benchmark |
