# Build 第二輪報告

結論：verify 打掉的兩列都已補好並提交（c78a5f94..13f1bbb4），fast suite 7612 全過，所以可以回 verify。

- agents/fankeel-judge.md +4/-3 — chartroom 圖不再以 `html: yes` 為條件，改寫成 `judge.js record` 一律寫出頁面
- tests/judge.test.js +1/-1 — 第 194 行改為斷言舊條件已不存在
- tests/pane-spend.test.js +23 — 新增兩個測試，分別走任務列（hooks/pane-status.ts:306）與 agents 樹（:405）的 spend 標示；把各自的 `spend ?` 分支換成 `false ?` 都會變紅
- hooks/pane.ts:357 的接線 — 已有 tests/pane.test.js 的 `· ctx 16k` 測試守著；把 `spend: agentSpend(text)` 改成 `null` 會讓它失敗一個，已還原

done: 2 of 2 — verify 退回的兩列（無計畫帳本，以 verify.md 兩條為準）
docs-check: clean（本輪只改 agents 與測試，未動頁面；先前的 moved 項皆在本次 diff 之外）
未檢查：FANKEEL_BROWSER 未設，render 測試退回 Edge 或 Chrome；auto 模式的 `permission_mode` 值仍未實測。

reads:
agents/fankeel-judge.md — 確認第 125 行新寫法
tests/pane-spend.test.js — 新增的兩個接線測試
tests/pane.test.js — 第 1269 行附近，pane.ts 接線的既有測試

```json gate
{
  "plain": {
    "done": "改掉 judge 檔對 html: yes 的舊說法與測試斷言，補了任務列和 agents 樹的 spend 顯示測試，並跑完 fast suite。",
    "result": "fast suite 7612 過、0 敗；兩個新測試都已用變異確認會變紅，pane.ts 的接線原本就有測試。",
    "decide": "是否回 verify 重新核對這兩列。",
    "risk": "auto 模式下 permission_mode 是否真是字串 auto 沒實測；render 測試沒設 FANKEEL_BROWSER。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : ask-reply-agent-spend，兩列已修，回 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "兩個缺口已修並提交，suite 全過；回 verify 重新核對被打掉的兩列。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再看一次改動，之後才回 verify。"
        },
        {
          "label": "暫停",
          "description": "停在 build 結束處，之後再決定回 verify 或其他動作。"
        }
      ]
    }
  ],
  "next": "Build 完成，兩列已修且 suite 全過；等你決定回 verify 或暫停。"
}
```
