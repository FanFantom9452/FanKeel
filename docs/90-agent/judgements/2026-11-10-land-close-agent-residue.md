---
judged: 2026-11-10T23:24:24.549Z
model: fable 5.2
agent: fankeel-judge
task: "land 收尾時自動強制關閉 agent 殘留的東西"
session: 2624ae72-988f-4968-b5cb-ea36a0771433
stage: survey
human: no
---

# 1 — land 收工時要不要自動強制關閉 agent 殘留的東西

## Question

# 1 — land 收工時要不要自動強制關閉 agent 殘留的東西

html: yes

## Question

使用者原話：「agent 自己開過的東西 我們 land 如果選擇收尾要不要多個自動強制關閉 Agent 殘留的東西？」

也就是：在 land gate 選「Wrap up — 收工」之後（`task.js down` 前後），fankeel 要不要多一步，自動、強制地關掉這個任務的 agent 開過但沒關的東西？如果要，範圍和強度是什麼？

## Options (起點，不限於這些)

- A. 收工時自動強制關：凡是這個任務（含它派的 subagent）啟動、還活著的程序、背景 shell、還在跑的 subagent，一律殺掉，不問。
- B. 只列不殺：收工前印出殘留清單（程序、port、背景 shell、未收的 subagent），由人決定。
- C. 混合：能證明是本任務啟的（命令列上有 fankeel 簽名、或登記過的 pid / port / 暫存路徑）自動關；認不出主人的只列。
- D. 不在收工做，改在源頭：每支會起程序的腳本（station、serve、fixture、render、preview）自己帶收尾或 TTL；suite 開跑前先清占用的 port。
- E. 什麼都不加，現有機制已經夠。

這是開放題：先把名詞換成動詞（「殘留」→ 誰啟動、誰該收、何時收、怎麼認），再從其他領域借一兩個做法（例如 CI runner 的 job cleanup、systemd 的 cgroup 收程序、測試框架的 fixture teardown），寫明借的是哪個做法。最後收斂成一個 `pick:`。

## Background

今天實際發生的事（session 2624ae72，任務「TODO 全表盤點」）：
- build 階段 implementer 為了測週報頁，起了測試站 `node .../focus-station.js --port 28893`（PID 85400），沒有關。
- land 的完整測試跑到 305px 那條測試就紅了，因為 port 28893 被它占住。controller 手動找到並殺掉 PID 85400 之後，那條單獨重跑通過。
- 也就是說：殘留不只占資源，還會讓 land 的 suite 判讀出錯。

現有的收尾機制（請讀程式確認，不要只信這裡）：
- `scripts/land.js clean`（`scripts/land.js:88`）：移除任務 worktree、`git branch -d fk/<id8>`、清任務 scratch；`residue.js --sweep` 清已併入的 agent worktree 與 `worktree-agent-*` 分支，髒的、兩小時內動過的、有未併 commit 的留下。
- `hooks/leave.js`（SessionEnd）：重產 station 頁、`reap.sweep` 收 15 分鐘以上、命令列帶 `fankeel-render-` 的瀏覽器、刪本 session 的 `.fankeel/tmp/<id8>/`。
- `lib/reap.js`、`scripts/reap.js`：只認瀏覽器，用命令列上的 profile 簽名認，不用父子關係（理由：Edge 在 Claude Desktop 下會自己重開，pid 不可信）。
- `scripts/tmp-clean.js`：預設只列，`--apply` 才刪。
- `lib/serve.js`、`lib/station.js`、`scripts/station.js`：station 與 serve 的啟停；`lib/suitelock.js`：suite 的機器鎖。
- fankeel 的硬停規則：push、刪除、merge、launch 要停下來給人決定，就算是預答或離開模式也一樣。另外「worktree 有未提交檔不准自己加 --force」。

