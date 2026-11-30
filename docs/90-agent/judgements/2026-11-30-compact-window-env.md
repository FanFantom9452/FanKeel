---
judged: 2026-11-30T14:19:36.494Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 5fa3f83c-9845-4cb5-8627-9713b8bf5bd1
stage: ask
human: no
---

# 另一台電腦上 /autocompact 350k 沒生效：環境變數 CLAUDE_CODE_AUTO_COMPACT_WINDOW 該不該拿掉、怎麼設才對？

## Question

# 另一台電腦上 /autocompact 350k 沒生效：環境變數 CLAUDE_CODE_AUTO_COMPACT_WINDOW 該不該拿掉、怎麼設才對？
related: docs/03-decisions/2026-10-12-compact-at.md, docs/03-decisions/2026-10-12-init-compact-window.md, docs/90-agent/reports/2026-10-12-compact-window-probe.md, docs/90-agent/reports/2026-10-05-compact-probe.md

## Question

使用者（2026-11-30）貼來另一台電腦上 Claude 的回覆，逐字：
「你剛才下的 /autocompact 350k 沒有生效，因為系統已經設了環境變數 CLAUDE_CODE_AUTO_COMPACT_WINDOW，它的優先權比較高。要改這個設定，得先把那個環境變數拿掉。」
並說「其他電腦的」。

要判的：在那台電腦上該怎麼處理，fankeel 這邊要不要改什麼？

Options:
- A. 環境變數是 fankeel 自己早期（10-12 決定，init 寫進 `<configDir>/settings.json` 的 `env`）留下的；在那台電腦把 settings.json 的 `env.CLAUDE_CODE_AUTO_COMPACT_WINDOW` 改成 350000（或刪掉），fankeel 不用改。
- B. 同 A，另外 fankeel 要補：`compact-window.js` / init / `task.js profile` 在發現整機變數和 `compact.at` 不一致時說出來（或提供一鍵同步到 profile 的值），免得每台電腦都踩一次。
- C. 拿掉環境變數，以後只用 `/autocompact`（主機內建指令）管視窗，fankeel 的 `compact.at` 與 `compact-window.js` 退場或改成呼叫它。
- D. 其他，有證據就提。

## Background

這台電腦（不是使用者說的那台）的現況：
- `~/.claude/settings.json` 第 3 行：`"CLAUDE_CODE_AUTO_COMPACT_WINDOW": "350000"`（在 `env` 裡）；session 環境變數也是 350000，另有 `DISABLE_MICROCOMPACT=1`。
- profile：`compact.at 350000 (project)`。
- `scripts/compact-window.js` 有 `show / set / sync <at> / decline`；註解說 `sync` 只在變數與 `<at>` 不同時執行 `set`，`{ keep: true }` 時不覆寫既有值。誰呼叫 `sync`、何時呼叫，請查（hooks/、lib/、scripts/、skills/fankeel-init）。
- `lib/context.js:145` 也讀這個變數名。
- 10-12 第一份決定讓 init 寫 settings.json（建議 450000）；同日 `compact-at` 決定取代成 profile 的 `compact.at`，「不再寫使用者的 settings.json」。但這台電腦的 settings.json 仍有它，可能是更早寫的，或後來 `sync` 又寫回。請查實際是哪條路寫的。
- `/autocompact` 是主機（Claude Code 2.1.330 desktop）的內建指令；那台電腦的 Claude 說環境變數優先於它。這點無法在那台電腦上驗，請以本機能查到的（主機文件、changelog、`claude.exe` 字串或實測說明）判斷可信度，查不到就說不知道。

## Paths to read

- F:/ymlab/fankeel-dist/scripts/compact-window.js
- F:/ymlab/fankeel-dist/lib/context.js（WINDOW 附近）
- F:/ymlab/fankeel-dist/hooks/（grep compact-window、sync、AUTO_COMPACT）
- F:/ymlab/fankeel-dist/skills/fankeel-init/SKILL.md（壓縮那一步）
- docs/03-decisions/2026-10-12-compact-at.md、docs/03-decisions/2026-10-12-init-compact-window.md
- C:/Users/user/.claude/settings.json（只看 env 一段）
- git log -S"compact-window" --oneline 於 F:/ymlab/fankeel（看 sync 何時加入）

