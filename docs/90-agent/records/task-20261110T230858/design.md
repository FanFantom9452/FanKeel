# Design：land 收工自動關閉 agent 殘留

一句話：先讓測試站自己會結束、測試不再搶固定 port、啟動失敗當場報原因；再讓 `land.js clean` 在移除 worktree 前，關掉命令列帶本任務 worktree 或 scratch 路徑的 node 程序，其餘帶 fankeel 路徑的只列不關。

判決：docs/90-agent/judgements/2026-11-10-land-close-agent-residue.md

## 1. 源頭：測試站

- `tests/fixtures/focus-station.js`、`tests/fixtures/mobile-station.js` 收 `--idle <分鐘>`（可帶小數），預設 10；傳 `idleMs` 與 `exitOnIdle: true` 給 `serve()`，沿用 `scripts/station.js:495-509` 現成的閒置計時器，不另寫一個。
- 兩支測試站接受 `--port 0`（`scripts/station.js:1466` 已是 `listen(opts.port || 0)`），印出實際拿到的 port。

## 2. 源頭：兩條測試共用一個啟動函式

- 新增 `tests/fixtures/start-focus.js`，匯出 `startFocus()`：用 `--port 0` 起 `focus-station.js`，從印出的 `http://127.0.0.1:<port>/m` 讀 port，回傳 `{ child, port }`。
- 子程序在印出網址前結束時，立刻 reject，訊息帶它的 stderr（例如 `EADDRINUSE`），不再空等 60 秒。
- `tests/station-real-305.test.js`、`tests/render-gate-plain.test.js` 改用 `startFocus()`，刪掉寫死的 `28893`、`28894` 與各自那份 `station()`。

## 3. 源頭：implementer 收自己起的

- `agents/fankeel-implementer.md` 加一句：回報前關掉自己起的伺服器與背景 shell；還在跑的，寫進回報。

## 4. 收工：land.js clean 關本任務的程序

- `lib/reap.js` 的 `processes()` 收一個名稱清單參數（預設照舊是瀏覽器），另加 `carrying(procs, paths)`：命令列含任一路徑（不分大小寫、斜線正反都認）的程序。不新增腳本。
- `scripts/land.js` 的 `clean` 在 `git worktree remove` 之前，列舉 `node.exe`（測試用 `FANKEEL_REAP_NAMES` 代換）：命令列帶本任務 worktree 路徑或 `.fankeel/build/task-<started>/scratch` 路徑的，關掉，每個印一行 `closed <pid> <命令列前 80 字>`。
- 其餘命令列帶本 repo 路徑的 node 程序，每個印一行 `left <pid> <開了多久> <命令列前 80 字>`，不關；`station.js serve` 標 `(shared station)`。
- 沒有 worktree 的任務也跑這一步（只比對 scratch 路徑），不再在 `no worktree` 那行直接返回之前跳過。
- 背景 shell 與還在跑的 subagent 腳本看不到：`skills/fankeel-land/SKILL.md` 收工那段加一句，由 controller 在 `land.js clean` 前停掉。

## 5. 文件

- `skills/fankeel-land/SKILL.md` 的 Agent branches 段落與 `docs/01-guide/what-runs.md` 的 `land.js clean` 一列，補上「關本任務程序、其餘只列」。

| file | change | dispatch |
|---|---|---|
| tests/fixtures/focus-station.js、mobile-station.js | `--idle`、`exitOnIdle`、`--port 0` | implementer, sonnet |
| tests/fixtures/start-focus.js（新）、tests/station-real-305.test.js、tests/render-gate-plain.test.js | 共用啟動函式，port 0，啟動失敗即報 | implementer, sonnet |
| lib/reap.js、scripts/land.js | 列舉 node、比對任務路徑、關與列 | implementer, sonnet |
| agents/fankeel-implementer.md、skills/fankeel-land/SKILL.md、docs/01-guide/what-runs.md | 各加一句 | implementer, sonnet |

proves it done:
- 新測試 `tests/fixture-station-idle.test.js`：port 已被占時 `startFocus` 在 5 秒內 reject 且訊息含 `EADDRINUSE`（現在空等 60 秒、訊息空白）；`focus-station.js --port 0 --idle 0.02` 印出非 0 的 port，並在 10 秒內自己結束（現在永遠不結束）。
- 新測試 `tests/land-clean-procs.test.js`：起兩個 node 子程序，一個命令列帶本任務 worktree 路徑、一個帶 repo 路徑；`land.js clean` 之後前者已結束且輸出有 `closed <pid>`，後者還活著且輸出有 `left <pid>`（現在兩個都還活著、輸出沒有這兩行）。
- 產物自查：`land.js clean` 印出的 `closed` 數，等於測試起的帶任務路徑子程序數。

against the map: skills/fankeel-land/SKILL.md、docs/01-guide/what-runs.md 要補一句；與 2026-11-10-agent-shell-residue 判決的「不記 pid」一致，no conflict。
unverified: Windows 上 worktree 裡有程序在跑時 `git worktree remove` 是否真的失敗——沒實測，這個設計不靠它成立。
spec: in chat；build 讀 plan 階段的 plan.md。

```json gate
{
  "plain": {
    "done": "我照判決讀了測試站、兩條測試、land.js 與 reap.js，確認閒置計時器和 port 0 都已經有現成做法。",
    "result": "做法分兩步：測試站閒置十分鐘自己結束、兩條測試改用系統配的 port；收工時只關命令列帶本任務路徑的程序，其餘印出來給你看。",
    "decide": "核可這個做法並進 Plan。",
    "risk": "worktree 裡有程序時 git worktree remove 會不會失敗沒實測；agent 用相對路徑起的程序認不出主人，只會列出來。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : land 收工自動關閉 agent 殘留，照這個做法拆計畫？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "核可：測試站閒置自結束、測試用 port 0 與啟動失敗即報、implementer 收自己起的、clean 只關本任務程序；minor。"},
        {"label": "Stay in Design", "description": "沒有待決定的事；做法要改再留在這裡。"},
        {"label": "暫停", "description": "先停在這裡；next 設為「Design gate 待答，做法在 design.md」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "Design 完成，等使用者核可進 Plan。"
}
```
