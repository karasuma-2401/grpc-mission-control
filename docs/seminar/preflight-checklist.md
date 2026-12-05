# Preflight Checklist & Quy trình Xử lý Sự cố Seminar

Checklist thực hành cho thành viên phụ trách máy trình chiếu trước giờ thuyết trình **15–30 phút**.

---

## 1. Kiểm tra trước buổi demo (Offline-ready sau khi cài đặt)

- [ ] **Nguồn điện & Chế độ hiệu năng:** Cắm sạc laptop, chọn Power Mode *Balanced* hoặc *Best Performance* (tránh *Battery Saver* gây giật độ trễ benchmark).
- [ ] **Độ phân giải máy chiếu:** Kiểm tra hiển thị ở `1280×720` hoặc `1920×1080`, zoom trình duyệt `100%`.
- [ ] **Đóng ứng dụng nền nặng:** Tắt IDE nặng, Docker/VM không cần thiết, trình tải xuống và các tab trình duyệt thừa để benchmark ổn định.
- [ ] **Kiểm tra nhánh & mã nguồn sạch:**
  ```powershell
  git status
  dotnet --version          # kỳ vọng 11.0.100 (theo global.json)
  node --version            # kỳ vọng v24.x
  ```
- [ ] **Kiểm tra chứng chỉ HTTPS dev cục bộ:**
  ```powershell
  dotnet dev-certs https --check --trust
  ```
  *(Nếu báo chưa tin cậy, chạy `dotnet dev-certs https --trust` và xác nhận hộp thoại Windows.)*
- [ ] **Khởi động sạch hệ thống (không cần Internet nếu đã build sẵn):**
  ```powershell
  pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/stop-demo.ps1
  pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/start-demo.ps1 -NoBuild
  ```
- [ ] **Chạy kiểm tra nhanh (Smoke Test):**
  ```powershell
  pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/smoke-test.ps1
  ```
  Kỳ vọng: **9/9 checks passed** (ports `7101`, `5100`, `5173`, `/health/live`, `/health/ready`, Unary `R1` 200, `R9` 404, favicon 200, Vite proxy, 3 báo cáo Recorded).
- [ ] **Kiểm tra nhanh trên trình duyệt (`http://localhost:5173`):**
  - Mặc định hiển thị **Tiếng Việt (VI) + Giao diện sáng (Light)** (hoặc chọn **Dark** nếu phòng chiếu rất tối).
  - Bấm thử **Lấy Snapshot** ở `Unary RPC` xác nhận robot `R1` trả về trạng thái `Sẵn sàng` (`Idle`), mở F12 Console xác nhận **0 lỗi từ ứng dụng**.
  - Kiểm tra nút **Chế độ trình chiếu (Presentation Mode)** ẩn sidebar gọn gàng.
  - Mở `Thí nghiệm hiệu năng` → kiểm tra tab **Kết quả đã ghi** hiển thị đủ 3 báo cáo đóng gói (`100`, `1.000`, `10.000` bản ghi), sau đó chuyển lại mặc định **Đo trực tiếp** để sẵn sàng demo live.
- [ ] **Đưa hệ thống về trạng thái sạch trước khi bước lên bục:** Đảm bảo không còn stream telemetry/control nào đang chạy, robot `R1` ở trạng thái `Idle`, đứng tại trang `Tổng quan`.
- [ ] **Kiểm tra phương án dự phòng cục bộ:**
  - Ảnh chụp nghiệm thu thật sẵn có trong `docs/p7/screenshots/` (11 ảnh) và `docs/p6.5/screenshots/` (13 ảnh).
  - 3 báo cáo chiến dịch Release đóng gói sẵn trong `web/mission-control-dashboard/public/recorded-benchmarks/` (xem được ngay cả khi tắt backend).
  - Nếu cần video dự phòng cục bộ, chuẩn bị sẵn tệp quay màn hình từ ứng dụng chạy thật (gắn nhãn rõ `Recorded demo`).

---

## 2. Quy trình xử lý sự cố ngay trên sân khấu (Failure Playbook)

| Tình huống | Hành động chuẩn (bình tĩnh, minh bạch) |
|---|---|
| **Backend (`DemoService`/`DemoHost`) bị ngắt đột ngột** | 1. Thông báo ngắn gọn: *"Dịch vụ cục bộ vừa ngắt, mình khởi động lại nhanh 1 lần."*<br>2. Chạy đúng 1 lần: `pwsh -File scripts/stop-demo.ps1; pwsh -File scripts/start-demo.ps1 -NoBuild`.<br>3. Nếu sau 1 lần vẫn chưa lên, **không tốn thời gian debug trên sân khấu**: chuyển thẳng sang các phần chạy hoàn toàn trên trình duyệt (**Protobuf Inspector**, **Guided Learning** ở từng Lab, và **Recorded Benchmark Mode** có nhãn `ĐÃ GHI`) kết hợp ảnh chụp thật trong `docs/p7/screenshots/`. |
| **Live Benchmark quá chậm hoặc trả lỗi / `INVALID`** | 1. Bấm **Hủy** (không chạy đồng thời CLI hoặc bấm chạy lặp lại liên tục).<br>2. Nêu rõ trạng thái lỗi thật với khán giả.<br>3. Chủ động chuyển sang **Kết quả đã ghi (Recorded results)**, chọn dataset `1.000` hoặc `10.000` từ chiến dịch `p7-release-20261205` và chỉ rõ băng rôn `ĐÃ GHI — Không phải phép đo hiện tại`. |
| **Lỡ chạy Benchmark trong lúc quên đóng stream hoặc robot đang chạy** | Đóng stream, Reset robot về `Idle` rồi chạy lại benchmark (hoặc ghi nhận rõ nhiễu tải nền khi giải thích). |
| **Mất kết nối Internet phòng học** | **Không ảnh hưởng:** toàn bộ demo (DemoService, DemoHost, Vite, Guided Learning, Protobuf Inspector, 3 báo cáo Recorded) chạy 100% trên `localhost` sau khi đã setup trước buổi học. |
| **Sau khi kết thúc buổi trình bày** | Chạy `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/stop-demo.ps1` để giải phóng toàn bộ tiến trình và cổng `7101`, `5100`, `5173`. |