## What counts as an answer

一個 pick（A–D），加上使用者在那台電腦上要做的確切步驟（哪個檔、哪一行、改成什麼，或一條 PowerShell 指令），以及 fankeel 要不要開 TODO。`/autocompact` 與環境變數誰優先，若查不到證據就標未知。

## Answer shape

七個欄位，`ask human:` 最後；`## 白話` ≤600 字，繁體中文。

## Answer

pick: B — 那台電腦把 `%USERPROFILE%\.claude\settings.json` 的 `env.CLAUDE_CODE_AUTO_COMPACT_WINDOW` 改成 `"350000"`（已經是就不動，不要用刪的）再整個重開 Claude；fankeel 開一張 TODO，補「數字不一致時說出來」和文件。
why: 主機自己就說變數優先：本機 claude.exe 2.1.332 有字串「CLAUDE_CODE_AUTO_COMPACT_WINDOW is set and takes precedence. Unset it to change this setting.」，算視窗時先讀變數再讀設定；官方文件同說法（研究員引述，我沒自己開網頁）。
變數是 fankeel 寫的：唯一的寫入者是 `task.js start`（F:/ymlab/fankeel-dist/scripts/task.js:873-875）。這台的 `settings.json.fankeel-bak`（10-19）還留著 450000，就是它先寫 450000、後來改寫成 350000 的痕跡。
刪掉留不住：變數不在時，下次開任務會補回 350000（F:/ymlab/fankeel-dist/scripts/compact-window.js:98-101），所以 C 不成立；`compact.at` 另外驅動 fankeel 自己的壓縮 hook，不靠 `/autocompact`。
A 不夠：數字不同但走「保留既有值」時，start 完全不出聲（task.js:877-882），`show` 不比對 `compact.at`，指南和 init 沒有一句提到 `/autocompact` 會被擋。
兩個讀者各有一處不準（profile show 其實有 `compact.at 350000 project`；一組行號偏了約 10 行），都已抽查更正。那台電腦的現值、變數設在哪，本機查不到。
would flip if: 那台的 settings.json 已經是 "350000" → 那台什麼都不用改，pick 仍是 B，只剩 TODO。
使用者要讓 `/autocompact` 在那台能用 → 先跑 `node <plugin>/scripts/compact-window.js decline`，再刪那一行並重開；這是 C 的單機版，fankeel 不必退場。
unread: nothing
delegated: F:/ymlab/fankeel-dist/scripts/compact-window.js、lib/profile.js、lib/registry.js、F:/ymlab/fankeel/tests/compact-window.test.js（測試名）— sonnet；F:/ymlab/fankeel-dist 的 hooks/、lib/、scripts/、skills/、agents/（grep）、scripts/task.js、lib/context.js:120-175、hooks/compact.ts — sonnet；F:/ymlab/fankeel-dist/skills/fankeel-init/SKILL.md — sonnet；F:/ymlab/fankeel 的 git log — sonnet；F:/ymlab/fankeel/docs/03-decisions/ 的 2026-10-12-compact-at.md、2026-10-12-init-compact-window.md、2026-10-14-start-syncs-window.md、2026-11-06-gate-longtext.md — sonnet；F:/ymlab/fankeel/docs/90-agent/reports/ 的 2026-10-12-compact-window-probe.md、2026-10-05-compact-probe.md — sonnet；C:/Users/user/.claude/settings.json（env 段）、Windows 層變數、`compact-window.js show`、`task.js profile show` — sonnet；C:/Users/user/.local/bin/claude.exe — opus；C:/Users/user/.claude/cache/changelog.md — sonnet；官方文件與 changelog（網路），結果在 F:/ymlab/fankeel/.fankeel/build/task-20261130T140059/scratch/autocompact-precedence-research.md — researcher, sonnet；F:/ymlab/fankeel/docs/90-agent/todo/、docs/90-agent/records/2026-10.md、2026-11.md、docs/01-guide/、README.md — sonnet
checklist: 1 compact-window.js 寫什麼、何時覆寫 — answered；2 誰呼叫 sync、會不會默默改寫、有沒有不一致提示 — answered；3 lib/context.js 讀變數做什麼 — answered（只讀不寫，只在沒設時提醒）；4 init 壓縮那一步 — answered；5 兩份 10-12 決定誰取代誰 — answered（另有 10-14、11-06 兩頁再改過）；6 兩份 probe 量到什麼 — answered（沒量過優先權，也沒量 Desktop）；7 這台 settings.json 的值與來源 — answered（350000，Windows 層沒設）；8 sync 何時加入、哪條路寫了這台 — answered（10-13 加入；`task.js start` 寫的）；9 claude.exe 字串 — answered（變數優先）；10 本機 changelog — answered（沒有一行明講誰優先）；11 官方文件 — answered（變數優先，`/autocompact` 只回報不存）；12 有沒有既有 TODO — answered（沒有開著的）；cold read: 沒有題目，未派
ask human: nothing

