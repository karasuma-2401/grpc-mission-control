# P7 Implementation Report — Final Testing, Reliability & Seminar Demo Readiness

> **Dự án:** gRPC Mission Control (SE310.R11 — Seminar Công nghệ .NET)  
> **Nhánh triển khai:** `dev`  
> **Baseline Commit:** `ffd17cc92d9903e4339d1bf531da9cc748a84b0a60f98567847852c69d70a371`  
> **Ngày nghiệm thu:** `05/12/2026`  
> **Trạng thái cuối:** **`DEMO READY`** (toàn bộ cổng nghiệm thu P7.1–P7.4 đạt PASS bằng thực thi thật, 0 blocker P0).

---

## 1. Baseline, Phạm vi thay đổi & Dependency

- **Nhánh & Commit nền:** `dev` @ `ffd17cc92d9903e4339d1bf531da9cc748a84b0a60f98567847852c69d70a371` (khớp tuyệt đối baseline trong tài liệu bàn giao P7).
- **Trạng thái working tree trước P7:** Sạch (`nothing to commit, working tree clean`), chưa push/commit tự động (giữ nguyên toàn bộ thay đổi ở working tree để người dùng kiểm tra trước khi commit).
- **Toolchain thực tế đã kiểm chứng:**
  - `.NET SDK`: `11.0.100` (khớp `global.json`, Runtime `.NET 11.0.0`, TFM `net11.0`)
  - `Node.js / npm`: `v24.14.1` / `11.11.0` (`package-lock.json` được giữ nguyên, kiểm chứng bằng `npm.cmd ci`)
  - Chứng chỉ dev HTTPS cục bộ: `3525E1416903688319B6E427BC201861F9B68CCA` (valid & trusted qua `dotnet dev-certs https --check --trust`)
- **Dependency mới (chỉ cho project test .NET, 0 dependency production mới, 0 npm dependency mới):**
  - `tests/MissionControl.Tests/MissionControl.Tests.csproj`: `Microsoft.NET.Test.Sdk` `17.14.1`, `xunit` `2.9.3`, `xunit.runner.visualstudio` `3.1.5` (khôi phục trực tiếp từ NuGet cache cục bộ, chỉ dùng cho test suite).
- **Phạm vi file sửa/thêm:**
  - *Sửa nhỏ Backend:* `src/MissionControl.DemoService/Program.cs` (`/health/live`, tùy chọn `Server:Port` mặc định `7101`), `src/MissionControl.DemoHost/Program.cs` (`/health/live`, `/health/ready`, tùy chọn `Server:Url`, `UseProxy = !uri.IsLoopback`), `src/MissionControl.BenchmarkRunner/BenchmarkEngine.cs` & `.csproj` (`UseProxy = !_address.IsLoopback`, `internal static Summarize` + `InternalsVisibleTo("MissionControl.Tests")`), `src/MissionControl.BenchmarkCli/Program.cs` (thêm tùy chọn tương thích ngược `--output`, `--endpoint`), `MissionControl.sln`, `.gitignore`.
  - *Sửa & bổ sung Frontend:* `index.html`, `package.json`, `public/favicon.svg`, `public/favicon.ico` (icon vector `gR` theo Paper UI), `public/recorded-benchmarks/*`, `src/api/benchmark.ts`, `src/api/benchmarkValidation.ts`, `src/components/rpc/{diagramState.ts,useLivePacketQueue.ts,TransferDiagram.tsx,StreamingDiagram.tsx,BidirectionalDiagram.tsx}`, `src/hooks/{useTransfer.ts,useTelemetry.ts,useRobotControl.ts}`, `src/DataTransferLab.tsx`, `src/ServerStreamingLab.tsx`, `src/BidirectionalStreamingLab.tsx`, `src/PerformanceLab.tsx`, `src/ProtobufLab.tsx`, `src/utils/protobufInspector.ts`, `src/theme/ThemeProvider.tsx`, `src/i18n/messages.ts`, `web/mission-control-dashboard/README.md`.
  - *Tests mới:* `tests/MissionControl.Tests/{MissionControl.Tests.csproj,RobotEngineTests.cs,BenchmarkUnitTests.cs,LiveKestrelFixture.cs,NativeGrpcIntegrationTests.cs}`, `web/mission-control-dashboard/tests/p7.test.ts`.
  - *Scripts mới:* `scripts/{start-demo.ps1,stop-demo.ps1,smoke-test.ps1,run-benchmark-campaign.ps1}`.
  - *Artifacts & Docs mới:* `benchmark-results/p7-release-20261205/*`, `README.md`, `docs/architecture.md`, `docs/benchmark/{methodology.md,environment.md,summary.md,campaign-manifest.json}`, `docs/seminar/{demo-script.md,preflight-checklist.md,technical-qa.md}`, `docs/p7/{implementation-report.md,screenshots/*.png}`.
  - *Bảo toàn nguyên vẹn:* Toàn bộ báo cáo lịch sử P5 trong `benchmark-results/` và báo cáo + 13 ảnh `docs/p6.5/` không bị xóa hay ghi đè.

