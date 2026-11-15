---
status: current
last_verified: 2026-11-15
source_of_truth: scripts/stall.js, lib/stall.js, lib/stall-watch.js, lib/stall-report.js, skills/fankeel-stall/SKILL.md
---

# 電腦卡頓時查原因：看門狗與 /fankeel-stall

這一頁講三件事：怎麼裝看門狗、怎麼從手機叫 `/fankeel-stall`、報告怎麼讀。

看門狗是一個排程，每 10 分鐘替這台電腦拍一張快照。快照記下全機 CPU、記憶體、最吃 CPU 的程序、fankeel 自己留下的程序，還有 git 與網路的延遲。
卡頓已經發生的時候才開始量，量到的只有卡頓之後的樣子，所以要先有人定時拍。卡頓時，`/fankeel-stall` 拿當下那張和最近 24 小時裡最平靜的一張比，找出多出來的東西。

快照放在 Claude 設定目錄的 `fankeel/stall/` 底下，一天一個 `.jsonl` 檔。檔案超過 48 小時就刪，快照檔（`.jsonl`）合計不會超過 20 MB。
機器設定檔的 `local.dir` 改過位置的話，就在那個位置底下。

它只提議，不動手。要結束哪個程序、改哪個設定，都要你在對話裡說好，而且一次一件。

## 安裝看門狗

三個平台都裝在你自己的使用者底下，不需要管理員，也不需要 Claude 開著。fankeel 的 hook 和 init 都不會替你裝，要你自己下指令。
下面的 `<plugin>` 是 fankeel 外掛的資料夾。沒有快照又沒裝時，`stall.js report` 會印出填好路徑的完整指令。

先加 `--dry-run` 看它要做什麼。這樣只印出要執行的指令和要寫的檔案，系統不會動，最後一行是 `(dry run — nothing changed)`：

```
node <plugin>/scripts/stall.js watch install --dry-run
```

排程拍快照時量的是 `--repo` 指的那個 repo 的 `git status`，不寫就是你下指令時所在的資料夾。所以要在你最常卡的那個 repo 裡執行 `watch install`，或自己加 `--repo <dir>`。

裝好之後隨時可以看狀態：

```
node <plugin>/scripts/stall.js watch status
```

第一行寫有沒有裝、用哪個排程器（`schtasks`、`launchd`、`systemd` 或 `crontab`），第二行是最後一張快照的時間。
超過 30 分鐘沒有新快照，會多一行 `stale:`，表示排程停了。有裝而且沒過期，結束碼是 0；其他情況是 1，所以也可以拿來寫腳本判斷。

### Windows

```
node <plugin>/scripts/stall.js watch install
```

它在「工作排程器」建一個叫 `fankeel-stall` 的工作，每 10 分鐘跑一次。工作本身是快照資料夾裡的 `watch.cmd`，由 `conhost.exe --headless` 啟動，所以不會每 10 分鐘跳出一個命令視窗。
用 `watch.cmd` 包一層，是因為 schtasks 不收超過 261 個字元的指令，路徑一長就裝不上。

### macOS

```
node <plugin>/scripts/stall.js watch install
```

它寫一個 `~/Library/LaunchAgents/dev.fankeel.stall.plist`，每 600 秒跑一次，載入時也立刻跑一次，再用 `launchctl bootstrap` 載進你的使用者網域。重裝時會先卸掉舊的，不會因為已載入而失敗。
這台開發機是 Windows，macOS 的部分只用 `--dry-run` 核對過內容，沒有實機裝過。

### Linux

```
node <plugin>/scripts/stall.js watch install
```

有 systemd 的機器，它寫 `~/.config/systemd/user/` 底下的 `fankeel-stall.service` 和 `fankeel-stall.timer`，再用 `systemctl --user enable --now` 啟用。timer 在啟用後 1 分鐘拍第一張，之後每 10 分鐘一張。
沒有 systemd 的機器，它改在你的 crontab 加一行 `*/10 * * * *`，行尾有 `# fankeel-stall` 的記號，你自己的其他條目原樣保留。
Linux 的兩種也只用 `--dry-run` 核對過。

### 移除

```
node <plugin>/scripts/stall.js watch uninstall
```

