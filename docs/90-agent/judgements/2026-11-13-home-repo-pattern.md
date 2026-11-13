---
judged: 2026-11-13T14:46:24.139Z
model: fable 5.2
agent: fankeel-judge
task: "Home Repo 模式（Matt Pocock）比對 fankeel（/fankeel-ask）"
session: 7984aeb9-e0a7-4042-ba8c-898c979421a6
stage: survey
human: yes
---

# Ask 1 — Home Repo 模式對 fankeel：哪些已經有、哪些值得借、哪些不要

## Question

# Ask 1 — Home Repo 模式對 fankeel：哪些已經有、哪些值得借、哪些不要

## Question

Matt Pocock 的「Home Repo 模式」主張：建一個專用的主 repo，所有 agent session 一律從它啟動；它集中放私有 skills、版本控管的 settings / CLAUDE.md、一份 LLM wiki（Karpathy 風格 markdown 知識庫）、外部服務工具（Slack、Discord、Gmail、GitHub、YouTube），並在 agents.md 裡放各專案 repo 的路徑地圖（缺了就自動 clone、平行時自動開 git worktree），repo 多時用分類做漸進揭露。

使用者要的是**深度比對**，不是馬上套用：fankeel 現在對這個模式的每一部分是什麼狀態，以及 fankeel 下一步要不要、怎麼借。請給一個總體走向（pick），並把模式拆成元件逐項比對。

## Options

- A. **不借**：fankeel 以 plugin（fankeel-dist，marketplace 版本化分發）＋ registry root ＋ 三層 profile 已經覆蓋 Home Repo 的痛點，只記一則判決、不開 TODO。
- B. **借缺的零件，不改啟動模型**：保留「session 在各專案 repo 裡起」的現況，只把 Home Repo 裡 fankeel 真正缺的元件（例：跨 repo 路徑地圖／缺 repo 自動 clone、跨 repo 的知識頁入口、外部服務工具）各開一則 TODO。
- C. **讓 registry root（F:\ymlab）成為正式的 Home Repo**：版本控管、session 從那裡起、跨專案作業成為一級功能——較大的架構改動，開一則 architectural 的 TODO 先做 design。
- D. 判官另提的走向（須說明為何優於上面三者）。

這是開放題：請把名詞換成動詞（例：「集中」→ 誰在什麼時候讀到哪份設定；「啟動入口」→ session 從哪個 cwd 起、hooks 與 profile 怎麼解析），再從其他領域借一兩個候選做法（說明借的是哪個實務，例：作業系統的 dotfiles repo＋stow、Google 的 monorepo 對多 repo 的 manifest 工具 `repo`/`west`、Nix home-manager、企業 SSO 的單一入口），借做法、不角色扮演。最後仍收斂成一個 `pick:`。

## Background

- 使用者原話：「幫我深度分析看看 比對 FANKEEL 不用馬上做套用 因為這個感覺有些複雜」。所以本題的輸出是判決＋可能的 TODO 草案，不改程式碼。
- fankeel 是 Claude Code plugin，原始碼在 `F:\ymlab\fankeel`，打包發行到 `F:\ymlab\fankeel-dist`（marketplace 安裝；每次改動 bump 版本、`plugin update`）。skills、agents、hooks、scripts 都在 plugin 裡，所以「各 repo 複製 skill」這個痛點 fankeel 可能已經用 plugin 解了——請核實，不要假設。
- registry root 是 `F:\ymlab`：`task.js start` 會解析 `--project`，掃描底下多個專案（本次 start 印出 `project KlinPC not found; using F:\ymlab` 等行）。`F:\ymlab` 下有 fankeel、fankeel-dist、SBIR、launch-video、claude-kit、MiFanDiscordBot、TokenBar 等多個 repo。
- profile 有 builtin / machine / project 三層（`task.js profile show` 的第三欄）。`weekly.roots` 掃描 repo 的根目錄、`station.configDirs` 掃多個設定目錄，監控站跨專案看所有 session。
- `worktree` profile 已會為 bounded 以上任務開 `.fankeel/worktrees/<id>`、分支 `fk/<id>`——Home Repo 的「自動 worktree」fankeel 已有一版，但只在當前專案內。
- 判決、計畫、決策、TODO 都以 markdown 放在各專案 `docs/` 下（本 repo：`docs/90-agent/judgements/`、`docs/03-decisions/`、`docs/90-agent/todo/`）；`why.js` 從這些頁找「為什麼」。這是否等於 Home Repo 的 LLM wiki，或只是單 repo 的版本，請判斷。
- 使用者的長期方向（記憶）：fankeel 要長成一整套 suite；當判斷傾向「交給外部工具」時要提出來。
- 已知風險（記憶）：平行 session 共用同一個 checkout，鄰居的 commit 會落到你的分支——任何「從單一入口起所有 session」的設計會放大這個問題，請一併評估。
- `CLAUDE.md` 有使用者層（`~/.claude/CLAUDE.md`）、`F:\ymlab` 工作區層、各 repo 層；fankeel-init 會檢查「workspace 與 repository CLAUDE.md 不一致」。
- why.js 相關列（都是封存紀錄）：
  - 2026-09-30 `docs/99-archive/2026-09-30-init.md:1878` — `--project` under the registry root, or the root when there is none — and never a workspace root that is not the project.
  - 2026-09-04 `docs/99-archive/2026-09-04-session-station.md:13` — fankeel's own lead files gain the registry root, so the station can find every registry from `<configDir>/modes/`.
  - 2026-09-27 `docs/99-archive/2026-09-27-registry-lenses.md:157` — record field `worktree` = { path, branch }, path relative to the registry root.
  - 2026-11-04 `docs/99-archive/2026-11-04-skill-slim.md:491` — Resolve every script a skill names against `<plugin>` alone — never the working directory, a home d…