---

## 2. Xác minh & Xử lý các phát hiện Review (R-01–R-07 & Vấn đề mới)

| ID | Trạng thái | Bằng chứng trước khi sửa | Cách xử lý & Bằng chứng sau khi sửa |
|---|---|---|---|
| **R-01** | **Confirmed & Fixed** | Khi kiểm tra đầu phiên, 3 tiến trình demo cũ từ P6.5 đang chạy và giữ cổng (`PID 27812` DemoService, `PID 18812` DemoHost, `PID 24412` Vite), khóa output DLL. | Dừng đúng 3 PID thuộc repo; `dotnet build MissionControl.sln -c Release` hoàn tất sạch (**0 Warning, 0 Error, exit code 0**). Bổ sung `scripts/stop-demo.ps1` kiểm tra danh tính tiến trình trước khi build. |
| **R-02** | **Confirmed & Fixed** | Repo chưa có project test .NET và chưa có quy trình E2E lặp lại được. | Bổ sung `tests/MissionControl.Tests` (**25 tests PASS** gồm unit + real Kestrel HTTP/2 + TLS integration) và mở rộng `web/mission-control-dashboard/tests/p7.test.ts` (**20/20 tests PASS**), kèm kiểm thử live browser E2E đầy đủ. |
| **R-03** | **Confirmed & Fixed** | Chỉ có 2 cặp JSON/CSV lịch sử P5 (100 & 1.000 records), chưa có raw campaign 10.000 và chưa đủ 3 lượt độc lập/dataset. | Chạy chiến dịch Release chính thức `p7-release-20261205` (Client & Server Release, máy tĩnh): thu đủ **9/9 lượt hợp lệ** (3×100, 3×1.000, 3×10.000), lưu đầy đủ 9 cặp JSON/CSV thô và `docs/benchmark/campaign-manifest.json`. |
| **R-04** | **Confirmed & Fixed** | `useTransfer.finish()` giữ nguyên `frame.phase = "sending"` khi hủy/lỗi; `TransferDiagram` không nhận `phase`/`active` nên `isRunning` vẫn `true`. | Tách vòng đời hook (`active`, `phase`) khỏi `lastFrame` qua hàm thuần `deriveTransferDiagramState` (`diagramState.ts`), truyền vào `TransferDiagram`, xử lý race khi `cancel()` sau `terminalReceived`. Kiểm chứng bằng unit test (`p7.test.ts`) và live browser cancel tại chunk `17/128` (`docs/p7/screenshots/transfer-cancel-r04.png`). |
| **R-05** | **Confirmed & Fixed** | `useLiveLane` không cập nhật watermark khi `paused=true` (có thể phát lại event cuối lúc Resume); `dispose()` gọi `listeners.clear()` nguy hiểm với React 19 `StrictMode`; `StreamingDiagram` đổi `resetScope`/`eventKey` từ `connecting` sang `streamId` gây mở đôi. | Thêm `store.observe(eventKey)` khi paused, bỏ `listeners.clear()` trong `dispose()`, thêm `runSeq` đơn điệu trong `useTelemetry` & `deriveStreamingLaneParams` bảo đảm đúng 1 opening token/watch run. Kiểm chứng bằng 4 unit test (`p7.test.ts`) và live browser Pause/Resume visuals (`143 → 148` messages trong lúc pause hình). |
| **R-06** | **Confirmed & Fixed** | `BidirectionalDiagram` dùng `lastSubmitted.action` chưa xác nhận để gán nhãn cho `commandsWritten`. | Thêm `deriveBidirectionalOutgoingLabel`: chỉ hiện tên action từ server ACK khi `acksRead === commandsWritten` khớp 1:1, ngược lại hiển thị trung tính `Lệnh #n` / `Cmd #n`; giữ nguyên thẻ ACK thật. Kiểm chứng bằng unit test và live Bidi session. |
| **R-07** | **Confirmed & Fixed** | Hard reload trước đây báo 404 `/favicon.ico`; viewport `768` & `1920` chưa ghi nhận đầy đủ. | Tạo mới `public/favicon.svg` (vector `gR` Paper UI sắc nét mọi DPI) và `public/favicon.ico` (32×32) + gắn `<link rel="icon">` trong `index.html` → **0 lỗi 404**; kiểm chứng đầy đủ 375/768/1280/1920 và 1280×720 Presentation. |

