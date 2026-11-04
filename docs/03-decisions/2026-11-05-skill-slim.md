---
status: decision
last_verified: 2026-11-05
---

# Skill 文字瘦身：主 skill 只留程序與 gate（11-05）

一句話：`skills/fankeel/SKILL.md` 從 67,090 bytes 縮到 44,043 bytes，只留程序、gate 形狀、invariant 和安全邊界，敘事搬到 `docs/90-agent/reference/`。

`<plugin>` 路徑的規則改由 `lib/stages.js` 的 `PLUGIN_PATH` 當單一來源，`context.js add` 的完整指令也只在 `scripts/task.js` 印一次。

起因是 [pstack 對照審查的判斷](../90-agent/judgements/2026-11-04-review-findings-pstack-compose.md) 的 S1–S4、S8、D3。過程中另有一次 [瘦身是否丟掉核心概念的判斷](../90-agent/judgements/2026-11-04-slim-core-concepts.md)。

設計與計畫見 [design](../99-archive/2026-11-04-skill-slim-design.md)、[plan](../99-archive/2026-11-04-skill-slim.md)。eval 基準見 [before](../90-agent/reports/2026-11-04-skill-slim-eval-before.md)、[after](../90-agent/reports/2026-11-04-skill-slim-eval-after.md)。

## 決定

- 主 skill 保留四樣：程序、gate 形狀、invariant、安全邊界。
- registry 欄位的細節、文件樹與審查的做法、subagent 的量測與理由，分別搬到 reference 的 `registry.md`、`documents.md`、`subagents.md`。
- 各站的理由搬到 `rationale-{audit,build,plan}.md`。
- 「One path, never a search」那段樣板只留在主 skill 的 `## Script paths`，以及 brain brief 由 `PLUGIN_PATH` 印出的那一段。
- `scripts/skills-check.js` 會拒絕任何自己又帶這段樣板的 SKILL.md。
- 例外：直接被呼叫的 `fankeel-ask`、`fankeel-init`、`fankeel-retro-all` 讀不到主 skill，所以各自留一句「缺 script 就停、不找替代路徑」。
- 遇到 CLASH 時的處理指示，跟著每輪注入區塊的 `<< overlaps:` 那行一起印出，沒有重疊時不佔字數。
- 各 skill 的位元組上限降到實測值；主 skill 的上限是 44100。

## 為什麼

主 skill 每次載入都要讀，敘事放在那裡等於每一輪都在付錢讀「為什麼」。真正改變行為的是程序與 gate，理由留在 reference，需要時再讀。

同一段樣板抄在十一個 skill 裡，改一處就會漏九處；改成單一來源，加上 skills-check 擋重複。

eval 從 before 7 過 7 敗，變成 after 8 過 6 敗。唯一由過轉敗的 `init-scout-claudemd` 在 4 次執行中過了 2 次，判斷為雜訊。

## 放棄了什麼

- 原本的目標是主 skill 30000 bytes，這次沒有達到，詳細設計記在 TODO「主 skill 壓到 30000 詳細設計」。
- plan 的 brain brief 在任務文字約 1100 字元時就超過 `BRIEF_MAX`，因為 `fit()` 不會縮短任務那一行；這次沒有修，記在 TODO「plan brief 的 task 過長」。
- gate-shape、handoff、stage-skip-said 三個 eval 案例在無頭執行時工具被拒，量不到行為；記在 TODO「eval 無頭執行拒絕工具」。
