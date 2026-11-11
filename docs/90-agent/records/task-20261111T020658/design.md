# Design — ask 格式強制、判官與 reader 的界線、agent 數字改口徑、plan 寫手

class: bounded　route: survey → design → plan → build → verify → land
依據：survey `.fankeel/build/task-20261111T020658/survey.md`；判決 `docs/90-agent/judgements/2026-11-11-agent-token-cost.md`（pick 四處，使用者答「一題只判一次」）。
不做：任務拆更細、多輪 ask、降 300k／450k 上限、新 profile 鍵（判決數字：可省的只有 0.9%，多輪每輪 +$3–5）。

前端判斷：**不畫 mockup**。改的只是 pane 與 station 既有 agent 列裡的一段文字，格式在 §3 寫死；build 的 render reviewer 照拍。使用者可在 gate 推翻。

## 1. ask 的回覆由 record 印出，Stop hook 查

- `scripts/judge.js record` 在最後印一段 `reply:` 區塊：`judged:`／`model:`／`filed:`／`html:`／`station:` 五行加 `plain:` 原文，控制者整段照抄，只自己補 `accepted:` 一行。
- `html:` 每次都印（頁本來每筆都寫，`scripts/judge.js:210`）；brief 的 `html: yes` 不再是印不印的條件。有 `ask human:` 時 `page:` 照印，`html:` 也印。
- `hooks/stop.js`：這一回合跑過 `judge.js record`（transcript 裡有它的輸出）時，助理最後的文字必須含 `filed: <同一路徑>` 與 `accepted:` 兩行和 `plain:` 的第一行原文；缺了就 block 一次，reason 指出缺哪一行。第二次照放（不鎖死）。有 `questions:` 而還沒問人時不查，等 `answered` 之後那回合再查。
- `skills/fankeel-ask/SKILL.md` 的 `## Output` 改成「照抄 record 印的 `reply:`，補 `accepted:`」，刪掉手打欄位的說法。

## 2. 判官只讀 brief，讀檔交給 reader

- `lib/guard.js`（PreToolUse Read）：`agent_type` 為 `fankeel-judge` 時，Read 沒帶 `limit` 且路徑不是 `*-brief.md` → deny，reason：「判官整份讀檔交給 fankeel-reader；抽查請帶 offset/limit」。帶 `limit` 的抽查放行（survey：判官的抽查是 `agents/fankeel-judge.md` 第 2 步要求的）。
- Bash 不擋（判官跑 `why.js`、`git log` 是規則內）。

## 3. agent 的數字改成 context 峰值與金額

- pane（`hooks/pane-agents.ts:47` 的 `agentTokens` 與 `hooks/pane-status.ts:306` 的顯示）：每個 agent 列改印 `ctx 214k · $1.23`。ctx 是單次呼叫最大的 input＋cache 讀＋cache 寫；金額用 `lib/prices.js` 的價目（以 requestId 去重）。
- cache 寫入合計 ≥ 1.5 × ctx 峰值時，後面加 `♻×<寫入/峰值，取一位小數>`，例如 `♻×4.7`。
- station 的 agent 列（`lib/usage.js:625`）主數字從 `tokens` 換成 `peak` 與金額，同一格式；`tokens` 留在 tooltip。
- 這推翻 10-16 patrol（`docs/90-agent/reports/patrols/2026-10-16-todo-patrol-agent-tokens.md:20`）使用者選的口徑：當時要避免只顯示 892，現在 ctx 峰值同樣不會過小，而累計數被誤讀成 context。

## 4. reader 回傳上限也擋 SubagentHandback

- `hooks/budget.js:95` 的 SubagentHandback 分支加長度檢查：回報文字超過 `lib/render.js:604` 的 3,000 字就 deny 一次，reason 要它只留決定問題的行加 path:line；判官與 brain 豁免（和 `hooks/agent-end.js:71` 同一張豁免表）。第二次照放。

## 5. title.js 在 auto 模式不改寫 Agent 呼叫

