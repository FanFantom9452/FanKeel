# Survey：land 收工自動關閉 agent 殘留

map: 2106 markdown files, 5 planned, not built, 515 retired, 484 undeclared（map 為 HEAD 80c3f14c5，落後一個文件 commit，不影響本題）

scanner（`survey.js land clean reap residue`，source: git）：skipped 1 over the size cap、1535 no pattern；相關宣告 `scripts/land.js:88 function clean`、`lib/reap.js`、`lib/scratch.js:44 landedScratch`、`scripts/tmp-clean.js:26 clean`。

- scripts/land.js:93 — `clean` 只做 `git worktree remove`、`branch -d`、清 scratch，沒有任何程序步驟；remove 失敗即 `return code 1`（:94）。
- tests/station-real-305.test.js:20 — 寫死 `PORT = 28893`，今天的紅燈來源；另一條 render-gate-plain 寫死 28894。
- tests/fixtures/focus-station.js:191 — `idleMs: 0`，只認 SIGINT/SIGTERM，沒人關就永遠在。
- lib/reap.js:12 — 只列舉瀏覽器（msedge、chrome），node 程序不在範圍。
- lib/guard.js:434 — 硬停四類不含殺程序，`taskkill` 在放行名單。
- scripts/station.js:116 — 共用 station 預設 28888，收工不能關。

planned, not built: none（5 頁 design-intent 與本題無關）
not found: 沒有任何現成的「收工關程序」程式；`reap`、`residue` 兩詞只命中瀏覽器與 worktree。
unknown: worktree 內仍在跑的程序是否真會讓 `git worktree remove` 在 Windows 失敗（推論，未實測）；`--port 0` 能否讓兩條測試正常運作（未實跑）；Claude Code 是否把 session id 傳給 Bash 子程序（未證實）。
skipped: 1 個過大檔與 1535 個無宣告樣式的檔只計數；本機 160 個讀不到命令列的程序可能漏掉相關殘留，無法檢查。
users: none — fankeel 是 CLI 外掛，本題只動腳本、測試與 agent 說明，沒有新畫面。
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果改寫為「agent 開的測試站不再讓 land 的測試變紅，收工時本任務的殘留程序被自動關掉」；流程（land.js clean、reap、兩條測試）都已在倉庫裡，不是新子系統。
route: unchanged

結論：judge 已判定不做「收工一律強殺」，先修源頭再讓收工只關認得出是本任務的程序，其餘只列。因為今天紅在 land 第 1 步的測試，比收工清理（第 7 步）早，所以只有「測試不再搶固定 port」擋得住 28893。現場 5 個帶 fankeel 路徑的 node 全部不是本任務的（共用 station 與別專案預覽），全殺會殺錯。認主人的方式是命令列上的任務 worktree 或 scratch 路徑，在同一次掃描內列舉、比對、關閉，不記 pid。範例：`land.js clean` 在 `git worktree remove` 之前掃描，命令列含 `.fankeel/worktrees/2624ae72` 的 node 就關並逐行印出，其他帶 fankeel 路徑的只列。兩步一起做是 minor，只做源頭是 patch。

reads:
docs/90-agent/judgements/2026-11-10-land-close-agent-residue.md — pick 與第七節的做法清單
scripts/land.js — clean 的插入點（:88-112）
lib/reap.js — 列舉與比對命令列的現成做法
tests/fixtures/focus-station.js — 閒置結束要改的地方（:191）
tests/station-real-305.test.js — 改用 port 0 與啟動失敗即報（:20-47）
tests/render-gate-plain.test.js — 同樣的固定 port 28894
agents/fankeel-implementer.md — 加「回報前關掉自己起的」一句

```json gate
{
  "plain": {
    "done": "我讀了 judge 的判決並抽查 land.js、兩條測試、測試站、reap 與硬停的行號，都與判決相符。",
    "result": "類別定為 bounded。先修源頭：測試站閒置自己結束，兩條測試改用 port 0。再讓 land.js clean 只關命令列帶本任務路徑的程序，其餘只列。",
    "decide": "是否照此範圍進 Design；兩步一起做是 minor，只做源頭是 patch。",
    "risk": "worktree 內有程序會讓 remove 失敗只是推論沒實測，--port 0 也沒實跑；本機 160 個程序讀不到命令列，可能漏掉殘留。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : land 收工自動關閉 agent 殘留，照 judge 的範圍進設計嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 與 judge 的 pick：源頭四項加收工時只關本任務程序、其餘只列，不做一律強殺，兩步一起是 minor。"
        },
        {
          "label": "Stay in Survey",
          "description": "範圍要改，例如只做源頭（patch）或要加登記簿，請說明要改的地方。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再接著做。"
        }
      ]
    }
  ],
  "next": "Survey 完成，等你決定是否進 Design；暫停則停在這裡。"
}
```
