---
judged: 2026-11-13T08:16:02.227Z
model: fable 5.2
agent: fankeel-judge
task: "多 session 同專案平行 ask 會不會撞檔、能否自動化（判官）"
session: 9d7e05f6-7a12-4508-b91a-edbcc1f65b83
stage: survey
human: no
---

# record: docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md

## Question

record: docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md

# 88 — 用實際紀錄看：近期同時開的 session 真的撞過嗎？「同時開就一律開 worktree」適不適合每個專案？

## Question

上一份判決（record 那行）的 pick 是：不改預設，只讓 guard 在同一棵樹有 live 鄰座時攔「動整棵樹」的 git 指令（checkout/switch、stash、reset --hard、clean、`add -A`、`commit -a`）。它問使用者：「同時開兩個以上 session 時，小任務也要各開 worktree 嗎？」

使用者原話回答（不在選項內）：
「那你再分析近期同時間開啟的相同任務 去分析看看 因為不是每個專案都適合這樣子做 除非我們是 ANTHROPIC CLAUDE 用 SCION」

使用者選「帶我的回答重問判官」，沒有額外補充。

所以這次要回答：
1. **拿資料說話**：近期（至少最近 14 天）在**同一個專案**裡**時間重疊**的 session 有哪些？每組重疊的 session 各做什麼任務、碰了哪些檔（claims／git 改動），有沒有真的交集、撞出事（同檔被兩邊改、commit 落錯分支、merge 後才紅、被吃掉的未提交改動）？算出：重疊組數、其中有檔案交集的組數、真的出事的組數。fankeel 這個 repo 一定要看；registry root `F:\ymlab` 底下其他有 `.fankeel/sessions` 的專案也看（至少列出各專案重疊的次數）。
2. **「不是每個專案都適合」**：從資料歸納，哪些專案特性讓「同時開就一律開 worktree」划算或不划算（suite 長度、有沒有 build 步驟／node_modules／大型資料檔、是否 monorepo、每次改動是不是都要 bump 版本、是否需要跑起 dev server）。給出一條可以機械判斷的規則，或說明為什麼該交給每個專案的 profile。
3. **「除非我們是 Anthropic Claude 用 SCION」**：使用者指的大概是某個大量平行開 agent、每個 agent 各自隔離的做法或工具名稱（拼法可能不準）。判官不要猜它的內部細節；只在資料與 repo 內查得到時引用，查不到就在 `unread:` 寫明，並把使用者的意思理解為「只有大規模平行時才值得每個都隔離」來處理。
4. 最後仍收斂成單一 `pick:`：上一份 pick 要不要改、改成什麼（例如：維持窄版閘；或加一個「偵測到鄰座才開 worktree」的 profile 值讓專案自選；或其他）。

## Options

- **A. 維持上一份 pick**（只攔動整棵樹的 git 指令），資料顯示真實撞擊太少，不值得更多。
- **B. 窄版閘 + 新的 `worktree` 值**（例如 `neighbour`：起任務時同一棵樹有 live 鄰座才開 worktree），各專案在 profile 自選，fankeel 本身設不設由資料決定。
- **C. 依專案特性自動決定**（由 `task.js profile suggest` 依 suite 時間／專案型態建議 worktree 值），不新增執行期邏輯。
- 其他也可，但要收斂成一個 pick。

## Background

- 上一份判決全文：`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-parallel-sessions-collide.md`（含 18 列的撞檔現況表、第 17 列殭屍鄰座問題 `lib/live.js:149`）。
- 決定頁 `docs/03-decisions/2026-11-07-worktree-bounded.md`：否決 `worktree: true`（40 筆裡 39 筆小改、每筆多一次合併加約六分鐘 suite）。
- registry：`F:\ymlab\fankeel\.fankeel\sessions\*.json`（目前 573 個檔），每個檔有任務、stage、claims、時間戳、worktree/checkout 欄位；`.fankeel/sessions` 也可能存在於 `F:\ymlab` 下其他專案。
- 對話紀錄：`C:\Users\user\.claude\projects\<slug>\*.jsonl`（fankeel 的 slug 是 `F--ymlab-fankeel`），`node F:/ymlab/fankeel-dist/scripts/sessions.js --project <slug>` 可列 session；`scripts/conversation.js` 可讀單一 session。
- git：`git log --since=2026-10-30 --format='%h %ad %s' --date=iso`、`claude/*` 分支、`merge:` / `fix: ... post-merge` 類 commit。
- 使用者記憶：`fankeel-shared-checkout-branches.md`（鄰座 commit 落到你的分支）、`fankeel-release-every-change.md`（每改必 bump + plugin update）。
- 環境變數 `CLAUDE_CODE_CHILD_SESSION` 在這個 shell 裡有設；跑會開 claude CLI 的探測前要清掉（使用者記憶 `child-session-marker-no-transcript.md`），單純讀檔不受影響。