## 白話
選 B：那台電腦不用「拿掉」，把那個數字改成 350000 就好；fankeel 另外開一張待辦，補上提醒。
像家裡的總開關和房間開關：那個環境變數是總開關，/autocompact 是房間開關，總開關在，房間開關按了沒用。Claude Code 的程式和官方文件都這樣寫，那台 Claude 沒說錯。
這個總開關多半是 fankeel 以前開任務時自己寫進去的（這台就是：十月先寫 450000，後來改成 350000）。刪掉也留不住，下次開任務會再寫回 350000。
做法：在那台打開使用者資料夾裡 .claude 的 settings.json，找 env 裡 CLAUDE_CODE_AUTO_COMPACT_WINDOW 那一行。已是 "350000" 就不用動；是別的數字就改成 "350000"，存檔，把 Claude 整個關掉重開。
之後 /autocompact 還是會被擋，這是正常的，數字要從這一行改。
待辦內容：兩邊數字不同時 fankeel 現在不出聲，說明文件也沒提 /autocompact 會被擋。

## Summary

### 一、誰優先：環境變數，證據有兩份

- 本機主機程式 C:/Users/user/.local/bin/claude.exe（讀者報 2.1.332，機上裝有 2.1.330–332）。我自己 grep 到兩句：
  - `CLAUDE_CODE_AUTO_COMPACT_WINDOW is set and takes precedence. Unset it to change this setting.`
  - `CLAUDE_CODE_AUTO_COMPACT_WINDOW is set and takes precedence. Unset it to change this setting here.`
  那台 Claude 回的話，就是這句訊息的翻譯。
- 同一個檔裡算視窗的函式，我也 grep 到：`let g=fHs(s.CLAUDE_CODE_AUTO_COMPACT_WINDOW);if(g!==void 0)return{...source:"env"};let h=...byModel...:n.default;if(h!==void 0&&h!=="auto")return{...source:"settings"}`。順序是變數、設定檔、模型預設。
- 官方文件（研究員引述，我只核對了它的研究檔第 25 行的結論，沒自己開網頁）：
  https://code.claude.com/docs/en/model-config.md
  引文是「the variable takes precedence over the command, the flag, and the `autoCompactWindow` setting. `/autocompact` then reports the override without saving.」
