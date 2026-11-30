# Build — 有 fankeel 任務的 session 自動打包完整對話

- scripts/record.js +95/-19 — `session --auto`（`--closed` 為別名）：不需完工紀錄、每個 id8 加鎖、先寫 `.tmp` 再改名、刪較舊的本機包（含被接手來源）、寫 `autopack.log`
- lib/autopack.js (new) — 背景啟動打包，失敗只寫 log
- scripts/task.js +9 — `down`、`next`、`task`、`adopt` 寫完 registry 後呼叫 `autoPack`
- hooks/leave.js +9 — SessionEnd 只打包自己這個 session，對話檔有變才包
- skills/fankeel-land/SKILL.md +8/-5 — 匯出並回顧直接用自動包
- tests/autopack.test.js (new) — 9 個測試，跑真的 task.js、record.js、leave.js
- tests/record-bundle.test.js +1/-1 — 只數包，不數 log

done: 6 of 6 — design.md 檔案表六列
docs-check: clean（本次改的頁沒有 finding；其餘為既有 bare-code 提示）
task-check: none
listed: none

審查：一個 reviewer 找出 3 個真問題（`bail` 沒放鎖、`--closed` 不是完整別名、換日重打包留下舊連結）和測試缺口，已開行驗證，全部在一輪修正內處理並加測試；未再派第二輪審查。
測試：commit 後的 fast suite 8631 通過、3 紅（ban-check 禁用 renameSync、land skill 超過 34900 位元組上限、skill-size），都是本次造成，已改用 registry.writeAtomic 並縮短 land 段落到 34840 位元組，相關測試 100 全綠；修正還沒 commit，也還沒重跑完整 suite。tests/sources-doc.test.js 在主樹一樣紅，不是本次造成。
未驗證：Desktop 刪 session 是否觸發 SessionEnd、Windows 上 detached 子行程能否活過 hook 結束（design 已列）。`/tmp/tmp.8rQsTdYmUz` 是實作者留下的暫存目錄，需在收工清單清掉。

reads:
.fankeel/build/task-20261130T050706/design.md — 設計與規則
scripts/record.js — exportSession/packSession
tests/autopack.test.js — 證明完成的測試

```json gate
{
  "plain": {
    "done": "我做完設計檔案表的六列：背景打包的指令、啟動它的 autopack.js、四個停下點、SessionEnd、land 說明和測試，並修正審查找到的三個問題。",
    "result": "相關測試全綠；停下或關掉 session 時會在背景打包，每個 session 只留最新一包。",
    "decide": "你要決定是否進 verify，由 verify 在 commit 後跑完整測試並實測 SessionEnd。",
    "risk": "因為改動還沒 commit，所以完整 fast suite 還沒跑；sources-doc 測試在主樹也紅；Desktop 刪 session 是否觸發 SessionEnd 沒驗證。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 自動打包已做完並通過相關測試，進驗證嗎？",
      "short": "進驗證",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進驗證：commit 後跑完整 suite，並實測 SessionEnd 與背景行程。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，再補測試或調整實作。"
        },
        {
          "label": "暫停 Build",
          "description": "任務停在 build，下次接著做。"
        }
      ]
    }
  ],
  "next": "verify：commit 後跑完整 suite，實測 SessionEnd 打包與背景行程"
}
```