## Read

- `F:\ymlab\fankeel\.fankeel\sessions\`（全部）與 `F:\ymlab\*\.fankeel\sessions\`、`F:\ymlab\SBIR\ProjectWorkspace\**\.fankeel\sessions\`
- `F:\ymlab\fankeel-dist\scripts\sessions.js`、`lib/live.js`、`lib/registry.js`（欄位意義、時間戳怎麼算存活區間）
- fankeel repo 近 14 天 git log 與分支
- 上一份判決與 2026-11-07 決定頁

## What counts as an answer

- 一張重疊表：專案 × 重疊組數 × 有檔案交集的組數 × 真的出事的組數（每一件出事附 commit 或 session id 證據）。只列讀到的。
- 一張專案特性表：專案 × suite 時間 × 每次改動是否 bump × 其他影響 worktree 成本的因素 × 建議的 worktree 值。
- 半開放題：先把名詞換成動詞，再借一兩個其他領域的做法（例如 Git 的 sparse checkout、資料庫的 adaptive locking、OS 的 copy-on-write），點名借的是哪個做法，最後仍收斂成單一 `pick:`。
- `pick:` 要說改哪些檔／哪個 profile key、fankeel 本身的 profile 設什麼值。

## Answer shape

七個欄位（`ask human:` 最後；不需問就寫 `nothing`），然後 `## 白話`（≤600 字，繁體中文），然後 `## Summary`（含兩張表）。

## Answer

