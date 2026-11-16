# design — dispatch.workflow 補進 design 站第一張之後的 mockup 扇出

**Approach.** 當 `dispatch.workflow: true` 時，第一張 mockup 通過審查之後，主對話自己在背景開一次 `tune.js serve <dir>`（就是第一張用的那個目錄），再把其餘每個畫面寫成一個 item `{ label: "F<n>", prompt, agentType: "fankeel:fankeel-mockup", model: "opus" }`（`design.mockup` 不是 opus 時改用那個值），pipe 給 `fanout.js write --stage design`，然後用 `Workflow({ scriptPath })` 打開。每個 prompt 帶 `served: <url> (<dir>)`，mockup agent 看到這一行就不自己開伺服器，直接拿這個網址檢查並回傳。`false` 或沒設時，一個字都不變。

這是文字層的改動，不是前端畫面，所以這一站不畫 mockup。

| file | change | dispatch |
|---|---|---|
| `skills/fankeel-design/SKILL.md` | 在 "First piece, then the rest" 那段後面補：`dispatch.workflow: true` 時，由主對話開伺服器，用 fanout.js + Workflow 派其餘畫面，prompt 帶 `served:` 行；`false` 照舊在一則回應裡派 | implementer, sonnet |
| `agents/fankeel-mockup.md` | `## Check it served` 第 1 步：prompt 帶 `served: <url> (<dir>)` 時不開 `tune.js serve`，用那個網址做第 2–5 步；"Leave the server running" 只適用於自己開的伺服器 | 同上 |
| `skills/fankeel/SKILL.md:548-554` | standing request 那段補上 design 站主對話自己的 mockup 扇出 | 同上 |
| `lib/profile.js:42`、`docs/01-guide/profile.md:43` | desc 補「design 第一張之後的 mockup」 | 同上 |
| `docs/01-guide/design.md:192-206` | 「誰能開」那一列補一句：design 的 mockup 扇出由主對話自己寫、自己開 | 同上 |
| `tests/fanout-text.test.js` | 新增一個 test：design skill 提到 `fanout.js write`、`--stage design`、`served:`；mockup agent 提到 `served:` 並說明此時不開伺服器 | 同上 |

整件事只有一個任務，所以派 1 個 implementer（sonnet）。

**proves it done:** `tests/fanout-text.test.js` 新增的 "design skill sends the mockups after the first through fanout.js, the server opened by the main session" — 現在會失敗（design skill 裡沒有 `fanout.js`，mockup agent 裡沒有 `served:`），改完後會通過；`node --test tests/` 全綠。

**against the map:** `.fankeel/map.md:15` 指向 `docs/01-guide/design.md`（本任務要改它的 Workflow 表）；其他頁沒有談 design 的 Workflow — no conflict。

**unverified:** 用 Agent 工具派出的 mockup，回傳後它開的伺服器還活不活著，沒有量過。現行流程（`false` 時）照舊，可能有同樣的問題；這不在本任務範圍內。

**spec:** in chat（bounded：這份 design.md 就是 build 的交接）

```json gate
{
  "plain": {
    "done": "我讀了 survey 報告、design skill 和 mockup agent 的伺服器步驟，寫好了方案與檔案表。",
    "result": "開關打開時，主對話先開一次伺服器，其餘 mockup 包成一支 Workflow 腳本跑；一共要改 6 個檔，加 1 個測試。",
    "decide": "你要決定是否照這個方案進 build，還有後面各站要不要交棒自動走。",
    "risk": "用 Agent 派出的 mockup 留下的伺服器在回傳後還活不活著，沒有量過；這不在本任務範圍內。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 主對話開伺服器、其餘 mockup 走 Workflow，照這個方案進 build 嗎？",
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照方案改 6 個檔、加 1 個測試，之後各站自動走 Recommended；不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "照方案進 build，之後每一站的 gate 都照常問你。" },
        { "label": "Stay in Design", "description": "留在 design，修改方案，例如把 mockup 之後的 reviewer 扇出也納入。" },
        { "label": "暫停 Design", "description": "先停在 design，方案保留在 design.md，之後再繼續。" }
      ]
    }
  ],
  "next": "回來後從 design 的 gate 繼續：決定是否照方案進 build。"
}
```
