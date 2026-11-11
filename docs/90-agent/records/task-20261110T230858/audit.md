```
$ node scripts/docs-check.js
28 references that no longer resolve (research-*.md 連結、guard.js/station.js/docs.js 行號漂移) — 沒有一條指向本任務改動的檔案
$ node scripts/residue.js
spent agent branches worktree-agent-* 91 條；.fankeel/build/ 5.4M；空目錄 .fankeel/build/2026-10-09-build-verify-ab
$ knip --dependencies · deptry
knip 未安裝（npx 拒絕下載）；deptry 未安裝
$ node scripts/docs-audit.js
2 份落後（skills/fankeel-upgrade/SKILL.md、CONTRIBUTING.md），351 份沒列進 docs/README.md — 都是舊的，與本任務無關
```

- skills/fankeel-land/SKILL.md:420 — Processes 段沒寫 `(shared station)`、`(could not close)`、`could not list processes:` 與 worktree 已消失的路徑 — 已修（3c1d7317）
- skills/fankeel-land/SKILL.md:406 — 「clean 移除 worktree 並 branch -d」漏了先關程序 — 已修，指向 Processes 段
- lib/reap.js:2 — 檔頭只講瀏覽器，沒講 `processes(list)` 與 `carrying` — 已修
- lib/reap.js:16 — 註解寫 `BIN`、沒提 `list`/`fail` — 已修
- tests/fixtures/focus-station.js:6 — 用法行沒列 `--idle` — 已修
- tests/skill-size.test.js:21 — land skill 上限 27300→27500，因為 Processes 段變長（27433 bytes）

adversary: `fankeel:fankeel-reviewer`（sonnet，一次，唯讀）→ 上列 4 條加 focus-station 用法行，全部在本站修掉；scripts/reap.js 的 "browser(s)" 仍成立（預設清單沒變）
prompt lens: none
routed: 決策紀錄 — 本任務還沒有 docs/03-decisions 頁，交給 land 收文件時寫；判決檔 judgements/2026-11-10-land-close-agent-residue.md 在 main 仍未追蹤，land 一併提交
clean: docs/01-guide/development.md 的 land 順序、docs/03-decisions/2026-11-10-agent-shell-residue.md、docs/02-architecture/layout.md、lib/stages.js 規則文字、相關 TODO（render-6、stage-agents-14 等皆已 done、與本任務無關）

沒檢查到：修完只跑了 4 個相關測試檔（17 過 0 敗）與 skills-check，沒重跑整個快速套件，land 會在 worktree 跑；計畫檔與最終程式是否一致沒比對（計畫是工作文件，land 依 archive plan 處理）。

```json gate
{
  "plain": {
    "done": "跑了 docs-check、residue、docs-audit，派一位唯讀審查者找本次改動讓哪些文字失真，並在本站修掉。",
    "result": "審查者找到 land skill 與 reap.js 註解共 5 處過時，已修並提交成一個文件修正 commit；相關 4 個測試檔 17 過 0 敗。",
    "decide": "是否接受這些修正並進入 land。",
    "risk": "修完沒重跑整個快速套件；knip 與 deptry 沒裝所以沒跑；決策紀錄頁還沒寫，留給 land。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : land 收尾自動關閉殘留，文件已修正，進入 land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "接受 5 處修正（3c1d7317）；land 跑 suite、merge 到 main、升 0.207.0、寫決策紀錄、clean 與更新 plugin。merge 會停下來問你。"},
        {"label": "Stay in Audit", "description": "沒有未決的事；留下只會再找一輪文件。"},
        {"label": "暫停", "description": "先停在這裡；next 設為「進入 land」。"}
      ]
    }
  ],
  "next": "Audit 修完 5 處過時文字，建議進入 Land。"
}
```