pick: 維持上一份的窄版閘（改 `lib/guard.js`、`hooks/guard.js` 加測試），不新增 `worktree` 值，不改 `task.js profile suggest`；fankeel 的 `.fankeel/profile.json` 留 `worktree: bounded`；只多做一件文件事，把「三個條件都過才值得每個任務各開 worktree」寫進 `docs/03-decisions/2026-11-07-worktree-bounded.md` 當重開條件。
why: fankeel 的 registry 在 2026-10-30 到 11-13 有 109 個 session、123 組時間重疊、84 組在同一個 checkout、12 組碰過同一個檔。15 天裡 13 天有重疊，所以「旁邊有人才開」在 fankeel 幾乎等於每次都開，也就是 11-07 否決過的 `worktree: true`。
git 查到 11 件事故（7 件確定、4 件可能）。共用 checkout 造成 6 件，其中 2 件只是月紀錄檔多帶一行。分支合回造成 5 件：4 次衝突、1 次合併後才紅四個測試。隔離這條路的事故沒有比較少，而且比較重。
窄版閘對得上的是 2 件「提交時掃進別人檔案」。主 checkout 的 reflog 在視窗內 0 次切分支，所以切分支那一項目前只是保險。
其他專案用不上新值：SBIR/ProjectWorkspace 有 40 個 session、25 組重疊、1 組同檔，但根目錄不是 git repo，裡面的 Trovara 要 `.venv`、`node_modules`、`.env`。沒有一個專案同時「常有鄰座」又「開 worktree 便宜」。`profile suggest` 現在也讀不到測試時間，這個數字沒有任何檔記著。
抽查有三處不合。讀者說記憶檔第 8 行寫 10-16 事故，那句其實在第 11 行，內容相符。對話紀錄算出的 fankeel 數字（13 個 session、2 組）我重算相同，但不能用：registry 指到的 53 個紀錄檔只剩 3 個。上一份判決寫「升版零重複」不成立，commit 421019228 就是一次。
would flip if: 出現一個專案同時符合三個條件（根目錄是 git repo、剛 checkout 不用裝東西就能跑測試、合回主線不必升版也不必重跑長測試），而且常有鄰座。那時改成加 `neighbour` 這個 `worktree` 值給它用，並先修殭屍鄰座的存活判定。
版號被鄰座蓋回的事再出現第二次（現在是 105 次升版裡 1 次）。那時照上一份判決第 77 行，先給 `scripts/land.js` 加鎖，再做窄版閘。
unread: SCION 是什麼：repo、dist、使用者記憶、對話紀錄都沒有寫，只有今天這句引用；沒有上網查，照 brief 當成「大規模平行才值得每個都隔離」處理。
`.fankeel/build/` 底下的事故敘述只列了檔名，沒讀內容。
對話紀錄裡 `git stash`、`reset --hard`、`checkout`、`add -A`、`commit -a` 各出現在幾個 session：讀者被 hook 擋下，沒算出來，只算到 `git cherry-pick` 出現在 112 個檔裡的 8 個。
Trovara、ils-bench 等其他專案的 git log 沒有查事故，它們的測試時間也沒有量到。
fankeel 的測試時間只有決定頁寫的「六分鐘」，沒有找到量測紀錄。
`scripts/version.js` 沒讀，所以版號怎麼被蓋回只有 commit 訊息可據。
各 worktree 自己的 reflog 沒讀。未提交就被吃掉的改動，git 看不到。
brief 點名的檔我自己一個都沒有整檔讀。
delegated: fankeel 的 `.fankeel/sessions/*.json` 全部，加 dist 的 `lib/registry.js`、`lib/live.js`、`scripts/sessions.js`（opus）。
使用者家目錄 `.claude/projects/` 下所有 ymlab 專案的 `*.jsonl`，加 `scripts/sessions.js`（sonnet）。
fankeel 的 git log、分支、worktree 清單、主 checkout reflog（opus）。
`docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md`、`docs/03-decisions/2026-11-07-worktree-bounded.md`，加兩個資料夾裡提到 worktree 的其他頁的清單（sonnet）。
`lib/profile.js`、`scripts/task.js`、`lib/guard.js`、`lib/live.js`、`lib/release.js`、`skills/fankeel-build/SKILL.md`、`tests/` 的 worktree 測試清單，加 `task.js profile show` 與 `profile suggest` 的輸出（sonnet）。
使用者記憶 `fankeel-shared-checkout-branches.md`、`fankeel-release-every-change.md`、`fankeel-worktree-root-trap.md`，加 SCION 與事故字眼的搜尋（sonnet）。
ymlab 底下其他 11 個 `.fankeel/sessions` 資料夾，加 `lib/registry.js`、`hooks/leave.js`（sonnet）。
ymlab 底下 30 個有 `.fankeel` 的專案的 `package.json`、`.gitignore`、`docker-compose`、profile、git log（sonnet）。
checklist: 1 registry 欄位怎麼算存活區間——answered（`started`、`updated`、`ended.at`、`claims`、`worktree.path`、`checkout`）。
2 fankeel registry 的重疊組數與同檔組數——answered，我重算得到同一組數字。
3 對話紀錄算出的實際同時活動——SBIR answered；fankeel not answered，紀錄檔大多不在了。
4 fankeel 近 14 天 git 裡的事故——answered，限 git 看得到的。
5 上一份判決的 pick、表、翻盤條件——answered。
6 11-07 決定頁的值與重開條件——answered，頁上沒有重開條件。
7 新值或 suggest 規則要改哪裡、fankeel 現值——answered。
8 記憶檔裡已記的事故——answered，行號差三行。
9 SCION——answered：本機沒有任何來源說明它。
10 其他專案的重疊次數——answered。
11 各專案影響 worktree 成本的特性——部分 answered，fankeel 以外的測試時間未知。
cold read: 未派，因為 ask human 是 nothing，沒有題目可讀。
ask human: nothing

## 白話

建議照原案做：旁邊有別的 session 時，只攔下會動到整個資料夾的 git 指令。不做「旁邊有人就自動開一份獨立工作區」。
這像共用廚房。fankeel 這兩週有 13 天都有人同時在煮，「有人就各蓋一間廚房」等於每次都蓋。
紀錄裡 109 個 session 有 123 組時間重疊，其中 12 組碰過同一個檔。
真的出事 11 件。共用造成 6 件，多半幾分鐘重做就好。分開做再合回來造成 5 件，包含四次衝突和一次合併後才紅。
另一個常同時開的 SBIR 工作區不是 git 倉庫，裡面的專案還要先裝套件，獨立工作區開了也跑不起來。
所以 fankeel 維持「大改才開獨立工作區」，另外把「哪種專案才值得每件事都分開做」的三個條件寫進決定頁。

## Summary

### 一、重疊表（只列讀到的）

