# Tổng hợp kết quả Chiến dịch Benchmark Release (P7.2)

- **Campaign ID:** `p7-release-20261205`
- **Manifest gốc:** [campaign-manifest.json](campaign-manifest.json)
- **Thời gian chạy (UTC):** `2026-12-05T15:03:19Z` – `2026-12-05T15:04:19Z`
- **Lệnh thực thi:** `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/run-benchmark-campaign.ps1 -CampaignId p7-release-20261205 -SkipBuild` (sau `dotnet build MissionControl.sln -c Release`)
- **Cấu hình Build:** Client (`BenchmarkCli`) = **Release**, Server (`DemoService`) = **Release**
- **Môi trường & Phương pháp:** Xem [environment.md](environment.md) và [methodology.md](methodology.md).
- **Tổng lượt chạy:** **9/9 lượt hợp lệ** (0 lượt lỗi, 0 lượt bỏ qua; mỗi lượt đủ 200 mẫu thô: 100 REST + 100 gRPC, 100/100 thành công, trùng khớp `datasetSha256` và kích thước phản hồi ổn định).

---

## 1. Thống kê giữa các lượt chạy (Run-to-Run Summary)

> **Lưu ý thống kê:** Giá trị `Median của run p50` và `Min–Max của run p50/p95` dưới đây là thống kê mô tả sự biến thiên **giữa 3 lượt chạy độc lập**, **không phải** bách phân vị gộp (pooled percentile) trên 300 mẫu thô.

| Dataset | Lượt hợp lệ | JSON Bytes | Protobuf Bytes | Chênh lệch kích thước | REST run p50 median (min–max) | gRPC run p50 median (min–max) | REST run p95 median (min–max) | gRPC run p95 median (min–max) |
|---|---:|---:|---:|---:|---|---|---|---|
| **100 bản ghi** | 3/3 | `9.992 B` | `4.817 B` | **-51,79%** | `1,723 ms` (`1,315–2,063`) | `1,516 ms` (`1,173–1,937`) | `4,540 ms` (`3,061–5,761`) | `4,024 ms` (`3,999–5,134`) |
| **1.000 bản ghi** | 3/3 | `100.889 B` | `49.097 B` | **-51,34%** | `13,197 ms` (`8,458–20,668`) | `4,881 ms` (`2,878–10,059`) | `27,561 ms` (`15,799–135,865`) | `17,381 ms` (`5,269–74,855`) |
| **10.000 bản ghi** | 3/3 | `1.018.852 B` | `492.167 B` | **-51,69%** | `30,444 ms` (`29,106–42,797`) | `11,428 ms` (`9,241–16,887`) | `98,844 ms` (`84,164–118,693`) | `23,771 ms` (`23,390–52,311`) |

**Mã băm SHA-256 tập dữ liệu (nhất quán 100% trên cả 3 lượt cùng dataset):**
- `100`: `DA01476C0F1EB780984E462C256B790F1D624803EB20282EED3D038A00D1AA4C`
- `1.000`: `3ADB82F2104B998E40EA387D2CC6DD331305AD319FF460440BFBD0242D44C669`
- `10.000`: `CFCED36F16A11F93FDA0705D7A0A50FDE0FF81DBE509F78FBD310233D9BE0CEE`

---

## 2. Chi tiết từng lượt chạy độc lập (Tất cả 9 lượt thô)

| Dataset | Run | Run ID | Hợp lệ | REST p50 (ms) | REST p95 (ms) | REST Mean (ms) | REST req/s | gRPC p50 (ms) | gRPC p95 (ms) | gRPC Mean (ms) | gRPC req/s | Artifacts gốc |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 100 | 1★ | `35837550c9de...` | PASS | 1,723 | 4,540 | 2,207 | 453,06 | 1,516 | 4,024 | 1,894 | 528,08 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-100-35837550c9de499d9f79fe661f5d12be.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-100-35837550c9de499d9f79fe661f5d12be.csv) |
| 100 | 2 | `71731dd2eb84...` | PASS | 2,063 | 5,761 | 2,661 | 375,83 | 1,937 | 5,134 | 2,450 | 408,21 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-100-71731dd2eb84491caeb1e4c410ba52be.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-100-71731dd2eb84491caeb1e4c410ba52be.csv) |
| 100 | 3 | `58c7d73c4d93...` | PASS | 1,315 | **3,061** | **1,710** | **584,80** | 1,173 | 3,999 | 1,715 | 583,19 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-100-58c7d73c4d9347f498734f338105c127.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-100-58c7d73c4d9347f498734f338105c127.csv) |
| 1.000 | 1 | `5e4b6e8695ab...` | PASS | 8,458 | 15,799 | 9,507 | 105,18 | 2,878 | 5,269 | 3,415 | 292,85 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-1000-5e4b6e8695ab4471b9dd8d6b61d8299e.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-1000-5e4b6e8695ab4471b9dd8d6b61d8299e.csv) |
| 1.000 | 2 | `39a37ce53555...` | PASS | 20,668 | 135,865 | 36,338 | 27,52 | 10,059 | 74,855 | 22,940 | 43,59 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-1000-39a37ce535554c6fae8986dab10d3836.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-1000-39a37ce535554c6fae8986dab10d3836.csv) |
| 1.000 | 3★ | `967f08574ff3...` | PASS | 13,197 | 27,561 | 14,498 | 68,98 | 4,881 | 17,381 | 7,067 | 141,50 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-1000-967f08574ff342acbad6ac70ee16af9f.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-1000-967f08574ff342acbad6ac70ee16af9f.csv) |
| 10.000 | 1 | `ce7f8eb6823a...` | PASS | 42,797 | 98,844 | 52,579 | 19,02 | 16,887 | 52,311 | 22,657 | 44,14 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-10000-ce7f8eb6823a42fb9f3c24fa4942e369.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-10000-ce7f8eb6823a42fb9f3c24fa4942e369.csv) |
| 10.000 | 2 | `22569757108b...` | PASS | 30,444 | 118,693 | 45,535 | 21,96 | 9,241 | 23,390 | 11,421 | 87,56 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-10000-22569757108b490181e0cfad21a5635a.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-10000-22569757108b490181e0cfad21a5635a.csv) |
| 10.000 | 3★ | `5fcf20471afb...` | PASS | 29,106 | 84,164 | 38,338 | 26,08 | 11,428 | 23,771 | 12,284 | 81,41 | [JSON](../../benchmark-results/p7-release-20261205/benchmark-10000-5fcf20471afb4046a6b996335bfd37db.json) · [CSV](../../benchmark-results/p7-release-20261205/benchmark-10000-5fcf20471afb4046a6b996335bfd37db.csv) |

