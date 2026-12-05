# gRPC Mission Control

> **SE310.R11 — Seminar Công nghệ .NET: Giao tiếp dịch vụ với gRPC trên ASP.NET Core**  
> Phòng thí nghiệm tương tác trực quan hóa **4 mô hình RPC của gRPC** (Unary, Server Streaming, Client Streaming, Bidirectional Streaming), **Protobuf wire format**, **giới hạn kích thước thông điệp 4 MiB (`ResourceExhausted`)** và **benchmark đối chứng REST/JSON vs gRPC/Protobuf trên cùng HTTP/2 + TLS**.

![gRPC Mission Control — Home (VI · Light)](docs/p7/screenshots/home-vi-light-1280.png)

---

## Mục tiêu & Tính năng chính

- **Kiến trúc 3 tầng trung thực:** Trình duyệt React giao tiếp với `MissionControl.DemoHost` qua HTTP/JSON và SignalR; mọi lời gọi **native gRPC over HTTP/2 + TLS** diễn ra giữa hai ứng dụng `.NET` (`DemoHost` → `DemoService`).
- **8 màn hình thực hành & học tập:**
  - **Tổng quan (Home):** Bản đồ kiến trúc 3 tầng và 4 mô hình giao tiếp RPC.
  - **Khám phá Protobuf (Protobuf Inspector):** Mã hóa `RobotRequest` cục bộ theo proto3 (Tag, Length varint, UTF-8 payload, bỏ qua chuỗi rỗng) để quan sát trực tiếp byte nhị phân so với JSON.
  - **Unary RPC:** Gọi `GetRobotSnapshot` lấy trạng thái hiện tại của robot `R1`.
  - **Server Streaming:** Mở một luồng `WatchTelemetry` duy nhất để nhận trạng thái liên tục từ `RobotEngine`, kèm chế độ *Tạm dừng minh họa* (không ảnh hưởng luồng thật) và bài học tương tác *Guided Learning*.
  - **Client Streaming & Data Transfer Lab:** Bốn thí nghiệm chuẩn hóa **A** (1 MiB Unary OK), **B** (8 MiB Unary `ResourceExhausted`), **C** (8 MiB chia 128 × 64 KiB OK + xác minh SHA-256), **D** (8 MiB trong 1 chunk streaming `ResourceExhausted`).
  - **Bidirectional Streaming:** Phiên song công `ControlRobot` gửi lệnh (`Start`/`Pause`/`Resume`/`Reset`) kèm `CommandId`, nhận `CommandAck` và telemetry độc lập ngay cả khi robot đang `Paused`, hỗ trợ half-close (`End Session`) và `Cancel`.
  - **Performance Lab:** Chạy trực tiếp `BenchmarkEngine` trên `.NET` so sánh REST/JSON vs gRPC/Protobuf (100 / 1.000 / 10.000 bản ghi, HTTP/2 + TLS, AB–BA–AB–BA, xuất JSON/CSV thô) và hỗ trợ **Recorded Benchmark Mode** (chọn báo cáo chiến dịch Release đóng gói sẵn hoặc nhập tệp JSON cục bộ có kiểm định runtime).
- **Song ngữ & Giao diện trình chiếu:** Mặc định **Tiếng Việt (VI) + Giao diện sáng (Paper Light)**, chuyển tức thời VI/EN, Light/Dark (có circular reveal & fallback `prefers-reduced-motion`) và **Chế độ trình chiếu (Presentation Mode)** mà không làm mất luồng live hay kết quả benchmark.

![Performance Lab — Recorded Fallback Mode (EN · Dark · Presentation)](docs/p7/screenshots/performance-recorded-en-dark-presentation.png)

---

## Kiến trúc & Cổng dịch vụ

```text
React Dashboard (Vite, http://localhost:5173)
    | HTTP / JSON + SignalR (Vite proxy: /api, /hubs)
    v
MissionControl.DemoHost (http://localhost:5100)
    | Native .NET gRPC client / reused channel (HTTP/2 + TLS)
    v
MissionControl.DemoService (https://localhost:7101, HTTP/2 + TLS)
    | RobotEngine + RobotWorker / TransferGrpcService / BenchmarkDataset

Benchmark CLI ──► BenchmarkEngine ──► REST/JSON hoặc gRPC/Protobuf ──► DemoService
PerformanceLab ─► DemoHost ─────────► cùng thư viện BenchmarkEngine ─► DemoService
```

| Thành phần | Địa chỉ mặc định | Vai trò |
|---|---|---|
| `MissionControl.DemoService` | `https://localhost:7101` | Server gRPC (HTTP/2 + TLS) + REST đối chứng `/api/benchmark/robots` + `/health/live` |
| `MissionControl.DemoHost` | `http://localhost:5100` | Gateway HTTP/SignalR (`/api/*`, `/hubs/*`, `/health/live`, `/health/ready`) gọi native gRPC |
| `web/mission-control-dashboard` | `http://localhost:5173` | Ứng dụng React 19 + Vite 8 + Tailwind CSS v4 (proxy `/api` & `/hubs` về `5100`) |