視窗是 2026-10-30 到 2026-11-13，台北時間。區間的算法：起點是 `started`，終點依序取 `ended.at`、`updated`、檔案修改時間。兩個區間交集滿 1 分鐘算一組。

| 專案 | 視窗內 session | 時間重疊組數 | 同一 checkout 的組數 | 碰過同一檔的組數 | 真的出事 |
|---|---|---|---|---|---|
| fankeel | 109 | 123（滿 10 分鐘的 119；連成 23 群；15 天裡 13 天；同一刻最多 8 個） | 84（另外 39 組至少一邊在 worktree） | 12（下限） | 11 件，7 件確定、4 件可能，見第二節 |
| SBIR/ProjectWorkspace | 40 | 25（滿 10 分鐘的 21；去掉超過 24 小時的 session 剩 11；9 天；同一刻最多 3 個） | 25 | 1 | 沒查到；根目錄不是 git repo，Trovara 的 git log 沒讀 |
| ymlab 根目錄自己的 registry | 6 | 1（去掉長 session 後 0） | 1 | 0 | 沒查到 |
| claude-kit | 1 | 0 | 0 | 0 | 0 |
| 其餘 8 個有 registry 的專案（EMU3000_Web、KilnPC、Latex/production、School_ClassProjects 下四個、sec-test） | 0 | 0 | 0 | 0 | 0 |

讀這張表要注意四件事。

- 區間把閒置也算進去。fankeel 有 33 個 session 的區間長 6 到 24 小時。12 組同檔裡有 7 組重疊超過 13 小時，只有 5 組重疊在 17 到 269 分鐘之間。真的同時在改的組數比較接近 5。
- `claims` 只記 Edit 和 Write，上限 60 筆（`lib/registry.js:59`），Bash 寫的檔不在裡面。所以 12 是下限。
- 「同一件任務被兩個 session 做」各只有 1 組。fankeel 是 session 4cadf701 與 session c7f8ac1e，標題都是「主控模型評估：Opus 5.5 改 Fable 5.2 Medium」，共同 22 個檔。SBIR 是 session a9559c4c 與 session d1743179，兩邊都在整理 10-30 的會議逐字稿，寫到同一份會議摘要。這種重工，開 worktree 也救不了，只是把撞車延到合併那一刻。
- 對話紀錄的算法是把每個 session 的時間戳記切成 10 分鐘一格，看哪些格子有兩個以上的 session。SBIR 的結果可用：29 個 session、24 組共用過格子、466 格裡 75 格（16%）有鄰座、同一格最多 3 個。fankeel 的結果不可用：只有 13 個 session 還有視窗內的時間戳記。我查了 registry：109 個裡 56 個沒有紀錄檔欄位，剩下 53 個指到的檔只有 3 個還在。

### 二、fankeel 的 11 件事故

| 編號 | 日期 | 證據 | 發生什麼 | 來自哪一邊 | 窄版閘擋得到嗎 |
|---|---|---|---|---|---|
| 1 | 11-02 | commit 896ad7320 | 鄰座 session 留下紅測試，使用者在 land 關卡選由這邊修 | 共用 | 否 |
| 2 | 11-07 | commit 074ec401d，重做成 commit a7af305e1 | 升版的 commit 掃進 13 個未追蹤檔（可能） | 共用 | 是 |
| 3 | 11-10 | commit 421019228 | 鄰座的 0.194.1 升版晚一步落地，把 0.195.0 蓋回去，只好再升一次 | 共用 | 否，要靠落地排隊 |
| 4 | 11-10 | commit f85af3690 | 月紀錄檔帶到 session d206b0e7 先加的一行 | 共用 | 否，無害 |
| 5 | 11-11 | commit eea8195ed | 同上，帶到 session 8a936b78 加的一行 | 共用 | 否，無害 |
| 6 | 11-11 | commit 768e25e79，重做成 commit 097650662 | 掃進 `.claude/agents/*.md` 和一支暫存腳本（可能） | 共用 | 是 |
| 7 | 11-10 | commit d8b654704 | 合併時 2 個檔衝突，另有 TODO 編號撞號（可能） | 分支合回 | 否 |
| 8 | 11-11 | commit 485805b37 | 解版號衝突時取了 main 那邊，丟掉 weekly skill 的一行 | 分支合回 | 否 |
| 9 | 11-13 | commit a15381dfe | 訊息寫「five conflicts」，分支活了約 18 小時 | 分支合回 | 否 |
| 10 | 11-13 | commit 1cc1b6fac | 4 個檔衝突，分支活了約 15 小時（可能） | 分支合回 | 否 |
| 11 | 11-13 | commit 932531847，接著 commit 26b8f58e9 | 合併後才紅四個測試；分支 6 小時內 main 多了 50 筆 | 分支合回 | 否 |

