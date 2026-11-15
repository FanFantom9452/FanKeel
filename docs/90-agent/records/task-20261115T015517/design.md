# Design：卡頓取證看門狗與 /fankeel-stall

一支跨平台的 `scripts/stall.js` 每 10 分鐘拍輕量快照、保留 48 小時，用各作業系統的使用者層級排程器（Windows schtasks、macOS launchd、Linux systemd 或 crontab）裝上；卡頓時從 Remote Control 打 `/fankeel-stall` 或說「幫我查卡頓」，就比對快照、排出元凶、把報告送到手機，只提議不動手。

| file | change | dispatch |
|---|---|---|
| lib/stall.js | 新增：三平台取樣、CPU 差量、修剪、基線比較與排名 | implementer, opus |
| lib/stall-watch.js | 新增：三平台排程的指令與檔案內容、install/uninstall/status | implementer, opus |
| scripts/stall.js | 新增：`snap`、`report`、`watch` 指令列 | implementer, opus |
| skills/fankeel-stall/SKILL.md | 新增 skill，可由模型叫起 | implementer, opus |
| scripts/land.js、skills/fankeel-land/SKILL.md | 多關本任務的 `tune.js serve`，外掛路徑的程序印 `left` | implementer, opus |
| docs/01-guide/stall.md | 新頁：三平台安裝與手機用法 | fankeel-writer |
| tests/stall-*.test.js、tests/land-clean-procs.test.js | 紅轉綠測試 | 隨各列 implementer |

proves it done: `tests/stall-snap.test.js`、`stall-watch.test.js`（三平台 `--dry-run`）、`stall-report.test.js` 現在因 `scripts/stall.js` 不存在而紅，做完轉綠；報告頭的 CPU、記憶體等於它引用的快照欄位；`land-clean-procs` 新增的一條關掉本任務的 `tune.js serve`，不碰共用 station。
against the map: docs/03-decisions/2026-11-11-land-close-residue.md（共用 station 照舊不碰，沒有衝突）；docs/03-decisions/2026-11-14-browser-recorder.md（沿用 `localDir` 與定時取樣的寫法）。
unverified: Remote Control 從手機打 `/fankeel-stall` 是當成 skill 還是純文字，官方文件沒寫，所以 skill 不設 `disable-model-invocation`，兩種情形都叫得到；macOS、Linux 排程只用 `--dry-run` 驗內容。
spec: docs/90-agent/plans/2026-11-15-stall-watch-design.md
mockup: none — 報告是送到手機的文字檔，不是畫面，所以不畫 mockup。
dispatch floor: architectural 任務，implementer 至少 opus。

```json gate
{
  "plain": {
    "done": "做了什麼：我寫好設計 spec 並 commit，也查了 Remote Control 的官方文件，查到文件沒寫手機打的 skill 會不會被執行。",
    "result": "結果：一支跨平台的 stall.js 負責快照、報告和三平台排程，再加一個 /fankeel-stall skill；land 會多關本任務的 tune.js serve。",
    "decide": "要你決定：要不要照這個設計進 plan，把七個檔案拆成能分開做的任務。",
    "risk": "還沒驗過或有風險：手機打 /fankeel-stall 會不會被當成 skill 沒有官方答案；macOS 和 Linux 的排程只能比對內容，因為這台沒有那兩種系統。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 卡頓取證看門狗與 /fankeel-stall，照這個設計拆計畫？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec 2026-11-15-stall-watch-design.md：stall.js 快照每 10 分鐘、留 48 小時，三平台使用者排程，skill 只提議不動手。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有還開著的決定；選這個代表你想改設計，例如間隔、保留時間或報告內容，請在對話裡說。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，next 設成「design 完成待核准，等 plan」。"
        }
      ]
    }
  ],
  "next": "design 完成待核准，等 plan"
}
```
