# Land — design-31 流程表 scenes 欄

8e1957021 chore: 0.262.0 - design flow table scenes column
要求: 從「流程表 scenes 欄」那條 TODO 開始做：設計稿流程表加 scenes 欄，用封閉詞表標每條流程碰到的使用時刻，並加上檢查
做了什麼:
  - 設計稿的流程表可以在最後一欄 scenes 填 14 個場景詞或 none，填錯或空著時 plan 檢查會報錯
  - 流程步驟寫到刪除、付款、搜尋、上傳，或入口畫面的 kind 推得出場景卻沒填時，plan 檢查會給提醒，提醒不會讓檢查失敗
  - design-traits 可以用 --scene 帶場景詞，打錯字會印出那個詞並停下，有卡片的詞會帶上那張場景卡
  - 詞表、觸發條件、卡片規則和你的四題答案寫在 skills/fankeel-design/scenes/README.md，之後寫卡照這份做
為什麼這樣做: 詞表只寫一次，放在 lib/designtraits.js，五條檢查都讀它；說明放新的 README，因為 SKILL.md 只剩不到一百位元組。沒有讓 bounded 路線的設計稿也跑流程表檢查，那要另加旗標
驗過・沒驗過: 合併 main 後的完整測試唯一的紅是 sources-doc，基底同紅；合併後 main 的乾淨副本 11 紅，其中 8 條合併前的 main 就紅，另外 3 條（port、render、5000 行捲動）單獨重跑全過。沒驗：卡片清單的檢查要等「場景卡前 4 張」寫了卡才有作用；沒派 mutator
花費: 合計 $36.31，1 小時 50 分；主 session（opus-5-5）$12.20；subagent 64 個（sonnet-5-5、fable-5-2、opus-5-5）$24.11。
還剩什麼: 收工清單——(1) land.js clean 沒跑：main 合併前就有 8 條紅，land.js release 在共用資料夾跑出 220 紅（其他 session 的 206 個未追蹤測試檔），lock 留著；(2) 兩個 implementer 留下的未登記資料夾 .claude/worktrees/agent-a762525488db128c9、agent-a9837ce5b2b942041 要刪；(3) 主樹 docs/90-agent/records/2026-11.md 那段紀錄已隨 0.262.0 提交，不用再還原
suite: suite: record stands @ 914c7eee — red as at base 914c7eee: every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
ci: ci: unknown https://github.com/FanFantom9452/FanKeel/actions
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-26-49e73102

已升到 0.262.0，fankeel-dist 已 pull，本機 plugin 已更新（快取有 scenes/README.md），重開 Claude Code 生效；沒有 push。

```json gate
{
  "plain": {
    "done": "做了什麼：流程表 scenes 欄已合進 main，版本升到 0.262.0，本機 plugin 已更新。",
    "result": "結果：這次的改動沒有弄壞任何測試；main 合併前就有的 8 條紅還在，所以 land.lock 和清理沒辦法自動做完。",
    "decide": "要你決定：要不要收工。",
    "risk": "還沒驗過或有風險：land.js clean 沒跑、兩個 implementer 資料夾沒刪；沒有 push；卡片清單檢查要等寫了卡才有作用。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 流程表 scenes 欄，收工嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "結束這個任務；紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-26-49e73102。land.js clean 與兩個資料夾留在收工清單。"},
        {"label": "Stay in Land", "description": "沒有還沒定的決定；留下來只會等 main 那 8 條舊紅被別的任務修好再跑 land.js clean。"},
        {"label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話過一個 opus，長 session 要數萬 token，檔案包含這裡說過的一切。"},
        {"label": "暫停", "description": "先停在這裡；next 設成「design-31 在 land，等收工」。"}
      ]
    }
  ],
  "next": "design-31 在 land：已合併並升 0.262.0，等你決定收工。"
}
```
