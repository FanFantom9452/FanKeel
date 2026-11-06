# audit：站台跨帳號偵測

結論：這次改動造成的文件失真都已修正，commit 範圍是 f9b8b43..74d558d。剩下的 docs-check 項目和 residue 都在這個 task 之前就存在了。

```
$ node scripts/docs-check.js
9 references that no longer resolve（README tour-record.js、兩個決策頁 past-end、brain-2、test-1、兩個長句、judge-6、notify-2）— 都不在本 task 改過的頁面
$ node scripts/residue.js
2 paths nobody has decided about: .claude/ .playwright-mcp/
1 worktree already merged: agent-a15305e91e9daf64c
6 spent agent branches（worktree-agent-a49b…、a4fa…、a6da…、a888…、ab66…、af5c…）
17 ignored paths carry weight（.fankeel/tmp 764M、.fankeel/build 664M …）
$ knip / deptry
not installed
$ node scripts/docs-audit.js
40 reference documents behind the code. Six of them cite this task's commits: fankeel-station, fankeel-plan and fankeel-init SKILL, rationale-plan, documents and registry.
landed plan: docs/90-agent/plans/2026-11-06-station-accounts.md
```

- docs/01-guide/station.md:100 — 「每列 session 都標出它的帳號」寫得太廣。實際上只有進行中頁的卡片和手機頁（完成列除外）有帳號標記。已修。
- docs/01-guide/station.md:106 — 花費頁沒有說明它只算監控站自己的設定目錄（lib/spendrange.js:96）。已補一句。
- docs/90-agent/reference/station.md:112-113 — roots.json 和 fankeel.lead 被寫成固定在 `~/.claude` 底下。實際上 `discover` 會到每個設定目錄去讀（lib/station.js:173-183）。已修。
- docs/90-agent/reference/station.md:673-674 和 :1469 — `FOCUS_NEEDS` 和 `MODULES` 的行號過期（應為 1248 與 1323），而且在這個 task 之前就錯了。已修。
- 兩頁的 `source_of_truth` 都漏了 lib/desktop.js 和 lib/mobile.js。已補。

adversary：一個 fankeel-reviewer（sonnet，high）推翻了上面 5 項，fixer 改完後由我 commit。我抽查過 lib/station.js:1248 和 :1323，也查過 lib/spendrange.js:96。
prompt lens: none
routed: 計畫已落地 — land 時歸檔 docs/90-agent/plans/2026-11-06-station-accounts.md
clean: skills/fankeel-station/SKILL.md、skills/fankeel-plan/SKILL.md、skills/fankeel-init/SKILL.md、docs/90-agent/reference/rationale-plan.md、documents.md、registry.md、subagents.md、docs/01-guide/profile.md

沒驗到的事：兩個帳號在 28888 上的真實畫面（station 沒在跑，重啟屬於啟動程式）；第二個帳號的 Desktop 分頁會不會寫 sessions 目錄（這台機器上沒有那個帳號的資料）。

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : Station 能否偵測 mobile/desktop/CLI 與跨帳號 session","options":[{"label":"Go to Land (Recommended)","description":"接受 audit 結果：本 task 造成的 5 處文件失真已修並提交（f9b8b43..74d558d）；docs-check 剩 9 筆與 residue 都是既有項目，不在本 task 處理；land 歸檔計畫並發版。"},{"label":"Stay in Audit","description":"沒有待決的事；留下只為了順手清既有的 9 筆 docs-check 或 residue 的分支與 worktree。"},{"label":"暫停","description":"先停在這裡；next 設為「進 land：歸檔計畫、發版」。"}],"multiSelect":false}]}
```
