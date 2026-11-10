---
status: decision
last_verified: 2026-11-10
---

# 截圖瀏覽器依 profile 收尾，殘留由 reap 清（11-10）

一句話：`scripts/render.js` 開的瀏覽器改成依指令列上的 `--user-data-dir=<profile>` 找回來關，不再只關自己手上的 pid；漏掉的由 `scripts/reap.js` 與 SessionEnd 依 `fankeel-render-` 標記加 15 分鐘年齡門檻清掉。

計畫見 [plan](../99-archive/2026-11-10-agent-shell-residue.md)，判決見 [agent-shell-residue](../90-agent/judgements/2026-11-10-agent-shell-residue.md)。

## 決定

- `render.js` 收尾：先送 CDP `Browser.close`，再殺指令列帶這個 profile 的所有程序，最後刪 profile（重試 10 次）；`exit`、SIGINT、SIGTERM 時同樣收。
- 啟動 Edge 時從子環境拿掉 `__COMPAT_LAYER`，並帶 `--edge-skip-compat-layer-relaunch`。
- `render.js --max <秒>`（預設 540）讓整次執行自己停，呼叫端不要再包 `timeout`。單頁路徑被 `spawnSync` 擋住時計時器會晚響，每次呼叫另有 120 秒上限。
- `lib/reap.js` 列程序、依標記與年齡篩、殺；`scripts/reap.js` 預設只列，`--kill` 才殺；`tmp-clean.js` 不刪還有瀏覽器在用的目錄。
- `hooks/leave.js` 在 SessionEnd 清掉開了超過 15 分鐘的 render 瀏覽器。
- `tune.js serve` 同一個目錄已有活的 server 就沿用；`FANKEEL_TUNE_IDLE` 秒（預設 7200）沒有請求也沒有 live-reload client 就自己結束。

## 為什麼

11-10 早上這台機器有 583 個 msedge、約 23 GB，全部帶 `fankeel-render-` profile。Claude 桌面版的子程序帶 `__COMPAT_LAYER`，Edge 在這個環境下會自己重開一份，`child.kill()` 打到的是重開前的 pid，所以每次截圖都留一個瀏覽器。依 profile 找程序不受父子關係斷掉影響，這是借 Jenkins ProcessTreeKiller「依標記不依父子」的做法。年齡門檻讓別的 session 正在跑的截圖不會被誤殺。

## 放棄了什麼

- 程序登記簿（spawn 時記 pid）：會記到重開前那個錯的 pid，而指令列上的 profile 本來就是唯一標記。
- 每次 render 開頭先掃一次殘留：每次多 1–3 秒，mockup 一輪跑上百次；改由 SessionEnd 和 `reap.js` 收。
- Windows Job Object：只綁 node 直接 spawn 的那個程序，重開後的 Edge 不在裡面。