相關判決（請讀，它們已經定過一部分）：
- `docs/90-agent/judgements/2026-11-10-agent-shell-residue.md`：pick 是「先修 render.js 收尾，再加預設只列、依 `fankeel-render-` 簽名收的清理工具；C（pid 登記簿）不做，因為記到的 pid 會是 Edge 重開前那個錯的」。它也提到「多出來的只有重複開的預覽伺服器和兩個測試用小伺服器」。
- `docs/90-agent/judgements/2026-11-10-agent-write-path-rules.md`：暫存抽屜，land 與 SessionEnd 依同一張根清單清。

`why.js residue "land.js clean"` 的重點列：
- 26a58dd8f `chore: 0.204.0 - land and SessionEnd clean the scratch they hand out`
- `skills/fankeel-land/SKILL.md:395-425`：worktree 與 agent branches 的收尾段落
- `docs/90-agent/todo/land-6.md`、`land-11.md`：agent 分支與 worktree 殘留（已結案）

## Paths to read

- `scripts/land.js`、`scripts/residue.js`、`hooks/leave.js`、`lib/reap.js`、`scripts/reap.js`、`lib/scratch.js`
- `lib/serve.js`、`lib/station.js`、`scripts/station.js`、`lib/suitelock.js`、`scripts/suite.js`（suite 開跑前有沒有檢查 port 占用）
- `scripts/task.js` 的 `down` 與 `land` 子命令
- `skills/fankeel-land/SKILL.md`（收工那一段、硬停規則）
- 找出 fixture 測試站從哪裡起的：`grep -rn "focus-station" tests scripts`
- 上面兩份判決
- 量現況：這台機器上現在有多少 node 程序命令列帶 fankeel 路徑、哪些占著 port、各自的父程序是否還活著（Windows：`Get-CimInstance Win32_Process`）。只量，不殺。

## What counts as an answer

- 一個 `pick:`，明確說收工時「自動關」「只列」或「不在收工做」，以及範圍（哪幾類東西：程序 / port / 背景 shell / subagent / worktree / 暫存）。
- 說清楚怎麼認「是本任務開的」——尤其要回應前一份判決「pid 不可信」的結論，是否也適用於 node 程序。
- 說清楚和硬停規則的關係：自動殺程序算不算「刪除」那類要人決定的動作。
- 今天這個 port 28893 的案例，你的 pick 能不能擋下來，在哪一步擋。
- 版本：patch 還是 minor。

## Answer shape

七個欄位，`ask human:` 放最後（不用問就寫 `nothing`），然後 `## 白話`（600 字內），然後 `## Summary`。summary 裡用一張比較表列 A–E 和你借來的做法。

## Answer

pick: 不做「收工一律強殺」。先修源頭（測試站閒置自己結束、兩條測試改用系統配的空 port、啟動失敗當場報 port 被占、implementer 回報前關掉自己起的）——這才擋得住今天的 28893；再讓收工的 `land.js clean` 在移除 worktree 前「命令列帶本任務 worktree 或 scratch 路徑的程序自動關，其餘帶 fankeel 路徑的只列不關」。範圍：程序與它占的 port；背景 shell 與 subagent 由 controller 自己收；worktree、暫存照現有機制。一次做完是 minor。
why: 今天紅在 land 第 1 步的 suite，`land.js clean` 排在第 7 步兩次測試之後（`skills/fankeel-land/SKILL.md:28`、`:400`），收工時怎麼清都擋不到；漏點在源頭：`tests/fixtures/focus-station.js:191-194` 是 `idleMs: 0`、只認 SIGINT/SIGTERM，`tests/station-real-305.test.js:20-32` 寫死 28893 又只看 stdout，被占時空等 60 秒。
  全殺會殺錯：現場 5 個帶 fankeel 路徑的 node 全占著 port，0 個帶任務或 session 記號；1 個是所有 session 共用的 station（28888），4 個是別的專案的預覽伺服器。
  「pid 不可信」的主因是 Edge 自己重開（`lib/reap.js:2-6`、前判決 `:68`），node 不會重開，這條不適用；pid 會被重用那條仍適用，而且 agent 用 Bash 起程序時沒有人在場可登記。所以不記 pid：同一次掃描內「列舉→比對命令列上的任務路徑→關」，和 reap 同一原則。
  硬停四類是 push、刪檔或分支、merge、啟動程式（`lib/guard.js:432-436`），沒有「殺程序」，`taskkill` 還在放行名單；`land.js clean` 本身已屬刪除類，自動關本任務程序搭的是同一次同意。認不出主人的可能是別的 session 的，留給人，所以只列。另外 `git worktree remove` 一失敗 clean 就整個中止（`scripts/land.js:93-94`）。
  抽查不符一處：盤點 reader 把 station 預設 port 寫成 7817，`scripts/station.js:116` 是 28888；不影響結論。