### Vấn đề bổ sung phát hiện và khắc phục trong quá trình thực thi P7
1. **Loopback proxy interference (P1 — Real Runtime):** Khi môi trường Windows có `http_proxy`/`https_proxy` mà không cấu hình `NO_PROXY=localhost`, .NET `SocketsHttpHandler` cố tạo proxy tunnel (`EstablishProxyTunnelAsync`) cho `https://localhost:*` làm lỗi `Grpc.Net.Client`. Đã khắc phục bằng `UseProxy = !uri.IsLoopback` (giữ nguyên xác thực chứng chỉ TLS 100%) trong `DemoHost`, `BenchmarkEngine` và test fixture.
2. **PowerShell `ConvertFrom-Json` lệch múi giờ UTC+7 (P1 — Real Script Test):** `stop-demo.ps1` ban đầu parse lại `startTimeUtc` bị lệch 7 giờ so với giờ địa phương khiến bỏ qua 3 PID. Đã sửa sang lưu epoch `startTimeUnixMs` nguyên thủy; kiểm chứng lại dừng sạch `3/3` PID (`Skipped: 0`).
3. **PowerShell `HttpClient.Send()` không hỗ trợ HTTP/2 đồng bộ (P1 — Real Script Test):** Đã chuyển sang `SendAsync($req).GetAwaiter().GetResult()` cho probe `/health/live` HTTP/2 exact trên `DemoService`.
4. **Rapid Theme Toggle `transition.finished` (P2 — UI-13 Hardening):** Bổ sung `.catch(() => {})` cho `transition.finished` trong `ThemeProvider.tsx`; kiểm chứng 5 lần bấm liên tiếp đạt 0 unhandled rejection.

---

## 3. Kết quả Build, Lint, Automated Tests & Ma trận BE / UI

### 3.1. Tổng hợp lệnh kiểm chứng cuối cùng (trên cây mã nguồn sau cùng)

| Lệnh | Loại kiểm thử | Kết quả | Exit Code |
|---|---|---|---:|
| `dotnet build MissionControl.sln -c Release --no-restore` | Full solution Release build | **PASS** (0 Warning, 0 Error, 6 projects) | `0` |
| `dotnet test MissionControl.sln -c Release --no-build --logger "console;verbosity=normal"` | Unit (14) + Live Kestrel HTTP/2 TLS Integration (11) | **PASS — 25/25 passed** | `0` |
| `npm.cmd ci` (`web/mission-control-dashboard`) | Clean lockfile install | **PASS** | `0` |
| `npm.cmd test` (`tests/p6_5.test.ts tests/p7.test.ts`) | Node 24 pure-logic & schema validation tests | **PASS — 20/20 passed (10 suites)** | `0` |
| `npm.cmd run lint` (`eslint .`) | Static lint & React 19 hooks rules | **PASS** (0 errors, 0 warnings) | `0` |
| `npm.cmd run build` (`tsc -b && vite build`) | TypeScript + Vite 8 production bundle | **PASS** | `0` |
| `scripts/start-demo.ps1 -NoBuild` + `smoke-test.ps1` + `stop-demo.ps1` | Real Windows lifecycle verification | **PASS** (9/9 smoke checks, 3/3 clean stop) | `0` |
| Live Browser E2E (`http://localhost:5173` ↔ DemoHost ↔ DemoService) | Real Chrome DevTools E2E + Visual QA | **PASS** (UI-01..UI-13, 0 app console errors, 0 404s) | `0` |

