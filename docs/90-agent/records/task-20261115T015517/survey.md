# Survey：卡頓取證（看門狗＋/fankeel-stall）與 fankeel 自己留下的伺服器

> fankeel map — 2482 markdown files, 5 planned, not built, 588 retired, 708 undeclared

> fankeel survey — 4193 files, matching: residue, land, station, watchdog, schtasks, snapshot, stall, senduserfile, disable-model-invocation
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension

結論：看門狗與 `/fankeel-stall` 都要從零開始做，因為 repo 裡沒有排程工作、看門狗或 `SendUserFile` 的程式；可以沿用的是程序列表函式、一個「每 60 秒取樣瀏覽器」的先例，以及上次 spike 的快照腳本。land 目前只關「指令列帶本任務 worktree 或 scratch 路徑」的 node 程序，所以 station 與大多數 `tune.js serve` 都不會被關，這是 2026-11-11 刻意的決定。

- lib/reap.js:19-33 — `processes(names)` 用 PowerShell `Get-CimInstance Win32_Process` 列程序（逾時 30 秒），`carrying(procs, paths)` 依指令列路徑比對。快照與 land 都能共用。
- scripts/station.js:1515-1525 — 先例：station serve 每 60 秒跑 `browsers.js record`，紀錄保留 14 天（lib/browsers.js:25 `KEEP_DAYS`）。缺點是 station 沒在跑就不取樣，所以看門狗不能掛在 station 上。
- scripts/land.js:35-50 — `procLines` 只列 `node.exe`：帶本任務路徑的關掉，其他帶 repo 路徑的只印 `left`，station 標 `(shared station)`。漏掉的有三類：從 `<plugin>` 路徑啟動的 station 與 `tune.js serve`（指令列不含 repo 路徑，連 `left` 都不印）、`tune.js serve` 服務 scratch 以外的目錄、非 node 的背景 shell（bash、powershell、python）。
- docs/03-decisions/2026-11-11-land-close-residue.md:20-24 — 「land 時全殺」被否決，因為 11-10 機器上 5 個帶 fankeel 路徑的 node 沒有一個屬於該任務，全殺會殺到別的 session 正在用的 station。
- scripts/tune.js:184-191 — `tune.js serve` 閒置 2 小時自己結束；scripts/station.js:13 — station 預設永不閒置結束（0af9a482b 決定，理由沒記下）。
- skills/fankeel-phone/SKILL.md:4 — 只給人打的 skill 都帶 `disable-model-invocation: true`（另有 fankeel-station、fankeel-upgrade）；`skills/registry.json` 由 `scripts/stage-registry.js` 產生，`scripts/skills-check.js` 檢查。Remote Control 下打 skill 的行為 repo 沒記載。
- .fankeel/build/task-20261115T004953/scratch/snapshot.ps1:1-4 — 上次的唯讀快照腳本（107 行，約 25 秒），平靜基準在同目錄 `snapshot-20261115-093742.txt`。它在被 gitignore 的 build 目錄裡，要搬進 `scripts/` 才能隨外掛發佈。
- docs/90-agent/todo/flaky-8.md — 完成條件之一是「ETIMEDOUT 占多數時寫出機器卡住並附前三名程序」，看門狗的快照正好能餵它，但關閉它還要改 `suite.js`。
- `git worktree list` — 14 個殘留的 `.claude/worktrees/agent-*` 與 5 個 Temp 下的 `fankeel-ab-pin`／`fankeel-base`，是「fankeel 自己留下的」那一欄該列的東西。
- 更正：worktree fk/c4ec5cd5 已在 d762091c3（等於 main HEAD）且乾淨，Pane 工作已由 914d60e22 合併，沒有未合併的東西。

- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-init/SKILL.md — not touched — 看門狗的安裝可能放在 init，留給 design 決定
- modules: skills/fankeel-land/SKILL.md — touched — 若 land 要停伺服器，這頁要改
- modules: hooks/leave.js — not checked
- modules: lib/browsers.js — not touched — 只作為取樣先例
- modules: scripts/reap.js — not touched — 只管截圖瀏覽器
- modules: scripts/render.js — not touched — 與本題無關
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/layout.js — not touched — 與本題無關
- modules: agents/fankeel-init-scout.md — not touched — 與本題無關
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not touched — 與本題無關
- modules: skills/fankeel/SKILL.md — touched — 新 skill 要列進 disable-model-invocation 那段
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: agents/fankeel-mockup.md — not touched — 只啟動 tune.js serve
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not touched — 只說明 tune.js serve 的用法

planned, not built: none（5 頁都與本題無關）
not found: watchdog、schtasks、ScheduledTask、SendUserFile 在程式裡都沒有（只在證據 transcript 出現 `sendUserFileHint`）
unknown: Remote Control 下打 `/fankeel-stall` 能否觸發 user-invoked skill 與 `SendUserFile`；排程工作在使用者未登入時能否跑 PowerShell；卡頓時 PowerShell 本身要多久
skipped: 1576 個無 pattern 的檔案（多半是 json、license、fixture）沒有開，因為關鍵詞已在程式與文件裡直接命中
users: none — 不是前端任務
considerations: stops=architectural; away=n; neighbours=另一個 live session（Desktop Pane 全白）改的是 hooks/pane*，與本題不重疊
class: architectural — 排程工作是裝進 Windows 工作排程器、在 session 之外常駐的新子系統，還要一份跨 session 的環形快照儲存與新 skill；land 的清程序規則是別的流程依賴的介面
route: fankeel — route: survey → design → build → verify → land / now: survey → design → plan → build → verify → audit → land

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261115T004953/survey.md — 上次 spike 量到的嫌疑與已排除項
F:/ymlab/fankeel/.fankeel/build/task-20261115T004953/scratch/snapshot.ps1 — 要升級成正式快照的腳本
F:/ymlab/fankeel/lib/reap.js — 共用的程序列表與路徑比對
F:/ymlab/fankeel/scripts/land.js — procLines，land 停伺服器要改的地方
F:/ymlab/fankeel/docs/03-decisions/2026-11-11-land-close-residue.md — 為什麼 land 不全殺
F:/ymlab/fankeel/docs/03-decisions/2026-11-14-browser-recorder.md — 定時取樣與保留的先例
F:/ymlab/fankeel/docs/90-agent/todo/flaky-8.md — 看門狗可餵的 TODO

```json gate
{
  "plain": {
    "done": "我掃了 repo、讀了 land、reap、station、tune 的清理程式與兩份決策，並派一個 sonnet reader 查了這些規則的 git 歷史。",
    "result": "repo 裡沒有排程或看門狗的程式，所以要新做；land 刻意不關共用的 station，因為全殺會殺到別的 session 的站。",
    "decide": "你要決定是否接受 architectural 分類（七站，多 plan 與 audit），並進 design 決定看門狗怎麼裝、land 要多停哪些伺服器。",
    "risk": "Remote Control 能不能觸發 user-invoked skill 與送檔還沒驗證，排程工作在卡頓時能不能準時跑也沒量過。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 卡頓取證看門狗與 /fankeel-stall，接受 architectural 分類進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural（七站，多 plan 與 audit）。design 會定看門狗的安裝、快照保留與觸發，以及 land 要多停哪些本任務的伺服器；共用 station 照舊不碰。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改分類，例如你認為排程工作夠小、想降成 bounded（五站，不寫 plan），或要我先查別的東西。"
        },
        {
          "label": "暫停",
          "description": "先不動。卡頓時仍可手動跑上次的 snapshot.ps1 留證據，之後再回來做。"
        }
      ]
    }
  ],
  "next": "進 design：定看門狗安裝方式、快照保留與觸發、land 要停哪些伺服器"
}
```
