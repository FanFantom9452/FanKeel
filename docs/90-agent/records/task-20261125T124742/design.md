## Situation

你在 survey 或任何 gate 開著時，打開 Pane 的 TODO 分頁。

Q1. 本輪 TODO 每一筆都能點開，看它在做什麼（描述、完成條件）。
Q2. 每筆旁邊看得到它這輪的處置（現在做、等、要你決定）。

confirmed: 對，照這樣 — 每一筆都要能點開看任務在做什麼；先修點不開，再做其餘 29 筆。

## Approach

31 筆分七組照各自 TODO 做，先修「Pane 本輪 TODO｜點不開」和「盤點 gate 只給 md 無頁」，因為你每個 gate 都在看那兩個畫面。

| file | change | dispatch |
|---|---|---|
| hooks/pane-survey.ts, skills/fankeel-survey/SKILL.md, lib/handoff.js, tests/pane-survey.test.js | 第一行每項以 id 開頭；先用 id 找，再用標題 | implementer, opus |
| hooks/gate.js, lib/stages.js, station gate 頁 | survey gate 不管 gate.station 都寫 pending 檔，印 gate 頁網址，頁上每條可點 | implementer, opus |
| hooks/pane.ts, hooks/pane-svg.ts, station-ui/src/components/Shell.tsx, Mobile.tsx, lib/judgepage.js | 遠端 chip 原因、大字換行、/m 輪詢響聲、判決全文收起 | implementer, opus |
| skills/fankeel-ask/SKILL.md, docs/01-guide/getting-started.md | ask 一次收多題 | implementer, opus |
| lib/foreign.js (new), lib/profile.js, hooks/dispatch-gate.js, scripts/task.js | 外部模型傳輸、開關、額度提醒、改道檢查 | implementer, opus |
| lib/reap.js, scripts/land.js, lib/stall.js, scripts/version.js, lib/release.js | land 收子孫程序、stall 列孤兒、認 chore: release | implementer, opus |
| lib/guard.js, .fankeel/suite.json, hooks/compact.ts, scripts/cite-check.js, scripts/render.js, lib/eval.js, audit, memory-check, build skill | guard、禁用寫法表、五筆借鏡、去重、build review | implementer, opus |
| design-2.md, stall-2.md, station-ui-17.md | 改字、兩筆關檔 | implementer, haiku |

全文：docs/90-agent/plans/2026-11-25-todo-patrol-design.md

proves it done: tests/pane-survey.test.js 拿這次真的 survey.md 解析，30 筆都要有 id 和 `open-todo` press — 現在只有 5 筆；verify 拍真的 Pane 讀真的 survey.md，不再拍產生的單頁。其餘每筆照 plan 寫的失敗測試。
against the map: .fankeel/map.md 沒有一頁和這做法衝突（none found）。
unverified: station gate 頁現在列不列本輪 TODO、點不點得開，我沒打開 28888 看。
spec: docs/90-agent/plans/2026-11-25-todo-patrol-design.md

兩條規則相衝：「Mockup first」要先畫頁面；畫面那幾筆沿用上一輪已核可的 design-2 mockup，其餘小修（chip 文字、大字換行、/m 響聲、判決頁收合）在 build 拍真頁面、用 tune live mode 調。我選後者，因為上次壞的是資料不是畫面；你要先畫就選 Stay in Design。
第二個相衝：profile 把 implementer 設 haiku，architectural 的 floor 是 opus。程式碼列用 opus（floor 是硬下限），只改文字和關檔的列用 haiku（照你的 profile）。

upstream: cold read: 22 MISSING, 10 CHANGED, 0 bad cite — .fankeel/build/task-20261125T124742/design-coldread-1.md
- fixed in spec: survey-8 進本輪並寫完成條件；notify-3 鎖屏取捨寫明；ask-4 已做的部分寫明；orca §7 三步與驗收；cookbook 濃縮三行與順序、retro 在 land 前 cite-check、審查者帶上次 id；dedup 五步全做、比 skills/agents/hook、基準名單、四標籤、三分類、門檻建置時量；foreign.mode 三值、整件不送、非零結束三種、--confirm、bench 先過、首行標模型主機、只算次數、shadow 十次、先寫逾時測試、只接 http、不裝 model-relay/Orca、Codex 觀望；額度先數 rate_limit。
- not written into the spec, bound instead by `## Upstream binds`: ask-6、verify-11.md:94-98 細節、各判決 ask human 選項與 would-flip 條件 — plan 每個任務的 brief 帶它的 TODO 檔和判決行，實作者先讀。
- cookbook:61 參考頁：docs/90-agent/reference/claude-cookbook.md 已存在，不再做。

```json gate
{
  "plain": {
    "done": "我把 31 筆分成七組寫進 spec，第一組先修 TODO 分頁點不開和 gate 頁沒有清單。",
    "result": "spec 對過上游判決，缺的已補進去，一批判決對照頁和禁用寫法表的細節改由每個任務的 brief 帶原文。",
    "decide": "你要決定照這份做法進 plan，或是畫面那幾筆先畫 mockup 再說。",
    "risk": "程式碼列都用 opus，所以這一輪花費高；28888 的 gate 頁我沒打開看過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這份做法拆 plan？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核可 2026-11-25-todo-patrol-design.md：七組 31 筆，先修 Pane 點不開和 gate 頁清單，畫面沿用 design-2 mockup，程式碼列用 opus。" },
        { "label": "Stay in Design", "description": "還開著的決定：畫面那幾筆（遠端 chip、大字換行、/m 響聲、判決頁）要不要先畫 mockup 給你看。" },
        { "label": "暫停", "description": "先停在 design。next 會寫「回來看 todo-patrol-design.md，決定進 plan」。" }
      ]
    }
  ],
  "next": "回來看 todo-patrol-design.md，決定進 plan"
}
```
