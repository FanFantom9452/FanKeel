---
status: decision
last_verified: 2026-11-16
---

# 讀取扇出可以改走 Workflow（11-16）

一句話：新增 profile 鍵 `dispatch.workflow`（預設 `false`）；打開時，survey、verify、audit 的站 agent 與 `/fankeel-ask` 的判官把 reader 清單交給 `scripts/fanout.js write`，寫出一支依 `dispatch.inflight` 分批的 Workflow script，主對話照 build 現有的 `workflow:` 交接跑它，再用 `Workflow returned:` 把結果交回。

來由：使用者問近期任務為什麼都沒用 Workflow，要能一次跑完、一次回報的扇出就用它，同時沿用既有的同時數上限。TODO「workflow｜任務都沒用Workflow」；設計見 [dispatch-workflow design](../99-archive/2026-11-16-dispatch-workflow-design.md)，計畫見 [dispatch-workflow plan](../99-archive/2026-11-16-dispatch-workflow.md)。

## 決定

- `lib/profile.js` 加布林鍵 `dispatch.workflow`；沒設或 `false` 時，所有 brief 與注入文字一字不變。
- `lib/workflow-fanout.js` 的 `fanoutScript` 產生 Workflow script：每個 item 都要寫 `model`，依 `inflight` 切成多批、每批一次 `parallel`，`unlimited` 時只有一批；回傳 `[{ label, result }]`，失敗的寫成 `null` 並用 `log()` 說出來。
- `scripts/fanout.js write` 把 script 寫到 `.fankeel/build/<task>/workflow-<stage>-<n>.js`，印出 `workflow: <path>`；`scripts/await.js` 照舊把這一行交給主對話。
- 開關打開時，`lib/render.js` 讓 survey、verify、audit 的讀取扇出改用 fanout.js；fixer、mutator、mover、writer 這類會寫檔的派工照舊用 Agent。
- 判官 brief 帶 `workflow: on` 時，判官交回 script 路徑，主控跑完 Workflow 後 SendMessage 同一位判官 `Workflow returned:`，這一則不算第二個問題。
- `skills/fankeel/SKILL.md` 寫明 `dispatch.workflow: true` 是使用者的常備要求，開 Workflow 就是照這份 skill 做。

## 為什麼

Workflow 只有主對話能開，而且單次呼叫不能設同時數（宿主上限 min(16, CPU−2)）。所以由 script 自己依 `dispatch.inflight` 分批，沿用使用者已經設好的上限；交接沿用 build 現有的 `workflow:` 行，不另開機制。

## 放棄了什麼

- 讓站 agent 自己開 Workflow：subagent 呼叫不到這個工具。
- build 的 implementer 也改走 Workflow：build 的 workflow 組已經有自己的交接，這次不動。
- 預設打開：宿主會不會把「profile 打開＋skill 文字要求」當成開法還沒實跑驗過，所以先由使用者自己打開。