## Paths to read

- `F:\ymlab\fankeel\CLAUDE.md`、`F:\ymlab\CLAUDE.md`（若存在）、`F:\ymlab\fankeel\docs\README.md`、`docs/02-architecture/` 下的總覽頁
- `F:\ymlab\fankeel\lib\registry.js`（registry root 與 project 的解析）、`scripts/task.js` 的 `start` 與 `--project`
- profile 的實作與三層合併（grep `machine` / `profile` 於 `lib/`）
- `skills/fankeel-init/SKILL.md`（工作區／repo CLAUDE.md、docs tree）
- worktree 的實作（grep `fk/` 或 `worktrees` 於 `lib/` `scripts/`）
- 監控站跨 config dir、跨 registry 的讀法（grep `configDirs`、`modes/`）
- `scripts/weekly*.js` 或 fankeel-weekly skill（跨 repo 掃描）
- `docs/90-agent/todo/` 與 `TODO.md`：是否已有跨 repo／home repo／路徑地圖／自動 clone 相關的條目（避免重複開）
- `docs/90-agent/judgements/` 近期判決：是否已有相近題（例：claude-kit、whole suite、平行 session）
- `F:\ymlab\claude-kit`（若是使用者自己的 kit repo，它是否已經是某種 home repo）

## What counts as an answer

- 一個 `pick:`（A／B／C／D 其一），理由落在讀到的 path:line，不是對模式的泛論。
- 一張元件比對表：Home Repo 的每個元件（統一啟動入口、私有 skills、版本化 settings/CLAUDE.md、LLM wiki、外部工具、路徑地圖、自動 clone、自動 worktree、漸進揭露）× fankeel 現況（已有／部分／沒有／刻意不做），每格附證據路徑。
- 對 fankeel 會「變差」的地方：例如共用 checkout 衝突、hook 與 profile 以 cwd 解析時從 home repo 起會不會解析錯專案、plugin 已經提供的版本化被重複。
- 若 pick 是 B 或 C：列出要開的 TODO 草案（標題＋「完成條件：」一行），每則先確認 TODO 裡沒有重複；不要動手開，只列。
- 若有需要使用者決定的事（例：要不要讓 F:\ymlab 進版本控管），放在 `ask human:`。

## Answer shape

七個欄位，`ask human:` 最後（沒有就寫 `nothing`），然後 `## 白話`（600 字以內，繁體中文），然後 `## Summary`（長度不限，含上面的比對表與 TODO 草案）。全文用繁體中文。

## Answer

