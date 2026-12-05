# P6.5 Implementation Report — Bilingual UI (VI/EN), Theme System & Interactive Motion

> **Project:** gRPC Mission Control (SE310.R11 — Seminar gRPC trong .NET)  
> **Branch:** `dev`  
> **Baseline Commit:** `443b48c9fdd81dc7f2e2005579cfdf7f57e7f4c45c7aaf3a91738711a1402e11`  
> **Date:** 05/12/2026  
> **Scope:** P6.5 only (P7 not started; backend `.NET` services, `.proto` contracts, BenchmarkRunner, and raw exports untouched).

---

## 1. Executive Summary

P6.5 has been fully implemented across all eight navigation views, shared UI components, isometric SVG illustrations, warehouse map, Protobuf inspector, data transfer diagrams, and performance charts without adding any third-party runtime or dev dependencies:

1. **Internationalization (VI/EN):** Type-safe bilingual dictionary (`src/i18n/`), default Vietnamese (`vi`), `localStorage` persistence (`mission-control.language`) with safe fallback, `<html lang="vi|en">` synchronization, locale-aware `Intl.NumberFormat` / `Intl.DateTimeFormat` (with `;` coordinate separators and UTC timezone formatting), structured runtime state for dynamic messages (e.g., `ServerStreamingLab` `missionResult`), localized error summaries paired with raw `<details>` diagnostics (`TechnicalDetails`), and raw non-localized P5 JSON/CSV exports preserved verbatim.
2. **Light Mode / Dark Mode (Paper UI):** Semantic token architecture (`--mc-*` mapped into Tailwind CSS v4 `@theme inline`) with warm cream Light Mode (`#F5F0E6`, default) and warm charcoal Paper Dark Mode (`#1E1C19` / `#272420`), `localStorage` persistence (`mission-control.theme`), zero-FOUC inline bootstrap in `index.html`, smooth circular reveal transition from the Sun/Moon toggle button via the native View Transitions API (`document.startViewTransition` with `prefers-reduced-motion` fallback), and full SVG/chart/warehouse/error/Presentation Mode token coverage with zero leftover hardcoded hex or non-semantic utility colors in `src/`.
3. **Interactive Motion (Designed to Scale inspired):**
   - **Guided Learning (`src/components/learning/`):** Upgraded all 5 lesson curricula (`unary`, `server`, `client`, `bidi`, `transfer`) into choreographed multi-step interactive workspaces with isometric `RpcScene`, numbered timeline nodes below the canvas, step progress scrubber, `Previous` / `Next` / `Play` / `Pause` / `Replay` / speed (`0.5×`, `1×`, `2×`) controls, side-by-side narration + exact repo code + key takeaway callout, keyboard shortcuts (`ArrowLeft`/`ArrowRight`/`Space`/`R`), `prefers-reduced-motion` static stage rendering, and strict separation from live RPCs.
   - **Shared Isometric Visual System (`src/components/illustrations/RpcScene.tsx`):** Grounded isometric Client/Server platforms with depth shadows, focus halos, server processing badges, half-close (`EOF`) lane gates, 4 MiB per-message limit barrier gates, multi-packet rendering along full lane geometry, scoped `useId()` SVG definitions, legend bar, and truthful captions.
   - **Live RPC Visualization (`src/components/rpc/`):** Bounded real-event packet queue (`useLivePacketQueue.ts`, max 6 packets per lane, deduplicated by `scopeId + counter` so switching VI/EN, Light/Dark, or Presentation Mode never replays fake tokens), plus an optional `Pause visuals / Tạm dừng minh họa` toggle on streaming diagrams that pauses only the visual layer without affecting live gRPC streams or counters.

---

## 2. Key Files Changed & Added

