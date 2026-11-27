# Survey — Station 前端重新設計，加上前後一整套設計流程（2026-11-27，第二版）

結論：你加進來的三件事，現在只做了一部分。design 的規則是整站一次給，沒有分段；使用情境只在畫 mockup 時強制問；頁面能連到原始檔，卻連不到後端 route 和測試。我建議這次在同一個任務裡一起設計這四件，plan 再排成有先後的幾組：先做流程那三件，最後用新流程重做 Station，Station 就是新流程的第一次實測。

你的回答：上一關你選了 Go to Design，之後又把範圍擴大，所以這份重寫，關卡重問。

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 3761 markdown files, 62 planned, not built, 934 retired, 1286 undeclared
> snapshot of HEAD b4f4040c8

> fankeel survey — 4673 files, matching: station-ui, pane, gate, tour
> source: git
> skipped: 3 over the size cap, 1698 with no pattern for their extension
> files whose name matches: docs/90-agent/todo/gate-*.md … and 334 more, not listed
> declarations: assets/station/station.css:835 .lv-gate … and 5203 more, not listed

## 你問的四件事

1. design 有沒有分段給規則？只做了一部分。
- lib/stages.js:264 — design 站的規則是一整塊，每回合注入，不分「情境、方向、畫圖、審查」各步。
- docs/90-agent/judgements/2026-11-24-workflow-users-first.md:171 — 11-24 的判決排了「任務二：把畫圖那一步搬到步驟檔，量過 eval 再決定 plan、verify 要不要跟」。這件沒做，也沒有開著的 TODO 記它。design 的 SKILL.md 仍有 22,193 bytes，畫圖那段還在第 88 行。
- skills/fankeel-design/SKILL.md:56 — 已經拆出去的只有兩塊：畫圖前那一關搬到 direction.md，各類規則模組放在 rules/ 底下，依 users.md 的 nature: 才載入。

2. 碰到前端就一定要定義情境、角色和每個區塊在做什麼？沒有，只在一個點上擋。
- hooks/guard.js:391 — 只有派 mockup 時才擋：design.md 沒有確認過的 `## Situation`，guard 就不讓 mockup 出去。
- lib/plantasks.js:1004 — plan 檢查只在 design.md 已經有 `## Situation` 時，才要求 `## Use` 的流程表。
- 缺口：選「這次不畫」的任務、spike 或只走 build 的路線、直接改 station-ui 的修 bug 任務，都不會被問情境。流程表只要求寫「最大的區塊」，沒有一張表寫每個區塊在回答什麼問題。

3. 頁面能不能連到後端 route 和測試？只連到原始檔。
- lib/shots.js:181 — render.json 的每一頁用 `src` 列出原始檔，改到這些檔就知道哪幾頁要重拍。
- lib/plantasks.js:803 — 流程表的「進入畫面」欄必須是 render.json 的頁名，plan 的 `**Flows:**` 和 verify 的 `walk F<n>` 再接下去。
- scripts/survey.js:555 — `--affected <file>` 能從 require 關係找出用到某檔的程式和測試，但只認 JS 的 require。
- 缺的：沒有任何地方寫「這頁打哪幾個後端 route」（render.json 只寫整支 scripts/station.js），也沒有「這頁由哪幾支測試守著」。所以頁面改版後，用不到的測試要到 land 跑全套測試時才會亮紅燈。

4. 「圖圖」是什麼？我推測是 graphify，但要你確認。
- docs/90-agent/todo/survey-2.md:3 — graphify 是把程式碼建成關係圖的外部工具。10-22 的判決把它拿掉了，因為它的 hook 會擋 Read，在 Windows 上也會靜默失效，現在是 Watch。
- lib/gateboard.js:99 — 另一個可能是 Chartroom 白板。gate 頁已經用它畫計畫分組，這張圖也能拿來畫頁面、route 和測試怎麼連。
- 我的看法：自己做「頁面 → route → 測試」的對照表，再用白板畫出來，比接 graphify 穩。

## Station 現況（上一版的發現，沒變）

- station-ui/src/components/Shell.tsx:19 — 桌面頂列四個分頁：現在、工作、檔案、回顧；偏好在齒輪後面，另有鈴鐺、⌘K 搜尋和專案切換。
- station-ui/src/components/Now.tsx:428 — 現在頁是總覽：等你決定的關卡、檔案衝突和卡住的 session、在跑的清單，右欄放額度、花費和已落地。
- station-ui/src/components/Work.tsx:402 — 工作頁是細節：左邊 session 清單，中間任務卡加 diff、Gate、派工、經過、對話五個分頁，右邊改過的檔。
- station-ui/src/components/Review.tsx:25 — 回顧頁有六個分頁。users.md 只寫了總覽、儀表板、探索、花費四個，漏了週報和文件健康。
- station-ui/src/components/GatePage.tsx:455 — 關卡頁放報告、計畫圖、TODO 清單和選項；GateDrawer 是任何頁都能叫出的浮動答題框。
- docs/02-architecture/users.md:63 — 只有一個角色，就是同時開很多 session 的你。三件工作是找到在等你的 session、讀依據、回答。
- docs/90-agent/todo/station-103.md:21 — 這條 TODO 在等這次重新設計。完成條件是你指出的每個難用點都有能重做的步驟，落地後通過。
- docs/90-agent/reports/2026-11-24-station-history.md:96 — 反覆出現的抱怨是重複、看不懂某塊在幹嘛、要上下捲、刷新跳回頂端、關卡不能自己打字、載入慢。
- docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/design.md:44 — 四模型草圖重測只當參考。這不是對照實驗，四張也沒實際渲染。

