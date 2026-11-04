# audit 報告

node scripts/docs-check.js
28 條引用已失效，沒有一條是這次 diff 新造成的：
- docs/90-agent/plans/2026-11-04-skill-slim.md:830、:831、:953 — 連到搬走前的 rationale 位置；計畫在 land 時封存（archive plan true）
- docs/90-agent/plans/2026-11-04-skill-slim{,-design}.md — tests/skills-cli.test.js:115-175 超過檔尾 152；同上，隨計畫封存
- docs/03-decisions/2026-09-04-stage-division-design.md:85、2026-09-05-anchor-tiers-design.md:23 — 主 skill 舊行號；decision 寫一次就不改
- TODO design-7/8、render-3/4、render-gate 連到已刪的 research 檔；docs/README.md:412 的 tour-record.js；profile.md、subagents.md:601、improvement-brief.md:1053、model-3.md 的 moved 引用 — 這次 build 之前就壞了，main 上相同

node scripts/residue.js
- 6 條用完的 agent 分支（worktree-agent-a49b…、a4fa…、a6da…、a888…、ab66…、af5c…），內容本分支都已包含
- 空目錄 .fankeel/build/2026-10-09-build-verify-ab
- 被忽略的路徑：.fankeel/build/ 69.1K、.fankeel/map.md、.claude/

knip / deptry：沒有跑，這個 repo 沒有依賴（無 npm 套件）。

docs-audit.js（雙週深查）：這次沒有跑。

- lib/plantasks.js:542 — 引用 skills/fankeel-plan/SKILL.md:253,255，實際在 313、315；main 上本來就錯（main 為 325、327），不是這次 diff 造成
- docs/90-agent/reference/registry.md:641 — invariant 4 仍在 skills/fankeel/SKILL.md:99；引用成立

adversary: none。一個 sonnet reviewer 讀過 main...HEAD 的 diff。搬走的 rationale 連結、拿掉的標題、交叉引用、PLUGIN_PATH 單一來源和 context.js add，都沒有變成不成立的句子。
clean: docs/02-architecture/pipeline.md、docs/01-guide/development.md、docs/README.md:68-70、skills/fankeel-{plan,build,audit}/SKILL.md 的指向、subagents.md:195、improvement-brief.md:992
未查：documents.md、registry.md、subagents.md 沒有和它們吸收進來的 skill 原文逐行比對；sources.md 那兩列 eval 報告的 Cited by 也沒查。

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : skill 文字瘦身：主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源","options":[{"label":"Go to Land (Recommended)","description":"反向查核沒有推翻任何一條，docs-check 剩下的都是之前就壞的，或是隨計畫封存的引用。進 land 先合併 main，再升 minor 版本並更新 plugin。"},{"label":"Stay in Audit","description":"留下來清 residue：刪掉 6 條用完的 agent 分支和那個空目錄。刪除會跳權限提示，需要你點頭。"},{"label":"暫停","description":"停在這裡，next 設為「從 land 繼續：合併 main、升 minor、更新 plugin」。"}],"multiSelect":false}]}
```
