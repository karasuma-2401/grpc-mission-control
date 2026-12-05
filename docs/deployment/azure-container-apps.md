# Triển khai Azure Container Apps + GHCR public

Hai **Container Apps riêng** trong cùng một ACA Environment, mỗi app có một container:

```text
Browser
  └─ HTTPS / WSS → demo-host ingress (external, transport: auto)
                     └─ HTTP :8080 → DemoHost + React wwwroot
                                        └─ HTTPS / HTTP/2 → demo-service internal FQDN
                                                              └─ h2c :8080 → DemoService
```

ACA cấp domain `azurecontainerapps.io` và terminate TLS tại ingress. Ingress hỗ trợ gRPC và WebSockets; internal ingress cho phép các app trong cùng environment gọi nhau. Xem [ingress](https://learn.microsoft.com/en-us/azure/container-apps/ingress-overview) và [giao tiếp giữa các app](https://learn.microsoft.com/en-us/azure/container-apps/connect-apps).

React gọi `/api/*` và `/hubs/*` trên cùng origin. `DemoHost` phục vụ `dist/` qua `wwwroot`, `UseDefaultFiles()` và `UseStaticFiles()`. Vite proxy vẫn phục vụ việc phát triển local; bản deploy không chạy Vite.

## 1. Build và publish image lên GHCR

Workflow [container-images.yml](../../.github/workflows/container-images.yml) chỉ chạy khi được kích hoạt thủ công. Sau khi đưa thay đổi lên GitHub:

1. Mở repository → **Actions → Build GHCR images → Run workflow** trên branch chứa thay đổi.
2. Chờ cả hai job hoàn tất. Workflow build Linux `amd64`, .NET 11 Release và React production; không cần Docker trên máy cá nhân.
3. Lấy hai image reference ở phần Summary, có dạng:

   ```text
   ghcr.io/<owner>/<repository>/demo-service:sha-<full-commit-sha>
   ghcr.io/<owner>/<repository>/demo-host:sha-<full-commit-sha>
   ```

4. Vào trang **Packages** của owner/organization → mở **từng package** → **Package settings → Change visibility → Public**. Image mới mặc định private; repository public không tự bảo đảm package public. ACA cần pull ẩn danh vì template không chứa registry credentials. [Tài liệu GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

Workflow dùng `GITHUB_TOKEN` với `packages: write`, không cần PAT trong repo. Nếu organization chặn public package hoặc chặn GitHub Actions ghi package, cần điều chỉnh chính sách tương ứng trước.

Repository này dùng Git object format `sha256` (commit ID dài 64 ký tự). Workflow đặt `GIT_DEFAULT_HASH=sha256` ở bước checkout để Git khởi tạo đúng định dạng trước khi fetch. Nếu gặp `fatal: couldn't find remote ref <64-character-sha>` ngay tại `actions/checkout`, kiểm tra cấu hình này. Sau khi push bản sửa, chọn **Run workflow** trên nhánh `dev` để tạo lượt chạy mới; **Re-run jobs** của lượt cũ vẫn dùng workflow cũ.

Có thể build local từ **repository root** nếu Docker Engine đang chạy:

```powershell
docker build -f src/MissionControl.DemoService/Dockerfile -t ghcr.io/<owner>/<repository>/demo-service:<tag> .
docker build -f src/MissionControl.DemoHost/Dockerfile -t ghcr.io/<owner>/<repository>/demo-host:<tag> .
# Đăng nhập GHCR bằng credential manager hoặc docker login --password-stdin.
docker push ghcr.io/<owner>/<repository>/demo-service:<tag>
docker push ghcr.io/<owner>/<repository>/demo-host:<tag>
```

Thay toàn bộ placeholder bằng giá trị thật, dùng owner/repository viết thường. Hai Dockerfile dùng build context ở root; `.dockerignore` giới hạn context và loại `.env`, chứng chỉ, output build cùng cấu hình dev. Không đưa bí mật vào `appsettings.json` hoặc frontend vì image và tài nguyên frontend được công khai.

## 2. Deploy vào Azure

Cần PowerShell 7, [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli), subscription đang hoạt động và quyền tạo resource group/Container Apps. Script chỉ tạo ACA Environment và hai app Consumption; không tạo ACR, Log Analytics, database hay VNet riêng.

```powershell
az login
az account list --output table
az bicep install

pwsh -File scripts/deploy-azure.ps1 `
  -SubscriptionId '<subscription-id>' `
  -ResourceGroup 'rg-grpc-mission-control' `
  -Location 'japanwest' `
  -ServiceImage 'ghcr.io/<owner>/<repository>/demo-service:sha-<full-commit-sha>' `
  -HostImage 'ghcr.io/<owner>/<repository>/demo-host:sha-<full-commit-sha>'
```

Script kiểm tra Azure session, compile Bicep và xác minh pull image **ẩn danh** trước khi tạo tài nguyên. Sau đó đăng ký resource provider cần thiết và triển khai [main.bicep](../../infra/azure/main.bicep). Nếu region/subscription Student không có quota, chọn region được subscription hỗ trợ; lỗi quota cần xử lý ở Azure trước khi chạy lại.

Nếu gặp `RequestDisallowedByAzure` kèm thông báo giới hạn region, xem policy `Allowed resource deployment regions` trong Azure Portal → Policy → Assignments, rồi chọn `-Location` thuộc danh sách cho phép. Bản triển khai đã kiểm chứng của dự án dùng `japanwest` với `-NamePrefix grpc-demo`; danh sách region có thể khác ở subscription khác. Resource group đã tồn tại được giữ nguyên, kể cả khi location của group khác location triển khai app.

Các mặc định:

| Cấu hình | Giá trị |
|---|---|
| Region / NamePrefix | `japanwest` / `grpc-demo` |
| Tên app | `grpc-demo-service`, `grpc-demo-host` |
| Environment | `WorkloadProfiles` với profile `Consumption`, hỗ trợ ingress HTTP/2 |
| Cổng container | `8080`, chạy bằng non-root user của image .NET |
| Service ingress | Internal, `http2`, HTTPS bắt buộc |
| Host ingress | External, `auto`, HTTPS bắt buộc |
| `Grpc__ServiceUrl` | FQDN HTTPS nội bộ được lấy trực tiếp từ service resource |
| Tài nguyên mỗi app | `0.5` vCPU / `1 GiB` |
| Replicas mỗi app | Min `0`, max `1`, single active revision |
| Probes service | TCP cho cổng HTTP/2-only |
| Probes host | HTTP `/health/live`; readiness `/health/ready` gọi native gRPC |
| Log storage | Tắt (`destination: null`); có thể stream console logs theo nhu cầu |

Không dùng HTTP probe trực tiếp trên cổng HTTP/2-only của service; ACA không hỗ trợ gRPC probe. Readiness ở host kiểm tra phụ thuộc gRPC thật. [Tài liệu health probes](https://learn.microsoft.com/en-us/azure/container-apps/health-probes).

Script in `Dashboard: https://...azurecontainerapps.io`. Mở URL này để dùng dashboard. App vẫn là demo dùng chung robot `R1`, chưa có authentication. Trạng thái nằm trong RAM và sẽ reset khi replica restart, scale về 0 hoặc đổi revision; max replicas `1` tránh tách trạng thái và SignalR session giữa nhiều instance. Khi cập nhật revision vẫn cần chấp nhận stream bị ngắt và mở lại phiên.

## 3. Kiểm tra sau deploy

```powershell
pwsh -File scripts/smoke-test-azure.ps1 -BaseUrl 'https://<host-fqdn>'
```

Smoke test chờ cold start, kiểm tra readiness native gRPC, HTML/JS/CSS cùng origin, favicon, recorded manifest, Unary API, các route 404 và **SignalR WebSocket nhận telemetry thật**. Không đổi trạng thái robot hay chạy benchmark.

Kiểm tra thêm trong trình duyệt:

1. Server Streaming nhận telemetry liên tục.
2. Bidirectional: Start/Pause/Resume, End Session, Cancel.
3. Transfer Lab: A/C thành công, B/D nhận `ResourceExhausted` đúng giới hạn.
4. Performance Lab chạy Live và mở Recorded results.

Benchmark cloud bao gồm proxy ACA, TLS tới ingress và mạng giữa app; kết quả không tương đương benchmark localhost đã ghi. Đoạn ingress → container dùng h2c thay vì TLS; cả REST và gRPC vẫn đi cùng endpoint HTTP/2. Trường `Transport` hiện có của report mô tả kết nối từ benchmark client tới ingress, không chứng minh TLS xuyên suốt tới process Kestrel.

Đọc log khi gặp lỗi:

```powershell
az containerapp logs show --subscription '<subscription-id>' -g rg-grpc-mission-control -n grpc-demo-host --follow
az containerapp logs show --subscription '<subscription-id>' -g rg-grpc-mission-control -n grpc-demo-service --follow
```

`ImagePull` lỗi: kiểm tra cả hai package đã Public và tag tồn tại. `503` lúc mới mở: chờ cold start và chạy lại smoke test; `503` kéo dài: xem service logs và cấu hình ingress `http2`. Không tắt kiểm tra certificate trên gRPC client.

## 4. Chi phí, cập nhật và rollback

Consumption có free grant hàng tháng **theo subscription**: 180.000 vCPU-s, 360.000 GiB-s và 2 triệu request. Đây không phải cam kết miễn phí: stream đang mở, benchmark và các workload khác trong subscription vẫn tiêu thụ quota. Với hai app cùng active ở tài nguyên mặc định, riêng CPU/RAM tương ứng khoảng 50 giờ active trước khi dùng hết grant nếu chưa có workload khác. [Tài liệu billing](https://learn.microsoft.com/en-us/azure/container-apps/billing).

- Mặc định `-MinReplicas 0` tiết kiệm khi không dùng; đóng tab/stream sau demo. Readiness host gọi service định kỳ khi host còn chạy, nên service có thể còn hoạt động cùng host.
- Trước seminar có thể chạy lại script với cùng image và `-MinReplicas 1`, mở dashboard rồi chạy smoke test; sau buổi đổi lại `0`. Giữ app nóng sẽ có thêm thời gian tính phí.
- Cập nhật: build workflow ở commit mới rồi chạy lại deploy script với hai tag mới. Giữ `ResourceGroup`, `NamePrefix`, `Location` như lần đầu.
- Rollback: chạy lại deploy script với hai tag/digest cũ đã xác minh. Giữ image cũ trên GHCR để còn pull được; không dùng tag `latest` cho các phiên cần rollback chính xác.
- Đặt Azure Budget trong subscription để theo dõi credit Student; không tạo log storage hoặc registry trả phí ngoài nhu cầu.

Khi kết thúc dự án, có thể xóa **resource group dành riêng cho demo** trong Azure Portal. Kiểm tra tài nguyên trong group trước khi xóa vì thao tác này xóa toàn bộ nội dung group.
