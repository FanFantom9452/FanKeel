---
label: guard
title: guard｜find -name 放行全碟
description: 現在：帶 -name 或 -path 的 find / 被當成範圍已縮小而放行。缺什麼：從根目錄起、沒有 -maxdepth 就擋。不補會怎樣：孤兒 find 掃整顆碟，機器卡好幾小時。
state: done
done:
  at: 2026-11-26
  sha: cf55fcef3
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：2026-11-25 使用者反映遠端桌面又卡了，session 12404e2d 在 TODO 全表盤點第五輪的 verify 期間查到原因。紀錄在 C:\Users\user\.claude\fankeel\stall\find-52488-20261125.md。

發生了什麼：
- 一支 `find.exe`（PID 52488）從 11-25 00:35 起掃整顆碟，跑了約 2 小時 40 分。指令是 `find / -path *agent-a88ef92c47cfd102e* -name judge-page-images.test.js`，啟動它的程式已經結束，變成孤兒。
- 11-24 17:41Z 的卡頓快照（`~/.claude/fankeel/stall/2026-11-24.jsonl`）裡已經同時有 3 支同類孤兒，parent 都是 null：`find / -name render.js -path *scripts* -not -path */node_modules/*`、`find / -name ledger.js -path *fankeel*`，以及上面那支。
- 過去的 session 也用過同一招：`find / -name tokenbar-usage.jsonl`（transcript 198a8e58、ba2d1016、d6fbe3ea）。
- 使用者同意後結束它，整機 CPU 從約 10–12% 降到 0.1%（11-25 04:14Z 的 snap），遠端桌面恢復順暢。
- 那段時間 WMI 查詢（Get-CimInstance）一次超過 60 秒，連 grep 也超時；結束 find 後恢復正常。

為什麼 11-18 的規則沒擋到：
- 判決 `docs/90-agent/judgements/2026-11-18-search-scope.md` 讓 `lib/guard.js` 的 `recursiveSearchReason`（:1372）擋下寬範圍搜尋，但 `searchOf` 把帶 `-name` 或 `-path` 的 find 當成 `scoped`（:1223 的 `SCOPED.find`），:1427 的 `if (s.scoped) continue;` 就放行了。
- `-name` 和 `-path` 只篩輸出，不會縮小走訪範圍；只有 `-maxdepth` 或一個較近的起點才會。
- 在 Git Bash 裡，`/` 會走進每一顆磁碟（/c、/f），還有 MSYS 自己的掛載點。Node 的 `path.resolve('/')` 在 Windows 上解成目前磁碟的根目錄（例如 F:\），所以 guard 看到的範圍比實際走訪的小。
- 這條規則只對 subagent 生效（由 `brainGitReason` 呼叫，:1447），主對話的 Bash 不經過它。
- Bash 工具超時後，Windows 上的 MSYS 子程序不會跟著結束，所以一次超時就留下一支掃不完的孤兒。

要做的：
- `find` 的起點是 `/`、`/c`、`/f` 這類磁碟根目錄、`~`、或在 repo 根目錄之上，而且沒有 `-maxdepth` 時，一律擋下。拒絕訊息要寫出改用的方法：Glob 工具、`git ls-files | grep`、`node scripts/why.js`，或已知的 worktree 路徑。
- 判斷「`/` 是不是全碟」要照 MSYS 的語意，不能用 `path.resolve`。
- 考慮讓主對話的 Bash 也套用這條（至少 `find /`）。
- reader、implementer、verifier、render reviewer 的 agent 說明加一句「找檔不准從根目錄 find」。
- 測試：`find / -name x`、`find /c -path '*y*'`、`find ~ -name x` 要擋；`find . -name x`、`find station-ui/src -name '*.tsx'`、`find / -maxdepth 2 -name x` 要放行。

完成條件：`tests/` 有一支測試證明 `find / -name x`、`find / -path '*a*' -name b`、`find /c -name x` 被 `recursiveSearchReason` 擋下，`find . -name x` 與 `find / -maxdepth 2 -name x` 放行；而且下一次 `/fankeel-stall` 的快照裡沒有 `find /` 開頭的孤兒程序。

## 完成紀錄

全碟 find 的擋法早已落地，這輪 reader、implementer、verifier 三個 agent 檔補上不從磁碟根目錄搜尋那句。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit cf55fcef3
