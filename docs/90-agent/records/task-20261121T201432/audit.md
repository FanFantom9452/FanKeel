# Audit — 手機版 /m 重新設計

```
node scripts/docs-check.js --root <worktree>
fankeel docs-check — 3248 markdown files, tree: audience
163 cited with no quote — the line number is not checked:
85 references that no longer resolve:
suite: 2 pass, 0 fail @ 003cdb15 (docs: not recorded)
```
None of the 85 sits in or cites a file this branch changed (each changed path grepped against the output). The first run used `--root .`, and that read the main checkout, which has 155. That run is discarded.

```
node scripts/residue.js --root <worktree>
fankeel residue — on claude/mobile-station-redesign-8329ec
2 worktrees are already merged into claude/mobile-station-redesign-8329ec
1 worktree is in use by a live task, merged or not
1 spent agent branch has no worktree and nothing claude/mobile-station-redesign-8329ec lacks
5 ignored paths carry weight · 2 scratch roots hold entries
```
None of this was made by this task. These are `.fankeel/worktrees/69d3790a` and `eba56fe9` and the branch `worktree-agent-a1bafb8b150cca9ec`. Clearing them is a deletion, so it waits on the 收工清單.

```
knip --dependencies · deptry
knip not installed; deptry not installed
```

```
node scripts/docs-audit.js --root <worktree> --record
15 reference documents have fallen behind the code they describe
8 plans look landed
911 documents are missing from docs/README.md
149 pairs describe the same code
58 source_of_truth entries in 16 reference documents resolve to no file
1 directory has no reference document naming anything inside: bench
```

```
survey-miss: 6 — lib/peers.js, station-ui/src/components/MobileFiles.test.tsx, station-ui/src/components/MobileFiles.tsx, station-ui/src/components/MobileSession.test.tsx, station-ui/src/components/Mobile.test.tsx, station-ui/src/components/Mobile.css
of which read at design: 1 — lib/peers.js
```
The plan index assigns all six to a group (adversary).

memory-check: 18 indexed, 18 on disk, nothing failed; 4 entries cite a file changed since. input-check: MEMORY.md 2,845 B; nothing to trim.

## Findings, fixed here (f5e3f9357)

- docs/02-architecture/users.md:16 — /m had "two tabs, 現在 and 完成"; it now has four tabs, 等你 · Sessions · TODO · 回顧 (Mobile.tsx:109).
- docs/02-architecture/users.md:49 — the guest's phone path went through "現在 → gate card → pinned gate". Now a one-question gate is answered on its 等你 row (with 復原), and any other gate through the session page's gate bar and sheet.
- docs/02-architecture/users.md:60-63 — the /m screen list was 現在/完成/session/檔案; it is now 等你/Sessions/TODO/回顧/session/☰ menu.
- docs/90-agent/reference/profile-keys.md:36 — `station.accounts` moved from lib/mobile.js:227 to :236.

## Not fixed

- docs/03-decisions/2026-11-20-station-four-pages.md:18 — it still says the /m tabs are 現在 and 完成. It is a dated decision record, so it is history and stays unchanged.
- docs/01-guide/tailscale-setup.md:75-81 × docs/01-guide/station.md:81 — on turning on phone answering (gate.station), tailscale-setup gives only the CLI route, while station.md also gives ☰ › 設定 › 從手機答. The code supports station.md (lib/remote.js:38, Mobile.tsx:417). tailscale-setup.md is incomplete rather than false.

adversary: four sentences in users.md and profile-keys.md, all fixed above.
pairs disagree: tailscale-setup.md × station.md (gate.station has a menu route as well); the code supports station.md.
prompt lens: none
routed: the drift, dead references, landed plans and residue predate this branch — the TODO 全表盤點 session's sweep
clean: docs/01-guide/station.md, docs/90-agent/reference/station.md (every path:line checked by script; the only misses predate this diff), registry.md, profile.md, concepts.md, what-runs.md, pipeline.md, layout.md, skills/fankeel-phone/SKILL.md

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : 手機版 /m 重新設計，文件已對齊，要進 Land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"進 Land：這次改動說錯的 4 句文件已修（f5e3f9357），其餘是早就有的積壓；Land 會請你在手機上看過 /m 再合併。"},{"label":"Stay in Audit","description":"留在 Audit 補 tailscale-setup.md 的手機開啟答題的路徑；多一次小改。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"plain":["做了什麼：我跑了 docs-check、residue、docs-audit、memory-check、input-check 和 survey-miss，並派一位審查者讀描述 /m 的文件。","結果：這次改動讓 4 句文件說錯，已修好並 commit（f5e3f9357）；其餘失效引用與落後頁面都是這分支之前就有的。","要你決定：要不要進 Land。","還沒驗過或有風險：tailscale-setup.md 只寫了 CLI 開啟答題；knip 與 deptry 沒裝所以沒跑；手機實機還沒看。"]}
```
