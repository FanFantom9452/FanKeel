---
judged: 2026-11-23T14:51:02.289Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 31f404f6-1d89-42e4-8f84-33d1d475c46f
stage: ask
human: yes
superseded_by: 2026-11-23-ask-image-retention-rejudge.md
---

# 107 — /fankeel-ask 帶截圖提問時，圖片怎麼留存

## Question

# 107 — /fankeel-ask 帶截圖提問時，圖片怎麼留存

## Question

使用者在 /fankeel-ask 的提問裡附上截圖（貼上 image）。當下 controller 看得到圖並能理解；但事後回查（重讀判決、retro、週報、`judge.js html` 重畫頁面、另一個 session 讀這份判決）時，這張圖還找得到嗎？如果找不到，fankeel 該怎麼留存使用者貼的圖？

使用者原話：「如果今天我在使用這個 skill 的 ask question 我如果今天是帶上附上截圖的提問 你雖然說當下有辦法去做理解但是事後如果要去做回查 這些事情你有辦法做到嗎 如果做不到的話 使用者如果貼上 image 這種檔案的話 你要怎麼做留存還是說在 ask 的時候多一個 gate 問使用者要不要留存到」

## Options

- A. 不做任何改動：transcript jsonl 本來就存著圖（若查證屬實），回查走 transcript 即可。
- B. 自動留存：ask 步驟 1 偵測到使用者訊息帶圖，就把圖寫到判決旁（例如 `docs/90-agent/judgements/<date>-<slug>/` 或 `.fankeel/build/ask/<n>-<slug>-img-1.png`），brief 用相對路徑引用，`record` 把圖帶進判決的 frontmatter / HTML 頁。不問使用者。
- C. 在 ask 多一個 gate：偵測到圖時用 AskUserQuestion 問「要不要留存」，再照答案做 B 或不做。
- D. 只在 brief 裡由 controller 寫一段文字描述圖的內容（判官本身看不到圖時也需要這個），不存原檔。
- 也可以是以上的組合（例如 B + D）。

## Background

- 現狀待查：Claude Code 的 session transcript（`~/.claude/projects/<proj>/<session>.jsonl`）是否以 base64 image block 存下貼上的圖；`~/.claude/paste-cache`、`~/.claude/uploads`、`~/.claude/image-cache` 有沒有落地檔、會不會被清。transcript 會不會被清理（cleanupPeriodDays 等）——若會，靠 transcript 回查不可靠。
- 判官（fankeel-judge，subagent）是否看得到 controller 對話裡的圖？subagent 只收 prompt 文字，大概看不到；所以現在判官其實是在沒看到圖的情況下判，brief 裡若沒描述圖，判決本身就缺了依據。這點請查證並納入判斷。
- 判決檔目前由 `judge.js record` 寫：brief 與答案原文進 md，旁邊產自包含 HTML（`lib/judgepage.js`）。判決是 repo 裡的 git 追蹤檔（`docs/90-agent/judgements/`），圖若進 repo 要考慮體積與敏感資訊（截圖可能有帳號、email、token）。fankeel 有敏感字清單（init 步驟的 sensitive-word list），查它在哪、能否套到圖（大概不能，圖不是文字）。
- 記憶裡使用者偏好：away 時不排隊問題；gate 選項把 `(Recommended)` 放 label。使用者對「多一個 gate」本身沒有偏好，但 fankeel 一向把 gate 數壓在最少。
- `seen.js`、`why.js` 本題不適用（非外部來源）。

## Paths to read