pick: B — 借缺的零件，不改啟動模型。列四則待辦草案（專案清單、跨專案查為什麼、機器層設定留歷史、跨專案習慣），外部服務工具、自動 clone、單一啟動入口這次都不開。
why: Home Repo 要解的頭號痛點這裡不存在：fankeel 是使用者層 plugin（`F:\ymlab\fankeel\.claude-plugin\plugin.json` 0.219.0），`F:\ymlab` 底下沒有任何 `.claude/skills`，script 一律對 `<plugin>` 解析（`skills/fankeel/SKILL.md:72-75`）。
從 `F:\ymlab` 起會認錯專案：root 取最近含 `.fankeel/sessions` 的祖先（`lib/registry.js:114`），專案看紀錄的 project 欄、不看被改的檔案（`lib/profile.js:564`）；`F:\ymlab` 不是 git，卻已有 13 筆紀錄與 7 份沒歷史的判決，其中 3 筆把 KilnPC 寫成 KlinPC 後退回根目錄（`lib/docs.js:339-340`）。
真缺三件：沒有宣告的專案清單（`lib/docs.js:336` 每次 stat 磁碟）、`why.js` 一次只查一個專案（`scripts/why.js:192`）、機器層設定不在 git（`lib/profile.js:17`；`settings.json` 旁有 4 份手動備份）。
單一起點會放大共用 checkout：讀者引 123 組重疊裡 84 組在同一 checkout（`docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:72`，我沒抽查這行），worktree 只在 bounded 以上才開（`scripts/task.js:691`）。
不合之處：簡報說的三層 CLAUDE.md 一份都不存在，registry root 也不只 `F:\ymlab` 一個；讀者把 `docs/03-decisions/2026-09-09-profile-judge-reader.md:40` 說成「不做 MCP」的總立場，原文只講唯讀 reader 不靠 MCP。
would flip if: guard 取鄰座其實跨 registry（`hooks/guard.js` 取鄰座那段沒讀），則「從總資料夾起看不到 fankeel 裡的鄰座」不成立，C 的成本下降。
出現第二台機器或雲端沙箱要重建整個專案資料夾時，自動 clone 從「不開」變成要開。
unread: `F:\ymlab\CLAUDE.md`、`F:\ymlab\fankeel\CLAUDE.md`、`C:\Users\user\.claude\CLAUDE.md` 都不存在，無從讀。`docs/02-architecture/` 只讀了 layout.md 兩行，design.md 沒讀。`lib/weekly-collect.js` 沒讀完；`skills/fankeel-weekly/SKILL.md` 不存在。hooks 的 `mod.ts` 與 `pane*.ts` 沒讀。`F:\ymlab\claude-kit` 的 install.ps1、install.sh 沒讀，README 只讀前 80 行，是否公開沒查。判決只讀 pick／why 行；2026-11-08-dsh-superagent-vs-fankeel、2026-11-03-pace-workflow-vs-fankeel 沒開。待辦 600 檔只讀命中的標題與描述，`docs/99-archive` 沒查重複。
delegated: reader（sonnet）：`agents/fankeel-init-scout.md`、`skills/fankeel-init/SKILL.md`、三份 CLAUDE.md 的存在檢查、`F:\ymlab` 頂層清單。reader（sonnet）：`F:\ymlab\claude-kit\README.md`、它的 git remote 與 log。reader（opus）：`lib/registry.js`、`scripts/task.js`（start、`--project`）、`lib/docs.js`、`hooks/guard.js`／`touch.js`／`inject.js`／`gate.js`、`lib/handoff.js`、`docs/99-archive/2026-09-30-init.md:1878-1883`。reader（sonnet）：`lib/profile.js`、`task.js profile show`、機器層 profile 位置。reader（sonnet）：`scripts/task.js` worktree 段、`docs/03-decisions/2026-11-07-worktree-bounded.md`、`docs/99-archive/2026-09-27-registry-lenses.md:157`、兩則記憶檔、`2026-11-13-parallel-sessions-collide.md`。reader（sonnet）：`lib/badge.js`、`lib/station.js`、`scripts/station.js`（部分）、`scripts/weekly.js`、`lib/weekly-git.js`、`.fankeel/map.md`、`scripts/map.js`、`docs/99-archive/2026-09-04-session-station.md:13-16`。reader（sonnet）：`README.md` 前 30 行、`docs/02-architecture/layout.md`、兩份 plugin.json 與 marketplace.json、`skills/fankeel/SKILL.md:70-76`、使用者層已啟用的 plugin 名單。reader（sonnet）：`docs/90-agent/todo/` 全部 600 檔的 grep、`docs/90-agent/reference/todo.md`。reader（sonnet）：`docs/90-agent/judgements/` 與 `docs/03-decisions/` 的 pick／why 行。reader（sonnet）：`scripts/why.js`、`.fankeel/docs.json` 前 60 行、`scripts/docs-check.js`、`scripts/docs-audit.js`、`lib/docsearch.js`、記憶資料夾清單、`F:\ymlab\docs`。reader（sonnet）：lib／scripts／skills／agents／hooks 的外部服務 grep、`skills/fankeel-land/SKILL.md:430`、`scripts/ci-status.js`、MCP server 名稱、`F:\ymlab\MiFanDiscordBot\README.md`。researcher（sonnet）：13 個網頁，寫成 `F:\ymlab\fankeel\.fankeel\build\task-20261113T143111\scratch\home-repo-research.md`。reader（sonnet）：只讀 `ask human:` 區塊的冷讀。
checklist: 1 三層 CLAUDE.md 與 settings 在哪、誰有版本控管 — answered（三份都不存在；`F:\ymlab` 與 `~/.claude` 都不是 git）。2 claude-kit 是什麼 — answered（安裝器，不是 home repo）。3 cwd 如何變成 root 與 project — answered（鄰座是否跨 registry 一項未驗）。4 profile 三層各在哪 — answered。5 worktree 開在哪、能否跨專案 — answered。6 監控站與 weekly 跨 repo 讀什麼 — answered（weekly-collect 沒讀完）。7 plugin 是否解了複製 skill — answered。8 待辦重複 — answered（零重複；記憶相關只查了幾個詞）。9 相近判決 — answered（沒有 Home Repo、wiki、claude-kit 的判決）。10 知識頁是不是 wiki — answered。11 外部服務整合 — answered。12 網路上的第一手說法 — answered，部分（文章經摘要工具讀到；設定進版本控管、Karpathy、Slack／Gmail 只有二手來源）。cold read: 通過（三題都能複述；依它的回報補了「防撞檢查」「登入憑證」「repo」三處白話說明）。
ask human:
  - q: 之後開新的對話時，你想從哪個資料夾開？
    option: 一律從 `F:\ymlab` 這個放所有專案的總資料夾開，再告訴它要去哪個專案 → 判決改成「把總資料夾做成正式的單一起點」。先開一則大改動的設計待辦，不直接改程式。
      pro: 你只要記得一個起點，同一段對話可以接連在好幾個專案裡做事。
      con: 照現在的程式這樣開，紀錄會寫進沒有修改歷史的總資料夾，也看不到同時在 fankeel 資料夾裡工作的其他對話。
    option: 照現在，先進到要做的那個專案資料夾再開 (assumed)
      pro: 每個專案的紀錄、設定、記憶都留在它自己的資料夾，現有的防撞檢查（兩段對話要改同一個檔案時會先攔下來）照常有效。
      con: 一件事要同時動兩個專案時，你得開兩段對話，或自己告訴它另一個專案在哪。
    reason: 這是你想怎麼工作的習慣。紀錄只看得出過去約 581 筆任務紀錄留在 fankeel 資料夾、13 筆留在總資料夾，看不出你以後想怎麼開。
  - q: 要不要讓 fankeel 自己帶「讀 Discord 訊息、收信、抓影片字幕」這類連到外部服務的工具？
    option: 要，先挑一個服務做 → 判決不變（只借缺的零件），多開一則「外部服務工具」待辦，等你決定先做哪個服務。
      pro: 你可以在對話裡直接說「去看 Discord 上那則回報然後修掉」，不用自己複製貼上。
      con: 每接一個服務就要多保管一組登入憑證（帳號密碼或金鑰），而 fankeel 上個月才為了不靠第三方把手機推播拔掉。
    option: 先不要，維持現在只用 GitHub 指令和網頁搜尋 (assumed)
      pro: 不用保管任何外部服務的登入憑證，fankeel 維持現在的大小。
      con: 外面的訊息還是要你自己貼進對話。
    reason: 過去的決定都往「不接外部服務」走，例如拔掉第三方手機推播。但沒有任何一處寫你想不想要聊天或信箱工具，這是你的需求，讀檔讀不出來。
  - q: 每個專案都會用到的那幾份檔案（專案清單、這台電腦的 fankeel 設定、每個專案都適用的習慣）要不要留修改歷史？
    option: 要，把 `F:\ymlab` 整個總資料夾變成一個 repo（用 git 記錄每次修改的資料夾） → 判決改成「把總資料夾做成正式的單一起點」。
      pro: 總資料夾裡每份檔案都有歷史，包含現在散在那裡、沒有歷史的 7 份判決。
      con: 裡面有 26 個資料夾，其中 16 個本身已經是獨立的 repo，要一個個設定成不納入。
    option: 要，但只把這幾份檔案收進一個小的私有 repo，總資料夾不動 (assumed)
      pro: 換電腦或設定改壞時可以直接還原，不用再手動留備份檔。
      con: 多一個要記得存檔提交的小 repo。
    option: 不用，留在這台電腦上就好 → 判決不變（只借缺的零件），少開「機器層設定留歷史」那一則待辦。
      pro: 什麼都不用多維護。
      con: 設定改壞只能靠手動備份救回，換電腦要重新設一遍。
    reason: 要不要為這幾份檔案多養一個 repo，是你的取捨。檔案只看得出 Claude Code 的設定檔 `settings.json` 旁邊有 4 份手動備份，看不出你覺得值不值得。