would flip if: 實測「還在 worktree 裡跑的程序」不會讓 `git worktree remove` 失敗，且命令列帶任務路徑的殘留一直是 0 → 收工那步降為只列。
  源頭修完後仍量到認不出主人的長活程序持續累積（例如 agent 用相對路徑起第三方伺服器）→ 才加登記簿，由程序自己寫下 pid、啟動時間與 session。
unread: brief 列的路徑都交給 reader，我自己只開抽查的行。`lib/station.js` 派了 reader 但回報沒有引用它任何一行；`scripts/task.js` 只讀 `down` 與 `land`；`tests/render-gate-plain.test.js` 的收尾段沒讀。
delegated: `scripts/land.js`、`scripts/residue.js`、`lib/scratch.js`、`scripts/task.js`（down、land）、commit 26a58dd8f 的 stat、`FANKEEL_` 環境變數 grep（sonnet）；`hooks/leave.js`、`lib/reap.js`、`scripts/reap.js`、`scripts/tmp-clean.js`（sonnet）；`lib/serve.js`、`lib/station.js`、`scripts/station.js`（sonnet）；`lib/suitelock.js`、`scripts/suite.js`、`tests/fixtures/focus-station.js`、`tests/fixtures/mobile-station.js`、`tests/station-real-305.test.js`、`tests/render-gate-plain.test.js` 開頭（sonnet）；`skills/fankeel-land/SKILL.md`、`lib/guard.js`、`lib/preanswer-rules.js`、`agents/*.md` grep、`docs/90-agent/todo/land-6.md`、`land-11.md`（sonnet）；兩份判決（sonnet）；本機程序量測（sonnet）；`scripts`、`lib`、`hooks`、`tests` 的長活程序盤點（sonnet）；`scripts/judge.js`、`lib/judgepage.js`、`lib/askhuman.js`、`lib/plain.js`、`lib/chartroom/`、`docs/90-agent/reference/plain-language.md`（sonnet）；外部做法的網路研究，寫在 `F:/ymlab/fankeel/.fankeel/build/task-20261110T230858/scratch/research-job-process-cleanup.md`（researcher，sonnet）。
checklist: 1 `scripts/land.js` clean 的步驟 — answered；2 `scripts/residue.js` sweep — answered；3 `lib/scratch.js` 根清單 — answered；4 `scripts/task.js` down／land 與登記、環境變數 — answered（Claude Code 是否把 session id 傳給 Bash 子程序未證實）；5 `hooks/leave.js` — answered；6 `lib/reap.js`、`scripts/reap.js` — answered；7 `scripts/tmp-clean.js` — answered；8 station／serve 生命週期 — answered（`lib/station.js` 無引用行）；9 suite 開跑前檢查 — answered；10 fixture 與 28893 — answered；11 land skill 順序與硬停 — answered（`task.js down` 在 skill 裡的呼叫點 reader 沒找到）；12 shell-residue 判決 — answered；13 write-path 判決 — answered；14 land-6、land-11、commit 26a58dd8f — answered；15 量現況 — answered（160 個程序讀不到命令列，可能漏）；16 長活程序盤點 — answered（一處寫錯已更正）；17 回覆格式 — answered；18 外部做法 — answered（Jenkins 原始碼、`taskkill /T` 漏孤兒兩點是推論）。cold read: 不適用（ask human 為 nothing，沒有題目可讀）。`context.js add` 沒寫成：hook 以「唯讀 agent 不可寫檔」擋下，要記的事實列在 Summary 最後。
ask human: nothing

## 白話

