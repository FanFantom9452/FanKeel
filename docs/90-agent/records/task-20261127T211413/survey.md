# Survey：gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條

結論：要改的地方兩份判決都已點名，行號在 worktree HEAD da80d83d1 上重新核對過，全部對得上。帳本卡在 0/34 不是 build 漏寫，也不是晚寫：`ledger.js complete` 被 TODO suite-13 的基線紅擋下，這件事不歸本 task。

> fankeel map — 3829 markdown files, 51 planned, not built, 963 retired, 1316 undeclared（snapshot of HEAD da80d83d1）

> fankeel survey — 4771 files, matching: mdtohtml, judgepage, pane-svg, buildprogress, page:, phone:, station 沒開
> source: git
> skipped: 3 over the size cap, 1697 with no pattern for their extension
> declarations: lib/judgepage.js:66  function mdToHtml(md, svgs) {；hooks/pane-svg.ts 的 svgDoc、text、limitsSvg 等 299 筆

- scripts/await.js:366 — handoff 行叫主控「print this path」，md 路徑就是從這裡印出來的。
- scripts/await.js:409-415 — `pageLine` 只在 probe 通時印 `page:`，從來不印 `phone:`。
- lib/stages.js:891-892、:900、:939 — `LINK_RULE`、`REPORT_RULE`、`SURVEY_LINKS_RULE` 與「Print a returned path」。
- lib/profile.js:63 — `station.link`（哪幾站只印連結的設定）預設沒有 audit，說明寫「station 沒開時照樣印報告」。
- station-ui/src/components/GatePage.tsx:165-168 — 現行版 gate 頁把報告放在摺疊裡，用原文 `<pre>` 顯示。
- lib/station-v3-card.js:297-320 — v3 `gateFrom` 只送第一題、`plain` 四行與依據，沒有送報告本文。
- lib/gatereport.js:502 — server 回 `text`，也就是 md 原文；整條路上沒有 md 轉 HTML。
- lib/judgepage.js:66 — `mdToHtml` 是要抽到 lib/ 共用的那一套。
- hooks/pane-status.ts:815 — 單一計畫只有「計畫步驟 k/n」這行字，沒有進度條；:837-840 的 `groupsBlock` 有文字 bar。
- hooks/pane.ts:343 — 沒有 ledger 就不列步驟。ledger 是 build 記錄進度的帳本檔 `progress.md`，所以 design 與 plan 兩站看不到步驟。
- hooks/pane-svg.ts:104 `well()`、hooks/pane-bar.ts:38 `DIM=#585858`、hooks/pane-status.ts:577 `DONE=#87af5f` — ctx/5h/7d 長條用的就是這些現成零件和顏色。
- hooks/pane-status.ts:257-263 — `askState` 判定倒數中（`count`），總覽倒數中是 512px，其他狀態是 464px。
- .fankeel/build/task-20261127T172551/build.md:9 — 「done: 0 of 34」：34 個任務都已提交，`complete` 被 task-check red 拒絕。red 的來源是基線 ban-check 的 11 行 `renameSync`（docs/90-agent/todo/suite-13.md），帳本裡只有 `Fix:` 行。
- 歷史讀者（1 位，sonnet）：7555eb21c 加入 `station.link`，7d22aefdf 與 402a3e5c1 加入 `page:`，2e8fbaa92 加入 `mdToHtml`。沒有任何決定要求繼續印路徑，也沒有任何決定禁止 tasks 分頁用 SVG。

- modules: skills/fankeel-build/SKILL.md — not touched — 只講 ledger 的 complete，不講 gate 怎麼印
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/guard.js — not touched — 不印 gate 連結
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/render.js — touched — exports: gateLinks（:299 組桌機與手機網址），brain 說明在 :759
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not touched — 帳本卡住是 suite-13 的事
- modules: scripts/task.js — not checked
- modules: agents/fankeel-implementer.md — not touched — 不談 gate 輸出
- modules: agents/fankeel-mover.md — not touched — 不談 gate 輸出
- modules: hooks/gate.js — touched — exports: surveyLinks 段（:606-657）要放寬到每一站
- modules: scripts/judge.js — touched — record 輸出 :390 與 reply 的 filed: 不再對人印 md 路徑
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — touched — :566-572 印報告的句子
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — touched — :396、:416 印報告的句子
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/webpush.js — not checked
- modules: scripts/bench.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — touched — :1089 把 page: 轉到現行版 gate 頁，報告本文要在這裡轉成 HTML
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: agents/fankeel-slimmer.md — not checked
- modules: docs/01-guide/profile.md — touched — station.link 的說明句
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: skills/fankeel-ask/SKILL.md — touched — :164、:167 印 md 路徑的句子
- modules: docs/01-guide/what-runs.md — not checked

planned, not built: station v3 計畫組（docs/90-agent/plans/2026-11-27-station-v3-*.md，status: design-intent）。g-task 與 i-pane 的帳本都是 0 complete，但 v3 的 GatePage.tsx 已經在樹裡。
not found: buildprogress，「station 沒開」這句字串也沒有找到。
unknown: 手機 `/m` 的 gate 頁沒讀；away 與 handover 的腳本沒讀；沒有在瀏覽器實際看過畫面。
skipped: 1697 個沒有宣告樣式的檔，多半是 json、html、css，3 個超過大小上限；沒有另外派讀者，因為這兩份判決已經派 26 位讀者讀過這一區。
users: docs/02-architecture/users.md
scale: | Pane overview | 1 session | 1 session | 0 B over the network |；工作頁的 gate：報告最長 251 行（判決的樣本）
considerations: stops=architectural; away=n; neighbours=survey.js --neighbours 共 60 個，上面列出 20 個
branch: fk/dcd8776b（worktree，從 da80d83d1 開出）。session 35d7b50a 正在 land，它的 claims 含 scripts/await.js。
class: architectural — 這次改的是每一站主控都照著做的 gate 輸出規則，還要新增一個由三種頁面共用的 lib 渲染器。
route: unchanged（已經是七站）

reads:
docs/90-agent/judgements/2026-11-27-gate-station-only.md — 要改的地方與渲染器的補件順序
docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md — 三種總覽狀態的確切高度
.fankeel/build/pane-build-progress/compare-svg.html — 使用者看過的 SVG 對照圖
.fankeel/build/task-20261127T194302/scratch/pane-build-progress.mjs — 產對照圖的腳本
.fankeel/build/task-20261127T211413/context.md — 本 task 已記下的事實
docs/90-agent/todo/suite-13.md — 擋住 complete 的基線紅

```json gate
{
  "plain": {
    "done": "我重新核對了兩份判決點名的程式位置，在 worktree 上全部對得上；另外派一位 sonnet 讀者查了歷史。",
    "result": "要改的地方都找到了。帳本卡在 0/34 是因為「ban-check｜基線全紅」這條 TODO 的基線紅擋下 complete，不是 build 漏寫或晚寫，所以不歸本 task。",
    "decide": "你要決定是否照 architectural 七站進 Design，並且把「ban-check｜基線全紅」留給它自己的 TODO。",
    "risk": "「ban-check｜基線全紅」沒修好之前，本 task 的進度條也會停在 0；session 35d7b50a 還在 land，它也改 scripts/await.js。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : gate 只印 station 連結＋報告渲染器、Pane SVG 進度條，照 architectural 進 Design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七站。Design 會先畫新舊並排的對照圖，範圍是 gate 頁的報告排版和兩處進度條；帳本 0/34 留給「ban-check｜基線全紅」這條 TODO。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 Survey，把擋住帳本的「ban-check｜基線全紅」這條 TODO 也併進本 task。這樣會改到 9 個鄰居檔的 renameSync，範圍會明顯變大。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡。已記下的事實都在 context.md，下次可以直接從 Design 開始。"
        }
      ]
    }
  ],
  "next": "進 Design：先畫 gate 頁報告排版與兩處 SVG 進度條的新舊對照圖"
}
```
