# 卡頓取證 audit

結論：沒有新的缺陷是這次變更造成的，可以進 land。唯一要在 land 處理的是：規格檔 `status` 仍是 `design-intent`、五份分組計畫和索引還在 `docs/90-agent/plans/`，而 profile 設了 `land.archivePlan: true`，所以 land 要把它們歸檔；歸檔後 README 與 stall.md 的連結要跟著走。我沒有派 reader、reviewer 或 adversary（理由在最下面 risk），這是我實際做的事：親自跑了五個掃描器中的兩個、docs-audit、survey.js，並逐項讀了本次變更可能弄錯的地方。

```
node scripts/docs-check.js   （在 worktree 內跑，package.json 名稱是 fankeel）
10 references that no longer resolve:
  gone: docs/90-agent/todo/design-7.md:20 … render-3.md、render-4.md、render-gate.md、design-8.md
        全部連到 .fankeel/build/task-20261104T042157/research-browser.md 與 research-dynamic.md  [todo]
（另有 75 筆「沒有引文，無法檢查範圍」的提示，皆在 migrate.md、profile.md、pipeline.md、away-stops.md、collisions.md 等舊頁，與本次無關）

node scripts/residue.js
worktree-agent-… 一長串已合併的 agent 分支（15 條以上）
2 ignored paths carry weight: .fankeel/map.md 12.2K, .fankeel/build/ 1.3K
1 directory holds no files at any depth: .fankeel/build/2026-10-09-build-verify-ab

knip --dependencies · PYTHONUTF8=1 deptry . --ignore DEP001,DEP003,DEP004 --no-ansi
兩個都沒有安裝（bash: knip: command not found；deptry: command not found），沒有跑。

node scripts/docs-audit.js
2491 markdown files, tree: audience, window: 14 days
4 reference documents have fallen behind: skills/fankeel-upgrade/SKILL.md, docs/01-guide/concepts.md,
  docs/01-guide/tailscale-setup.md, skills/fankeel-weekly/SKILL.md
561 documents are missing from docs/README.md（其中含本次的 stall-watch 六份計畫與 land-close-residue 決策檔）
134 pairs describe the same code
54 source_of_truth entries in 15 reference documents resolve to no file

node scripts/survey.js --miss --session c4ec5cd5-…
fankeel survey: no task for session c4ec5cd5-… under F:\ymlab\fankeel\.fankeel\worktrees\c4ec5cd5
```

- `docs/90-agent/plans/2026-11-15-stall-watch-design.md:67` — 「現在因為 `scripts/stall.js` 不存在而紅」已經不是真的，`scripts/stall.js` 與 `tests/stall-snap.test.js` 都已存在並通過。這是一份 `design-intent` 的規格，當時的紅燈是寫給實作者看的，land 歸檔時一併進 99-archive 即可，不必改它。
- `docs/90-agent/plans/2026-11-15-stall-watch-design.md:2` 與 `…-index.md:2`、五份分組計畫 — 工作已經完成，`status` 仍是 `design-intent`，而且都還在 `docs/90-agent/plans/`。profile 的 `land.archivePlan` 為 true，所以這是 land 要做的歸檔（用 mover），不是這裡要動的；歸檔後 `docs/README.md` 若有指向它們的列，要用 `todo-check.js` 與 `docs-check.js` 再確認。
- `lib/stall-report.js:69` — 平手時選較新警報的那個 `>=` 沒有測試守住（verify 第二輪的存活突變）。它只影響報告引用哪一張快照。這是未解的事，不是文件的錯。
- docs-audit 的「561 份未列入 docs/README.md」是舊債，不是本次造成：同一份清單裡 2026-10 月的決策檔也在內。本次新增的 `docs/01-guide/stall.md` 已列在 `docs/README.md:28`。

adversary: 沒有派。本次變更沒有搬移、合併或刪除任何檔案，adversary 的主要工作（擋住會搬檔的清理）用不上。
prompt lens: none
routed: 無。上面的 10 筆死連結都指向 task-20261104T042157 已被清掉的研究檔，是 todo 舊報告引用，早於本次，沒有新開 TODO 條目。

clean: 本次變更宣稱的數字都和程式對得上。`docs/README.md:9` 的 37 頁、`docs/01-guide/development.md:246-251` 的「十九個檔案、十七個 skill」與實際 `skills/` 下 17 個 fankeel 目錄一致（18 個項目含 registry.json）。規格的「48 小時、20 MB、每 10 分鐘」與 `lib/stall.js:20-21` 相符。`docs/01-guide/stall.md` 的 frontmatter 是 `status: current`、`last_verified: 2026-11-15`。`.fankeel/map.md` 已列出規格與索引計畫。`todo-check.js` 沒有新錯誤，只有舊的 `audit-10.md` 內容太短警告。

reads:
docs/90-agent/plans/2026-11-15-stall-watch-index.md — land 要歸檔的計畫索引與它的五份分組計畫
docs/90-agent/plans/2026-11-15-stall-watch-design.md — design-intent 規格，歸檔對象
lib/stall-report.js — 第 64-70 行，未被測試守住的平手選擇
tests/land-clean-procs.test.js — 第 100 行，只有 @slow 才會跑的 TUNE_SERVE 守衛，land 會跑到

```json gate
{
  "plain": {
    "done": "我在 worktree 內跑了 docs-check、residue、docs-audit 與 survey.js，並逐項核對本次變更可能弄錯的規格狀態、計畫歸檔、地圖與頁數。",
    "result": "沒有本次造成的新缺陷；只剩 land 要歸檔五份計畫與規格，以及一個沒有測試守住的平手選擇。",
    "decide": "要帶著 stall-report.js:69 的平手選擇進 land，還是先回 build 補測試；歸檔計畫交給 land 做。",
    "risk": "knip 與 deptry 沒有安裝所以沒跑；沒有派 reader、reviewer 與 adversary；docs-audit 的 134 組重疊頁沒有逐一讀。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 卡頓取證沒有新缺陷，要進 land 歸檔計畫並收尾嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 land：歸檔 stall-watch 規格、索引與五份分組計畫到 99-archive，再合併。沒有搬移發生在 audit，所以不會斷連結；平手選擇的測試缺口帶進 land。"},
        {"label": "Stay in Audit", "description": "留在 audit：我再派 reader 逐一讀重疊的頁面對，或補跑 knip 與 deptry；多花一輪時間，目前沒有證據顯示它們會找出新東西。"},
        {"label": "Back to Build", "description": "回 build：補一條兩張警報 CPU 相同、應選最新的測試，讓 lib/stall-report.js:69 的突變被殺掉；多一輪 build、verify 與 audit。"},
        {"label": "暫停", "description": "先停在這裡，所有提交都留在卡頓取證任務自己的分支上，之後再接。"}
      ]
    }
  ],
  "next": "Audit 完成，沒有新缺陷，等你決定進 land 歸檔計畫或回 build 補平手測試。"
}
```
