# Môi trường đo Benchmark (Benchmark Environment)

Thông số dưới đây được ghi nhận trực tiếp bằng công cụ hệ thống (`Win32_ComputerSystem`, `Win32_Processor`, `Win32_OperatingSystem`, `dotnet --version`, `git rev-parse`) tại thời điểm chạy chiến dịch chính thức `p7-release-20261205`.

---

## 1. Phần cứng & Hệ điều hành

| Thuộc tính | Giá trị ghi nhận thực tế |
|---|---|
| Máy chạy Client & Server | Cùng máy cục bộ (`localhost`): **HP Laptop 15s-fq2xxx** |
| CPU | **11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz** |
| Số nhân / luồng | **4 nhân vật lý / 8 luồng logic** |
| RAM | **8 GiB** (~7,65 GiB khả dụng / `8.215.101.440 B`) |
| Hệ điều hành | **Microsoft Windows 11 Home Single Language (Build 26300)** |

## 2. Runtime, Toolchain & Mã nguồn

| Thuộc tính | Giá trị ghi nhận thực tế |
|---|---|
| .NET SDK | **11.0.100** (khóa trong `global.json`) |
| .NET Runtime | **.NET 11.0.0** |
| Node.js / npm (chỉ dùng cho UI, không chạy trong lúc đo CLI) | **v24.14.1** / **11.11.0** |
| Nhánh Git | `dev` |
| Commit nền tại lúc chạy campaign | `ffd17cc92d9903e4339d1bf531da9cc748a84b0a60f98567847852c69d70a371` (cùng các thay đổi P7.1 chưa commit: `/health/live`, loopback `UseProxy`, CLI `--output`/`--endpoint`; không thay đổi thuật toán đo P5) |
| Cấu hình Build Client (`BenchmarkCli`) | **Release** (không debugger) |
| Cấu hình Build Server (`DemoService`) | **Release** (không debugger) |

## 3. Cấu hình mạng & Trạng thái cô lập

| Thuộc tính | Giá trị |
|---|---|
| Endpoint | `https://localhost:7101` |
| Giao thức & Bảo mật | **HTTP/2 over TLS** (chứng chỉ dev ASP.NET Core hợp lệ & được tin cậy `3525E1416903688319B6E427BC201861F9B68CCA`) |
| Proxy loopback | Tắt riêng cho địa chỉ loopback (`UseProxy = !_address.IsLoopback`) |
| Nén payload | Tắt (`No payload compression configured`) |
| Nguồn dữ liệu | `robot-batch-v1` tạo sẵn trên bộ nhớ `BenchmarkDataset` |
| Tải nền trong lúc đo | Không chạy Vite dev server, không chạy DemoHost, không mở trình duyệt/stream, robot `R1` ở trạng thái `Idle`, chạy tuần tự 1 tiến trình CLI tại một thời điểm |
| Thời điểm thực thi (UTC) | `2026-12-05T15:03:19Z` → `2026-12-05T15:04:19Z` |

> **Lưu ý khả năng so sánh:** Không gộp số liệu từ các máy khác nhau hoặc giữa bản `Debug` và bản `Release` vào cùng một bảng tổng hợp chiến dịch. Hai báo cáo lịch sử P5 trong `benchmark-results/` được tách riêng làm tư liệu tham khảo trong [summary.md](summary.md).