---

## Toolchain đã kiểm chứng

Đọc từ `global.json` và môi trường nghiệm thu Windows 11:

- **.NET SDK:** `11.0.100` (`global.json`: `rollForward: latestFeature`, `allowPrerelease: false`, TFM `net11.0`)
- **Node.js / npm:** `v24.14.1` / `11.11.0` (Node 24 hỗ trợ `node:test` + TypeScript type stripping)
- **Chứng chỉ dev HTTPS cục bộ:** `dotnet dev-certs https --check --trust`
- **PowerShell:** `pwsh` (Windows PowerShell / PowerShell 7)

---

## Cài đặt, Build & Kiểm thử

Chạy từ thư mục gốc repository:

```powershell
# 1. Kiểm tra chứng chỉ HTTPS dev cục bộ (chỉ chạy --trust nếu chưa tin cậy)
dotnet dev-certs https --check --trust
# Nếu chưa có/chưa tin cậy:
# dotnet dev-certs https --trust

# 2. Restore & build toàn bộ solution ở chế độ Release
dotnet restore MissionControl.sln
dotnet build MissionControl.sln -c Release

# 3. Chạy bộ kiểm thử .NET (26 tests: unit + live Kestrel TLS/container integration)
dotnet test MissionControl.sln -c Release --no-build

# 4. Cài đặt, test, lint và build frontend (giữ nguyên package-lock.json)
Push-Location web/mission-control-dashboard
npm.cmd ci
npm.cmd test
npm.cmd run lint
npm.cmd run build
Pop-Location
```

---

## Khởi động & Dừng hệ thống (Demo Windows)

### Cách khuyến nghị — Script tự động có Preflight & Readiness

```powershell
# Lần đầu cài đặt + build Release + khởi động:
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/start-demo.ps1 -Setup

# Khởi động nhanh trong buổi seminar (không cần Internet sau khi đã build/cài gói):
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/start-demo.ps1 -NoBuild

# Kiểm tra nhanh hệ thống đang chạy (9 kiểm tra không phá trạng thái robot):
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/smoke-test.ps1

# Dừng sạch đúng các tiến trình demo (Dashboard -> DemoHost -> DemoService):
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/stop-demo.ps1
```

Mở trình duyệt tại **http://localhost:5173**.  
Script ghi PID/log vào thư mục cục bộ `.runtime/` (đã gitignore) và kiểm tra danh tính + thời điểm khởi tạo tiến trình trước khi dừng, không bao giờ tắt nhầm tiến trình `dotnet`/`node` ngoài dự án.

### Cách dự phòng thủ công (3 terminal tại thư mục gốc repo)

```powershell
# Terminal 1 — DemoService (HTTP/2 + TLS)
dotnet run --project src/MissionControl.DemoService -c Release --no-build --no-launch-profile

# Terminal 2 — DemoHost (HTTP gateway + SignalR)
dotnet run --project src/MissionControl.DemoHost -c Release --no-build --no-launch-profile

# Terminal 3 — React Dashboard (Vite dev server với proxy /api & /hubs)
Set-Location web/mission-control-dashboard
npm.cmd run dev
```

Kiểm tra nhanh từ terminal thứ 4: `Invoke-RestMethod http://localhost:5100/api/robots/R1`.

---

## Triển khai Azure Container Apps

Hỗ trợ mô hình hai Container Apps: `DemoService` dùng internal ingress HTTP/2; `DemoHost` dùng external ingress và phục vụ React production trên cùng domain HTTPS. Image được build lên **GHCR public** qua workflow thủ công, hạ tầng triển khai bằng Bicep, mặc định scale về 0 và tối đa một replica mỗi app.

Xem [hướng dẫn deploy, kiểm tra và rollback](docs/deployment/azure-container-apps.md) để build image, chọn subscription và chạy `scripts/deploy-azure.ps1`.

---

## Chạy Benchmark CLI & Chiến dịch Release

Không chạy Benchmark CLI cùng lúc với PerformanceLab hoặc các stream đang mở. Reset `R1` về `Idle` trước khi đo.

```powershell
# Chạy toàn bộ chiến dịch chuẩn hóa (100 / 1.000 / 10.000 bản ghi × 3 lượt độc lập = 9 lượt Release):
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/run-benchmark-campaign.ps1

# Hoặc chạy lẻ từng dataset khi DemoService đã chạy trên https://localhost:7101:
dotnet run --project src/MissionControl.BenchmarkCli -c Release --no-build -- 1000
# Hỗ trợ thêm tùy chọn tương thích ngược: --output <dir> --endpoint <url>
```

### Chế độ dự phòng Recorded Benchmark Mode