- `F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md`
- `F:/ymlab/fankeel-dist/scripts/judge.js`（open / record / html）
- `F:/ymlab/fankeel-dist/lib/judgepage.js`
- `F:/ymlab/fankeel-dist/scripts/conversation.js`（retro 讀 transcript 的方式；它怎麼處理 image block）
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/` 底下任一近期 `*.jsonl`：grep `"type":"image"` 看圖是否以 base64 存在 transcript；看 `C:/Users/user/.claude/paste-cache`、`C:/Users/user/.claude/uploads`、`C:/Users/user/.claude/image-cache`（若存在）裡是什麼
- `C:/Users/user/.claude/settings.json` 的 `cleanupPeriodDays`（若有）
- fankeel-dist 裡敏感字清單的實作（grep `sensitive`）
- `F:/ymlab/fankeel-dist/hooks/guard.js` 的 `asksBrief`（新增圖檔寫入路徑是否被 guard 擋）

## What counts as an answer

先回答事實：事後回查現在做得到嗎、靠什麼、會在什麼條件下失效（附 path:line 或實際 grep 結果）。再選一個做法（A/B/C/D 或組合），說清楚圖存哪、誰寫、判官怎麼看到圖的內容、敏感資訊怎麼處理、要不要 gate。

## Answer shape

照 fankeel-judge 的七欄，`pick:` 一個做法；`ask human:` 只在真的需要使用者決定時才問（例如圖是否允許進 git repo）。`## 白話` 用繁體中文。

## Answer

