- lib/suite.js +— `redOwners` 把失敗測試的 path:line 對到活的、非 stale、非自己的鄰座 claims；支援 Windows 絕對路徑，丟掉 `node:` 內部路徑
- scripts/suite.js — 紅時在結果行之前印 `suite: red at … — owned by …` 每個主人一行，最後一行不變
- lib/live.js、hooks/inject.js、scripts/task.js — `liveHostId()` 與 registry 的 `host` 欄位（start、adopt、inject）
- skills/fankeel-land、fankeel-verify — 紅燈 gate 加第四個選項 `通知鄰座`，絕不改對方檔案
- docs/90-agent/reference/registry.md、subagents.md — `host` 欄位說明與一處行號引用
- tests/suite-owner.test.js、tests/task-host.test.js (new) — owner 行、stale/自己/非活不計、Windows 路徑、`task.js start` 寫入 host
- 版本 0.169.0（18 處）

Ruling: 為了容納新段落，把 tests/skill-size.test.js 的 land 上限從 24800 提到 25500、verify 從 18500 提到 18700。這是設計外的決定，檔案本身寫明「超過上限是改這裡的決定」。

done: 7 of 7 — 檔案表七列全部完成；審查者三項發現（Windows 路徑、`node:` 繞過、gate 文字）已修；快速 suite 6494 pass、0 fail
docs-check: 我改的頁面沒有發現；只看了輸出尾段，其餘為既有的、不在本次變更內的頁面
未驗證：hook 子行程是否繼承 `CLAUDE_CODE_HOST_SESSION_ID`；非 Windows 平台上的 Windows 路徑測試；沒有對 SendMessage 實際流程做端到端驗證。

reads:
skills/fankeel-land/SKILL.md — 看第 90 行附近的 `通知鄰座` 段落是否清楚
lib/suite.js — `redOwners` 的路徑抽取與鄰座比對
tests/suite-owner.test.js — owner 行的行為由這些測試定義

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : suite 紅時對回鄰座 session，gate 加「通知鄰座」","options":[{"label":"Go to Verify (Recommended)","description":"進入 verify：suite 紅時會印 owner 行，land 與 verify 的紅燈 gate 有第四個選項「通知鄰座」；快速 suite 綠（6494 pass），版本 0.169.0。"},{"label":"Stay in Build","description":"若想先處理 skill 大小上限的提高（land 25500、verify 18700）或補 hook 繼承環境變數的驗證，留在這裡。"},{"label":"暫停","description":"先停；next 設為「進 verify：驗證 owner 行與通知鄰座」。"}],"multiSelect":false}],"next":"進 verify：驗證 owner 行與通知鄰座"}
```