第 1、3、4、8 件我自己讀了 commit 訊息，內容和讀者說的一致。其餘只有讀者讀過。

git 以外還記著三件。10-16 鄰座把 commit 打到別人開的分支（記憶檔，視窗之前）。11-09 五個 session 卡在等鄰座握著的檔（`docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md:25`）。11-12 worktree 裡的腳本帶 `--root` 寫進主樹（記憶檔 `fankeel-worktree-root-trap.md`），這一件屬於隔離那一邊。

比例是這樣：共用那邊 6 件，對 95 個在主 checkout 的 session。分支那邊 5 件，對 14 個 worktree session；視窗內 21 次合併有 6 次留下衝突 diff。這兩個比例不能直接比，因為進 worktree 的本來就是比較大的任務。但它足以說明一點：在一天 41 到 280 筆 commit、每次改動都要升 18 個版本檔的 repo 裡，多開一條分支本身就會出事。

其他數字：視窗內 2068 筆 commit、105 次升版、21 次合併（後兩個我自己數過）。主 checkout 的 reflog 有 0 次切分支、696 次 cherry-pick、14 次 reset。讀者判斷 cherry-pick 是成批落地，不是補救，這是推論。

### 三、專案特性表

| 專案 | 測試與時間 | 每次改動升版 | 新開的 worktree 缺什麼 | build 或 dev server | 大型忽略資料 | monorepo | 14 天 commit／session | worktree 現值 | 建議值 |
|---|---|---|---|---|---|---|---|---|---|
| fankeel | `node --test`，約六分鐘，worktree 任務要跑兩次 | 是，18 個檔，合回 main 才升 | 不缺 | 無 | 無 | 否 | 2067／111 | `bounded` | 不變 |
| SBIR/ProjectWorkspace 根目錄 | 無 | 無 | 不是 git repo，開不了 | 無 | 無 | 多個 repo 的外層資料夾 | 無／41 | 未確認 | `false` |
| Trovara | pytest 加 vitest，時間未知 | 否 | `backend/.venv`、`frontend/node_modules`、`.env` | vite dev；docker 的 Postgres 17120、Redis 17121 | `video/` 691MB | 否 | 823／0 | 未設 | `false` |
| ils-bench | pytest，時間未知 | 否 | `.venv` 117MB、`.host-models` 124GB | `start.sh`、`run.sh` | `.host-models` 124GB、`data/` 249MB | 否 | 24／0 | 未設 | `false` |
| Jussay-ASR | pytest，時間未知 | 否 | `.venv`，要先 `uv sync` | 無 | `runs/` 192MB | 否 | 9／0 | 未設 | `false` |
| claude-kit | 沒有測試 | 否 | 不缺 | 無 | 無 | 否 | 5／1 | 未設 | `false`，沒有鄰座 |
| SynologyDriveClientBlacklist | 只有 `tests/` 資料夾 | 否 | 不缺 | `build.ps1` | 無 | 否 | 3／0 | 未設 | `false`，沒有鄰座 |
| 其餘 23 個 | 14 天 0 筆 commit | 未查 | 未查 | 未查 | 未查 | 未查 | 0 | 未查 | 不動 |

Trovara 那兩個 port 我開檔看過，是預設值，可以用環境變數改。所以讀者說的「兩個 worktree 不能同時跑」要改成「要各自設 port 才能同時跑」。`video/` 那行忽略規則、`.venv`、`node_modules` 的存在，以及 SBIR/ProjectWorkspace 沒有 `.git`，我都確認了。

### 四、可以機械判斷的規則

三個條件都過，才值得每個任務各開 worktree：

1. session 的根目錄是 git repo。
2. 剛 checkout 出來不用裝任何東西就能跑測試，也就是 `.gitignore` 裡沒有測試要用的相依或資料。
3. 合回主線很便宜：不必升版號，也不必再跑一次長測試。

另外要有好處可拿：常有鄰座，但不是永遠有鄰座。