pick: 自動留存加文字描述（選項 B 加 D），不加 gate：judge.js 從 session transcript 抽出貼圖，存到 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`（本機、git 忽略）；controller 在 brief 寫每張圖的文字描述與路徑；判決與 HTML 頁只帶描述與相對連結，圖預設不進 git。
why: 現在回查只能靠 transcript 裡的 base64（`398cc390-…jsonl:277`）；`lib/conversation.js:117` 丟掉 image block，`scripts/judge.js:249` 只抄 brief 文字，所以判決、HTML 頁、retro 都沒有圖，A 不成立。
  transcript 活不久：`cleanupPeriodDays` 未設，最舊 transcript 是 2026-10-11，而 `.fankeel/build/ask/` 還留著 2026-09-10 的 brief（289 個檔）。
  判官看不到圖：4490 個 subagent transcript 的第一則訊息都是純字串。所以 D 是判決有依據的必要條件，B 讓 reader 還能用 Read 開原圖。
  圖不該預設進 git：敏感字掃描跳過二進位檔（`lib/sensitive.js:96`），repo 會推到 GitHub 與 gitea；手機頁也只供應 `.fankeel/build/` 下的 png（`lib/gatepage.js:54-59`）。
  不選 C：本機留存沒有外流風險，沒有東西需要每次問。抽查 7 處，6 處相符；reader 把 `LIST` 引在 `sensitive.js:1-8`，實際在 `:16`。
would flip if: 使用者訊息在 controller 跑第一個指令時還沒寫進 transcript（未實測），或該 session 根本沒有 transcript，judge.js 就抽不到圖，做法退回只寫文字描述加 session 與訊息位置。
  `.fankeel/build/ask/` 日後若被清理流程清掉，圖要改存另一個 git 忽略的資料夾。
unread: Claude Code 官方文件沒查（`cleanupPeriodDays` 預設 30 天是我的記憶，本輪未驗證）：這台機器把超過約 8K 字元的派工指令截斷，研究員那一項被拿掉，改用本機證據。GitHub 與 gitea 遠端是公開或私有查不到（沒有 `gh`）。`C:/Users/user/.claude/settings.json` 只查了 `cleanupPeriodDays` 有沒有出現。brief 點名的其他路徑都有 reader 讀過。
delegated: `F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md`、`F:/ymlab/fankeel-dist/hooks/guard.js`（sonnet）；`F:/ymlab/fankeel-dist/scripts/judge.js` 與它 require 的 lib（sonnet）；`F:/ymlab/fankeel-dist/lib/judgepage.js`、`lib/gatepage.js`、`tests/judge-page.test.js`（sonnet）；`F:/ymlab/fankeel-dist/scripts/conversation.js`、`lib/conversation.js`、`lib/usage.js`、`lib/detail.js`（sonnet）；`C:/Users/user/.claude/projects/F--ymlab-fankeel/` 的 transcript 與 subagent transcript、`C:/Users/user/.claude/paste-cache`、`uploads`、`image-cache`、`settings.json`（opus）；`F:/ymlab/fankeel-dist/lib/sensitive.js`、`scripts/commit.js`、`F:/ymlab/fankeel/.fankeel/.gitignore`、`.fankeel/docs.json`、judgements 的 git 追蹤狀況、remotes（sonnet）；`F:/ymlab/fankeel-dist/scripts/render.js`、`scripts/station.js`、`F:/ymlab/fankeel/docs/90-agent/todo/`、`docs/90-agent/judgements/`、`docs/90-agent/reference/plain-language.md`（sonnet）；`ask human:` 冷讀（sonnet，不給檔案）。
checklist: 1 SKILL.md 步驟與既有 gate：answered。2 guard.js `asksBrief`：answered。3 judge.js open／record／html：answered。4 judgepage.js 圖片渲染與手機供應：answered（圖片行的輸出是從 regex 推得，沒有實際畫頁）。5 conversation.js 的 image block：answered。6 transcript 是否存 base64、subagent 是否收到圖：answered。7 三個快取資料夾：answered。8 `cleanupPeriodDays` 與清理證據：answered（未設；清理證據是間接的）。9 敏感字清單：answered。10 gitignore、judgements 追蹤、remotes：answered，遠端可見性 not answered。11 既有慣例、TODO、舊判決：answered（都沒有涵蓋這題）。12 plain-language.md：answered。13 網路文件：not answered（沒送出）。cold read: 重寫一次。context.md：沒寫入，hook 拒絕判官寫檔。
ask human:
  - q: 你用 fankeel 提問時貼的截圖，要不要跟著這次提問的答案紀錄一起存進 git？答案紀錄是 fankeel 寫在 docs 資料夾、會被 commit 的那份檔案。存進 git 的東西，下次 push 會送到 GitHub 和 gitea 兩個遠端，之後很難從歷史裡拿掉。
    option: 每次都自動存進 git，不問 → 截圖自動存到答案紀錄旁邊並一起 commit，提問內容裡另外寫一段文字描述這張圖，流程不多問
      pro: 你換一台電腦或重新 clone 之後，打開答案紀錄還是看得到原圖。
      con: 截圖裡如果拍到帳號、email 或金鑰，它會留在 git 歷史裡被推上遠端；fankeel 在 commit 前比對敏感字的檢查只讀文字，讀不了圖片，所以不會警告你。
    option: 每次帶圖提問時停下來問你一次 → 截圖先自動存在這台電腦的 fankeel 暫存資料夾，流程另外多問一題「這張圖要不要進 git」；你選不要，或你交代過先離開，圖就只留在這台電腦
      pro: 你可以一張一張決定哪張圖可以送上遠端。
      con: 你每次帶圖提問，流程都會多停一次，等你按選項。
    option: 只存在這台電腦的 fankeel 暫存資料夾，不進 git (assumed)
      pro: 截圖不會被 push 出去，你不用每次檢查圖裡有沒有帳號或金鑰。
      con: 你在另一台電腦上只讀得到答案紀錄裡的文字描述，看不到原圖。
    reason: 這題問的是你願不願意讓截圖離開這台電腦。專案裡沒有任何檔案記著這個偏好；兩個遠端是公開還是私有，這台電腦也查不出來，因為沒有裝 GitHub 的命令列工具。

## 白話

建議 fankeel 自動把截圖存一份在這台電腦，再用文字寫下圖的內容，不多加一道提問。
現在事後幾乎查不到圖。截圖只躺在 Claude Code 自己的對話紀錄檔裡，就像照片只存在聊天軟體的暫存區，軟體清掉舊紀錄時照片就跟著不見。
判官其實也沒看到你的圖，因為主對話交給它的只有文字。
答案紀錄裡目前完全沒有圖，回顧工具讀對話時還會直接跳過圖片。
圖預設不進 git，因為截圖可能拍到帳號或金鑰，而敏感字檢查只讀文字、讀不了圖。
你要決定一件事：截圖要不要跟著答案紀錄進 git。

## Summary

### 一、事實：事後回查現在做得到嗎

做得到一小部分，而且只靠一個地方：session transcript。

- **圖確實在 transcript 裡。** 我抽查 `C:/Users/user/.claude/projects/F--ymlab-fankeel/398cc390-8239-42f0-8311-1f7f73c7bb88.jsonl` 第 277 行：`type user`、`isSidechain=false`、`imagePasteIds=[1]`，content 是 `[image, text]`，image 是 `base64`、`image/png`、187,996 字元。reader 回報 162 個 transcript 裡有 43 個含 image block，其中 17 個是使用者直接貼的。桌面版送進來的訊息沒有 `imagePasteIds`，但 image block 的形狀相同（`77484d1a…` 第 1167 行，這一行我沒有抽查）。
- **沒有別的落地檔可靠。** `C:/Users/user/.claude/image-cache` 不存在（我跑 `ls` 確認）。`paste-cache` 只有 2 個文字檔。`uploads` 以 session id 分資料夾，但只存了一部分：一個 session 貼 5 張只留 3 張，另一個貼 4 張只留 2 張。
- **fankeel 自己的東西完全沒有圖。**
  - `F:/ymlab/fankeel-dist/scripts/judge.js:249` 把 brief 原文抄進 `## Question`，frontmatter（`:233-243`）沒有圖或附件欄位，也不複製任何其他檔案。
  - `F:/ymlab/fankeel-dist/lib/conversation.js:109-117` 處理使用者訊息時只認 `tool_result` 與 `text`，image block 直接丟掉，沒有佔位字。所以 retro 連「這裡貼過圖」都不知道。
  - `F:/ymlab/fankeel-dist/lib/judgepage.js` 沒有 `img`、`data:image`、`base64` 任何一處；`![alt](x.png)` 會畫成一個驚嘆號加一條文字連結（reader 從 `:41-45` 的 regex 推得，沒有實際畫頁）。
  - `skills/fankeel-ask/SKILL.md` 沒有任何一行提到圖、截圖或附件；dist 裡也沒有任何 skill 或 agent 規定 controller 遇到帶圖訊息該做什麼。沒有 open 的 TODO，也沒有舊判決處理過這題。