*(Ký hiệu ★ đánh dấu lượt được chọn đóng gói cho Recorded Benchmark Mode theo quy tắc công khai bên dưới.)*

---

## 3. Phân tích khách quan (chỉ áp dụng cho workload đã đo)

1. **Kích thước payload tuần tự hóa:** Protobuf gọn hơn JSON khoảng **51,3%–51,8%** một cách tất định trên cả ba kích thước (`4.817 B` vs `9.992 B`; `49.097 B` vs `100.889 B`; `492.167 B` vs `1.018.852 B`), vì bỏ tên trường lặp lại theo từng bản ghi và mã hóa số theo chuẩn nhị phân. Đây chỉ là kích thước payload tuần tự hóa, không phải toàn bộ lưu lượng tầng mạng.
2. **Độ trễ khi payload nhỏ (`100` bản ghi):** Hai giao thức chênh lệch rất nhỏ (~`0,1–0,2 ms` ở `p50`). Đặc biệt ở **Run 3**, REST có `p95` (`3,061 ms`), `mean` (`1,710 ms`) và `effective req/s` (`584,80`) **tốt hơn gRPC** (`p95 = 3,999 ms`, `mean = 1,715 ms`, `583,19 req/s`). Điều này cho thấy với thông điệp nhỏ trên mạng cục bộ, chi phí cố định của HTTP/2/OS scheduling có thể lấn át lợi thế định dạng nhị phân.
3. **Độ trễ khi payload lớn hơn (`1.000` và `10.000` bản ghi):** Khi chi phí serialize/deserialize JSON tăng tuyến tính theo số bản ghi, gRPC/Protobuf cho `p50` thấp hơn khoảng **2,1×–2,9×** ở `1.000` bản ghi và **2,5×–3,3×** ở `10.000` bản ghi trong chiến dịch này.
4. **Biến thiên đuôi (`p95`) & tải OS:** Run 2 của `1.000` bản ghi xuất hiện đột biến đuôi (`p95` REST `135,865 ms`, gRPC `74,855 ms`) do nhiễu bộ lập lịch/GC trên laptop Windows chạy đơn máy; mẫu này vẫn được giữ nguyên trạng trong manifest để phản ánh trung thực độ biến động thực tế.

---

## 4. Quy tắc chọn báo cáo cho Recorded Benchmark Mode

Để tránh chọn thiên lệch (cherry-picking), 3 báo cáo đóng gói sẵn trong `web/mission-control-dashboard/public/recorded-benchmarks/` được chọn tự động bằng quy tắc công khai:

> **Quy tắc:** Trong các lượt hợp lệ của mỗi dataset thuộc chiến dịch `p7-release-20261205`, chọn lượt có `gRPC p50` **gần nhất với trung vị `gRPC p50` của dataset đó** (nếu hòa thì chọn `runIndex` sớm hơn).

- **100 bản ghi:** `35837550c9de499d9f79fe661f5d12be` (Run 1)
- **1.000 bản ghi:** `967f08574ff342acbad6ac70ee16af9f` (Run 3)
- **10.000 bản ghi:** `5fcf20471afb4046a6b996335bfd37db` (Run 3)

---

## 5. Đối chiếu tư liệu lịch sử P5 (không gộp vào chiến dịch P7)

Hai cặp báo cáo P5 cũ vẫn được giữ nguyên trạng trong `benchmark-results/` làm mốc lịch sử (chạy ở phiên trước P7):
- `benchmark-100-7ab0113ff9b84d428ff3fcdcd19c3769.json`: JSON `9.992 B` (p95 `21,57 ms`), Protobuf `4.817 B` (p95 `118,21 ms`) — một ví dụ lịch sử nữa cho thấy ở mức 100 bản ghi, REST hoàn toàn có thể có `p95` thấp hơn gRPC.
- `benchmark-1000-f1c085f85ab84a528616a29a3c26e19b.json`: JSON `100.889 B` (p95 `30,07 ms`), Protobuf `49.097 B` (p95 `17,65 ms`).