## 白話

建議只補缺的零件，開對話的方式不改。
這個模式像把所有工具搬進一間總辦公室，每次都從那裡出發。fankeel 的工具本來就跟著你走：它裝在使用者層，進哪個專案都在。所以「每個專案各抄一份工具」的麻煩，這裡沒有。
現在從 `F:\ymlab` 總資料夾開對話反而會出錯。程式會把紀錄寫進沒有修改歷史的總資料夾。那裡已經有 13 筆紀錄和 7 份判決，其中 3 筆把專案名打錯。
真正缺的是三樣。第一是一份寫明「有哪些專案、在哪、做什麼」的清單。第二是能跨專案查「當初為什麼這樣決定」的入口。第三是共用設定的修改歷史。
我列了四則待辦草案，都先不動手。
連 Discord 或信箱的工具、從哪裡開對話、共用設定要不要留歷史，這三件要你決定。

## Summary

### 一、簡報的前提有兩處要更正

1. **三層 CLAUDE.md 一份都不存在。** 簡報寫「使用者層、`F:\ymlab` 工作區層、各 repo 層」。讀者與我各測一次：`C:\Users\user\.claude\CLAUDE.md`、`F:\ymlab\CLAUDE.md`、`F:\ymlab\fankeel\CLAUDE.md` 都是 MISSING。`F:\ymlab` 底下只有 MiFanDiscordBot、pdm、RH、Telung_DP 四個資料夾有 CLAUDE.md。fankeel 的規則是靠 plugin 的 skill、inject hook 和依資料夾分開存的記憶送進對話，不是靠 CLAUDE.md。
2. **registry root 不只一個。** `findStateRoot` 從 cwd 往上走，停在最近一個含 `.fankeel/sessions` 的祖先（`lib/registry.js:114`）；都找不到才用啟動目錄（`lib/registry.js:183`）。磁碟上 `F:\ymlab`（13 筆）、`F:\ymlab\fankeel`（581 筆）、claude-kit（2 筆）、KilnPC（5 筆）各有自己的登記簿；SBIR、launch-video 沒有，在裡面開的對話會落到 `F:\ymlab` 那一本。所以在 fankeel 裡開的對話，root 是 `F:\ymlab\fankeel`，不是 `F:\ymlab`。`F:\ymlab` 本身不是 git repo（`git rev-parse` 回 fatal）。