**會在什麼條件下失效：**

1. transcript 被清掉。`cleanupPeriodDays` 在 `C:/Users/user/.claude/settings.json` 出現 0 次，`F:/ymlab/fankeel/.claude/settings.local.json` 也沒有。專案第一個 commit 是 2026-08-20，最舊的 transcript 卻是 2026-10-11；同時 `.fankeel/build/ask/` 還留著 2026-09-10 的 brief。九月的 fankeel session 確實存在過，它們的 transcript 已經不在。這是間接證據，不是清理紀錄；「預設 30 天」是我的記憶，這一輪沒有上網查證。
2. session 沒有 transcript（繼承 child-session 標記的終端機，見使用者記憶）。
3. 換一台電腦：transcript 不跟著 repo 走。
4. 走 fankeel 的工具回查：conversation.js 丟圖，判決與 HTML 頁沒有圖，所以即使 transcript 還在，retro、週報、重畫頁面都看不到。

**判官看不看得到圖：看不到。** reader 查了 4490 個 subagent transcript：317 個含圖，全部在 `tool_result` 裡，沒有一個在第一則訊息；貼過圖的 6 個 parent session 底下 300 個 subagent 檔，開頭都是 `isSidechain=true` 加純字串。所以現在只要 brief 沒描述圖，判官就是在沒看到圖的情況下判。

