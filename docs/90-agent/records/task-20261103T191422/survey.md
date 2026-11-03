fankeel map — 1515 markdown files, 7 planned, not built, 430 retired, 173 undeclared

fankeel survey — 3767 files, matching: mobile（skipped: 1 over the size cap, 1845 with no pattern for their extension；excluded: 430 archive、3 plan、94 decision、340 report）

- assets/station/mobile.css:1 — 手機頁樣式，699 行；唯一的 @media 在 :315（min-width:601px），其餘為 reduced-motion
- assets/station/mobile.js:1155 — 手機頁畫面，1976 行；session 詳情含 `m-tokenbar`（TokenBar）區塊
- lib/mobile.js:148 — `mobileModel()`，338 行，組出手機頁資料
- tests/station-mobile-*.test.js — 約 20 支手機頁測試（cards、page、resize、diagram 等），改畫面會牽動
- docs/90-agent/plans/2026-11-04-token-composition-design.md:56 — 「手機寬度三條長條直向堆疊」指的是 session-head，檔案在 assets/station/session-page.js:162-168，不是 mobile.js
- docs/90-agent/plans/2026-11-04-token-composition-design.md:46 — 全站成分顏色只改 station.css:17/47/66；mobile.css 沒有這五個變數

與 16ccc5ea 的重疊：目前沒有檔案層級的重疊。它的設計稿只列 station.css、session-page.js、station.js 與花費頁，沒有列 mobile.css、mobile.js、lib/mobile.js。唯一的風險是手機頁自己的 TokenBar（mobile.js:1155）與它的「token 組成」概念相近；若使用者要改的正是 TokenBar 或 session 頂部，就要與它協調。另外工作樹已有未提交的 tests/station-mobile-shell.test.js 修改，不是本 session 改的，改手機頁前要先弄清是誰的。

planned, not built: 7 頁 design-intent，與手機頁無關
not found: 無
unknown: 使用者想改手機頁的哪一塊、方向為何（尚未說）；station-mobile-shell.test.js 的未提交修改歸屬
skipped: 1 個超過大小上限的檔案與 1845 個無宣告格式的檔案，都不是手機頁的原始碼，未開啟
users: docs/02-architecture/users.md（已存在，本次未更動）
class: bounded — 手機頁已存在，是在既有畫面上調整設計；若使用者要求新增整個畫面或改資料介面（lib/mobile.js 的 model）再升為 architectural
route: unchanged

reads:
assets/station/mobile.css — 要改的樣式，先看 :1-60 的 token 與 :315 的斷點
assets/station/mobile.js — 畫面結構，session 詳情從 :1122 起
lib/mobile.js:148 — mobileModel，改資料欄位時才需要
tests/station-mobile-page.test.js — 手機頁整體測試，改完要跟著更新
docs/90-agent/plans/2026-11-04-token-composition-design.md — 另一個 session 的設計，避免撞到

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類並進入設計：手機頁三個檔案已在、與「station 加 token 組成圖」那個 session 沒有檔案重疊。請在「Other」寫下你想改的方向（例如哪個畫面、要更緊湊或換版面），設計階段就從那裡開始。"},{"label":"Stay in Survey","description":"先留在調查：你想先看手機頁現在的樣子、或先弄清 station-mobile-shell.test.js 那份未提交修改的歸屬，再決定方向。"},{"label":"暫停","description":"先不做，保留目前的調查結果，之後再繼續。"}],"multiSelect":false}],"next":"說出想改手機頁的哪一塊與方向，然後進入設計"}
```
