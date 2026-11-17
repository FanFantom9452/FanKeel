# build-3：修掉 cutover 造成的紅燈

- tests/notify-gone-remote.test.js、tests/station-breathe.test.js、tests/station-v2-model.test.js — 只留 React 站仍然成立的測試，拿掉以已刪檔案為對象的部分
- tests/station-remote.test.js — 手機開放面改為 `/m`（內嵌 v2）200、`/station-v2/app.js` 無 cookie 401
- tests/station-flow-expect.test.js、tests/helpers/station-flow.js — 流程 1、3 改走 React 關卡頁（`#/s/<id>/gate`）；流程 1 改等 `已送出「進 verify」` 並等過 5 秒保留期
- scripts/station.js — `/station/detail/<id>.js` 對沒有 transcript 的 session 改由 `focusOf` 回答，不再 404（React 關卡頁因此讀得到報告）
- tests/station-focus-route.test.js (new)、tests/station-detail.test.js — 上述後備的測試
- tests/render-gate-plain.test.js — 各 cell 改查 `data-block="gate-report"` 與四個 plain 欄位
- .fankeel/verify/station.md — 第 42 行不再提 `assets/station/station.js`

Delete:
tests/removed-tour-code.test.js
tests/notify-gone-mobile.test.js
tests/station-focus-ring-desktop.test.js
tests/station-focus-ring-svg.test.js
tests/station-targets.test.js

這五個測試的對象（舊頁的 chart.js、mobile.js、各頁 css）都已刪除，所以請在 land 一次 `git rm`。

done: 3 commits (ea4dab068..b5b3b1020) — 無 plan，依失敗清單逐項修
docs-check: not run this round (only one .md touched, 一行)
task-check: none
listed: none

全套 suite：第一次重跑（9a3a3344）7150 pass、25 fail（原本 33）。其中流程 1 是賽跑（等一段會消失的字），已在 b5b3b102 修好，本機連跑 3 次綠；修後沒有再跑全套。仍紅的 25 個：
- 上面 5 個 Delete 檔（共 11 個測試）：刪檔後消失。
- 對照 verify-2.md 屬於原本就紅／機器負載／鄰居的：land clean ×3、fixture-start、render-max、skill-size、source、sources-doc ×2、todo-check、frontmatter，沒有追。
- contract 1018：docs/README.md 寫三十八頁，第 38 頁是鄰居尚未提交的 docs/90-agent/reference/tiktok-sources.md；工作樹裡此測試是綠的，鄰居提交那頁後即綠。

留給你決定的產品缺口（不是測試能補的）：
1. React 關卡頁沒有「交給終端」按鈕，但 scripts/station.js:1360 仍接受 handoff=terminal；舊流程 2 因此沒有測試。
2. 手機關卡面板不畫 plain 四欄，`.fankeel/render.json` 的 m-gate-plan cell 等的 `[data-block="m-gate-plain"]` 永遠不會出現（測試已不再要求它）。
3. lib/remote.js OPEN_GET（第 29 行）仍列已不存在的 /station/station.css、mobile.js、mobile.css、vendor/jsqr.js。
4. .fankeel/verify/station.md 的 `src` 仍只列 assets/station/**，沒有 station-ui 與 assets/station-v2。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 重跑後 25 個失敗的完整訊息
scripts/station.js — detail 路由的 focusOf 後備（約 879-900 行）
tests/station-flow-expect.test.js — 重寫後的兩個流程

```json gate
{
  "plain": {
    "done": "我派 4 個 sonnet implementer 修測試。測試改指向 React 站，並讓 detail 路由對沒有 transcript 的 session 也答得出報告，共 3 個 commit。",
    "result": "全套重跑從 33 個失敗降到 25 個；流程 1 的賽跑問題在 commit b5b3b102 修掉後只在本機驗過，沒有再跑全套。",
    "decide": "要不要先在 land 執行上面 Delete 清單的一次 git rm，再進 verify；以及四個產品缺口是記 TODO 還是現在補。",
    "risk": "剩下 25 個紅燈裡 11 個要等 Delete 清單刪檔才會消失，其餘是上一輪已記的舊紅燈。另有 contract 1018，因鄰居頁面未提交；交給終端的流程目前沒有測試。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，修好的測試與 Delete 清單可以交給 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重跑全套並核對；五個舊測試檔留在 Delete 清單，land 時一次 git rm 後那 11 個紅燈就消失。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：先補四個產品缺口（交給終端按鈕、手機 plain 欄、OPEN_GET 殘留、verify 地圖 src），再重跑全套。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 verify；結果與 Delete 清單都留在這份報告裡。"
        }
      ]
    }
  ],
  "next": "進 verify；land 時一次 git rm 五個舊測試，四個產品缺口另記。"
}
```