建議不要收工時一律強制關，改成：先把會漏的源頭修好，收工時只自動關「確定是這個任務開的」，其餘列給你看。

像下班鎖門：自己座位的燈順手關，走廊上不知道誰開的機器不拔插頭。這台電腦現在有五個相關的背景程式，一個是所有工作階段共用的儀表站，四個是別的專案的預覽頁，全關就會關到別人的。

今天測試變紅是在收工前的測試階段，收工才清已經來不及。擋得住的是三件事：測試用的小伺服器閒置十分鐘自己結束；那條測試不再寫死 28893 這個門牌，改由系統配空的；啟動不了時當場說門牌被占，不空等一分鐘。

關程式不在「要你點頭」的四類動作裡，但只限認得出主人的；認不出的仍留給你決定。

這是新增行為，版本號升中間那一位（minor）。

## Summary

### 一、先把名詞換成動詞

「殘留」拆開是四個問題：

- **誰啟動**：今天是 build 階段的 implementer 用 Bash 手動跑 `tests/fixtures/focus-station.js --port 28893`。fankeel 的腳本不在場，沒有任何東西記下這件事。
- **誰該收**：啟動的人。但 `agents/*.md` 裡 implementer、brain、verifier、reader 都沒有「回報前關掉自己起的」這句（只有 render-reviewer 提到 render 腳本會自己收瀏覽器，`agents/fankeel-render-reviewer.md:41-43`）。
- **何時收**：用完就收，或它自己到期。測試站 `idleMs: 0`（`tests/fixtures/focus-station.js:191`），只在收到 SIGINT/SIGTERM 時結束（`:193-194`），所以沒人關就永遠在。
- **怎麼認**：見第四節。

### 二、時序：今天那次為什麼收工清理擋不到

```chartroom
{"chartroom":1,"title":"今天的 28893 在哪一步出事、哪一步擋得住","root":"main"}
{"view":"main","title":"今天的 28893 在哪一步出事、哪一步擋得住","dir":"LR"}
{"node":"b1","in":"main","label":"implementer 手動起測試站，占住 28893，沒關","lane":"事情發生的順序","to":["l1"]}
{"node":"l1","in":"main","label":"land 第 1 步整套測試：305px 那條搶不到 28893，空等 60 秒後紅","lane":"事情發生的順序","to":["g1"]}
{"node":"g1","in":"main","label":"land gate：選「收工」","lane":"事情發生的順序","to":["c1"]}
{"node":"c1","in":"main","label":"land 第 7 步 land.js clean：移除 worktree、分支、暫存","lane":"事情發生的順序"}
{"node":"f1","in":"main","label":"測試站閒置 10 分鐘自己結束；implementer 回報前關掉自己起的","lane":"這次要加的","to":["b1"]}
{"node":"f2","in":"main","label":"測試改用系統配的空 port；啟動失敗當場說 port 被占","lane":"這次要加的","to":["l1"]}
{"node":"f3","in":"main","label":"移除 worktree 前：認得出是本任務的程序自動關，其餘只列","lane":"這次要加的","to":["c1"]}
```

- `skills/fankeel-land/SKILL.md:28` 是第 1 步「The full suite」；gate 的「Wrap up — 收工 (Recommended)」在 `:275`；第 7 步 `:400` 的順序是 merge → `task.js land` → 主線上 `npm test` → `land.js clean`。兩次測試都在 clean 之前（我抽查過這三行）。
- 所以 brief 的選項 A、B、C 只要掛在收工，都擋不到今天的案例。能擋的是「測試不再需要 28893」。

### 三、各 reader 找到什麼

**收工這條鏈（`scripts/land.js`、`residue.js`、`lib/scratch.js`、`task.js`）**
- `land.js clean`：`git worktree remove`（`:93`）→ `git branch -d`（`:95`）→ 清 scratch → `residue.js` sweep（`:111`）。沒有任何一步列舉程序、殺程序或查 port；四個檔 grep `taskkill|process.kill|Get-CimInstance|netstat|listen(` 零命中。
- `--force` 從不傳。remove 失敗就 `return { code: 1 }`（`:94`），分支不刪、scratch 不清、sweep 不跑（`:110`）。我抽查 `:88-112`，相符。
- `task.js down`（`:1381-1406`）只把 `active` 設成 false、收掉徽章；註解寫「standing down sets a flag, it never deletes」（`:1378`）。所以清程序不該放進 `down`，該放進 `land.js clean`。
- 任務紀錄沒有 pid、port、暫存路徑的登記欄。fankeel 沒有設任何帶 session 或任務名的環境變數給 agent 起的程序；suite 設給子程序的三個變數都不含 session。