### 3.2. Ma trận Backend & Native RPC (BE-01 – BE-16)

| ID | Kịch bản | Trạng thái | Phân loại | Test / Bằng chứng thực thi |
|---|---|---|---|---|
| **BE-01** | RobotEngine default/reset, monotonic sequence, snapshot isolation | **PASS** | Unit (deterministic) | `RobotEngineTests.BE01_DefaultAndReset_...` |
| **BE-02** | Start → Advance → Pause → Resume → Completed, multi-waypoint large delta | **PASS** | Unit (deterministic) | `RobotEngineTests.BE02_StartAdvancePauseResumeToCompletion_...` & `BE02_LargeSingleDelta_...` |
| **BE-03** | Invalid control commands → rejected ACK preserving state & CommandId | **PASS** | Unit (deterministic) | `RobotEngineTests.BE03_InvalidControlCommands_...` |
| **BE-04** | Native Unary R1/R9 NotFound + Gateway HTTP 200/404 + `/health/*` | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE04_NativeUnaryAndGateway_...` |
| **BE-05** | Native Server Streaming, cancel/dispose, engine advances without watcher | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE05_NativeServerStreaming_...` |
| **BE-06** | Native Bidi telemetry before cmd, Reset/Start/Pause/Resume ACKs, Paused telemetry | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE06_BE07_NativeBidi_...` |
| **BE-07** | Half-close `CompleteAsync` to EOF without stopping robot + Cancel abort | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE06_BE07_NativeBidi_...` |
| **BE-08** | Upload A (1 MiB Unary OK + exact SHA-256) | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE08_UploadA_1MiBUnarySucceedsWithVerifiedSha256` |
| **BE-09** | Upload B (8 MiB Unary → `ResourceExhausted` từ limit 4 MiB) | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE09_UploadB_8MiBUnaryRejectedWithResourceExhausted` |
| **BE-10** | Upload C (128×64 KiB chunked OK + SHA-256 khớp) | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE10_UploadC_8MiBChunked128x64KiBSucceedsWithExactSha256` |
| **BE-11** | Upload D (1 chunk 8 MiB streaming → `ResourceExhausted`) | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE11_UploadD_Single8MiBChunkInClientStreamingRejectedWithResourceExhausted` |
| **BE-12** | Invalid inputs: empty Unary/stream/chunk, duplicate index (`InvalidArgument`), >8 MiB (`OutOfRange`) | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE12_InvalidTransferInputs_...` |
| **BE-13** | Cancel mid-Upload C → `Cancelled`, subsequent Upload C succeeds | **PASS** | Real Kestrel HTTP/2 TLS | `NativeGrpcIntegrationTests.BE13_CancelMidChunkedUpload_...` |
| **BE-14** | Benchmark dataset parity (100/1000/10000) HTTP/2 exact TLS + unsupported 400/`InvalidArgument` | **PASS** | Unit + Real Kestrel HTTP/2 TLS | `BenchmarkUnitTests.BE14_*` + `NativeGrpcIntegrationTests.BE14_LiveBenchmarkEndpoints_...` |
| **BE-15** | Benchmark `Summarize` (median/p95/errors/rate/bytes) & CSV invariant escaping | **PASS** | Unit (deterministic) | `BenchmarkUnitTests.BE15_Summarize_...` & `BE15_ExportCsv_...` |
| **BE-16** | Benchmark gateway overlap → `409 Conflict`, service stop → real 503/502, restart recovery | **PASS** | Real Kestrel HTTP/2 TLS + DemoHost | `NativeGrpcIntegrationTests.BE16_BenchmarkGateway_OverlapReturns409AndRecoversAfterServiceRestart` |

### 3.3. Ma trận Gateway, UI & P6.5 Regression (UI-01 – UI-13)

| ID | Kịch bản | Trạng thái | Phân loại | Bằng chứng thực thi |
|---|---|---|---|---|
| **UI-01** | Clean first load VI+Light, invalid/blocked storage fallback, reload persistence | **PASS** | Unit + Real Browser | `p6_5.test.ts` + Live Chrome clear storage reload (`lang="vi"`, `data-theme="light"`) |
| **UI-02** | 8 trang × VI/EN × Light/Dark, contrast, raw diagnostics preserved | **PASS** | Unit + Real Browser | Dictionary parity test + Live Chrome inspection across pages & themes |
| **UI-03** | Unary pending/success/error, toggle không phát thêm RPC | **PASS** | Real Browser + Backend | Live `GET /api/robots/R1 [200]`, giữ nguyên 1 request qua VI↔EN & Light↔Dark; recovery đã xác minh ở BE-16 |
| **UI-04** | WatchTelemetry live, Stream ID không đổi khi toggle, Stop sạch | **PASS** | Real Browser + Backend | Stream ID `867f965d53af46dd90655fd5261be22d` không đổi khi đổi VI→EN & Light→Dark (`220 → 259` frames) |
| **UI-05** | Bidi live Reset/Start/Pause/Resume, telemetry vẫn tăng khi Paused, End Session | **PASS** | Real Browser + Backend | Session `8573b18e079b4ebaa0a96f07cc1eb1d3`, Paused telemetry `89 → 94`, ACK ID `adf9ddd3-...`, `Completed` |
| **UI-06** | Pause visuals giữ stream/counter thật, Resume không replay burst, single open token | **PASS** | Unit + Real Browser | `p7.test.ts` R-05 (4 tests) + Live Pause visuals (`143 → 148` messages khi paused) |
| **UI-07** | Transfer A/B/C/D live, SHA-256, mid-stream cancel R-04 không báo đang gửi | **PASS** | Unit + Real Browser | Live A (`OK`), B (`ResourceExhausted`), C cancel tại `17/128` (`Đã dừng`), C full `128/128` (`ĐÃ XÁC MINH`), D (`ResourceExhausted`) |
| **UI-08** | Guided Learning Play/Pause/Resume/Replay/speed/reduced-motion/toggle preserve | **PASS** | Unit + Real Browser | `p6_5.test.ts` reducer tests + Live Step 2/4 Play→Pause→Resume→Replay + EN→VI giữ nguyên Bước 2/4 |
| **UI-09** | Protobuf Inspector `R1`, `Đ`, rỗng, 128 ASCII (`80 01`), đối chiếu .NET | **PASS** | Unit (.NET + Node) + Real Browser | `RobotEngineTests.UI09_CrossCheck`, `p7.test.ts`, Live Chrome verified all 4 inputs |
| **UI-10** | PerformanceLab Live + Recorded Mode + validation + export + state isolation | **PASS** | Unit + Real Browser | Live `100` (`0e819c53...`), Recorded `1.000` (`967f0857...`) & `10.000` (`5fcf2047...`), Live Run ID giữ nguyên khi chuyển qua lại; `p7.test.ts` validation tests |
| **UI-11** | Rapid actions, Cancel rồi Run, điều hướng dọn dẹp kết nối | **PASS** | Real Browser + Backend | Live cancel C rồi re-run C thành công 128/128; chuyển đổi liên tục giữa 8 Lab với 0 leak/lỗi |
| **UI-12** | Visual QA 375/768/1280/1920 & 1280×720 Presentation, mobile drawer, 0 console/404 errors | **PASS** | Real Browser | `scrollWidth <= innerWidth` mọi viewport, mobile drawer mở/đóng sạch, 0 app errors, 0 404s |
| **UI-13** | Rapid Theme Toggle 5 lần liên tiếp, không unhandled rejection, không mất state | **PASS** | Real Browser | 5 click liên tiếp, `data-theme` khớp `localStorage`, `window.__qaUnhandledRejections: []` |

---

## 4. Benchmark Evidence & Recorded Mode (P7.2)

- **Manifest chiến dịch:** [docs/benchmark/campaign-manifest.json](../benchmark/campaign-manifest.json)
- **Tài liệu đầy đủ:** [methodology.md](../benchmark/methodology.md) · [environment.md](../benchmark/environment.md) · [summary.md](../benchmark/summary.md)
- **Cấu hình & Máy đo:** `HP Laptop 15s-fq2xxx` (Intel Core i5-1135G7 4C/8T, 8 GiB RAM, Windows 11 Build 26300, `.NET SDK 11.0.100`), **Release cả Client (`BenchmarkCli`) và Server (`DemoService`)**, HTTP/2 + TLS, không nén, `concurrency = 1`, `R1 Idle`, không mở trình duyệt/stream.
- **Kết quả chiến dịch `p7-release-20261205` (9/9 lượt hợp lệ, 0 lượt lỗi):**
  - **100 bản ghi** (`9.992 B` JSON vs `4.817 B` Protobuf, `-51,79%`): REST run p50 median `1,723 ms` (`1,315–2,063`), gRPC run p50 median `1,516 ms` (`1,173–1,937`). *(Ở Run 3, REST p95 `3,061 ms` thấp hơn gRPC p95 `3,999 ms` — được ghi nhận trung thực.)*
  - **1.000 bản ghi** (`100.889 B` vs `49.097 B`, `-51,34%`): REST run p50 median `13,197 ms` (`8,458–20,668`), gRPC run p50 median `4,881 ms` (`2,878–10,059`).
  - **10.000 bản ghi** (`1.018.852 B` vs `492.167 B`, `-51,69%`): REST run p50 median `30,444 ms` (`29,106–42,797`), gRPC run p50 median `11,428 ms` (`9,241–16,887`).
- **Recorded Benchmark Mode:** Đóng gói 3 báo cáo chọn theo quy tắc công khai (lượt hợp lệ có `gRPC p50` gần trung vị dataset nhất) trong `web/mission-control-dashboard/public/recorded-benchmarks/` (`35837550...`, `967f0857...`, `5fcf2047...`), hỗ trợ import JSON cục bộ có kiểm định runtime (`benchmarkValidation.ts`), xem offline không cần backend, không bao giờ tự chuyển từ Live sang Recorded.

---

## 5. Vận hành Windows, Visual QA Screenshots & Tài liệu Seminar

- **Scripts đã kiểm thử thật trên Windows 11:**
  - `scripts/start-demo.ps1`: Preflight SDK/Node/lockfile/HTTPS cert/port conflict, chạy từ mọi CWD, poll HTTP/2 TLS `/health/live` & `/health/ready`, rollback tự động nếu lỗi giữa chừng.
  - `scripts/smoke-test.ps1`: 9/9 kiểm tra PASS không làm thay đổi trạng thái `R1`.
  - `scripts/stop-demo.ps1`: Xác minh ProcessName + `CommandLine` + `startTimeUnixMs`, dừng theo thứ tự ngược (`Dashboard → DemoHost → DemoService`), kiểm chứng giải phóng 7101/5100/5173.
  - `scripts/run-benchmark-campaign.ps1`: Tự quản lý `DemoService` Release, chạy 3×3 lượt CLI tuần tự, xác thực tính toàn vẹn và xuất `campaign-manifest.json`.
- **Bộ 11 ảnh nghiệm thu P7 (`docs/p7/screenshots/`):**
  1. `home-vi-light-1280.png` (Home · VI · Light · 1280×800)
  2. `home-en-dark-1920.png` (Home · EN · Dark · 1920×1080)
  3. `tablet-768.png` (Home · VI · Light · 768×1024)
  4. `mobile-375.png` (Home + mobile drawer · VI · Light · 375×812)
  5. `guided-server-dark.png` (Guided Learning Step 2 · VI · Dark · 1280×800)
  6. `bidi-live-vi-light.png` (Bidi live Paused + ACK · VI · Light · 1280×800)
  7. `transfer-cancel-r04.png` (Transfer C mid-stream cancel tại 17/128 · VI · Light · 1280×800)
  8. `transfer-chunked-ok-dark.png` (Transfer C OK 128/128 + SHA-256 comparison · EN · Dark · 1280×800)
  9. `performance-live-vi-light.png` (Performance Lab Live 100 records · VI · Light · 1280×800)
  10. `performance-recorded-vi-light.png` (Performance Lab Recorded 1.000 records banner · VI · Light · 1280×800)
  11. `performance-recorded-en-dark-presentation.png` (Performance Lab Recorded 10.000 · EN · Dark · 1280×720 Presentation)
- **Video ghi phiên duyệt thật (lưu ngoài git theo quy ước không commit video lớn):**
  - Toàn bộ phiên E2E trình duyệt (gồm Bidi Pause/Resume, Transfer B/C/D + cancel R-04, Performance Live & Recorded) đã được ghi lại thành clip MP4 trong artifact phiên làm việc (`C:/Users/lemin/.gemini/antigravity/brain/4e4c4003-d92d-4fcb-ac34-754f5426f2db/recording.mp4` và `recording_2.mp4`, nhãn `Recorded demo`); người trình bày có thể chép ra ổ cục bộ làm dự phòng nếu cần.
- **Gói tài liệu Seminar:** [README.md](../../README.md) · [architecture.md](../architecture.md) · [demo-script.md](../seminar/demo-script.md) · [preflight-checklist.md](../seminar/preflight-checklist.md) · [technical-qa.md](../seminar/technical-qa.md).

---

## 6. Definition of Done — Kiểm điểm cuối cùng

- [x] Baseline `ffd17cc` xác nhận; R-01–R-07 đã tái hiện/xác minh và sửa dứt điểm; không regression P1–P6.5.
- [x] Full solution Release build (`0 Warning`, `0 Error`, exit `0`); `.NET` test `25/25 PASS`; frontend `npm ci`, `npm test` (`20/20 PASS`), `lint` (`0 errors`), `build` (`exit 0`); live browser E2E PASS toàn diện.
- [x] BE-01–BE-16 và UI-01–UI-13 đều đạt PASS với backend thật, không fake success, không assert ngưỡng latency tuyệt đối.
- [x] Chiến dịch Release đủ 3 dataset × 3 valid runs (9/9 lượt hợp lệ), giữ nguyên raw JSON/CSV, manifest, methodology và environment.
- [x] Recorded Mode dùng nguồn thật từ chiến dịch Release, gắn băng rôn nổi bật, kiểm định runtime chặt chẽ, export giữ schema thô, hoạt động offline không cần backend; Live Mode vẫn là mặc định.
- [x] Script `start-demo.ps1`, `stop-demo.ps1`, `smoke-test.ps1`, `run-benchmark-campaign.ps1` đã chạy thực tế trên Windows 11, preflight an toàn, rollback/dừng sạch theo PID + startTimeUnixMs.
- [x] Visual QA đủ 375/768/1280/1920 & 1280×720 Presentation × VI/EN × Light/Dark, rapid theme toggle, 0 lỗi console ứng dụng, 0 404 favicon, 11 ảnh P7 thật.
- [x] Đủ `README.md`, `docs/architecture.md`, `docs/benchmark/*`, `docs/seminar/*` đúng 100% mã nguồn thực tế.
- [x] `docs/p7/implementation-report.md` hoàn chỉnh, không còn blocker P0.

---

## 7. Quyết định kỹ thuật & Hạn chế còn tồn tại

- **Quyết định kỹ thuật chủ động:**
  - Dùng `UseProxy = !uri.IsLoopback` thay vì tắt xác thực TLS để bảo vệ kết nối gRPC loopback trên máy Windows có proxy/VPN mà vẫn giữ nguyên kiểm tra chứng chỉ HTTPS.
  - Dùng `public/recorded-benchmarks/manifest.json` + 3 file JSON tĩnh nguyên bản (~39 KiB/file) cho Recorded Fallback để xem được 100% offline khi tắt backend.
  - Không thêm CI workflow `.github/workflows/ci.yml` vì máy chủ GitHub Runner Linux tiêu chuẩn chưa có chứng chỉ dev-certs trusted sẵn cho suite Kestrel TLS và không yêu cầu bắt buộc trong P7.
- **Hạn chế đã ghi nhận minh bạch:**
  - Hệ thống phục vụ demo cục bộ một người thuyết trình (`localhost`), không thiết kế cho triển khai production hay nhiều người dùng đồng thời.
  - Benchmark phản ánh workload `robot-batch-v1` với `concurrency = 1` trên một laptop Windows duy nhất (đã ghi rõ biến thiên đuôi ở Run 2 mức 1.000 và việc REST p95 thấp hơn gRPC p95 ở Run 3 mức 100).
  - Nếu máy người dùng chạy `dotnet restore` lần đầu trên mạng bị chặn chứng chỉ NuGet ngoài, hãy dùng bản cache đã có hoặc kiểm tra chứng chỉ hệ thống trước khi restore; sau khi đã restore/build, toàn bộ quá trình demo chạy 100% offline.

**Kết luận nghiệm thu:** **`DEMO READY`** — toàn bộ các cổng Definition of Done của P7 đã đạt bằng kết quả kiểm thử và bằng chứng thực thi thật.