- `hooks/title.js:49-51`：hook 輸入的 `permission_mode` 為 `auto` 時不送 `updatedInput`（description 前綴與 model 改寫都不送）；`systemMessage` 的通知照送。其他模式行為不變。

## 6. plan 寫手改成有型別的 agent

- 新增 `agents/fankeel-planner.md`：`model: opus`，工具 Read／Grep／Glob／Bash／Write，只准寫它被交代的 plan 路徑；規則寫明「第一個回覆就把 brief 點名的檔一次並行讀齊，補讀也成批；不用 sed／cat 逐段讀」。
- `skills/fankeel-plan/SKILL.md:70-79` 的「dispatches one fresh agent per group」改成指名 `subagent_type: fankeel:fankeel-planner`，不傳 model。
- `lib/guard.js` 的 READ_ONLY_AGENTS 不加它（它要寫 plan）；寫入範圍限 plan 路徑交給 `hooks/guard.js` 既有的 stage 寫入規則，plan 站確認是否已涵蓋。

## 7. 等超過 5 分鐘的 cache 重寫

- 這次只做量測：§3 的 `♻×` 標記讓重寫看得見。subagent 的 cache 有效期由 Claude Code 決定，外掛改不了；判決沒有單獨的金額，先不訂規則。

## proves it done

- `tests/judge-record.test.js`：brief 沒有 `html: yes` 時 record 仍印 `html:`，且印出 `reply:` 五行 — 現在失敗。
- `tests/stop-ask-reply.test.js`：一回合有 record、最後文字缺 `accepted:` → block；補齊 → 放行 — 現在失敗。
- `tests/guard-judge-read.test.js`：判官不帶 limit 讀非 brief → deny；帶 limit、讀 brief → 放行。
- `tests/budget-handback-cap.test.js`：reader 4,000 字的 Handback → deny 一次；判官 → 放行。
- `tests/title.test.js`：`permission_mode: auto` → 不輸出 `updatedInput`。
- `tests/pane-agents.test.js`：峰值 214k、寫入 1,002k 的 fixture 印 `ctx 214k · $… ♻×4.7`。
- 成品自查：同一個 agent，pane 印的金額與 station 列的金額相同（同一份 `lib/prices.js`）。
- `agents/fankeel-planner.md` 存在且 `skills/fankeel-plan/SKILL.md` 指名它（`scripts/skills-check.js` 綠）。

against the map: 碰到 2026-10-16 patrol 記的 agent token 口徑（§3 說明推翻理由）；其餘 no conflict。
unverified: hook 輸入的 `permission_mode` 在 auto 模式下的實際字串是不是 `auto`。
spec: .fankeel/build/task-20261111T020658/design.md

```json gate
{
  "plain": {
    "done": "我合併了判官的四處與 survey 的三處，查過要改的檔和行號，寫成一個做法。",
    "result": "ask 的回覆改由 record 印好、Stop hook 查；判官不准整份讀檔；agent 數字改成 ctx 峰值和金額並標 cache 重寫；reader 回傳超過 3000 字退回；title.js 在 auto 模式不改寫；plan 寫手改成新的 fankeel-planner。",
    "decide": "要不要照這個做法進 plan；pane 數字會推翻 10-16 你選的累計口徑。",
    "risk": "auto 模式下 hook 收到的 permission_mode 字串還沒實測；等超過 5 分鐘的 cache 重寫這次只標示、不擋。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : ask 格式強制、判官與 reader 界線、agent 數字改口徑、plan 寫手，照這個做法進 plan 嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照 design.md 七節拆 task，不畫 mockup；依據判決 2026-11-11-agent-token-cost.md。"
        },
        {
          "label": "Stay in Design",
          "description": "改做法再問。例如 pane 保留現在的累計數，只在旁邊加 ctx 峰值，金額只放 station。"
        },
        {
          "label": "暫停",
          "description": "停在 design，任務保留，之後用 /fankeel 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 plan：七節拆成 task，planner agent 先做"
}
```