**SessionEnd 與 reap（`hooks/leave.js`、`lib/reap.js`、`scripts/reap.js`、`scripts/tmp-clean.js`）**
- reap 在 Windows 用 `Get-CimInstance Win32_Process` 讀 pid、名稱、建立時間、命令列（`lib/reap.js:16-21`），不讀父 pid。只列舉 `msedge.exe`、`chrome.exe`（`:12`），記號是 `fankeel-render-` 加六碼（`:11`）。node 程序現在根本不會被列舉到。
- 殺法是 `process.kill(pid, 'SIGKILL')`（`:57`），不是整棵樹，殺之前不重驗 pid。
- `leave.js:141-144` 在 SessionEnd 不問人就殺，範圍是整台機器，唯一的保護是 15 分鐘年齡。這是「記號唯一就可以自動殺」的現成先例。
- `scripts/reap.js` 預設只列，`--kill` 才殺；`tmp-clean.js` 預設只列，`--apply` 才刪。

**station（`lib/serve.js`、`scripts/station.js`）**
- 真正的伺服器只有 station 一個。`lib/serve.js:133-137` 用 `detached: true` 加 `unref()` 起它，設計上就是要活得比啟動者久。
- 預設 port 28888（`scripts/station.js:116`，我抽查過），`--port` 沒給時被占會改用空 port（`:1460`）；明確給了 port 就直接失敗。
- 每台機器、每個設定目錄一個，所有平行 session 共用（`:14-20`）。沒有 stop 子命令，`--idle` 預設 0（`:118`）。
- 結論：任何任務收工都不能關它。

**suite 與測試站（`lib/suitelock.js`、`scripts/suite.js`、fixture、測試）**
- `tests/station-real-305.test.js:20` 寫死 `PORT = 28893`。啟動函式只聽 stdout 和 `error`（`:28-32`），不看 stderr、不看子程序結束；60 秒計時器到了丟「the fixture station did not start: 」加空字串（`:27`）。也就是 port 被占時，錯誤訊息裡看不到 EADDRINUSE。我抽查 `:14-47`，相符。
- 另一條 `tests/render-gate-plain.test.js:17` 寫死 28894。整個 tests 只有這兩條綁固定 port，其餘約 8 個檔都用 port 0。
- 測試站印的是實際拿到的 port（`focus-station.js:195-196`），`--port 0` 會走到 `listen(0)`，所以改用空 port 在設計上可行；我沒有實跑，build 要確認。
- `scripts/suite.js` 開跑前只查瀏覽器、版本號、機器鎖，不查 port、不查殘留程序，也不呼叫 reap。
- `lib/suitelock.js:27-30` 用 `process.kill(pid, 0)` 判斷持鎖者死活，另加 60 分鐘年齡上限，檔頭 `:7-8` 自己寫明是因為 Windows 會重用 pid。

**skill 與硬停（`skills/fankeel-land/SKILL.md`、`lib/guard.js`）**
- 硬停沒有散文定義，是程式：`lib/guard.js:432-436` 的 `HARD_STOPS`。`delete` 那條涵蓋 rm、rmdir、del、Remove-Item、git reset --hard、branch -d、clean、帶 --force 的 worktree remove，以及 `land.js … clean`，說明文字是「deleting files or branches, or dropping uncommitted work」。`launch` 那條的放行名單裡有 `taskkill`、`tasklist`。沒有任何一條比對 kill 或 Stop-Process。我抽查過這五行。
- `SKILL.md:438-441`：worktree 因未提交檔被拒時，絕不自己加 `--force`。
- 沒有任何 skill 要 controller 在 land 前或收工時檢查還在跑的背景 shell 或 subagent。
- `land-6.md`、`land-11.md` 都已結案，只處理 worktree 與分支，沒碰程序。

