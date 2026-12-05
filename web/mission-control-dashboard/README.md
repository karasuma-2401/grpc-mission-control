# Mission Control Dashboard (Frontend)

Giao diện tương tác React 19 + TypeScript + Vite 8 + Tailwind CSS v4 cho dự án **gRPC Mission Control**. Xem hướng dẫn tổng thể, kiến trúc và cách chạy toàn hệ thống tại [README gốc](../../README.md).

## Lệnh làm việc chính

Chạy trong thư mục `web/mission-control-dashboard`:

```powershell
# Cài đúng phiên bản theo package-lock.json
npm.cmd ci

# Chạy máy chủ dev cục bộ (http://localhost:5173, proxy /api và /hubs tới http://localhost:5100)
npm.cmd run dev

# Chạy bộ kiểm thử tự động Node 24 (P6.5 + P7)
npm.cmd test

# Kiểm tra ESLint (0 warning / 0 error)
npm.cmd run lint

# Kiểm tra TypeScript & build production bundle
npm.cmd run build
```

## Cấu trúc thư mục

- `src/api/` — Client gọi `DemoHost` (`/api/robots`, `/api/benchmark/run`), định nghĩa kịch bản truyền dữ liệu và kiểm định runtime JSON (`benchmarkValidation.ts`).
- `src/hooks/` — Quản lý vòng đời kết nối SignalR (`useTelemetry`, `useRobotControl`, `useTransfer`) và benchmark (`useBenchmark`).
- `src/components/rpc/` — Biểu đồ luồng live, hàng đợi packet giới hạn (`useLivePacketQueue.ts`) và hàm dẫn xuất trạng thái thuần (`diagramState.ts`).
- `src/components/learning/` — Bài học tương tác Guided Learning (`lessons.ts`, `playback.ts`, `LessonSteps.tsx`), tách biệt hoàn toàn với RPC thật.
- `src/components/benchmark/` — Biểu đồ so sánh (`MetricComparison.tsx`) và phân phối độ trễ ECDF (`LatencyExplorer.tsx`).
- `src/i18n/` & `src/theme/` — Từ điển song ngữ VI/EN (mặc định VI), format theo locale và hệ thống Paper UI Light/Dark (mặc định Light) kèm View Transitions.
- `public/recorded-benchmarks/` — 3 báo cáo Release đã kiểm chứng đóng gói sẵn cùng `manifest.json` cho chế độ Recorded Fallback offline.
- `tests/` — Kiểm thử `p6_5.test.ts` và `p7.test.ts` chạy qua `node:test` + `ts-loader.mjs` (không thêm dependency ngoài).