- 本機 changelog 沒有一行明講誰優先。相關的三行我核對過：C:/Users/user/.claude/cache/changelog.md:3861（2.1.288，`/autocompact` 改成每個模型各存一份）、:2721（2.1.304，變數接受 `k`/`M` 字尾）、:115（2.1.332，Desktop 在特定閘道情況下忽略 200K 以下的變數）。
- 還不確定的：
  - `/autocompact` 最早出現在哪一版。文件寫 2.1.221，changelog 最早提到是 2.1.234。不影響結論。
  - 壓縮後程式碼裡的 `s` 是不是 `process.env`，讀者沒確認。
  - 寫在 settings.json `env` 裡算不算「環境變數」，文件沒明講。但這台 Windows 層沒設這個變數，session 環境裡卻有 350000（brief 與讀者），那台主機也回報「已設」，兩者都指向「算」。

### 二、這個變數是誰寫的：fankeel 的 `task.js start`

- 程式裡唯一的寫入者（我讀過）：F:/ymlab/fankeel-dist/scripts/task.js:872-876 呼叫 `compactWindow.sync(cfgForWindow, prof.values['compact.at'], { keep: builtinAt })`。hook、`profile set`、init 都不呼叫；init 只跑 `show`（F:/ymlab/fankeel-dist/skills/fankeel-init/SKILL.md:88、:102-103）。
- `sync` 的規則（F:/ymlab/fankeel-dist/scripts/compact-window.js:92-104，我讀過）：
  - `off` 或有拒絕標記時不動。
  - 只讀 settings.json，不讀 process.env。
  - `keep` 且已有值時不動（:98）。
  - 值相同時不動（:99）。
  - 其餘情況寫入。
- `keep` 只在 `compact.at` 來源是內建時為真（task.js:873）。所以：
  - 專案或機器層選過 `compact.at`：數字不同就直接改寫，不問，只印一行請使用者重開 Desktop（task.js:877-879）。
  - 沒選過（內建）：只在 settings.json 沒有這個變數時補 350000，已有的值不碰，也不出聲。
- 沿革（讀者讀 commit 訊息，我核對了後兩個）：
  - `c1903657c` 10-12：腳本初版，有 set、decline。
  - `2e4df3764` 10-13：加入 `sync`。
  - `1bf28bc8e` 10-13：start 開始呼叫它。
  - `9c318597f` 10-15：訊息寫「Before this, every task start wrote the builtin 450000 into settings.json」，改成只在選過時才同步。
  - `2b75a1bc9` 11-06：「built-in tier writes 350000 with keep」。
- 這台實際是哪條路寫的（brief 要查的），我自己看了備份檔：
  - C:/Users/user/.claude/settings.json.bak-20261013（10-13 23:35）沒有這一行。
  - C:/Users/user/.claude/settings.json.fankeel-bak（10-19 18:47）第 3 行是 `"CLAUDE_CODE_AUTO_COMPACT_WINDOW": "450000"`。`.fankeel-bak` 是 `set` 寫入前留的備份。
  - F:/ymlab/fankeel/.fankeel/profile.json:19 的 `"compact.at": "350000"` 是 10-18 進 git 的（`2c143deba`），而且這個檔有被 git 追蹤。
  - 推論：10-13 之後某次 `task.js start` 先寫進當時的內建值 450000；10-19 專案 profile 選了 350000 之後的那次 start 改寫成現在的 350000（C:/Users/user/.claude/settings.json:3）。不是 10-12 的 init 寫的。這是從檔案日期推的，沒有寫入紀錄可以直接證明。
- 對那台電腦的含意：
  - 如果它在 10-13 到 10-15 之間跑過 fankeel，settings.json 多半有 450000。之後在沒選過 `compact.at` 的專案裡，這個值會一直被保留，沒人提。
  - 如果它在 fankeel 這個 repo 開過任務，專案 profile 會把它改成 350000，那就已經是 350000。
  - 兩種都可能，所以第一步是看值。

### 三、那台電腦的確切步驟

1. 看現值（唯讀，PowerShell）：
   `Select-String -Path "$env:USERPROFILE\.claude\settings.json" -Pattern "CLAUDE_CODE_AUTO_COMPACT_WINDOW"`