**兩份前判決**
- shell-residue `:63` 的 pick：先修 render 收尾，再加預設只列、依 `fankeel-render-` 記號收的工具，掛在 render 開頭與 SessionEnd。
- `:68`「C 不做：指令列裡唯一的 `--user-data-dir` 已經是登記，記 pid 反而會記到重開前那個錯的。」`:70`「之後若出現指令列沒有唯一標記的長活子程序 → 才需要 C。」我抽查 `:62-71`，相符。
- 同一份 `:142` 當時就列出 `focus-station.js`、`mobile-station.js` 是「父 shell 已死的背景伺服器」，`:207` 寫明「不在上面的指令範圍內，要另外確認後再處理」。今天的事故就是這筆沒處理的尾巴。
- write-path 判決 `:73`、`:249-255`：land 成功後刪該任務的 scratch，SessionEnd 刪自己的暫存夾；`:276` 主張擴充既有清理工具、不加第三支腳本。它沒有談程序。

**本機量測（只量不殺；我用同一支查詢重跑過，五個 pid 與父程序死活都相符）**

| pid | 開了多久 | 父程序 | port | 是什麼 |
|---|---|---|---|---|
| 41860 | 約 30 小時 | 活著的 bash | 7841 | 別的專案的 `tune.js serve` |
| 44736 | 約 30 小時 | 活著的 bash | 7842 | 同上 |
| 42424 | 約 30 小時 | 活著的 bash | 7843 | `tune.js serve`，另一個 build 目錄 |
| 42632 | 約 30 小時 | 活著的 bash | 7844 | 同上 |
| 42500 | 約 2 小時 | 已死 | 28888 | 共用的 `station.js serve` |

- node 共 11 個，5 個帶 fankeel 路徑，5 個都占 port，0 個帶 worktree、`--session`、暫存夾或 task 目錄記號。
- 28893 現在沒人占。帶 `fankeel-render-` 的瀏覽器 0 個。
- 四個預覽伺服器的 bash 鏈，最上層的父程序 34372 已不存在：父子鏈在 Windows 上會斷，不能靠它認主人。
- 限制：全機有 160 個程序讀不到命令列，裡面若有相關程序會漏掉。

**長活程序盤點**
- 沒有自己結束方式的只有三類：共用 station（設計如此）、兩支手動可跑的測試站（`focus-station.js`、`mobile-station.js`）、render 被硬殺後留下的瀏覽器（reap 已處理）。
- `tune.js serve` 現在有閒置結束（`FANKEEL_TUNE_IDLE` 預設 7200 秒，`scripts/tune.js:187-191`）。現場那四個 30 小時的來自 `fankeel-dist`，為什麼沒結束我沒查。
- 這位 reader 把 station 預設 port 寫成 7817，原始碼是 28888，已更正。

**外部做法（研究檔 17 頁已開、3 列未開；我抽查了第 3、9、16、17 列與第 43、55 行）**
- GitHub Actions runner：job 開始時設一個每個 job 唯一的環境變數，子程序繼承；job 結束時掃全機，只殺帶這個值的。
- Playwright 的 `webServer`：啟動前先連一下那個 port；有人占著就重用或直接報錯，不空等；結束時關掉自己起的。
- systemd 的 cgroup、Windows 的 Job Object：由作業系統把一組程序圈在一起，最可靠，但 Node 沒有對應的介面。研究者另外指出 libuv 會把非 detached 的子程序放進「父死子亡」的 job，所以測試自己 spawn 的測試站不會漏，漏的是手動起的那種；這一點我沒有抽查。
- `Win32_Process` 沒有環境變數欄位，所以 runner 那種環境記號在純 Node 加 PowerShell 下讀不到。
- 研究者自己標明的缺口：`taskkill /T` 會漏掉父程序已死的後代是推論；Jenkins 的原始碼沒開到。

### 四、怎麼認「是本任務開的」

