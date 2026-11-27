# A links — notes for the plan session

## 1. owns 欄缺的測試檔（index 需補進 A 列）

§1 改的字被下列既有測試逐字釘住，不改就紅；計畫裡已把它們列在 `Test:` 下（Task 1、Task 2），但它們不在 index A 列的 `owns`。B、C、D 三列都不碰這些檔，加進 A 列不會造成重疊：

- `tests/await.test.js` — :96、:256、:269 釘 `print this path`；:528-533、:540、:558、:559、:575 釘 `page:` 行與 `PAGE_OPEN` 字（Task 1）
- `tests/await-idle-fresh.test.js` — :88 釘 `print this path`（Task 1）
- `tests/stages.test.js` — :913 釘 `CONTROL_TEMPLATE`；:964-985 釘 `Print a returned path` 兩種字與「audit 不在預設」；:1278 釘 `` `page:` line ``（Task 2）
- `tests/survey-gate-url.test.js` — 整檔測 `SURVEY_LINKS_RULE`，spec 要刪它（Task 2）
- `tests/profile.test.js` — :452-461 釘六站預設（Task 2）
- `tests/inject-machine.test.js` — :47-48 用 `Print a returned path` 當標記（Task 2）
- `tests/render-machine.test.js` — :24、:27 同上與 template（Task 2）

建議 A 列 owns 改成原列加上這七個路徑；或若 session 不想擴 owns，A 組計畫無法讓 suite 保持綠。

## 2. spec §1 第二條的前提不成立

spec：「pageLine 回空字串時……主控照每個 prompt 注入的 `gate page:`／`phone:` 行印（`gateLinks` 已注入）」。實際 `lib/render.js:393-398` 只在**非受控**站注入 `gateLinks`；受控站（`stage.agents` 列的站）沒有。所以受控站遇到 group brain、workflow、fanout 交回時，主控沒有連結可印。`lib/render.js` 對本組只讀。計畫照 spec 其餘部分做（group／workflow／fanout 仍不印），probe 不通則由 await 印 `station 沒開` 一行。要補這個缺口需改 `lib/render.js:395`（拿掉 `!controlling` 條件或另加），屬另一個決定。

## 3. 本組以外會過期的一句

`lib/render.js:759` 給 brain 的句子在 `linked` 時說「The user sees the path and the station page, your report's text only when the station is down」。改完後使用者看不到 path、station 沒開時也不印報告。`tests/brief.test.js:381` 釘這句，所以改它要同時改那個測試；兩檔都不在 A 的 owns。

## 4. ledger groups 的提醒

`ledger.js groups` 印「Task 1 `scripts/await.js` requires Task 2 `lib/profile.js` at line 30」：await.js 只用 `configDirOf`，Task 2 只改 `station.link` 一項，兩者無依賴；Task 1 的 Interfaces 已寫明。這不是 lint finding。