### 二、做法：自動留存加文字描述，不加 gate

**圖存哪。** 原檔放 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`，和 brief 放一起。理由有四個：

- git 忽略它：`git check-ignore` 回 `.fankeel/.gitignore:3:build/`。
- 它活得比 transcript 久：289 個檔，最舊 2026-09-10。
- 手機頁已經會供應它：`F:/ymlab/fankeel-dist/lib/gatepage.js:54` 的 `build` 分支放行 `.fankeel/build/` 下的已知類型；放在 judgements 資料夾的 png 反而會回 404，因為 `:58` 只放行 `.html`。
- 符合現有慣例：render 與 mockup 的截圖全部寫在 `.fankeel/build/` 底下、不追蹤（`scripts/render.js:53`）。

判決 md 是 git 追蹤檔，只帶三樣東西：每張圖的文字描述、相對路徑、來源位置（session 與 transcript 行號）。兩個實作細節要留意：

- 圖片段落不要放在 brief 第一行。`judge.js:105-110` 會把第一個非標頭行當成判決標題。
- HTML 頁不要把圖內嵌成 data URI。judgements 底下有 118 個 html 被 git 追蹤，內嵌等於把圖送進 git。用相對連結即可；`tests/judge-page.test.js:71` 只擋 `<script`、`<link`、`src="http`，相對路徑的圖過得了。要讓頁面直接顯示圖，judgepage 的 `mdToHtml` 需要新增一條只收相對路徑的圖片規則；不加的話今天就能畫成文字連結。

**誰寫。** 外掛的 script，也就是 judge.js。別人都寫不了：

- controller 只在 context 裡看得到像素，沒有辦法把位元組寫成檔案。
- 在受控階段，主對話的 shell 寫入會被擋：`F:/ymlab/fankeel-dist/hooks/guard.js:265` 用 `writesFiles` 判斷，`lib/guard.js:445-455` 的清單涵蓋重導、`cp` 這類指令字、`node -e` 寫檔。`node <plugin>/scripts/judge.js …` 不在清單裡，所以過得了（從清單推得，沒有實跑）。
- 判官與 reader 是唯讀的。我自己跑 `context.js add` 就被 hook 以「read-only agent_type」拒絕。

建議在 judge.js 加一步（`open` 的旗標或新 verb）：拿 `--session`，用現成的 `transcriptOf`（`lib/detail.js:842`，conversation.js 已在用）找到 transcript，挑出使用者訊息裡不是 `tool_result`、也不是 `isMeta` 的 image block，解碼寫檔，印出路徑。偵測交給 script 而不是模型的眼睛：找不到圖就什麼都不做，純文字提問零成本。

**判官怎麼看到圖的內容。** 兩條路一起走：

- 文字描述（D）：看過圖的 controller 在 brief 為每張圖寫一段，包含畫面是什麼、和問題有關的字要照抄（例如錯誤訊息）、使用者指的是哪裡。這是 transcript 不見、換電腦、純文字工具回查時唯一留得住的東西。
- 原圖路徑（B）：brief 的 Paths to read 列出存好的圖檔，判官派 reader 去開。reader 有 Read，Read 能把 png 當圖看；判官可以拿 reader 的描述對 controller 的描述。

**敏感資訊。** 敏感字清單是 `.fankeel/sensitive.txt`，只在 `git commit` 時比對 commit 內檔案的文字（`scripts/commit.js:482`），`lib/sensitive.js:96` 遇到含 NUL 的檔案直接跳過，所以 png 永遠不會被檢查。reader 另外回報本機視覺模型試過，5 張壞截圖只抓到 1 張（`docs/90-agent/reference/sources.md:77`，我沒有抽查），所以沒有機械方式能掃像素。結論：

- 圖預設不進 git。
- 文字描述在追蹤檔裡，照常被 commit 檢查掃到。
- skill 要寫明：controller 不抄錄圖上的金鑰或密碼，只寫「畫面上有一組金鑰（未抄錄）」。