| 認法 | 對 node 程序可不可靠 | 依據 |
|---|---|---|
| 記下 pid | 不採用 | Edge 重開那條不適用於 node；但 pid 會被重用（`lib/suitelock.js:7-8`、前判決 `:180`），而且 agent 用 Bash 起程序時沒有腳本在場可記 |
| 父子關係 | 不可靠 | 現場的 bash 鏈根與 station 的父程序都已死；reap 也刻意不用（`lib/reap.js:6`） |
| 環境變數記號 | 做不到 | `Win32_Process` 沒有環境欄位；fankeel 也沒設這種變數 |
| 命令列上的任務專屬路徑 | 採用 | worktree 路徑含 session 的八碼、scratch 路徑含任務時間戳，別的任務不會有；列舉、比對、關在同一次掃描內完成，pid 只當這一次的把手 |

誠實的限制：agent 若用相對路徑起程序（`node tests/fixtures/focus-station.js`），命令列上沒有任務路徑，就認不出來，只會出現在「只列」那一段。現場 5 個裡 0 個帶記號，所以收工自動關的實際命中數預期不高；真正減少殘留的是源頭那幾項。

前判決的翻案條件「出現指令列沒有唯一標記的長活子程序 → 才需要登記簿」，測試站正好符合前半句。這次的處理是讓它不再長活（閒置就結束），所以登記簿仍然不必做。

### 五、和硬停規則的關係

- 字面上：四類硬停是 push、刪檔或分支或丟掉未提交的工作、merge、啟動程式。殺程序不在裡面，`taskkill` 還被明列為不算啟動程式。
- 精神上：硬停保護的是「救不回來的東西」。命令列帶本任務 worktree 路徑的程序，它依附的目錄下一行就要被刪，而刪目錄這件事（`land.js clean`）本身已經是刪除類、已經經過人同意。關掉它損失的比已同意的還少。
- 認不出主人的程序可能是另一個 session 正在用的。替別人決定就違反精神，所以只列，由人決定。
- 不變的：worktree 有未提交檔時不加 `--force`；共用 station 不碰。

### 六、比較表

| 方案 | 做什麼 | 擋得住今天的 28893 嗎 | 會不會關錯 | 結論 |
|---|---|---|---|---|
| A 收工全殺 | 任務相關的一律關 | 不能，測試在收工之前 | 會；現場 5 個全不是本任務的 | 不採用 |
| B 只列不殺 | 收工前印清單 | 不能 | 不會 | 併入：認不出主人的走這條 |
| C 混合 | 認得出的自動關，其餘列 | 不能 | 低 | 採用，作為收工那一步 |
| D 改在源頭 | 會起程序的腳本自己收；測試不搶固定 port | 能 | 不會 | 採用，先做 |
| E 什麼都不加 | 維持現狀 | 不能 | 不適用 | 不採用：land 整條鏈沒有程序步驟，測試站沒有結束方式 |
| 借：Playwright `webServer` | 啟動前查 port，被占就明說；結束關自己起的 | 能 | 不會 | 借給兩條測試：改空 port，啟動失敗當場報 |
| 借：GitHub Actions runner 的追蹤記號 | job 結束時只殺帶本 job 記號的 | 不能單獨擋 | 不會 | 借原則；記號改用命令列上的任務路徑，因為 Windows 讀不到別人的環境變數 |
| 借：租約與到期（前判決已借給預覽伺服器） | 沒人用就自己結束 | 部分：十分鐘內仍會撞 | 不會 | 借給兩支測試站 |
| systemd cgroup、Windows Job Object | 作業系統圈住整組程序 | 能 | 不會 | 不借：Node 沒有介面 |

### 七、pick 的內容

**第一步，源頭（單獨發的話是 patch）**
1. `tests/fixtures/focus-station.js`、`mobile-station.js`：預設閒置一段時間自己結束（數字由 build 定，十分鐘是建議值）。
2. `tests/station-real-305.test.js`、`tests/render-gate-plain.test.js`：傳 `--port 0`，從測試站印出的網址讀實際 port；`:41`、`:46` 用到 `PORT` 的地方一起改。這一項是今天案例的確定擋點：測試不再需要 28893，誰占著都不相干。
3. 兩條測試的啟動函式：聽子程序的結束與 stderr，啟動失敗立刻丟出原因。
4. `agents/fankeel-implementer.md` 加一句：回報前關掉自己起的伺服器與背景 shell，還在跑的寫進回報。

