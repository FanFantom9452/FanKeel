# Audit 報告：TODO 全表盤點 / station 重做

結論：這次 build 讓 docs/90-agent/reference/station.md 約一百三十行變假（Live、List、Home 頁與舊 PageKey），已開 TODO；其他由本 build 造成的失效引用已在 b6de4fe44 修掉。整支 review 與 verify 列出的問題全部開成 16 條 TODO。

```
node scripts/docs-check.js   （修正後重跑）
112 references that no longer resolve → 102 references that no longer resolve
  moved: docs/90-agent/reference/station.md:705  station-ui/src/lib/route.ts:6 does not hold `export type PageKey = 'home' | 'live' | 'session' | 'gate' | 'sessions' | 'list'`
  moved: docs/90-agent/reference/station.md:710  station-ui/src/components/Shell.tsx:28 does not hold `{ key: 'sessions', label: 'Sessions', icon: List, subs:`
  … station.md 其餘 moved/gone（List.tsx、Live.tsx、Sessions.tsx、spend.ts、station.js 行號）
  orphan: skills/fankeel-design/rules/a11y.md:19  showModal() is not declared anywhere
  bare-code: docs/03-decisions/2026-10-02-worktree-habit.md:18-22、docs/90-agent/todo/station-102.md:21、wait-2.md:21
  suite: 1 pass, 1 fail @ 6981ca0c — red at tests/sources-doc.test.js
```

```
node scripts/residue.js
49 paths nobody has decided about — not committed, not ignored:（本任務的 22 份 plan/notes、search-scope 判決、cache-3.md 等）
1 worktree is already merged into main: F:/ymlab/fankeel/.fankeel/worktrees/eba56fe9  (fk/eba56fe9)
9 spent agent branches have no worktree and nothing main lacks — `git branch -D` clears each
4 scratch roots hold entries（.fankeel/build/ 1345、task-*/scratch/ 18、ask/ 62、.fankeel/tmp/ 104）
1592 directories hold no files at any depth
```

```
knip --dependencies · deptry — 兩者都沒有安裝（which: no knip / no deptry）
```

```
node scripts/docs-audit.js --record   （last: 2026-11-01 → 2026-11-18）
9 reference documents have fallen behind the code they describe（skills/fankeel-upgrade/SKILL.md、docs/01-guide/concepts.md、tailscale-setup.md、skills/fankeel-weekly/SKILL.md、docs/01-guide/profile.md、agents/fankeel-researcher.md、docs/01-guide/what-runs.md、model-choice.md、subagents.md）
804 documents are missing from docs/README.md
149 pairs describe the same code
56 source_of_truth entries in 16 reference documents resolve to no file
1 directory has no reference document naming anything inside: bench
```

```
node scripts/survey.js --miss --session 83c1dbf8-c3f4-46d0-b461-161381ed7161
survey-miss: 10 — station-ui/src/components/Weekly.test.tsx, station-ui/src/components/Weekly.css, station-ui/src/components/Mobile.test.tsx, station-ui/src/components/Mobile.tsx, station-ui/src/components/Docs.css, station-ui/src/components/Mobile.css, station-ui/src/components/Docs.test.tsx, agents/fankeel-mockup.md, agents/fankeel-render-reviewer.md, lib/spend-verdict.js
```

memory-check：16 indexed, 16 on disk，無缺；4 條記憶引用的檔案之後有改（stale，只列不判）。input-check：MEMORY.md 2,519 B；land 注入 2,661 字元，超過 2,640 上限 21 字元。

## 發現（嚴重的在前）

- docs/90-agent/reference/station.md:705-794、:24、:154-174、:228、:264、:308-329、:987 — 仍描述已刪的 Live.tsx、List 全部清單頁、home 鍵與十二個 PageKey；實際是 route.ts:6 的八個鍵、Shell.tsx:25 的五項 NAV。
- docs/90-agent/reference/station.md:1054-1056 × docs/02-architecture/layout.md:108 — station.md 說週報 html 會注入 weekly-nav 與回覆編輯器；scripts/station.js:797 說兩者都不在回應裡，code 支持 layout.md。
- docs/90-agent/reference/profile-keys.md:58-59 — pane-lang.ts:266/264 與 pane.ts:628 的行號不是 ui.lang/pane.lang 的讀取點（station.md 的第 3 行說法才對）。
- skills/fankeel-design/rules/a11y.md:19 — 規則提到 showModal()，station-ui/src 沒有任何地方用。
- input-check：land 階段注入 2,661 字元，超過上限 2,640。
- 已修（b6de4fe44）：NOTICE.md 七個已刪的 assets/station 檔名；subagents.md:58、:78、:88 的 guard.js 行號與 :791 的 live-subagents；fankeel-survey SKILL.md:327 的 task.js 行號；development.md:432 的 suite.js 行號。

## 程式碼刪減（3 個 reviewer，只列不套用）

- delete: lib/weekly-reply.js:59 injectEditor 無呼叫者 — net -86
- delete: lib/weekly-store.js:90 navBar、injectNav、NAV_CSS 無呼叫者 — net -24
- delete: lib/situation.js:31 situationQuestions 只有測試在用 — net -8
- delete: lib/handoff.js:500 ruleProblem 沒匯出、沒呼叫 — net -4
- delete: Weekly.css:23、Settings.css:4 等 css-dead 類別 — 與 TODO css-1 重疊
- shrink: lib/todo.js:324 等四份本地日期格式化 — net -12
- shrink: lib/uidetect.js:30 等三份「讀檔、ENOENT 回空字串」 — net -10
- shrink: lib/agentfile.js:34 readJson 包裝 — net -9
- stdlib: lib/migrate-pack.js:29 手寫遞迴 walk — net -9
- shrink: lib/board-look.js:92 等多份 HTML 跳脫 — net -6
- stdlib: scripts/flows.js:16 手寫 argv — net -4
- stdlib: lib/detail.js:524、lib/browsers.js:101 手拼日期 — 各 net -3

adversary: 推翻兩項：docs/01-guide/what-runs.md 的漂移不成立，因為 hooks/pane.ts 這次只加了 remote chip 和只播一次的 donut，頁面沒有句子變假；subagents.md 對 guard.js 只有行號位移，句子本身沒錯。另外推翻了 station.md:1066 的 vendor/pele.js（檔案還在）、station.md:783 和 :1054 的 weekly-nav 連結（lib/weekly-store.js:97 仍有）。
pairs disagree: station.md:1054-1056 × layout.md:108（code 支持 layout.md）；profile-keys.md:58-59 × station.md:3（code 支持 station.md）
prompt lens: none
routed: open — station 文件｜引用行號過期（含上面 station.md 兩條）
clean: registry.md 對 hooks/leave.js、lib/agentfile.js、lib/mobile.js 的說法；development.md × fankeel-land SKILL.md 對 suite.js、version.js；registry.md × subagents.md 對 lib/dirty.js、lib/prices.js。

沒讀：docs-audit 列的其餘七頁漂移（upgrade SKILL、concepts、tailscale-setup、weekly SKILL、profile、researcher、model-choice）只依 commit 主旨判斷，都早於本 build，沒逐頁開；149 組 pair 只讀了前六組。

found:
- station-ui 重做後的死程式碼 — station-108
- 手機與桌面額度色調門檻不同 — station-104
- 時長 helper 四處各寫一份 — station-107
- 停止鈕英文 reason 原樣顯示 — station-106
- 13 個死 CSS class — css-1
- render-main.tsx import 已刪檔 — station-105
- 按鈕與搜尋框點擊區、焦點環不足 — station-ui-1
- Spend.tsx 連結缺 title — station-ui-2
- 專案頁「Blocked 今天起」夾雜 — station-ui-3
- station.md 約一百三十行引用過期 — docs-20
- 手機 /m 分頁間距 4px — station-ui-4
- Docs 搜尋列專案名被截 — station-ui-5
- Mobile 第二輪 render 等重判 — render-8
- sources.md Cited by 漏列 — test-28
- 兩條 @slow 偶發紅 — test-27
- TODO 檔頭含路徑使 source.test 紅 — test-29

```json gate
{
  "plain": {
    "done": "我跑了六個掃描，派 32 個子代理讀六組文件、三個刪減視角並開 16 條 TODO。四頁失效引用已修好並提交。",
    "result": "本 build 讓 station.md 約一百三十行變假，已開 TODO；其他失效引用從 112 降到 102，剩下的大多早於本 build；刪減建議 12 條只列不套用。",
    "decide": "要不要進 land，還是先留在 audit 套用那 12 條程式碼刪減。",
    "risk": "station.md 還沒改，仍描述舊頁面；docs-audit 的七頁漂移沒逐頁讀；land 注入超過上限 21 字元；knip 與 deptry 沒裝所以沒跑。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : TODO 全表盤點，audit 找到的已修或開 TODO，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "接受這些發現：四頁引用已修好並提交，station.md 舊頁面描述與 16 項問題開成 TODO；12 條刪減不套用，記為這次不做。"},
        {"label": "Stay in Audit", "description": "先套用 12 條刪減（injectEditor、navBar、situationQuestions 等，合計約 -180 行），再進 land；會多跑一次 suite。"},
        {"label": "暫停", "description": "停在這裡；next 設為「audit 完成，等你決定進 land 或套用刪減」。"}
      ]
    }
  ],
  "next": "audit 完成；等你決定進 land 或先套用刪減"
}
```