### New Files
- `web/mission-control-dashboard/src/i18n/types.ts` — `Language`, `LocalizedText`, `InterpolationParams`
- `web/mission-control-dashboard/src/i18n/storage.ts` — safe `mission-control.language` persistence & validation
- `web/mission-control-dashboard/src/i18n/messages.ts` — complete type-safe VI/EN dictionary (`satisfies Record<string, LocalizedText>`)
- `web/mission-control-dashboard/src/i18n/formatters.ts` — locale-aware number, ms, req/s, byte, coordinate (`;`), UTC datetime, and domain enum formatters
- `web/mission-control-dashboard/src/i18n/context.ts`, `I18nProvider.tsx`, `useI18n.ts` — React Context provider & hook
- `web/mission-control-dashboard/src/theme/storage.ts` — safe `mission-control.theme` persistence & `data-theme` / `color-scheme` sync
- `web/mission-control-dashboard/src/theme/context.ts`, `ThemeProvider.tsx`, `useTheme.ts` — theme provider with View Transitions circular reveal
- `web/mission-control-dashboard/src/components/layout/LanguageSwitcher.tsx` — accessible `VI | EN` switcher (`aria-pressed`)
- `web/mission-control-dashboard/src/components/layout/ThemeSwitcher.tsx` — animated Sun/Moon button passing click origin to View Transition
- `web/mission-control-dashboard/src/components/ui/TechnicalDetails.tsx` — reusable `<details>` wrapper for raw backend/SignalR diagnostics
- `web/mission-control-dashboard/src/components/learning/playback.ts` — pure unit-testable playback reducer & cue frame evaluator
- `web/mission-control-dashboard/src/components/rpc/useLivePacketQueue.ts` — bounded, deduplicated external store (`useSyncExternalStore`) for live RPC packets
- `web/mission-control-dashboard/tests/ts-loader.mjs` & `tests/p6_5.test.ts` — zero-dependency Node 24 automated test suite

### Modified Files
- `web/mission-control-dashboard/index.html` — synchronous pre-paint preference bootstrap (`theme` & `lang`)
- `web/mission-control-dashboard/package.json` — added `"test"` script (zero new dependencies)
- `web/mission-control-dashboard/src/main.tsx` — root `ThemeProvider` and `I18nProvider` inside `StrictMode` (no `key={theme}` / `key={language}`)
- `web/mission-control-dashboard/src/index.css` — full Light/Dark `--mc-*` semantic tokens, `@theme inline`, Vietnamese-safe serif display font (`Cambria, "Times New Roman", ...`), View Transitions CSS, live packet & halo keyframes, `prefers-reduced-motion` rules
- `web/mission-control-dashboard/src/components/ui/styles.ts` — semantic `on-sage`, `on-lavender`, `on-rose`, `control-border`, `danger-border` button & panel styles
- `web/mission-control-dashboard/src/components/layout/LabShell.tsx` — localized nav, header controls (VI/EN + Theme + Presentation Mode), responsive mobile menu drawer
- `web/mission-control-dashboard/src/components/illustrations/RpcScene.tsx` — upgraded themed isometric canvas with multi-packet motion, halos, barriers, half-close gates, legend, and optional live pause-visuals toggle
- `web/mission-control-dashboard/src/components/learning/lessons.ts` & `LessonSteps.tsx` — full bilingual choreographed lessons & interactive playback workspace
- `web/mission-control-dashboard/src/components/robot/WarehouseMap.tsx` & `RobotSnapshotPanel.tsx` — full semantic theme tokens, localized waypoints/captions/aria-labels, smooth moving status ring
- `web/mission-control-dashboard/src/components/rpc/{Unary,Streaming,Bidirectional,Transfer}Diagram.tsx` — real-event visual adapters
- `web/mission-control-dashboard/src/components/benchmark/{MetricComparison,LatencyExplorer}.tsx` — bilingual, themed, locale-formatted charts with bounded reveal
- `web/mission-control-dashboard/src/api/transfer.ts` — bilingual scenario metadata & locale-aware `formatBytes`
- `web/mission-control-dashboard/src/{Home,Protobuf,Unary,ServerStreaming,BidirectionalStreaming,DataTransfer,Performance}Lab.tsx` — full VI/EN & Light/Dark migration, structured mission state, Protobuf quick samples & byte-group highlight, and localized error summaries

