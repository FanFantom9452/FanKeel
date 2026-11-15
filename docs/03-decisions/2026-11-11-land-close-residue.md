---
status: decision
last_verified: 2026-11-15
---

# land clean 關閉本任務留下的 node 程序（11-11）

一句話：`land.js clean` 在移除 worktree 前，關閉指令列帶本任務 worktree 或 scratch 路徑的 node 程序，其餘只列出不關；殘留的來源先修掉——測試站閒置自己退出、測試用空閒 port、啟動失敗立刻說原因、implementer 回報前關掉自己開的伺服器。

計畫見 [plan](../99-archive/2026-11-11-land-close-residue.md)，判決見 [land-close-agent-residue](../90-agent/judgements/2026-11-10-land-close-agent-residue.md)。

## 決定

- `lib/reap.js` 的 `processes(list, fail)` 可列任何程序名，列不出來時呼叫 `fail`；`carrying(procs, paths)` 依指令列上的路徑比對，不分大小寫與斜線方向，路徑後要接邊界。
- `scripts/land.js clean` 先列 node 程序：帶本任務路徑的關掉並印 `closed`，其他帶這個 repository 的印 `left`，站台加 `(shared station)`，關不掉加 `(could not close)`，列不出來第一行印 `could not list processes:`。worktree 已不在也照做。
- `tests/fixtures/focus-station.js`、`mobile-station.js` 接 `--idle <分鐘>`（預設 10，0 不退出），閒置就結束並清掉暫存目錄。
- `tests/fixtures/start-fixture.js` 用 port 0 啟動測試站，啟動失敗時帶 stderr 立刻 reject；兩個瀏覽器測試不再寫死 28893／28894。
- `agents/fankeel-implementer.md` 加「回報前關掉你開的伺服器與背景 shell」。
- 關程序不列為預答模式的硬停。

## 為什麼

11-10 一次 land 的第一步 suite 變紅：`tests/station-real-305.test.js` 寫死 port 28893，而一個 agent 留下的測試站還佔著它。紅在 land 第一步，比收工清理早，所以只有「測試不再搶固定 port」擋得住；當時機器上 5 個帶 fankeel 路徑的 node 沒有一個屬於這個任務，全殺會殺錯。只在 land 一把殺光，會殺到別的 session 正在用的站台；依指令列路徑認程序，和截圖瀏覽器依 profile 認程序（11-10 的決定）是同一個做法，不受父子關係斷掉影響。

## 放棄了什麼

- land 時強制關掉所有殘留：分不出別的 session 的程序。
- pid 登記簿或依父程序認：Windows 上父子關係會斷，登記的 pid 也可能不是真正在跑的那個。
- 排除 land.js 的祖先程序：`processes` 沒有 ppid 欄位，而祖先的指令列不帶 worktree 路徑；代價是假設情境下祖先會被一起關掉，沒有測試。

## 修訂（2026-11-15）

2026-11-15 起，`land.js clean` 另外關掉指令列帶本任務 build 目錄的 `tune.js serve`。
只帶外掛根目錄的 node 程序也印成 `left`，不再略過。
共用的 station 仍然只列不關。
依據見 [stall-watch design](../90-agent/plans/2026-11-15-stall-watch-design.md) §3。
