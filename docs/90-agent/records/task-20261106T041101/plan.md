docs/90-agent/plans/2026-11-06-station-accounts.md — 7 tasks

1. Desktop index and the signed-in account — lib/desktop.js（新）, lib/live.js
2. profile keys for accounts and config dirs — lib/profile.js, docs/01-guide/profile.md
3. the station reads every config dir and every account — lib/station.js（proof-of-done 測試 tests/station-accounts.test.js）
4. the phone's data carries the account — lib/mobile.js, lib/rcseen.js, scripts/station.js
5. 進行中's account badge and filter — assets/station/live-page.js, live-page.css
6. the phone's account badge and filter — assets/station/mobile.js, mobile.css
7. documents — docs/90-agent/reference/station.md, docs/01-guide/station.md, docs/90-agent/reference/subagents.md

constraints: 17 lines, from map.md
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed — Task 2–4 移動的 lib/profile.js 等行號，引用它們的 subagents.md 加進 Task 7、profile.md 的改點併入 Task 2（為過 FILE_CAP 與 READ_CAP）
groups: 1+2 一起、3、4+5 一起、6、7；每個 implementer opus（架構級 floor）
mockup 審查 11 項缺失分在 Task 5、6；手機框 412px 橫捲屬 mockup 外框，Coverage 表已劃掉

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 站台多帳號掃描與徽章","options":[{"label":"Go to Build (Recommended)","description":"核准這份 7 個任務的 plan：五組依序派 opus implementer，Task 3 的三帳號測試是完成的證據。"},{"label":"Stay in Plan","description":"沒有待決的事；reviewer 的一個缺口已補，lint clean。"},{"label":"暫停","description":"next 設為：plan 待核准，docs/90-agent/plans/2026-11-06-station-accounts.md。"}],"multiSelect":false}]}
```
