---
status: design-intent
last_verified: 2026-11-15
---

# 卡頓取證：看門狗快照與 /fankeel-stall — plan 索引

**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

這份設計拆成五組，因為全部寫在一份會超過 fankeel-plan 的上限（一份最多 3 個任務、語言 fence 最多 800 行）。快照、排程、報告三組只靠下面 `## 共用介面` 的格式互相溝通，彼此不讀對方的程式碼，所以可以同時做；land 那組只動 `scripts/land.js`、它的測試和那份 land 決策頁，也可以同時做。指令列、skill 和說明頁那組要等前四組都完成才開始，因為它把前三組接起來，並描述 land 的新行為。

三個由 plan 補上的細節，設計沒寫死：

- 排程執行時的工作目錄不固定，所以 `watch install` 把執行安裝時的目錄寫進排程指令（`snap --repo <dir>`），`gitMs` 就在那個 repo 量。沒給 `--repo` 時 `snap` 用 `process.cwd()`。
- 報告在範圍內沒有快照時，報告函式只回 `{ empty: true }`，由指令列（E 組）印 `watch status`；只有 status 第一行是 `watch: not installed` 時才再印安裝指令，所以「裝了但 `stale`」不會被誤叫去重裝，報告組也不必依賴排程組。
- 報告的基線是最近 24 小時 `cpu` 最低的那一筆（設計寫「中位數最低」，plan 定成最低值，同分取較早的）。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/stall.js` | A | E | 只匯出 `snap`，見下面 `snap(opts)` 一列 |
| `lib/stall-watch.js` | B | E | 只匯出 `watch` 與 `installHint`，見下面兩列 |
| `lib/stall-report.js` | C | E | 只匯出 `report`，見下面 `report(opts)` 一列 |
| `scripts/land.js` | D | E | `procLines` 的新行為，見下面「land 的新行」一列；匯出照舊只有 `main` |
| 快照檔位置 | A | B, C | `localDir('stall')/<YYYY-MM-DD>.jsonl`（`lib/localdir.js` 的 `localDir`），日期取 `new Date(at).toISOString().slice(0, 10)`（UTC），一行一筆 JSON，`\n` 結尾；檔名比對 `/^(\d{4}-\d{2}-\d{2})\.jsonl$/` |
| 快照紀錄 | A | B, C | `{ at: <ms epoch>, platform: 'win32'\|'darwin'\|'linux', repo: <string>, uptimeS: <number>\|null, cpu: <0-100，一位小數>\|null, mem: { free: <bytes>, total: <bytes>, pct: <已用 %，一位小數> }\|null, top: [{ pid, ppid, name, cpu: <2 秒內占全機的 %，一位小數>, mem: <bytes>, started: <ms epoch>\|null, cmd: <截到 200 字> }], fankeel: { procs: { station, 'tune serve', fixture, await, suite, other }（每類 `{ count: <n>, oldest: <ms epoch>\|null }`）, agentWorktrees: <n>, tempWorktrees: <n>\|null }\|null, gitMs: <number>\|null, gitTimeout: <boolean>, netMs: <number>\|null, remote: { chromoting: { running: <bool>, connection: 'relay'\|'direct'\|'stun'\|null, port3478: <bool>\|null }, rustdesk: <bool>, rdp: <bool> }\|null, alert: <boolean>, errors: [<'<欄位>: <原因>'>] }`；`top` 平時 10 筆、`alert` 時 25 筆，依 `cpu` 由大到小；`uptimeS` 與 `tempWorktrees` 在取樣失敗時是 `null`，讀的一方要能處理 |
| `snap(opts)` | A | E | `require('./lib/stall.js').snap({ dir, repo, now?, probe? }) → Promise<{ rec: <快照紀錄>, file: <寫入的 jsonl 絕對路徑> }>`；`probe` 是測試用的假取樣器，省略時用真的，值是 `undefined` 的成員不覆蓋預設 |
| `watch(action, opts)` | B | E | `require('./lib/stall-watch.js').watch('install'\|'uninstall'\|'status', { dryRun?: <bool>, platform?: <string>, repo?: <string>, dir?: <快照目錄> }) → { code: <0\|1\|2>, text: <多行字串> }`；`platform` 依序取 `opts.platform`、`process.env.FANKEEL_STALL_PLATFORM`、`process.platform`；`status` 已安裝且 30 分鐘內有快照時 code 0，否則 1 |
| `watch` 的輸出行 | B | E | dry-run 每條指令一行 `run: <指令>`、每個檔案一行 `write: <路徑>` 後接它的完整內容（crontab 是例外：`write: crontab -` 不是檔案路徑，下一行起是要交給 `crontab -` 的全文），最後一行 `(dry run — nothing changed)`；`status` 第一行 `watch: installed (<schtasks\|launchd\|systemd\|crontab>)` 或 `watch: not installed`，第二行 `last snapshot: <ISO>` 或 `last snapshot: none`，超過 30 分鐘沒有新快照時第三行 `stale: no snapshot for <n>m`；install／uninstall 成功時最後一行 `watch: installed (<名字>)` 或 `watch: uninstalled (<名字>)`；另有 `remove: <path>`、`failed: <原因>`、`error: <原因>`、`usage: <用法>` 四種行。E 組原樣印出全部 `text`，不解析 |
| `installHint(platform)` | B | E | `require('./lib/stall-watch.js').installHint(<platform>) → 'node <plugin>/scripts/stall.js watch install'`，`<plugin>` 是外掛根目錄的絕對路徑，含空白時加引號 |
| `report(opts)` | C | E | `require('./lib/stall-report.js').report({ dir, sinceMs, now? }) → { empty: true } \| { file: <dir>/report-<YYYYMMDDTHHMMSSZ>.md, text: <報告全文> }`；範圍內沒有任何快照就是 `{ empty: true }`；有紀錄時 `report` 自己寫好這個檔，呼叫的一方不再寫 |
| `stall.js` 指令列 | E | 使用者、skill、說明頁 | `node scripts/stall.js snap [--repo <dir>]` 印一行 `snap <ISO> cpu <n>% <alert\|ok> — <file>`；`node scripts/stall.js report [--since 2h]` 印報告路徑一行；`{ empty: true }` 時印 `no snapshots in the last <since>`、再印 `watch('status')` 的 `text`，status 第一行是 `watch: not installed` 時再加一行 `install: <installHint>`；`node scripts/stall.js watch install\|uninstall\|status [--dry-run]` 印 `watch()` 的 `text`、以它的 `code` 結束 |
| land 的新行 | D | E（skill 段落） | `land.js clean` 關掉指令列帶本任務 build 目錄（`lib/handoff.js` 的 `dirFor(root, data)`）又符合 `/tune\.js"?\s+serve\b/` 的 node 程序，印 `closed <pid> <cmd>`；只帶外掛根目錄的 node 程序印 `left <pid> <age> <cmd>`，station 加 ` (shared station)` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 快照 | [2026-11-15-stall-watch-a-snap.md](2026-11-15-stall-watch-a-snap.md) | §1, §3（前兩點）, §4 | `lib/stall.js`, `tests/stall-snap.test.js` | 690 | `lib/stall.js`、快照檔位置、快照紀錄、`snap(opts)` | none |
| B 看門狗排程 | [2026-11-15-stall-watch-b-watch.md](2026-11-15-stall-watch-b-watch.md) | §2 | `lib/stall-watch.js`, `tests/stall-watch.test.js` | 740 | `lib/stall-watch.js`、`watch(action, opts)`、`watch` 的輸出行、`installHint(platform)` | none |
| C 報告 | [2026-11-15-stall-watch-c-report.md](2026-11-15-stall-watch-c-report.md) | §5 | `lib/stall-report.js`, `tests/stall-report.test.js` | 400 | `lib/stall-report.js`、`report(opts)` | none |
| D land 收尾 | [2026-11-15-stall-watch-d-land.md](2026-11-15-stall-watch-d-land.md) | §3（第三點） | `scripts/land.js`, `tests/land-clean-procs.test.js`, `docs/03-decisions/2026-11-11-land-close-residue.md` | 120 | `scripts/land.js`、land 的新行 | none |
| E 指令列、skill 與說明頁 | [2026-11-15-stall-watch-e-cli.md](2026-11-15-stall-watch-e-cli.md) | §6, §7, 完成條件最後一點 | `scripts/stall.js`, `tests/stall-cli.test.js`, `skills/fankeel-stall/SKILL.md`, `tests/stall-skill.test.js`, `tests/inventory.test.js`, `tests/skill-size.test.js`, `skills/fankeel-land/SKILL.md`, `docs/01-guide/stall.md`, `docs/README.md` | 500 | `stall.js` 指令列 | A, B, C, D |

build order: A, B, C, D 同時做；E 等四組都完成再做。