這兩件事已寫進本任務的 context.md（2/40）。

### 二、把名詞換成動詞

- 「集中 skills」＝對話一開，誰把 skill 送到 agent 面前。Home Repo 靠 cwd 底下的 `.claude/skills`；fankeel 靠使用者層啟用的 plugin，不看 cwd。
- 「版本化設定」＝誰改了設定、改壞怎麼回得去、怎麼帶到另一台電腦。
- 「啟動入口」＝對話從哪個 cwd 起；hook 拿 `CLAUDE_PROJECT_DIR` 或 cwd 找 root，再用紀錄裡的 project 欄找專案。
- 「LLM wiki」＝一個決定的「為什麼」由誰寫下、誰做索引、誰來查、誰清過期的。
- 「路徑地圖」＝agent 在甲專案時，怎麼知道乙專案在哪、做什麼、能不能動。
- 「漸進揭露」＝專案多時，agent 先讀到哪幾行、要用時才讀到哪幾行。

### 三、元件比對表

| Home Repo 元件 | fankeel 現況 | 證據 |
|---|---|---|
| 統一啟動入口 | **刻意不做**，但有半套在跑。設計寫明專案的檔案歸專案、不歸上層工作區；`F:\ymlab` 卻已是一個 registry，有 13 筆紀錄，project 欄出現 Jussay-ASR、KlinPC（3 筆，錯字）、Quick-IME、fankeel、fankeel-dist | `lib/registry.js:114`、`:183`；`lib/profile.js:564`；`skills/fankeel-init/SKILL.md:23-24`；`docs/99-archive/2026-09-30-init.md:1878`、`:2210-2213`；`F:\ymlab\.fankeel\sessions` |
| 私有 skills | **已有**，而且不看 cwd。17 個 skill、17 個 agent 隨 plugin 0.219.0 發行，使用者層啟用；`F:\ymlab` 下沒有任何 `.claude/skills` 或 `.claude/commands`。唯一例外是 `F:\ymlab\fankeel\.claude\agents` 有 3 個檔（讀者推論是開發用覆寫，沒比對內容） | `F:\ymlab\fankeel\.claude-plugin\plugin.json`；`skills/fankeel/SKILL.md:72-75`；`README.md:11-12`、`:20-21` |
| 版本化 settings／CLAUDE.md | **部分**。專案層 profile 在 git 裡（fankeel 的 `.fankeel/profile.json` 有追蹤）。機器層 `C:\Users\user\.claude\fankeel\profile.json` 是散檔；`settings.json` 是散檔，旁邊有 4 份手動 .bak；`F:\ymlab\.fankeel\profile.json` 有 9 個 key 但那個資料夾不是 git。CLAUDE.md 三層都沒有。claude-kit 只裝 plugin、MCP、statusline，不管設定內容 | `lib/profile.js:16-17`、`:554-556`；`lib/registry.js:143-145`；`F:\ymlab\claude-kit\README.md:3`、`:20` |
| LLM wiki | **部分**：單專案版，寫入與檢查比 Karpathy 原版硬，缺跨專案入口。每個專案自己一棵 docs 樹（fankeel：157 份判決、118 份決策）；`docs-check.js` 查死連結，`docs-audit.js` 查過期與可能互相矛盾的頁；`why.js` 一次一個專案。監控站的文件搜尋會跨 registry，但只搜 reference 與 decision 兩類，是給人看的頁面。不屬於任何專案的知識（五個影片 repo、AI Engineer Summit）目前記在 fankeel 自己的判決資料夾；`F:\ymlab\docs\judgements` 有 7 份沒歷史的判決；SBIR 的 ProjectWorkspace 另有 197 份 | `scripts/why.js:192`；`lib/docsearch.js:13`、`:22`；`scripts/docs-check.js:5-12`；`scripts/docs-audit.js:13-19`；`.fankeel/docs.json` |
| 外部工具 | 聊天、信箱、影片：**刻意不做**。lib／scripts／skills／agents／hooks 裡 discord、gmail、youtube、webhook、telegram、ntfy 全是 0 命中；plugin 不帶 MCP server。GitHub：**部分**，land 用 `gh pr create`，`ci-status.js` 讀 `gh api`。使用者層只有 playwright 一個 MCP | `skills/fankeel-land/SKILL.md:430`；`scripts/ci-status.js:12`；`docs/90-agent/judgements/2026-10-26-remove-ntfy.md:75`；`docs/90-agent/judgements/2026-11-02-mcp-toolbox-db.md:103`；`docs/90-agent/todo/notify-3.md:1-12` |
| 路徑地圖 | **沒有**。只有事後留下的足跡：`--project` 每次 stat 第一段路徑；`roots.json` 只記走過的 registry 與時間，裡面大量是 Temp 下的 `fankeel-eval-*`；lead 檔只記 root；weekly 掃兩層找 `.git`。`F:\ymlab\.fankeel\map.md` 寫著「read first: nothing」 | `lib/docs.js:336`；`lib/badge.js:113-115`；`lib/weekly-git.js:52-61`；`C:\Users\user\.claude\fankeel\roots.json` |
| 自動 clone | **沒有**。lib 與 scripts 沒有 `git clone`；專案不存在時只印一行警告、退回 root | `lib/docs.js:339-340` |
| 自動 worktree | **部分**。只在 `task.js start` 時、任務等級達門檻才開，開在專案自己的 repo 裡；`--project` 能指到同一個 root 底下的別的專案。內建預設是不開，fankeel 這個專案設成 bounded。小任務與 `/fankeel-ask` 都留在主 checkout | `scripts/task.js:691`、`:1242-1244`、`:1254-1258`；`lib/profile.js:104`、`:429-435`；`docs/03-decisions/2026-11-07-worktree-bounded.md:8`、`:14`、`:23` |
| 漸進揭露 | 對「很多專案」：**沒有**（沒有清單，自然沒有分類）。對單一專案內部：已有，`.fankeel/map.md` 由 `scripts/map.js` 生成、docs.json 分桶、每任務一份 context.md | `scripts/map.js:16`；`.fankeel/map.md:1-11` |