它移除排程和它寫的檔案。已經拍好的快照會留著，48 小時後自然清掉。對方說「已經不在了」的錯誤會略過，所以重複執行不會壞；真正被拒絕（例如權限不夠）時會停下來，不會留下一半。

## 從手機叫 /fankeel-stall

做法是：在電腦的 Claude Code 打開 Remote Control，讓手機的 Claude app 接上這個 session；電腦卡的時候，在手機上打 `/fankeel-stall`。直接打「幫我查卡頓」或「電腦好卡」也可以。
手機打的 `/fankeel-stall` 會被當成指令還是一般文字，官方文件沒有寫，這個 skill 兩種都接得到，所以兩種打法都可以。

它先拍一張當下的快照，再讀最近 2 小時的快照，寫成一份報告。報告檔傳到手機，聊天裡只寫最可能的元凶和建議。
先拍當下這張，是因為最近一張可能是 10 分鐘前拍的，已經不是卡的那一刻。

看門狗沒裝或停了的時候，回答的第一行就會說，並附上安裝指令。這時報告幾乎沒有平靜時的基線可比，從沒跑過的話就只有當下那一張可以看。

不用手機也可以在終端機自己跑：

```
node <plugin>/scripts/stall.js snap
node <plugin>/scripts/stall.js report --since 2h
```

`snap` 拍一張，印出一行 `snap <時間> cpu <數字>% ok|alert — <檔案>`。拍一張要約 2 秒，因為它隔 2 秒量兩次 CPU 來算比例。
`report` 印出報告檔的路徑。`--since` 接分鐘、小時或天，例如 `90m`、`2h`、`1d`；不寫就是 2 小時，寫成別的格式會結束碼 2。
範圍內一張快照都沒有時，`report` 不寫檔，改印 `no snapshots in the last 2h`、`watch status` 的內容，沒裝的話再加一行 `install:` 和安裝指令。

## 報告怎麼讀

報告是一個 Markdown 檔，和快照放在同一個資料夾，檔名是 `report-` 加上時間。
它引用範圍內標成警示（`alert`）的快照；有好幾張警示時，取 CPU 最高的一張，沒有警示就取最新一張。基線是最近 24 小時裡 CPU 最低的另一張。

一張快照在三種情況之一會標成警示：全機 CPU 達 85%、`git status` 超過 30 秒沒回應、連 1.1.1.1:443 超過 2000 毫秒。三個門檻寫死在程式裡，不能設定。

報告開頭先列範圍、引用快照的時間、全機 CPU、記憶體和基線快照，範圍內還有別的警示時也在這裡列出，接著依序是：

1. **程序**：CPU 比基線多的程序，多最多的排最前面，同名程序加總，附上程序編號和最忙那個的指令列。
2. **fankeel 留下的東西**：station、`tune serve`、測試用的伺服器、await、suite 這些 fankeel 程序，數量比基線多的會列出來，連同最老的一個從何時開始。`.claude/worktrees/agent-*` 和暫存的 `fankeel-ab-pin`、`fankeel-base` worktree 也算在這裡。
3. **git**：`git status --porcelain` 花了幾毫秒，有沒有逾時。
4. **網路**：連到 1.1.1.1:443 花了幾毫秒，超過 2000 毫秒會標出來。
5. **遠端桌面**：Chrome Remote Desktop 有沒有在跑、連線類型，還有 RustDesk 和 RDP 有沒有連線。走 relay 時畫面繞經中繼伺服器，延遲比直連高。
6. **建議**：每一條寫清楚要動哪個程序或設定、可望換到什麼、動了會失去什麼。

「程序」和「fankeel 留下的東西」兩段沒有比基線差的東西時，那段會直接寫沒有；git、網路、遠端桌面三段一律印出讀數。建議也可能只有一句「沒有要動的程序或設定」。
基線只有最近 24 小時的紀錄可挑；看門狗剛裝好，或那 24 小時裡沒有另一張有 CPU 讀數的快照時，報告開頭會寫「沒有」，「程序」列出引用那張快照的程序，不附基線數字，其他各段就只列數字，不比較。

報告最後一行會重複說：以上建議都沒有執行。你要哪一條，在對話裡說好，一次一條。
