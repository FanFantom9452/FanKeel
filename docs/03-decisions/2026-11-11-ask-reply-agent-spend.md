---
status: decision
last_verified: 2026-11-11
---

# ask 的回覆格式由程式強制、agent 數字改成 ctx 峰值與金額（11-11）

一句話：`judge.js record` 每次都印 HTML 頁和整段 `reply:` 區塊，Stop hook 會擋下沒照抄的回覆；判官不准整份讀檔，reader 回傳超過 3000 字退回一次；pane 的 agent 列改印 ctx 峰值、金額和 cache 重寫倍數；plan 寫手改成 `fankeel-planner`。

計畫見 [plan](../99-archive/2026-11-11-ask-reply-agent-spend.md)，判決見 [agent-token-cost](../90-agent/judgements/2026-11-11-agent-token-cost.md)。

## 決定

- `scripts/judge.js record` 每次都印 `html:`，最後印 `reply:` 區塊：`judged:`、`model:`、`filed:`、`html:`、`station:` 和 `plain:` 原文。brief 的 `html: yes` 不再決定印不印。
- `hooks/stop.js` 透過 `lib/askreply.js`：一回合跑過 `judge.js record`，助理最後的文字就要有同一個 `filed:`、`accepted:` 和 `plain:` 的第一行，缺了擋一次，第二次放行。
- `hooks/budget.js`：`fankeel-judge` 不帶 `limit` 讀 brief 以外的檔會被拒；SubagentHandback 超過 3000 字退回一次，判官與 brain 不受限。
- `hooks/title.js`：`permission_mode` 為 `auto` 時不送 `updatedInput`，只送通知。
- `hooks/pane-agents.ts` 的 agent 列印 `ctx 214k · $2.50 ♻×4.7`：ctx 是單次呼叫最大的 context，金額照 `lib/prices.js` 的價目（以 requestId 去重），cache 寫入合計達峰值 1.5 倍才加 `♻×`。
- 新增 `agents/fankeel-planner.md`（opus），plan 站指名派它，第一個回覆就成批讀完 brief 點名的檔。

## 為什麼

近 200 個 session 裡，沒有一個 subagent 的單次 context 超過 305k；pane 顯示的 350k、500k 是累計的 input、cache 寫入和 output，不是 context。11-01 那位 430k 的 fable 判官，大部分來自三件事：它自己讀了 25 次檔、reader 每份回傳 3 到 3.7 萬字、等了 389 秒讓 cache 過期而整份重寫 211k。10-28 以後 11 次 ask 的回覆有 8 次沒照格式，只寫在規則裡擋不住，所以改成由程式印好、由 hook 檢查。

## 放棄了什麼

- 任務拆更細、多開 group：判決算出最多只省 0.9%，每多一個 agent 還要重讀一次背景。
- 多輪 ask：每多一輪多花 3 到 5 美元，使用者選「一題只判一次」。
- 降低 300k／450k 的上限：超過的根本不是 context。
- 擋下等超過 5 分鐘的 cache 重寫：subagent 的 cache 有效期是 Claude Code 決定的，這次只用 `♻×` 標出來。
- station 的 agent 列不改：station 本來就顯示峰值和金額。