### 四、照搬會變差的地方

1. **同一個 repo 被兩本登記簿管。** 從 `F:\ymlab` 起、指定 `--project fankeel` 的任務記在 `F:\ymlab\.fankeel\sessions`；在 fankeel 裡開的記在 fankeel 自己那本。`F:\ymlab` 那本裡現在就有 1 筆 project 是 fankeel。`lib/guard.js` 裡沒有讀 `roots.json` 或跨 registry 的呼叫（grep 無命中），所以鄰座很可能只看同一本。這是推論，`hooks/guard.js` 取鄰座的那段沒讀。
2. **專案會認錯。** profile 與 docs.json 跟著紀錄的 project 欄走（`lib/profile.js:564`），不看 agent 實際改的檔案。不帶 `--project` 時，紀錄、判決、待辦全落在 `F:\ymlab`，那裡沒有 git。專案名打錯時 `projectRootsFor` 只警告、退回 root（`lib/docs.js:339-340`），簡報看到的 `project KlinPC not found; using F:\ymlab` 就是那 3 筆錯字紀錄每次被讀到時印的。`profile` 子指令已補這個洞（`scripts/task.js:1275`），`start` 那條路沒看到同樣的拒絕；我沒實跑，因為 start 會寫檔。
3. **記憶與規則依 cwd。** Claude Code 的記憶依開啟的資料夾分開存，fankeel 的 16 則在 `F--ymlab-fankeel` 底下。repo 自己的 CLAUDE.md 要讀到裡面的檔案才載入（`agents/fankeel-init-scout.md:42-44`）。從總資料夾起，讀不到這 16 則。
4. **共用 checkout 被放大。** 上一份判決量到 123 組時間重疊裡 84 組在同一個 checkout；它的結論是只擋「動到整棵樹」的 git 指令、不改 worktree 預設（`docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md:70`）。單一入口讓所有對話共用 home 那個 checkout，wiki 與設定的修改也會互撞。記憶裡的 `--root` 陷阱（給了主 checkout 的 root，紀錄就寫進主 checkout）是同一類錯：cwd 不等於專案。
5. **版本化重複。** plugin 已經用 marketplace 發版。再放一份 `.claude/skills` 在 home repo，就有兩條發行管道，兩邊會漂移。
6. **憑證集中。** 這點來自二手來源的評論，不是 Pocock 本人說的。fankeel 的方向相反：2026-10-26 把第三方推播整個拔掉。
7. **`F:\ymlab` 變 repo 的代價。** 26 個資料夾，16 個已是獨立 repo，10 個不是。待辦 stall-1 記著同步軟體在監看這個資料夾（讀者轉述，我沒抽查）。