## 範圍

我建議維持一個任務、一份 design：四件是同一條流程，被拆在不同的站。plan 再分成有先後的組：
1. 分段規則：design 先拆畫圖那一步，用 eval 量過再決定 plan、verify 要不要跟（這是 11-24 判決的條件）。
2. 前端一定要寫情境、角色和區塊表：擋的點從「派 mockup」往前移到「改前端檔」。
3. 頁面、route、測試對照表：寫進 render.json 或一份新表，verify 和 land 用它找出用不到的測試。
4. 用前三件重做 Station：先談使用定義和情境，再分總覽和細節。

- modules: docs/01-guide/station.md — touched — 給人看的 station 說明，版面改了就要重寫
- modules: agents/fankeel-render-reviewer.md — touched — 要讀頁面對照表
- modules: skills/fankeel-build/SKILL.md — touched — 改前端檔前要有情境
- modules: skills/fankeel-design/SKILL.md — touched — 畫圖那一步搬出去
- modules: skills/fankeel-design/design-guide.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-design/scenes/README.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — survey 的流程不變
- modules: skills/fankeel-verify/SKILL.md — touched — 用對照表找用不到的測試
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/inject.js — touched — 每回合注入規則的入口
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/render.js — touched — 分段規則要改注入 — exports: render, rulesLines, renderBrief
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/task.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — touched — 給人看的 design 說明要跟著改
- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: agents/fankeel-mockup.md — touched — 畫圖那一步搬出去後它要讀步驟檔
- modules: agents/fankeel-reader.md — not checked
- modules: agents/fankeel-verifier.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: lib/planindex.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/render.js — not checked
- modules: scripts/verify-map.js — not checked
- modules: scripts/orient.js — not checked

planned, not built: 本區沒有 design-intent 頁
not found: 沒有任何地方把頁面連到後端 route 或測試；試過的詞是 render.json 的 src、流程表的進入畫面、`--affected`、stale test、用不到的測試
unknown: 「圖圖」指 graphify 還是白板；Pane 這次要不要一起重排
skipped: 1698 個沒有宣告格式的檔，多是 md 和 json，這次直接讀了相關的判決、TODO 和 render.json；3 個超過大小上限的檔不在本區
users: docs/02-architecture/users.md
scale: 現在 | 950 sessions across 32 projects | about 4,700 | 11,503,049 B，每 3 秒重抓一次
considerations: stops=architectural; away=n; neighbours=docs/01-guide/station.md
branch: main
class: architectural — 「每個前端任務都說得出給誰、什麼情境、每塊做什麼，頁面改了知道哪些測試跟著動，Station 照這套重做」，牽動 design、build、verify 三站的流程，所以算 architectural
route: unchanged
歷史這一面：我沒有另外派人讀 git 歷史，因為 11-24 的 station 回顧報告和兩份判決已經讀過，我直接引用。這次我自己讀，沒有派 reader。

reads:
docs/90-agent/judgements/2026-11-24-workflow-users-first.md — 分段注入的任務二和它的量法
skills/fankeel-design/SKILL.md — 要拆的畫圖那一步在第 88 行
hooks/guard.js — 現在唯一擋情境的地方
lib/plantasks.js — 流程表和進入畫面的檢查
lib/shots.js — render.json 頁面對原始檔的對照
docs/02-architecture/users.md — 角色、三件工作、驗收、資料量
docs/90-agent/reports/2026-11-24-station-history.md — Station 反覆出現的抱怨
docs/90-agent/todo/station-103.md — Station 重新設計的完成條件

```json gate
{
  "plain": {
    "done": "我查了你加進來的三件事：design 有沒有分段給規則、前端任務有沒有強制寫情境、頁面能不能連到 route 和測試，也查了「圖圖」可能指什麼。",
    "result": "三件都只做了一部分，因為情境只在畫 mockup 時才擋，頁面只連到原始檔；所以我建議一份 design 一起設計四件，Station 排在最後當實測。",
    "decide": "你要決定四件是否放進同一份 design 一起做，以及「圖圖」是指 graphify 還是白板。",
    "risk": "分段規則要先用 eval 量過才算有效；四件一起做，這個任務會比原本大很多。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Station 前端重新設計，四件放進同一份 design 一起設計？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "一份 design 談完四件，plan 排先後：分段規則、情境必填、頁面對照表，最後重做 Station；也確認 guest 那一列使用者地圖。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，改範圍、改使用者地圖，或補查某一件現在怎麼做。"
        },
        {
          "label": "Go to Design — 拆成四個任務",
          "description": "這次只設計 Station；另外三件各開一個任務，照順序做。每個任務小，但 Station 用不到新流程。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，這份盤點留著，之後從 design 接著做。"
        }
      ]
    },
    {
      "header": "圖圖是指",
      "question": "你說的「圖圖」是哪一個？",
      "multiSelect": false,
      "options": [
        {
          "label": "Chartroom 白板 (Recommended)",
          "description": "用 gate 頁已有的白板畫出頁面、route、測試怎麼連；對照表自己做。"
        },
        {
          "label": "graphify",
          "description": "把外部的程式關係圖工具接回來。它在 10-22 被拿掉，hook 衝突還沒解。"
        },
        {
          "label": "都不是",
          "description": "你在 Other 寫是什麼，design 再照它查。"
        }
      ]
    }
  ],
  "next": "回來時從 design 開始，先談 Station 的使用定義，再談分段規則、情境必填和頁面對照表。"
}
```