**要不要 gate：不要每次問。**

- 本機留存不外流、不佔 repo，沒有需要使用者決定的事。
- ask 目前只有一個額外提問，用在判官的 `ask human:`（SKILL.md `:122`），而且「It never opens the gate」（`:44`）。
- 離開模式不排隊提問，gate 會被跳過，還是需要一個預設值；那個預設值就是設計本身。
- 唯一真的要人決定的是「圖可不可以進 git」。這是長期偏好，問一次就好，建議存成 profile 的一個鍵（和 `sensitive.mode` 同一類）。這就是 `ask human:` 的那一題。

### 三、抽查結果

| reader | 抽查位置 | 結果 |
|---|---|---|
| ask-skill-and-guard | `hooks/guard.js:265` | 相符 |
| judge-js | `scripts/judge.js:228-251` | 相符 |
| judgepage | `lib/gatepage.js:45-68` | 相符 |
| conversation-js | `lib/conversation.js:106-119` | 相符 |
| transcripts-and-caches | transcript 第 277 行、`image-cache`、`uploads`、`cleanupPeriodDays` | 相符 |
| sensitive-and-git | `lib/sensitive.js:96`、`git check-ignore` | 跳過二進位相符；`LIST` 常數 reader 引在 `:1-8`，實際在 `:16` |
| precedent-and-todo | `docs/90-agent/reference/plain-language.md:15-19` | 相符 |

### 四、這一輪沒做到的事

- **派工指令被截斷兩次。** 這台機器的 Bash 工具把超過約 8K 字元的指令切斷，heredoc 收不到結尾。我把 reader 的 prompt 縮短，並拿掉研究員那一項，所以官方文件沒有查。
- **context.md 沒寫入。** hook 拒絕判官寫檔。後續階段會再用到的六個事實如下，controller 可以自己加：
  1. 貼圖只以 base64 image block 存在 parent transcript 的使用者訊息裡（`398cc390-…jsonl:277`）；這台機器沒有 `image-cache`。
  2. `lib/conversation.js:117` 丟掉 image block，沒有佔位字。
  3. `lib/gatepage.js:58` 在 judgements 資料夾只供應 `.html`；png 只在 `.fankeel/build/` 下供應。
  4. `hooks/guard.js:265` 在受控階段擋主對話的 shell 寫入；寫圖的必須是外掛 script。
  5. `lib/sensitive.js:96` 跳過含 NUL 的檔案。
  6. `scripts/judge.js:249` 原文抄 brief，不帶任何附件。
- **沒驗證的時序。** 使用者訊息是否在 controller 第一個指令執行前就寫進 jsonl，沒有人測過。build 階段要先測這一點，測不過就退回只寫文字描述。

### 五、順帶發現、不在這次 pick 裡

- conversation.js 應該為 image block 留一個佔位字，讓 retro 至少知道這裡貼過圖。
- `judge.js html` 只讀 md 就能重畫（`judge.js:369-371`），所以描述與連結在重畫後都還在；原圖只在本機檔案還在時顯示。
- 最接近的已完成 TODO 是「手機版回答框不能附圖片」（2026-10-27 完成），和這題無關。

## 人類的回答

answered: 2026-11-23T14:56:20.710Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你用 fankeel 提問時貼的截圖，要不要跟著這次提問的答案紀錄一起存進 git？答案紀錄是 fankeel 寫在 docs 資料夾、會被 commit 的那份檔案。存進 git 的東西，下次 push 會送到 GitHub 和 gitea 兩個遠端，之後很難從歷史裡拿掉。 | 只存在這台電腦的 fankeel 暫存資料夾，不進 git | 最好都是問 或是可以設定 因為有時候有些截圖可能不能進入 GIT 但是可以儲存在本地 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-23T14:57:25.502Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