### 五、從別的領域借的做法

- **Android `repo` 與 Zephyr `west` 的 manifest。** 一份小清單列出每個 repo 的 name、path、revision、groups，清單自己住在一個小 repo；`sync` 補抓缺的，`group-filter` 只取一個子集。借清單的形狀與 groups（就是漸進揭露）。不借「工作區本身變 repo」，這兩個工具也沒這樣做。
- **chezmoi 與 GNU Stow。** repo 是設定的來源，往外套用到家目錄；工具照樣在任何地方執行。這正是不必改啟動模型的理由：來源集中，不等於起點集中。claude-kit 已經是「一行裝好」的安裝器，最接近套用端。
- **Karpathy 的 index、log、lint。** fankeel 有 index（`docs/README.md`）和 lint，log 由 git 與日期檔名代替。只借「查詢先讀索引、可跨專案」這一步。

研究員的結論：Home Repo 的必要部分是單一起點帶共用 skill、路徑地圖加缺了就 clone、每件平行工作一個 worktree、目標 repo 保留自己的 AGENTS.md。wiki、服務工具、團隊設定是附帶的。Pocock 的文章沒講「對話不是從目標 repo 起時，它的 hook 與設定怎麼套用」，這正好是 fankeel 會出錯的地方。文章也說這個模式是給做不成 monorepo 的情況用的，上千個 repo 時改用 skills marketplace，而 fankeel 已經在 marketplace 上。

### 六、待辦草案（只列，不開）

1. **專案清單｜沒有宣告的路徑地圖**
   完成條件：機器層有一份專案清單，每列有 name、path、一句用途、分類、remote（可空）；`task.js start --project <清單和磁碟都沒有的名字>` 以非零結束並印出最接近的名字，不再退回 registry root，有測試；weekly 與 station 在清單存在時讀清單、不存在時照舊掃描，有測試。
   重複檢查：無。路徑地圖、manifest、home repo、monorepo 零命中；最近的 data-1（資料位置，done）與 foreign-1（別專案試跑，blocked）不是同一件。
2. **跨專案查為什麼｜why.js 一次只查一個專案**（排在第 1 則之後）
   完成條件：`why.js <詞>` 加一個旗標後，一次列出專案清單上每個有 `docs.json` 的專案的命中列，每列標出專案名，有測試；不加旗標時輸出不變。
   重複檢查：無。wiki、知識庫零命中；explain-1、explain-2 只是提到 Karpathy。
3. **機器層設定｜沒有修改歷史**（等第三題的答案）
   完成條件：一支指令把機器層 profile 與專案清單匯出到指定資料夾，另一支從那裡套回；匯出再套回後 `task.js profile show` 的輸出相同，有測試；guide 有一段寫新機器怎麼還原。
   重複檢查：無。dotfiles、版本控管零命中；record-2、record-3、record-4 是跨機器搬任務紀錄（done），不是設定。
