# Station v2 驗證報告

結論：測試全綠，但 render reviewer 這次給的是 `disposition: fix`（不是 ship），而且有兩個缺口經 opus 確認屬實：首頁等待卡的「等了 N 分」顯示成「—」，以及沒有 412 寬的閘門抽屜實拍。這兩項照規定回 build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 4dcf0067-f887-43ba-ba50-6de765ac16ef --fast --root F:/ymlab/fankeel
suite: 7835 pass, 0 fail @ 27307f28 — workers: 31 — halved for 1 other active session
```

```
$ cd station-ui && npx vitest run ; npx tsc --noEmit
Test Files 5 passed (5) / Tests 49 passed (49) ; tsc 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
17 references that no longer resolve (todo/design-*, render-*, collisions, subagents, model-3); none mention station or v2
```

build / lint：`package.json` 只宣告 `test`、`test:fast`、`clean`，沒有 build 與 lint 腳本（station-ui 的 `check` 即 tsc 已跑）；沒有 Makefile。

- 快速 suite 全綠 — held（7835 過 0 敗，與 HEAD 同一 SHA）
- 設計 §2 產物（只有三個檔、classic script、無 import/export）— held（tests/station-v2-bundle.test.js 在 suite 內）
- 設計 §4 服務（/v2 與靜態檔、缺 build 回 404、tailnet 依 `/` 的規則）— held（scripts/station.js:81-85、626-640；tests/station-v2-serve.test.js:165-189 對真伺服器跑）
- 設計 §3 資料與重畫（3 秒輪詢、復原 toast、最後讀到時間）與 §6 張數對照 — held（tests/station-v2-model.test.js:42）
- 舊頁不動 — held（分支只動 NOTICE.md、README.md、assets/station-v2、lib/remote.js、scripts/station.js）
- §7 fankeel-dist 不收 station-ui — held 但弱：README.md:28 有 `!/station-ui/`，測試只比對 README 文字，沒有檢查 dist 實際的 sparse-checkout
- §5 語言切換 — did not hold，但已宣告延後（reference/station.md:1518-1519，TODO 記錄在 station-95 一帶）
- §5 首頁等待卡的「等了 N 分」— did not hold → build：兩次實拍（00:48 與這次 HEAD 重拍）等待時間欄都是「—」，fixture 有 `gateAt`（tests/fixtures/focus-station.js:133-136），原因在 station-ui/src/lib/model.js:80-93 一帶，未追到底
- §5 手機 Vaul 底部抽屜 — did not hold → build：`.fankeel/render.json:42-48` 七個 v2 頁只有 v2-m-home 是 412 寬且沒開閘門，底部抽屜從未實拍
- §6 「首頁→開閘門→選→送出→toast」— held：這次 render reviewer 在 HEAD 重走 v2-answer，toast 帶「復原」、等你張數 7 變 6
- 空、載入、錯誤三態 — held 於程式與 DOM 測試（BlockState.tsx:21-51 三個首頁區塊皆用），未實拍（render.json 沒有 states 網址）
- render reviewer — did not pass：`disposition: fix`、`quality: polish`，其餘項目為麵包屑與帳號篩選與 mockup 不同、花費區缺有金額的 fixture、鍵盤焦點框（opus 判為不成立，button.tsx:11 與 radio-group.tsx:26 有 focus-visible ring）、桌面點擊目標 36px（PLAUSIBLE，只有 `pointer-coarse:` 才升到 44px）
- docs: none（docs-check 沒有任何 station 或 v2 的頁面被這次變更弄假）
- fixed here: none
- adversary: 兩列 → build（等待時間顯示「—」、缺 412 閘門抽屜實拍）；§5 語言切換與 §7 打包屬已宣告或較弱，不回 build。未做：逐一讀 lib/remote.js 的 11 個與 scripts/station.js 的 45 個呼叫者，只讀了新增的一個 OPEN_GET 成員與一條路由；安全面向未見問題。security.local 未使用。@slow 測試未跑。

reads:
.fankeel/build/task-20261112T034555/verify.md — 本報告
station-ui/src/lib/model.js — 等待時間為何是 null（80-93 行）
station-ui/src/components/Home.tsx — 等待卡的時間欄（49 行）
.fankeel/render.json — 補 412 寬閘門抽屜的 cell（42-48 行）
tests/fixtures/focus-station.js — gateAt 與缺金額的 fixture（133-136 行）
.fankeel/build/render/rv/guest/ — 這次 render reviewer 的實拍

```json gate
{"plain":{"done":"跑了快速 suite、vitest、tsc、docs-check，並派一位對抗審查、一位 render reviewer 與一位 opus 確認者。","result":"測試全綠（7835 過 0 敗、vitest 49 過），但 render 判 fix，確認屬實的缺口有兩個：等待卡的時間顯示「—」、缺 412 寬的閘門抽屜實拍。","decide":"是退回 build 補這兩項，還是接受現況進 audit。","risk":"@slow 測試未跑；桌面點擊目標只有 36px（手機才到 44px）；呼叫者逐一檢查未做；語言切換與陳舊程式碼偵測依 plan 延後。"},"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : Station 改版評估，有兩項缺口經確認，退回 build 修還是照現況進 audit？","options":[{"label":"Go to Audit (Recommended)","description":"接受這兩項缺口帶進 audit，風險是首頁看不到等了多久，手機抽屜沒有實拍佐證。"},{"label":"Back to Build","description":"修等待卡顯示「—」（要找出 waited 為何是 null）、在 render.json 補 412 寬閘門抽屜的 cell 並實拍；修完 render reviewer 才能給 ship。"},{"label":"Stay in Verify","description":"先不決定，例如想先看這次 render reviewer 的實拍再判斷。"},{"label":"暫停","description":"先停在這裡，之後再回來。"}]}],"next":"verify 發現兩項缺口，等你決定回 build 或進 audit"}
```
