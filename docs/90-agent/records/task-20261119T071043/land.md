# Land — 補派工量測

c6b794b9f chore: 0.246.0 - dispatch measures and model-less guard (minor)
要求: 依判決 session-dispatch-efficacy 補量尺：任務類別、gate 退回理由、改檔數與 plan task 數，並讓 general-purpose 派工必帶 model
做了什麼:
  - 每個任務的登錄項都有 `measure.tier` 與 `tierFrom`，之後能按難度分桶比較派工成效；`class` 不動
  - `task.js intends` 記每份 plan 的 task 數，land 記 merge 改到的檔數
  - 每筆 gate 紀錄多了 `outcome`（go/back/stay/other/typed）與 `reason`，退回與理由能直接數
  - fankeel 任務進行中，派 general-purpose、`claude` 或沒寫型別的 agent 卻沒帶 model（含 `""`、`inherit`）會被擋下
為什麼這樣做: 推出來的難度另存 `measure.tier`，因為 `class` 決定派工的最低模型；guard 用拒絕不用改寫，因為 auto 模式不接受 hook 改寫過的輸入。放棄了 Plan／Explore 也必須帶 model。
驗過・沒驗過: 分支上完整 fast suite 7567 過 0 敗；main 工作目錄 7 紅：2 條逾時重跑已過，5 條來自別的 session 未 commit 的檔。`model: ""` 會不會先被 host 擋沒實測。
花費: 合計 $51.84，1 小時 58 分；主 session（opus-5-5）$14.06；subagent 62 個 $37.78。
還剩什麼: 收工清單 9 條（scratch 與 agent worktree 的刪除）；任務 worktree 的 `land.js clean` 沒跑，因為 main 上沒有綠燈；佇列裡兩條 merge 已在之後實際跑過（348004291）。重啟 Claude Code 讓 0.246.0 生效。
suite: 7567 pass, 0 fail @ e7ae51e9（分支）；main 7561 過 7 紅
ci: 沒有 CI（profile：no push）
紀錄: docs/90-agent/records/2026-11.md（b64e5563a）

```json gate
{
  "plain": {
    "done": "我把分支合回 main，升版到 0.246.0 並 commit，plugin 已更新到 0.246.0，完成紀錄也已 commit。",
    "result": "之後每個任務都會記難度、gate 結果與理由、改檔數；任務中派 general-purpose 沒帶 model 會被擋。",
    "decide": "是否收工：結束這個任務，收工清單留給你處理。",
    "risk": "main 工作目錄有 5 條紅來自別的 session 未 commit 的檔，所以任務 worktree 還沒清；要重啟 Claude Code 才會用到新版。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 補派工量測，收工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Wrap up — 收工 (Recommended)",
          "description": "結束任務；0.246.0 已在 main 與 plugin。收工清單 9 條與任務 worktree 清理留給你，沒 push。"
        },
        {
          "label": "Stay in Land",
          "description": "沒有未決的 land 問題；選這個代表你想先處理 main 上別的 session 的未 commit 檔，再清 worktree。"
        },
        {
          "label": "暫停",
          "description": "現在停下，next 設為「已合回 main 並升 0.246.0，待收工與清理 worktree」。"
        }
      ]
    }
  ],
  "next": "已合回 main 並升 0.246.0；待收工。"
}
```