4. **跨專案習慣｜記在單一專案的記憶裡**（建議 watch）
   完成條件：`fankeel-slimmer` 或 init 的記憶步驟列出「內容沒提到這個專案」的記憶條目，提議搬到使用者層 CLAUDE.md，使用者逐條同意後才搬，有測試。
   依據：16 則記憶裡，用繁體中文回覆、網址獨立一行、TikTok 帳號已擷取這幾則不是 fankeel 專屬，別的專案的對話讀不到。
   重複檢查：只查了「使用者層、user-level、~/.claude/CLAUDE.md」幾個詞，命中 init-2、init-3（壓縮視窗，done），不是同一件。開之前請再 grep 一次「記憶」。

### 七、這次不開的三項

- **自動 clone。** 沒有第二台電腦或沙箱的證據，claude-kit 已管「新機器一行裝好」。清單留了 remote 欄，之後接得上。
- **外部服務工具。** 見第二題。依「fankeel 要長成整套」的方向在此提出：這是本判決唯一傾向留給外面的一項。最近的兩個需求已有 watch 條目：notify-3（gate 時手機收不到）、away-6（外部事件叫醒）。
- **單一啟動入口。** 見第一題。

順帶發現，不屬 fankeel 的待辦：`F:\ymlab\docs\judgements` 的 7 份判決沒有歷史；`F:\ymlab` 登記簿裡 3 筆 KlinPC 錯字紀錄；`roots.json` 裡有大量 Temp 評測目錄，有沒有清理機制沒查。

### 八、抽查結果

每個讀者抽一處，全部與原文相符：`agents/fankeel-init-scout.md:42-49`、`F:\ymlab\claude-kit\README.md:3`、`lib/registry.js:114` 與 `:181-194`、`lib/docs.js:312-344`、`lib/profile.js:554-566`、`scripts/task.js:1242-1264`、`lib/badge.js:113-116`、`lib/weekly-git.js:50-61`、`skills/fankeel/SKILL.md:70-75`、`docs/90-agent/todo/notify-3.md:1-14`、`2026-11-13-parallel-sessions-collide.md:70-75`、`scripts/why.js:186-194`、`lib/docsearch.js:13-39`，以及研究檔的來源表。

兩處讀者的說法比原文寬：
- `docs/03-decisions/2026-09-09-profile-judge-reader.md:40` 的「MCP 不做」只在講唯讀 reader 不靠 MCP 實作，不是對外部工具的總立場。「不接外部服務」的依據應是拔掉 ntfy 與 mcp-toolbox 兩份判決。
- `scripts/task.js:1275` 的「no such project under」屬於 `profile` 子指令，不是 `start`。

沒驗到的：guard 鄰座是否跨 registry；`start --project <錯字>` 今天是否仍被接受；claude-kit 是否公開；Pocock 的文章是經摘要工具讀的，X 貼文與影片沒讀到。

相關檔案：
- `F:\ymlab\fankeel\.fankeel\build\ask\1-home-repo-pattern-brief.md`
- `F:\ymlab\fankeel\.fankeel\build\task-20261113T143111\scratch\home-repo-research.md`
- `F:\ymlab\fankeel\.fankeel\build\task-20261113T143111\context.md`

## 人類的回答

answered: 2026-11-13T14:50:52.297Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 之後開新的對話時，你想從哪個資料夾開？ | 照現在，先進到要做的那個專案資料夾再開 | 我在 SBIR PROJECTWORKSPACE 都會開 在那邊 有時候要讀取好幾個專案 但是大部分時候都是進入到要做的那個專案資料夾 而且多個 REPO 不一定適合所有人 所以考慮看看 | 分支外 |
| 要不要讓 fankeel 自己帶「讀 Discord 訊息、收信、抓影片字幕」這類連到外部服務的工具？ | 先不要，維持現在只用 GitHub 指令和網頁搜尋 | 目前還沒有接入任何外部服務 可能是 STATION 自己的 TAILSCALE 這樣 我還有聽我朋友說 他用 TAILSCALE + VSCODE 開 PORT 讓他跨電腦讀取檔案 這個感覺之後可以弄到 TODO | 分支外 |
| 每個專案都會用到的那幾份檔案（專案清單、這台電腦的 fankeel 設定、每個專案都適用的習慣）要不要留修改歷史？ | 要，但只把這幾份檔案收進一個小的私有 repo，總資料夾不動 | 我其實不希望整個變成 REPO 因為有些還是私人東西還有資料 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-13T14:51:12.099Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