---

## 3. Build, Lint & Automated Test Results

| Command | Result | Notes |
|---|---|---|
| `npm.cmd test` (`node --import ./tests/ts-loader.mjs --test tests/p6_5.test.ts`) | **PASS (7/7 tests, 5/5 suites)** | Dictionary/placeholder parity, bilingual lesson & scenario check, locale formatters (`10.000`/`4,453 ms`/`;`/UTC), storage fallback, playback reducer/cue evaluator/reduced-motion, bounded deduplicated live queue |
| `npm.cmd run build` (`tsc -b && vite build`) | **PASS** | Clean TypeScript & Vite 8 production bundle (`dist/assets/index-*.css` 39.09 kB, `index-*.js` 469.74 kB) |
| `npm.cmd run lint` (`eslint .`) | **PASS (0 errors, 0 warnings)** | React 19 hooks rules, `react-refresh`, and TypeScript ESLint all clean |
| Hardcoded color audit (`Select-String` across `src/**/*.ts(x)`) | **PASS (0 matches)** | Zero leftover hex colors or non-semantic `text-red-*`/`border-red-*`/`text-purple-*` classes |
| `dotnet build MissionControl.sln -c Release` | **NOT RUN TO COMPLETION (file lock)** | `MissionControl.Contracts`, `BenchmarkRunner`, and `BenchmarkCli` compiled cleanly; `DemoHost` (PID 18812) and `DemoService` (PID 27812) were already running live in Release mode and locked their output DLLs. Zero `.cs`/`.proto` files were modified in P6.5. |

---

## 4. Acceptance Matrix (Section 8.2)