2. 顯示 `"350000"`：不用改。視窗已經是 350k，`/autocompact 350k` 被擋只是主機在說「這裡由變數管」。
3. 顯示別的數字：把那一行改成 `"CLAUDE_CODE_AUTO_COMPACT_WINDOW": "350000"`。它在 `env` 區塊裡，這台是第 3 行。寫純數字，不要寫 `350k`。存檔後把 Claude Desktop 整個關掉再開，已開著的 session 仍用舊視窗。
   - 也可以用 fankeel 自己的指令：`node <那台的 fankeel plugin 目錄>/scripts/compact-window.js set 350000`。它保留其他鍵並留備份，會印出寫到哪個檔（compact-window.js:119-123）。這條我沒執行過，因為它會寫檔。
4. 第 1 步沒有結果：變數設在 Windows 層。
   - 看：`[Environment]::GetEnvironmentVariable('CLAUDE_CODE_AUTO_COMPACT_WINDOW','User')`
   - 改：`[Environment]::SetEnvironmentVariable('CLAUDE_CODE_AUTO_COMPACT_WINDOW','350000','User')`，然後重開。
   - fankeel 偵測不到這一種（F:/ymlab/fankeel/docs/03-decisions/2026-11-06-gate-longtext.md:29）。
   - 「看」的指令讀者在這台跑過；「改」的沒在任何機器上測過。
5. 不建議只刪那一行。那台只要再開 fankeel 任務，就會補回 350000，`/autocompact` 又被擋。真的要改用 `/autocompact`，先跑 `compact-window.js decline` 留下拒絕標記，再刪。
6. 改完之後 `/autocompact` 仍會被擋，這是預期的。
7. 如果那台設了 `CLAUDE_CONFIG_DIR`，檔案在那個目錄下，不在 `.claude`（讀者引 lib/registry.js:147，我沒核對）。

### 四、為什麼不是 A、C、D

- A 的處理步驟是對的，但「fankeel 不用改」不成立。缺口有三個：
  - 數字不同而走 keep 時，start 完全不出聲（task.js:877-882 只在 changed 或 failed 時印）。
  - `compact-window.js show` 只印 `set <n>`，不和 `compact.at` 比（讀者引 :52-56，我沒核對）。
  - F:/ymlab/fankeel/docs/01-guide 沒有任何一處提到 `/autocompact`（我 grep 過）。
- C：
  - `compact.at` 驅動的是 fankeel 自己的 `hooks/compact.ts`，帶自己的摘要指示，只在跑任務的 session 生效，和變數是兩條路（讀者引 hooks/compact.ts:143、:189、:195，以及 F:/ymlab/fankeel/docs/03-decisions/2026-10-12-compact-at.md:16）。
  - `/autocompact` 是每台、每個模型各自手動設的。讓 fankeel 退場，等於把一件已經自動的事交回手動。
  - 光拿掉變數也留不住（見第二節）。
- D，可以放進 TODO 的設計一起評估，現在不判：
  - 主機現在有正式的設定鍵 `autoCompactWindow`（寫在設定檔，所有模型適用），文件說變數是給腳本和雲端環境用的。fankeel 改寫這個鍵，`/autocompact` 就不會被擋。
  - 但 lib/context.js 的提醒和幾個顯示用的讀取點都讀變數；2.1.329 才修掉一個「預熱 session 忽略這個設定」的錯；headless 下也沒量過。這需要自己的任務和實測。

### 五、建議的 TODO（一張，目前沒有同題的開著）

題目可寫成「視窗｜變數擋住 /autocompact 卻沒人說」。

- 現象：fankeel 寫的變數讓主機拒絕 `/autocompact`。機器上的數字和 `compact.at` 不同時（例如十月留下的 450000），F:/ymlab/fankeel-dist/scripts/task.js:877-882 不印任何東西。
- 候選修法：
  - start 在 keep 且數字不同時印一行：兩個數字，加上對齊指令 `compact-window.js sync <at>`。要注意刻意手設 1M 的人會每次都看到，設計時決定是只印一次，還是讓 `decline` 可以關掉。
  - init 的選項說明和指南補一句：變數在時 `/autocompact` 會被擋，要改數字從哪裡改。