**第二步，收工（minor）**
1. `lib/reap.js`：列舉可以包含 `node.exe`，比對可以用「命令列含某個路徑」。不加第三支腳本。
2. `scripts/land.js` 的 `clean`，在 `:93` 的 `git worktree remove` 之前：命令列帶本任務 worktree 路徑或 scratch 路徑的程序，關掉並逐行印出；其餘帶 fankeel 路徑的 node 程序印成清單（pid、開了多久、port、父程序死活），註明沒關。共用 station 標成共用。
3. 背景 shell 與還在跑的 subagent：腳本看不到，由 controller 在收工前自己停。

**各類東西的處理**

| 類別 | 收工時 |
|---|---|
| 程序，命令列帶本任務路徑 | 自動關，印出來 |
| 程序，帶 fankeel 路徑但認不出任務 | 只列 |
| 共用 station | 不碰 |
| port | 不另外處理；程序關了就放掉，測試改用空 port |
| 背景 shell、subagent | controller 自己收；implementer 回報前自己關 |
| worktree、分支 | 現有機制，不加 `--force` |
| 暫存 | 現有機制 |

**版本**：兩步一起 land 是 minor。只做第一步是 patch。

### 八、沒查到或沒驗證的

- 「程序還在 worktree 裡跑會讓 `git worktree remove` 在 Windows 上失敗」是推論，沒有實測。
- `--port 0` 經測試站走到 `listen(0)` 沒有實跑。
- `tests/render-gate-plain.test.js` 的收尾段、`station-mobile-gate-detail.test.js` 是否真的起測試站，沒讀。
- 沒有 worktree 的任務收工時是否也會跑 `land.js clean`，沒查；`task.js down` 在 skill 裡的呼叫點 reader 沒找到。
- Claude Code 是否把 session id 環境變數傳給 Bash 起的程序，未證實。
- 關掉 node 之後外層的 bash 鏈會不會自己結束，是推論。
- `context.js add` 被 hook 擋下（唯讀 agent 不可寫檔），我沒有重試。後續階段會再用到的事實，請 controller 代記：
  - `scripts/land.js:93` — clean 沒有程序步驟；worktree remove 失敗即整個中止（`:94`、`:110`）
  - `skills/fankeel-land/SKILL.md:400` — `land.js clean` 排在兩次測試之後
  - `tests/fixtures/focus-station.js:191` — `idleMs: 0`，只認 SIGINT/SIGTERM；`:195-196` 印實際 port
  - `tests/station-real-305.test.js:20` — 寫死 28893；`:27-32` 只看 stdout，60 秒逾時
  - `lib/reap.js:12` — 只列舉瀏覽器；`:57` 用 `process.kill` SIGKILL
  - `lib/guard.js:434` — 刪除類硬停不含殺程序；`:436` `taskkill` 在放行名單
  - `scripts/station.js:116` — station 預設 port 28888，全機共用

相關檔案：
- `F:/ymlab/fankeel/scripts/land.js`
- `F:/ymlab/fankeel/lib/reap.js`
- `F:/ymlab/fankeel/tests/fixtures/focus-station.js`
- `F:/ymlab/fankeel/tests/fixtures/mobile-station.js`
- `F:/ymlab/fankeel/tests/station-real-305.test.js`
- `F:/ymlab/fankeel/tests/render-gate-plain.test.js`
- `F:/ymlab/fankeel/lib/guard.js`
- `F:/ymlab/fankeel/skills/fankeel-land/SKILL.md`
- `F:/ymlab/fankeel/agents/fankeel-implementer.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-10-agent-shell-residue.md`
- `F:/ymlab/fankeel/.fankeel/build/task-20261110T230858/scratch/research-job-process-cleanup.md`