Trong **Performance Lab**, mặc định luôn là **Đo trực tiếp (Live benchmark)**. Nếu buổi trình bày gặp lỗi máy/tải nền, người trình bày có thể chủ động chuyển sang tab **Kết quả đã ghi (Recorded results)** để mở 1 trong 3 báo cáo Release đã kiểm chứng (100 / 1.000 / 10.000 bản ghi từ chiến dịch `p7-release-20261205`, hoạt động hoàn toàn offline không cần backend) hoặc nhập tệp JSON cục bộ (kiểm định giới hạn 5 MiB, schema, khóa mẫu duy nhất, tính lại chỉ số p50/p95/mean và chống giả mạo cờ `valid`). Mọi kết quả đã ghi đều hiển thị băng rôn nổi bật **`ĐÃ GHI — Không phải phép đo hiện tại`**.

---

## Xử lý sự cố thường gặp (Troubleshooting)

| Triệu chứng | Nguyên nhân & Cách xử lý |
|---|---|
| `dotnet build` báo lỗi khóa file `.dll` (`MSB3021`/`MSB3027`) | `DemoService` hoặc `DemoHost` từ phiên trước vẫn đang chạy. Chạy `pwsh -File scripts/stop-demo.ps1` rồi build lại. |
| `start-demo.ps1` báo cổng `7101`, `5100` hoặc `5173` đang bận | Script in rõ cổng và PID đang giữ cổng. Nếu là phiên demo cũ, chạy `scripts/stop-demo.ps1`; nếu là ứng dụng khác, đóng ứng dụng đó trước. |
| Lỗi TLS / chứng chỉ khi gọi `https://localhost:7101` | Chứng chỉ dev HTTPS chưa được tin cậy. Chạy `dotnet dev-certs https --trust` và xác nhận hộp thoại Windows. |
| Lỗi kết nối khi máy có biến môi trường `HTTP_PROXY`/`HTTPS_PROXY` | `DemoHost` và `BenchmarkEngine` đã tự bỏ qua proxy cho địa chỉ loopback (`UseProxy = !uri.IsLoopback`). Với công cụ ngoài, thêm `NO_PROXY=localhost,127.0.0.1`. |
| `dotnet --version` sai SDK | Kiểm tra `global.json` yêu cầu SDK `11.0.100`. Chạy `dotnet --list-sdks` để xác nhận đã cài đặt đúng bản SDK. |
| Benchmark báo `409 Conflict` | Một lượt benchmark khác đang chạy trong cùng instance `DemoHost` (bảo vệ bằng `SemaphoreSlim`). Chờ lượt hiện tại hoàn tất hoặc hủy trước khi chạy mới. |
| Benchmark báo `INVALID` hoặc `Debug` warning | Không dùng lượt chạy `INVALID` hoặc bản `Debug` để kết luận; kiểm tra dịch vụ và chạy lại ở cấu hình `Release`. |

---

## Giới hạn phạm vi

- Ứng dụng là **môi trường học tập và trình diễn cho một người thuyết trình**, hỗ trợ localhost và Azure Container Apps. Chưa có xác thực người dùng, cơ sở dữ liệu hay multi-tenant; bản cloud dùng chung trạng thái robot trong RAM và reset khi replica khởi động lại.
- Benchmark chạy cục bộ với `concurrency = 1` và một cấu trúc dữ liệu `robot-batch-v1`; kết quả chỉ phản ánh workload này trên phần cứng cụ thể, **không chứng minh gRPC luôn nhanh hơn REST trong mọi ngữ cảnh**.

---

## Tài liệu dự án

- **Kiến trúc & Hướng dẫn đọc source code:** [docs/architecture.md](docs/architecture.md)
- **Triển khai Azure Container Apps + GHCR:** [docs/deployment/azure-container-apps.md](docs/deployment/azure-container-apps.md)
- **Benchmark P7 (Release Campaign):**
  - Phương pháp đo: [docs/benchmark/methodology.md](docs/benchmark/methodology.md)
  - Môi trường đo: [docs/benchmark/environment.md](docs/benchmark/environment.md)
  - Tổng hợp kết quả (9 lượt hợp lệ): [docs/benchmark/summary.md](docs/benchmark/summary.md)
  - Manifest dữ liệu thô: [docs/benchmark/campaign-manifest.json](docs/benchmark/campaign-manifest.json)
- **Bộ tài liệu trình diễn Seminar:**
  - Kịch bản live demo (5–10 phút): [docs/seminar/demo-script.md](docs/seminar/demo-script.md)
  - Checklist chuẩn bị trước giờ trình bày: [docs/seminar/preflight-checklist.md](docs/seminar/preflight-checklist.md)
  - Hỏi đáp kỹ thuật (Technical Q&A): [docs/seminar/technical-qa.md](docs/seminar/technical-qa.md)
- **Báo cáo nghiệm thu:**
  - Báo cáo P7 (Final Testing & Demo Readiness): [docs/p7/implementation-report.md](docs/p7/implementation-report.md)
  - Báo cáo P6.5 (Bilingual UI, Theme & Interactive Motion): [docs/p6.5/implementation-report.md](docs/p6.5/implementation-report.md)
- **Hướng dẫn Frontend:** [web/mission-control-dashboard/README.md](web/mission-control-dashboard/README.md)