- 同一張順手修的文件漂移，兩處我都讀過：
  - F:/ymlab/fankeel/docs/03-decisions/2026-11-06-gate-longtext.md:18 寫「已有的值從不覆蓋」。程式只在內建層如此，選過 `compact.at` 時會覆蓋。
  - F:/ymlab/fankeel/docs/01-guide/profile.md:105 寫「哪裡都沒設 `compact.at` 時，start 不碰 settings.json」。11-06 的 `2b75a1bc9` 之後，缺變數時會補 350000。
- 讀者核對過 `todo.js list`：開著的只有 compact-9（另一題）、init-5、test-1 等，沒有一張講這件事。我 grep 到 init-2、init-3、compact-4/5/7 提過這個變數，但都不在開著的清單裡。

### 六、讀者各自找到什麼，抽查結果

| 讀者 | 找到的 | 抽查 |
| --- | --- | --- |
| compact-window-script | 寫入目標、sync 條件、show 不比對 | 行號 :93-:101 與我讀到的 :92-104 相符 |
| sync-callers | 唯一呼叫者是 task.js start | task.js 行號正確；compact-window.js 的行號 :104、:109、:112 錯了，實際是 :95、:98、:101，內容對 |
| init-skill | init 只跑 show、只寫 profile | SKILL.md:84-113 相符 |
| git-history | sync 的沿革與各 commit | `9c318597f`、`2b75a1bc9` 的訊息相符 |
| decisions | 四頁決定的取代關係 | 11-06:18、:29 相符；profile.md:105 的引用也對 |
| probes | 只量過 headless，沒量優先權 | F:/ymlab/fankeel/docs/90-agent/reports/2026-10-12-compact-window-probe.md:30「Desktop 吃不吃得到，沒量」相符 |
| this-machine-state | 這台的值、Windows 層沒設 | settings.json:3 相符；但它說 `task.js profile show` 沒有 compact 列是錯的，我跑出來有 `compact.at 350000 project` |
| host-binary | 變數優先的字串與函式 | 兩段我都自己 grep 到 |
| host-changelog | 相關版本行 | :115、:2721、:3861 相符 |
| web-docs | 官方文件說變數優先 | 研究檔第 25 行結論相符；網頁本身我沒開 |
| todos-records | 沒有開著的同題 TODO | 與 `todo.js list` 相符 |

brief 的 `related:` 沒列到、但決定了這個主題的兩頁：F:/ymlab/fankeel/docs/03-decisions/2026-10-14-start-syncs-window.md（start 開始寫 settings.json，取代 10-12「不再寫」那一部分）和 F:/ymlab/fankeel/docs/03-decisions/2026-11-06-gate-longtext.md（缺時才補 350000）。brief 有 `related:` 行，所以不計入漏列數。

### 七、沒查到的

- 那台電腦的一切：現值、變數設在 settings.json 還是 Windows 層、主機與 plugin 版本、有沒有拒絕標記。
- 官方文件原文沒有親自開。
- GitHub issues 研究員沒開。

### 八、派工時的插曲（和本題無關，但 session 應該知道）

- `fanout.js` 的待送清單是每個任務、每一站共用一個檔（F:/ymlab/fankeel-dist/scripts/fanout.js:59），`write --pending` 整份取走再清空（:73）。
- 同一 session 的 ask 站當時有另一個 judge 也在分批送。我的第一次 `write --pending` 把它的 7 個讀者一起掃進了 F:/ymlab/fankeel/.fankeel/build/task-20261130T140059/workflow-ask-1.js。
- 那個檔沒有交給任何人、沒有執行，仍留在原地。
- 對方自己重排後寫出 workflow-ask-2.js（16 個，完整）。我改用 `--items -` 只送自己的 11 個，寫出 workflow-ask-3.js，沒有再碰共用清單。
- 兩個 judge 同站並行時這會再發生，值得另開一張 TODO。