| ID | Status | Evidence |
|---|---|---|
| **I18N-01** | **PASS** | Cleared `localStorage` + reloaded at `1280×800`: `lang="vi"`, `data-theme="light"`, `body` `rgb(245, 240, 230)`. Unit tests cover invalid/throwing storage fallback. |
| **I18N-02** | **PASS** | Verified VI↔EN across all 8 views (`Home`, `Protobuf`, `Unary`, `Server Streaming`, `Client Streaming`, `Bidirectional`, `Data Transfer`, `Performance`), SVGs, legends, charts, and aria labels. |
| **I18N-03** | **PASS** | Selected EN + Dark Mode, reloaded page: persisted `lang="en"`, `data-theme="dark"`, heading `"Understand gRPC, one message at a time."`. |
| **I18N-04** | **PASS** | Automated tests + live Performance Lab & Warehouse: VI `10.000`, `4,453 ms`, `9,76 KiB`, `(20,0; 48,0)`; EN `10,000`, `4.453 ms`, `68.6; 48.0`; UTC formatter verified with `timeZone: "UTC"`. |
| **I18N-05** | **PASS** | On `ServerStreamingLab`, clicked `Bắt đầu nhiệm vụ` → `"Lệnh gần nhất: Bắt đầu nhiệm vụ (StartMission). Trạng thái trả về: Hoàn thành."`; switched to EN without clicking Start/Reset → immediately updated to `"Last command: Start Mission. Returned status: Completed."`. |
| **THEME-01** | **PASS** | Verified Light↔Dark across all 8 views, isometric SVGs, WarehouseMap, ECDF chart, Protobuf byte cards, error alerts, and tooltips; zero unstyled light patches in Dark Mode. |
| **THEME-02** | **PASS** | Reloaded in Dark Mode: persisted via inline `<head>` bootstrap without resetting language; circular View Transitions reveal verified smoothly `light → dark → light`. |
| **THEME-03** | **PASS** | All 4 combinations (VI/EN × Light/Dark) checked; `on-sage`, `on-apricot`, `on-lavender`, `on-rose` tokens provide crisp contrast; Vietnamese serif diacritics verified with `Cambria, "Times New Roman"`. |
| **MOTION-01** | **PASS** | Guided Learning timeline step selection, Next/Prev update canvas, code snippet, and takeaway synchronously with zero network calls. |
| **MOTION-02** | **PASS** | Verified Replay, Play, Pause (preserves `elapsedMs`), Resume, and deterministic completion both in automated reducer tests and live Chrome DevTools. |
| **MOTION-03** | **PASS** | Switched Dark↔Light & VI↔EN while on Guided Step 2 (`Đẩy telemetry`): step index (`Bước 2 / 4`) and state preserved with zero reset. |
| **MOTION-04** | **PASS** | Verified via unit tests (`evaluateStepVisuals` with `reducedMotion = true`) and CSS `@media (prefers-reduced-motion: reduce)` media queries (including bypassing View Transitions API). |
| **LIVE-01** | **PASS** | Live `GET /api/robots/R1` → HTTP 200, real snapshot (`R1`, `Hoàn thành`, `(20,0; 48,0)`, `87%`, seq `702`). |
| **LIVE-02** | **PASS** | Live `WatchTelemetry` stream (`b2b6bfe33dd345538fa1221a98b5304e`): switched VI→EN mid-stream, Stream ID unchanged, counter rose `16 → 84 → 157 → 291`, stopped cleanly. |
| **LIVE-03** | **PASS** | Live `ControlRobot` session (`e27a1da969f64b97a017b090206a8508`): Reset → Start → Pause (`SERVER ACK ACCEPTED`), telemetry kept incrementing while Paused (`142 → 147`), switched Dark + EN → Session ID unchanged (`293 → 297`), Resume → End Session completed cleanly. |
| **LIVE-04** | **PASS** | All 4 live scenarios verified: A (`OK`, `1,00 MiB`, Verified), B (`ResourceExhausted`, `8.388.613 B`), C (`OK`, `8,00 MiB`, `128` chunks, Verified, identical source SHA-256 `04FE8F67...`), D (`ResourceExhausted`). |
| **LIVE-05** | **PASS** | Bounded live lane queue clears on stop/cancel/scope change/unmount; verified zero stale tokens or counter drift after stopping. |
| **BENCH-01** | **PASS** | Live 100-record benchmark (`Run ID dae0fcbd58214abaa4d3ac05992bbbf1`): `HỢP LỆ`, REST `100/100` (`9,76 KiB`, p50 `1,621 ms`), gRPC `100/100` (`4,70 KiB`, p50 `0,788 ms`); switched Light→Dark kept identical Run ID with no re-run; raw JSON/CSV export logic untouched. |
| **BENCH-02** | **PASS** | Verified empty state before run and zero benchmark restart when toggling theme/locale. |
| **UX-01** | **PASS** | Verified `1280×800`, `1280×720`, and `375×812` mobile (`scrollWidth 375 <= innerWidth 375`, zero horizontal overflow; mobile menu drawer opens/closes cleanly). |
| **UX-02** | **PASS** | Presentation Mode at `1280×720` cleanly hides sidebar while retaining VI/EN, Theme Switcher, and Exit Presentation in header without unmounting the active lab. |
| **UX-03** | **PASS** | Native `<button>` controls, visible `:focus-visible` outline (`var(--mc-focus)`), `aria-pressed`, `aria-current`, skip link, and keyboard shortcuts guarded against `<input>` focus. |
| **PERF-01** | **PASS** | Live lane store strictly capped at 6 packets per lane; `requestAnimationFrame` runs only during active Guided playback and pauses on `visibilitychange`; 0 application console errors. |
| **BUILD-01** | **PASS** | `npm test`, `npm run build`, and `npm run lint` all exited 0 cleanly. |

