# Build 第三輪：TODO 全表盤點

結論：verify 清單的前兩件已修好並驗過；第三件（probe 的 11 個假 tap-spacing）只在自己的測試裡修好，真實頁面上是否消失沒能驗，因為 render 打不到有 TODO 列的 station；第四件只做了一半，`shell-header x` 判為舊問題並開了 TODO，`m-phone` 溢出沒拍基準圖，不知道是不是舊的。

- skills/registry.json +1/-1 — 重生，`tests/stage-registry.test.js` 3 過 0 紅
- station-ui/src/components/MobileSession.tsx +2/-2 — 專案名稱 span 與 m-gate-peek 問題 span 加 `title`
- station-ui/src/components/MobileSession.test.tsx +16 — 兩個 title 測試（拿掉 title 就紅）
- assets/station-v2/app.js — 重建
- lib/probes/a11y.js +16/-2 — `collect()` 略過被有 overflow 的祖先裁掉的控制項；`focus({ preventScroll: true })`，否則 focus 會把容器捲回來蓋掉裁切狀態
- tests/render-a11y-hidden.test.js +19 — 被捲出容器的按鈕不算 tap target，仍在視窗內的近似案例照樣有 tap-spacing（突變：拿掉 `clipped()`、拿掉 `preventScroll`、`clipped()` 永遠回 true 都會紅）
- docs/90-agent/reference/sources.md +1 — `STATION-HISTORY-261124` 的 Cited by 補 build-2 紀錄頁（快測抓到的 `sources-doc` 紅）

done: 本輪 3 件（registry、title、probe）已進 commit dbe4b61c 與 a6d52458；ledger 的 H3、H2 T1、J2、J3、L1 仍未記完成，因為 render 還沒到 ship
docs-check: 只剩寫死不改的 decision／plan 頁裡舊的 gone 連結，不是這輪造成，沒動
task-check: none
listed: none

快測 `suite.js --fast` 跑在 dbe4b61c：7674 過、1 紅（`tests/sources-doc.test.js`）；紅已修，單檔重跑 2 過 0 紅，修正已在 a6d52458。held-port 計時測試第一次紅、單檔重跑過，是機器卡。

## verify 抓到而 build 的 review 漏掉的事（加進 review 的檢查）
1. 技能頁行號被 docs-moved 刷新後，`skills/registry.json` 存的是舊字，`stage-registry` 測試會紅。build 的 review 只看 diff，沒人在 docs-moved 後重跑它。
2. `truncate` 的 span 沒有 `title`：stress 字大時被切掉，觸控裝置沒處可看。review 範本的 Part 3 只查 412 寬的 crumbs，沒查「被省略號切掉的文字是否留有完整內容」。
我沒有改 `skills/fankeel-build/SKILL.md`：改 skills 要跑完整快測，且是 skill 本身的修改，留給你決定（見 gate）。

## 沒驗的事與風險
- 第三件在真實頁面上沒驗：reviewer 指出 `Mobile.css:6` 說整頁在 sticky 的 `.m-top`、`.m-tabs` 底下捲動；列被兄弟列蓋住時，它的中心仍在每個 overflow 祖先之內，`clipped()` 不會丟掉它。若 11 個命中是這個原因，這輪的修法無效，要改用 `elementFromPoint` 或比對 sticky 列的矩形。我嘗試的 render 在 fixture 上因沒有 TODO 列而失敗，對 28888 的 render 被權限擋下。要驗的指令：`node scripts/render.js "http://127.0.0.1:28888/m#/todo" --viewport 412,1000 --a11y --act .fankeel/build/task-20261124T130719/scratch/open.json --out .fankeel/build/render/self-r3`（高度 1000 與 700 各一次）。
- 另一個小風險：`position:fixed` 的控制項若在 `overflow:hidden` 的祖先裡，可能被誤丟；沒找到真實呼叫者。
- review 只派 1 位 fankeel-reviewer（sonnet），沒有第二輪；它沒能跑突變，是讀碼判斷。
- 第四件：`shell-header x` 的證據是 `Shell.tsx` 最後改在 2026-11-20（早於這個 task），不是基準圖；已開 TODO（station-117）。`m-phone` 溢出：`Mobile.css` 這個 task 改過，沒基準圖不能說是舊的，也沒開 TODO。
- 沒跑 @slow 的 `station-bundle-size`、`station-v2-bundle`，沒派 render reviewer 重審頁面，沒記 ledger 完成。

reads:
lib/probes/a11y.js — collect() 的 clipped()，約 111-125 行
station-ui/src/components/Mobile.css — 第 6 行，整頁在 sticky 列下捲動
.fankeel/build/task-20261124T130719/scratch/open.json — 展開 TODO 群組的 act 步驟
.fankeel/build/task-20261124T130719/verify-2.md — 上一輪的紅與 render 審查
tests/render-a11y-hidden.test.js — 新增的裁切測試

```json gate
{
  "plain": {
    "done": "我重生了 registry，替兩個被省略號切掉的 span 加了 title，並讓 a11y probe 略過被裁掉的控制項，已 commit；快測抓到 sources-doc 紅，也已修好。",
    "result": "快測 7674 過，唯一的紅已修；但 probe 的修法在真實 TODO 頁上沒驗，而且 m-phone 溢出沒拍基準圖。",
    "decide": "要不要現在回 verify 讓它用 28888 重跑 render 驗證，以及要不要把兩條缺漏加進 build 的 review 範本。",
    "risk": "11 個 tap-spacing 可能沒消失：列若是被 sticky 的頂欄蓋住而不是被自己的捲動容器裁掉，這輪的修法不會生效；m-phone 溢出是否為舊問題不明。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，要帶著 probe 修法未驗證的風險進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "verify 可用真實 station 重跑 TODO 頁的 a11y，一次確認 11 個命中是否消失，並重審 render；若沒消失就再回 build 改用 elementFromPoint"},
        {"label": "Stay in Build", "description": "留在 build 把兩條 review 檢查寫進 skills/fankeel-build/SKILL.md，會觸發完整快測"},
        {"label": "暫停", "description": "先停在這裡，等你批准對 28888 的 render 指令，或決定 m-phone 溢出要不要先拍基準圖"}
      ]
    }
  ],
  "next": "第三輪 build 修了 registry、兩個 title 與 probe；probe 在真實頁面上未驗，建議進 verify 用 28888 重跑"
}
```
