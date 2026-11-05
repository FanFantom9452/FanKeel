fankeel map — 1630 markdown files, 6 planned, not built, 439 retired, 235 undeclared（HEAD 725f8ea4）

fankeel survey — 3500 files, matching: measure, wrap, verify, checkBoard, layout
source: git; skipped: 1 over the size cap, 1529 with no pattern for their extension
（lib/diagram/ 尚不存在；命中的 measure／layout 宣告只有 vendored 的 lib/chartroom/geometry 與 lib/board.js、lib/layout.js。）

- lib/board.js:115 — `checkBoard` 只做 parse、`validateDoc`、unknown-key 與 unknown-category，回 `{ok, problems}`；幾何違反要從這裡接進去。
- lib/board.js:77 — `renderBoard` 目前用 `approxMeasure` 直接 `scene()`，Phase 1 的 wrap → measure 注入點在這。
- lib/chartroom/geometry/layout.js:45 — 判官要先驗的第一處，已驗證屬實：已擺放（placed）的子節點突出 frame 不計入 frame 大小，所以 I2 必須由 verify.js 檢查，不能靠 layout。
- lib/chartroom/core/validate.js:24 — 判官要先驗的第二處，已驗證屬實：frame 沒有 w、h 就是 `bad-field`；Phase 1 測試的 frame 板要自己寫 w、h。
- lib/chartroom/geometry/scene.js:109 — 標籤放不下時靜默退回 `e.labelAt`，verify.js 的 I4 要把它變成回報。
- lib/layout.js:11 — `classify` 只看頂層 `[data-block]` 矩形、SLACK=1，擴到 SVG 內 `<text>` 與 `<rect>` 是新增一段 collect 與 classify。
- scripts/render.js:425 — `--layout` 以 raw CDP 在真 Chrome 跑 `layout.EXPRESSION`；測試入口見 tests/render-layout.test.js、tests/layout.test.js。
- tests/fixtures/levelmark.board — git 追蹤的 .board 只有這一個（git ls-files 已核對）；tests/render-layout.test.js 沒有板 fixture。.fankeel/build/2026-10-27-weekly-skill/ 下的 fankeel.board、ils-bench.board、Trovara.board 存在但未被追蹤。所以「三個 fixture」要在 build 中組成：levelmark.board 加兩個新寫入 tests/fixtures/ 的板（一個 300 字長標籤、一個含 frame 與 pinned 的板）。

planned, not built: docs/90-agent/plans/2026-11-06-gate-longtext.md（隔壁 session 的 gate 長文計畫）等共 6 頁；與本任務無衝突，本任務不碰 assets/station/diagram.css、diagram.js。
not found: lib/diagram/（整個目錄都是新增）；沒有任何既有的重疊驗證（grep overlap／collid 只命中註解）。
unknown: 無——「三個 fixture」已釐清（見上）；決定頁檔名由 design 定，archive supersede 註記照判決列入 Phase 1。
skipped: 1529 個無宣告樣式的檔案（多為 docs／evidence／css），與本任務無關，只報告不派人；1 個超過大小上限的檔案未開。
users: none — 本任務是 server 端的函式庫與測試，沒有新的前端畫面（station 檔案不動）。
class: bounded — 流程（board 的 render／check／layout 量測）已在 repo 中可讀，判決說明 Phase 1 約 450 行、一個 build 任務、不改 vendored 檔；若你認為 lib/diagram/ 是新子系統，可改為 architectural。
route: unchanged

reads:
F:/ymlab/fankeel/lib/board.js — 看 renderBoard 與 checkBoard，wrap／measure／verify 的接線點。
F:/ymlab/fankeel/lib/chartroom/geometry/scene.js — 看 scene() 的 items 結構與 measure 注入，verify.js 的輸入。
F:/ymlab/fankeel/lib/chartroom/geometry/layout.js — 看 pinned、frame 長大規則，確認 I1／I2 的洞。
F:/ymlab/fankeel/lib/layout.js — 要擴到 SVG 的 text／rect 量測。
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-05-own-diagram-engine.md — I1–I7 原文在第 140 行。

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 自有圖引擎 Phase 1（量測保守化、換行、I1–I7 驗證）","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類，並接受三個 fixture 的做法：levelmark.board 加兩個新板（300 字長標籤板、含 frame 與 pinned 的互疊板）由 build 寫入 tests/fixtures/。不改 vendored 檔與 station 的 diagram 檔。"},{"label":"Stay in Survey","description":"還有別的要先釐清再進 Design。"},{"label":"改走 architectural","description":"把 lib/diagram/ 視為新子系統，改用全部七個階段並加歷史視角的讀者。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"design Phase 1：wrap→measure→scene→verify 的接線與檔案切分，I1–I7 寫成可失敗測試"}
```