套到現有專案：fankeel 過第 1、2 條，第 3 條不過，而且鄰座幾乎永遠在。Trovara 第 2 條不過，它的 session 又開在不是 git repo 的外層工作區。claude-kit 和 SynologyDriveClientBlacklist 三條都過，但沒有鄰座。所以現在沒有任何專案會用到新值。

為什麼交給各專案的 profile 就夠：`worktree` 這個 key 已經有 `true`、`false`、`bounded`、`architectural` 四個值（`lib/profile.js:104`），判斷在 `wantsWorktree`（`lib/profile.js:429`，我讀過），讀者說只有 `scripts/task.js:691` 在讀它。每個專案本來就能自己選。缺的只是「有鄰座」這個觸發條件，而它現在沒有使用者。

為什麼不讓 `profile suggest` 自動建議：它現在讀的是 git 的合併訊息、remote、最近 50 筆 commit 標題、registry 的 land 與 class 紀錄（`lib/profile.js:587-664`），從不建議 `worktree`。規則要的測試時間沒有任何檔記著，`.fankeel/suite.json` 只有夜間指令清單。要做就得先加量測，而今天它對每個專案的答案都是「維持現狀」。

### 五、借來的做法

先把名詞換成動詞。問題不是「要不要 worktree」，而是「什麼時候複製一份來改，什麼時候在原地改，合回時誰擋誰」。

- 借資料庫的 adaptive locking：先用便宜的做法，量到衝突率過門檻才升級成重的隔離。這裡量的是共用那邊的事故對合回那邊的事故，現在是 6 件對 5 件，沒有過門檻。
- 借作業系統的 copy-on-write：真的要寫、而且寫得多才複製。fankeel 現在的 `bounded`（大改才開）就是這個。「旁邊有人就複製」在 15 天裡 13 天有人的地方，等於永遠複製。
- 窄版閘沿用上一份借的多粒度鎖，不變。

使用者說的大規模平行是另一種規模。兩兩相撞的組數大約隨 session 數的平方長，而且那種規模沒有人在旁邊回答確認。fankeel 同一刻最多 8 個（含閒置），SBIR 最多 3 個，84 組裡 12 組同檔，人還答得過來。

### 六、給窄版閘的兩點補充

- 資料支持的是「提交時掃進別人檔案」這一項（第 2、6 件，加上上一份判決記的 11-11 那次）。切分支那一項 14 天內在主 checkout 沒有發生過。兩項共用同一份分類，一起做不多花工，但測試先顧前者。
- 不帶路徑的 `git add -u` 會把鄰座改到一半的已追蹤檔一起收進來，效果和 `commit -a` 相同。上一份的清單沒列它，使用者記憶裡的升版做法又正好用它。這是我的推論，沒有事故佐證，實作時請決定要不要列入。

### 七、抽查結果

- registry 的數字：我用同樣定義重算，109、123、119、84、39、12、14 全部相同。
- 對話紀錄的數字：重算得到 13 個 session、2 組、210 格裡 11 格，和讀者的 13、2、209、10 幾乎相同。但來源不完整，見第一節。
- commit：4 筆訊息、21 次合併、105 次升版都相符。
- 上一份判決第 70 行的 pick 和第 77 行的翻盤條件相符。第 73 行寫「13 次升版、零重複」，和 commit 421019228 不合。
- `lib/profile.js:429` 的 `wantsWorktree` 相符。
- 記憶檔的 10-16 事故句在第 11 行，不在讀者說的第 8 行，內容相符。
- SBIR 那組同檔：兩個 session 檔裡都找得到那份會議摘要的路徑。

三條事實已寫進這個任務的 context.md（第 5 到 7 筆）。

### 相關路徑

- `F:\ymlab\fankeel\.fankeel\build\ask\88-parallel-sessions-overlap-brief.md`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-parallel-sessions-collide.md`
- `F:\ymlab\fankeel\docs\03-decisions\2026-11-07-worktree-bounded.md`
- `F:\ymlab\fankeel\lib\profile.js`
- `F:\ymlab\fankeel\lib\registry.js`
- `F:\ymlab\fankeel\.fankeel\sessions\`
- `F:\ymlab\SBIR\ProjectWorkspace\.fankeel\sessions\`
- `F:\ymlab\fankeel\.fankeel\build\task-20261113T073612\context.md`
- `F:\ymlab\fankeel\.fankeel\build\task-20261113T073612\scratch\ov.js`（兩個讀者先後寫了同名腳本，留下的是後寫的那支）
