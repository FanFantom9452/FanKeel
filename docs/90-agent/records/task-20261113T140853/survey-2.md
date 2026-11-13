> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 2379 markdown files, 5 planned, not built, 569 retired, 643 undeclared (HEAD 207091736)

> fankeel survey — 4127 files, matching: reap, recorder, stall, browser, headless, sampler, watch, 紀錄器
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> files whose name matches: docs/90-agent/todo/stall-1.md, lib/browser.js, lib/reap.js, scripts/reap.js, tests/reap.test.js, tests/render-reap.test.js, tests/leave-reap.test.js …

結論：紀錄器還沒有人做，但列程序的那一半已經在 `lib/reap.js` 裡，是 fankeel 自己寫的程式，在本機查 Windows 程序表，不用任何別人的服務。你說「不要走 API 網路的」是指自己寫、不靠外部服務，這條路正好符合，所以照原分類進設計。設計會加上父程序、記憶體、依 profile 目錄分出是哪個工具開的，並把紀錄定時寫到專案外（例如 %LOCALAPPDATA%），避開 NAS 同步。

- lib/reap.js:22 — `processes()` 用 `Get-CimInstance Win32_Process` 列程序，只回 pid、名稱、啟動時間、命令列；沒有父程序與記憶體，名單寫死 msedge.exe、chrome.exe（:14）。
- lib/reap.js:5 — Edge 在 Claude Desktop 底下會自我重啟，所以 pid 對不上；認瀏覽器要靠命令列上的 profile 目錄，父程序只能當旁證。
- F:/tmp/browser-eval/scripts/tree.js:3 — bench 的取樣器已能取 ParentProcessId 與 WorkingSetSize 並算子孫數，可當樣板。
- docs/90-agent/judgements/2026-11-13-trovara-session-stall.md:204 — 判決提議常駐的 `station.js serve` 每 30 秒量一次；`scripts/station.js` 目前沒有這個計時器。
- docs/90-agent/todo/stall-1.md:4 — NAS 同步的 703 個事件有 698 個是 `.fankeel` 暫存檔，所以紀錄檔不能寫進 `.fankeel/build`。該 TODO 的完成條件（再卡時有快照）正好由紀錄器滿足。

- modules: hooks/leave.js — not touched — 只呼叫 reap.sweep 清殘留
- modules: scripts/land.js — not touched — 只用 carrying()
- modules: scripts/reap.js — not checked
- modules: scripts/render.js — not touched — profile 前綴維持 fankeel-render-
- modules: scripts/tmp-clean.js — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not touched — 與程序無關
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: hooks/stop.js — not checked
- modules: lib/hook.js — not checked

planned, not built: none 與此相關
not found: recorder、sampler、紀錄器（程式碼裡沒有）
unknown: none — 使用者已澄清「不要走 API 網路的」是指不用別人的服務、自己寫；本機讀程序表符合
skipped: 1552 個無宣告樣式的檔（設定檔與資產），與本題無關，未派讀者
users: docs/02-architecture/users.md — 不動畫面，不改
considerations: stops=none; away=n; neighbours=3e073ad0（neighbour waiter，已在 land，不碰 reap）
class: architectural — 新的常駐取樣子系統；歷史已由 why.js 與兩份判決給出（reap 起於 6a5606fba）
route: unchanged

reads:
lib/reap.js — 要擴充的列程序函式與 profile 認法
F:/tmp/browser-eval/scripts/tree.js — 父程序與記憶體取樣樣板
docs/90-agent/judgements/2026-11-13-trovara-session-stall.md — 紀錄器原始提議（:204）
docs/90-agent/todo/stall-1.md — 輸出位置限制與完成條件
scripts/station.js — 若掛在常駐服務上的落點

```json gate
{
  "plain": {
    "done": "我讀了地圖、掃了程式碼，確認紀錄器還沒有人做，並照你的說明改正了讀法。",
    "result": "紀錄器會是 fankeel 自己寫的功能，因為 lib/reap.js 已能在本機列瀏覽器程序，所以不需要任何別人的服務。",
    "decide": "你說交給我判斷，所以我建議進設計；你只需確認或暫停。",
    "risk": "Edge 會自我重啟，所以只靠父程序會認錯工具；紀錄檔若寫進專案資料夾，NAS 同步又會被觸發。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 背景瀏覽器紀錄器，自己寫、不靠外部服務，照此進設計？",
      "options": [
        {"label": "Go to Design (Recommended)", "description": "設計沿用 fankeel 自己的 lib/reap.js，在本機分出每個背景瀏覽器是哪個工具開的，紀錄寫到專案外以避開 NAS 同步。"},
        {"label": "Stay in Survey", "description": "分類有誤時留下改，例如你認為這只是小改動、不需要 plan 關。"},
        {"label": "暫停", "description": "先不動，下次從設計關接著做。"}
      ]
    }
  ],
  "next": "背景瀏覽器紀錄器：調查完成，自己寫、不靠外部服務，下一步進設計"
}
```