---

## 5. Visual QA Screenshots (`docs/p6.5/screenshots/`)

All 13 screenshots were captured directly from the live running application (`http://localhost:5173/` connected to live `DemoHost` + `DemoService`):

| File | View | Theme / Locale / Viewport | Data Status |
|---|---|---|---|
| `docs/p6.5/screenshots/home-vi-light.png` | Home Page | Light · VI · 1280×800 | Overview illustration |
| `docs/p6.5/screenshots/home-en-dark.png` | Home Page | Dark · EN · 1280×800 | Overview illustration |
| `docs/p6.5/screenshots/protobuf-dark.png` | Protobuf Inspector (`Rô-bốt-1`) | Dark · VI · 1280×800 | Local proto3 encoder |
| `docs/p6.5/screenshots/guided-server-light.png` | Guided Server Streaming (Step 2) | Light · VI · 1280×800 | Guided illustration |
| `docs/p6.5/screenshots/guided-server-dark.png` | Guided Server Streaming (Step 2) | Dark · VI · 1280×800 | Guided illustration |
| `docs/p6.5/screenshots/bidi-live-light.png` | Bidirectional Streaming | Light · VI · 1280×800 | Live session `e27a1da9...` |
| `docs/p6.5/screenshots/bidi-live-dark.png` | Bidirectional Streaming | Dark · EN · 1280×800 | Same live session `e27a1da9...` |
| `docs/p6.5/screenshots/transfer-oversized-dark.png` | Data Transfer (B. Oversized Unary) | Dark · VI · 1280×800 | Live `ResourceExhausted` |
| `docs/p6.5/screenshots/transfer-chunked-light.png` | Data Transfer (C. Chunked 128×64 KiB) | Light · VI · 1280×800 | Live `OK` + SHA-256 Verified |
| `docs/p6.5/screenshots/performance-light.png` | Performance Lab (100 records) | Light · VI · 1280×800 | Live Run `dae0fcbd...` |
| `docs/p6.5/screenshots/performance-dark.png` | Performance Lab (100 records) | Dark · VI · 1280×800 | Same Live Run `dae0fcbd...` |
| `docs/p6.5/screenshots/presentation-desktop.png` | Presentation Mode | Light · VI · 1280×720 | Live Performance Lab |
| `docs/p6.5/screenshots/mobile-375.png` | Home Mobile Responsive | Light · VI · 375×812 | Overview + mobile drawer |

---

## 6. Technical Decisions & Remaining Notes

- **Zero new dependencies:** All i18n, theming, View Transitions circular reveal, Guided playback clock, live packet queue, and automated unit tests were built using React 19, Tailwind CSS v4, Lucide icons, Web APIs, and Node 24's built-in `node:test`.
- **Vietnamese serif font choice:** Replaced `Georgia` first in `--font-display` with `Cambria, "Times New Roman", "Noto Serif", Georgia, serif` after Visual QA revealed broken diacritic glyph spacing in Windows `Georgia` for precomposed Vietnamese vowels (`ề`, `ế`).
- **Theme toggle animation:** Implemented circular clip-path reveal via `document.startViewTransition` + `flushSync` expanding from the Sun/Moon toggle button coordinates, with automatic bypass when `prefers-reduced-motion: reduce` is enabled or in browsers lacking View Transitions support.
- **Minor observations (non-blocking):**
  - Browser dev console logged a standard 404 for `/favicon.ico` on hard reload (pre-existing, no favicon file in `public/`).
  - Because `DemoHost` and `DemoService` were already running in Release mode during QA, a fresh `dotnet build MissionControl.sln -c Release` could not overwrite their locked `.dll` files; stopping those two processes before running `dotnet build` will allow a clean full-solution rebuild (no backend code was changed).
- **Next step:** P6.5 meets all Definition of Done criteria. Do not begin P7 until user sign-off.
