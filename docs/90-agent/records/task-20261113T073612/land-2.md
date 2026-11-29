# land — land 只測自己的 commit

496bb3001 docs: record for land tests what is committed
要求: 同時開很多 session 時，land 不要再因為鄰座的未提交檔或紅燈卡住等人
做了什麼:
  - land 的完整 suite 改在只含已提交內容的臨時 checkout 跑，鄰座寫到一半的檔不再讓你變紅
  - 遇到紅燈時跑 `suite.js --baseline mine`，撤掉自己的 commit 再測一次，兩邊都紅就不算你的、直接放行
  - 要靠 .env 或 node_modules 才跑得動的專案，在 suite.json 寫 clean:false 就照舊在共用資料夾跑
  - 兩份判決歸檔：只攔動整個資料夾的 git 指令，worktree 維持 bounded
為什麼這樣做: 測提交的內容而不是共用桌面；沒有改成每個任務都開 worktree，因為資料顯示那會讓 fankeel 幾乎每次都多一次合併與長測試
驗過・沒驗過: 新測試 6 案綠；完整 suite 8421 過 2 敗，用 --baseline mine 確認兩敗本來就紅；沒經 commit.js 的手動 commit 撤不掉，零 commit 時基準會誤標
花費: 合計 $20.11，5 小時 57 分；主 session（opus-5-5）$5.52；subagent 29 個（fable-5-2、sonnet-5-5、opus-5-5）$14.59。
還剩什麼: 收工清單 F:/ymlab/fankeel/.fankeel/build/task-20261113T073612/queued.sh（1 條排隊、0 條親手做）：1. delete · rm .fankeel/build/task-20261113T073612/scratch/ed*.js; for f in tests/suite*.test.js tests/map-reading-order.test.js tests/nightly-tier.test.js; do node --test $f 2>&1 | grep -E "^# (pass|fail)|^not ok" | tr '\n' ' '; echo $f; done
suite: red at ca610091 as at base ca610091 — a held port rejects well inside 60s and names EADDRINUSE; @slow --max 1 stops a single-page screenshot of a page that never answers, with no browser left behind
ci: unknown https://github.com/FanFantom9452/FanKeel/actions
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-13-9d7e05f6

整合：profile 是 land merge、不 push；任務沒有 worktree、commit 直接在 main 上，記為 direct。版本 0.219.0（新功能 → minor），dist 已 pull，plugin 已從 0.218.0 更新到 0.219.0，cache 裡有 `--baseline mine`。收工清單那一條的 scratch 已由 task.js land 清掉（5684 個檔）。

```json gate
{
  "plain": {
    "done": "做了什麼：land 改在乾淨的臨時 checkout 跑測試並加了 --baseline mine，升到 0.219.0、寫好紀錄、plugin 已更新。",
    "result": "結果：完整 suite 8421 過 2 敗，用這次做的 --baseline mine 證明兩敗本來就紅，所以這次 land 沒有卡住等人。",
    "decide": "要你決定：要收工，還是先匯出這次對話做回顧。",
    "risk": "還沒驗過或有風險：沒經 commit.js 的手動 commit 撤不掉；等待者自動叫醒、假鄰座判定、窄版 git 閘都還沒做；要重開 Claude Code 才會用到新版。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : land 只測自己的 commit 已落地 0.219.0，收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工 (Recommended)", "description": "任務收掉；紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-13-9d7e05f6，重開 Claude Code 才用到 0.219.0。" },
        { "label": "Stay in Land", "description": "留在 land，例如先補 --baseline mine 零 commit 時的誤標。" },
        { "label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話過一次 opus，長 session 要數萬 token，匯出檔含這裡說過的全部內容。" },
        { "label": "暫停", "description": "先停在這裡，之後從 land 接著做。" }
      ]
    }
  ],
  "next": "land 完成：0.219.0 已發、plugin 已更新，等收工"
}
```
