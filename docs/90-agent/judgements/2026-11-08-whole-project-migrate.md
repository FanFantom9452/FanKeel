---
judged: 2026-11-08T04:14:57.507Z
model: fable
agent: fankeel-judge
task: "比較 Zed Delta 與 fankeel，找可借鏡之處"
session: d70d3b69-0eb2-47b4-a651-958709522d3d
stage: survey
human: yes
---

# Brief 63 — 整個專案連 session、設計過程一起跨機遷移，怎麼做最好？

## Question

# Brief 63 — 整個專案連 session、設計過程一起跨機遷移，怎麼做最好？

html: yes
record: docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md

## Why this is a second ask

Brief 62 (filed at the record above — read its pick, its option (3) "shelf 匯出／匯入 + adopt", and its Summary §四) assumed a task stays on one machine. Its `ask human:` asked whether the user moves an in-progress task to another machine. The user answered off-branch, verbatim:

> 之前有發生過需要跨機器 同個專案 現在都是依靠 NAS 或是 ZIP 壓縮 GITHUB 以前當做固定最新存放庫 但是有些專案 會排除掉一些東西 或者是說 FANKEEL 的設計 是所有設計過程 甚至 SESSION 任務都會保留下來 最好是整個都可以遷移

Read it as: yes, they move projects between machines; today by NAS copy or ZIP; GitHub used to be the always-latest store but some projects exclude things (gitignored state), and fankeel keeps the whole design process and session tasks, so they want the **whole thing** to migrate — not just one task's registry entry.

## Question

What is the best way for fankeel to make a project — code, fankeel's per-project state, in-progress and finished tasks, the design process, and the sessions behind them — move from one machine to another and carry on there? Answer:

1. **Inventory**: every place fankeel's state for one project lives, and for each: in git or not, machine-specific or not (absolute paths, pids, configDir slug), size order, sensitive or not. At least: the repo; `.fankeel/` subdirs that are ignored (`sessions/`, `build/`, `station/`, `worktrees/`, `bundles/`, `imports/`, `tmp/`, `cards/`); the machine profile and shelf under `<configDir>/fankeel/`; Claude Code transcripts `<configDir>/projects/<slug>/*.jsonl` and `subagents/`, where `<slug>` comes from the absolute project path; the memory dir `<configDir>/projects/<slug>/memory/`; git worktrees and `fk/` branches; anything else you find.
2. **What breaks** when copied naively by NAS/ZIP: absolute paths, slug change when the drive or folder differs, liveness by pid, two machines both live on one project, worktree `.git` files pointing at the old path, CRLF, secrets and `sensitive.txt`.
3. **The design**: one approach with its trade-offs, pick among the options below, say what fankeel already has that it builds on (record.js bundles, retro ZIP import, the closed-task ZIP judgement, adopt/handoffSha, station peers), and the first concrete edit and its test. State a success criterion that can fail (e.g. "on machine B after import, `/fankeel` lists the task, Adopt works, `claude --resume <id>` opens the session, judgements and build/ handoffs are there").

## Options

A. **git carries it** — stop ignoring the durable parts (`.fankeel/build/`, maybe sessions) so a push/pull is the migration; transcripts and memory stay out.
B. **A fankeel pack/unpack command** (e.g. `task.js pack` / `unpack`, or a `migrate.js`) — one ZIP of everything git does not carry for this project (ignored `.fankeel/` state, registry entries, machine profile rows, transcripts and memory for this project's slug), with path and slug rewrite on unpack, entries arriving stood-down-until-adopted, and a dry-run report.
C. **Shared location** — put the configDir or `.fankeel/` on the NAS / sync folder and point both machines at it.
D. **Document a manual procedure only** (which folders to copy, which to rewrite), no code.
E. Something else, or a combination (say which parts go where).

## Background in this repo (read before deciding)

- The record above (brief 62) and `docs/90-agent/judgements/2026-11-01-shared-session-state.md` (brief 1: pick A, its flip conditions) — stay consistent or say why the user's answer flips them.
- Closed-task ZIP judgement (brief `1-closed-task-zip`, find its judgement in `docs/90-agent/judgements/`), the retro-all ZIP import (`skills/fankeel-retro-all/SKILL.md`), `scripts/record.js` (bundles, redaction `[HOME]`, `sensitive.redact`), `scripts/conversation.js` (how transcripts are found — slug logic).
- Registry and shelf: `docs/90-agent/reference/registry.md` (adopt, handoff, handoffSha, shelf under `<configDir>/fankeel/shelf/`), `scripts/task.js`, `lib/live.js` (liveness).
- `.fankeel/.gitignore`, `.gitignore`, `lib/profile.js` (machine vs project layers), `docs/90-agent/reference/station.md` (peers, machines), judgement `2026-10-27-one-phone-three-pcs.md`.
- TODO tree `docs/90-agent/todo/` — check for an existing entry on migration/export/shelf before proposing a new one.
- Constraint: fankeel is a Claude Code plugin with no server beyond the local station; no new per-turn rule line; Windows is the user's platform (paths like `F:\ymlab\...`, slug `F--ymlab-fankeel`). Whether Claude Code can resume a session whose transcript was copied from another machine is a fact to check (docs or local evidence), not assume — say unverified if not settled.

## What counts as an answer

The inventory table; the breakage list; one pick with reasons and a failable success criterion; the first edit and its test; which parts become TODO entries (titles), and what stays manual.

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` (≤600 chars, 繁體中文), then `## Summary` in 繁體中文 with the inventory table and, if it helps, a ```chartroom fence of what moves where.

## Answer

pick: B — 一支 `scripts/migrate.js plan / pack / unpack`：pack 把 git 不載的整個專案狀態（.fankeel/sessions 條目、build/task-*、這個 root 的 shelf、各 session 的 transcript＋subagents、projects/<slug>/memory/，bundles/imports 選帶）裝成一個 ZIP，條目去掉 configDir/host/worktree 並把來源停機記 handoffSha；unpack 在 B 重算 slug 與 shelf 目錄、寫入 B 的 configDir、條目到達即 stood-down 待 adopt；plan 是乾跑的清單。配套：D 的手冊頁寫「什麼靠 git、什麼靠 ZIP、什麼在新機重建」；A 與 C 不採。
why: 本專案已被搬過一次且證據在檔案裡：527 筆條目有 296 筆 configDir 是本機不存在的 `C:\Users\Owner\.claude`，這 296 筆在本機一份 transcript 也找不到（0/296，自查 lib/detail.js transcriptOf），這就是 NAS／ZIP 直接複製的結果——使用者要留的「設計過程與 session」上次已丟一半。
  地基都在：record.js 的 export/import 已有 ZIP、manifest、sha256、sensitive 遮蔽、imports/（record.js:497-650、:583-650）；shelf 已把結束 session＋build 目錄搬進 configDir 並 copy-count-delete 跨磁碟（lib/shelf.js:5-7）；adopt 已重寫 configDir/host 並以 handoffSha 報 claims 差異（scripts/task.js:1439、:1535-1545）；fankeel 讀 transcript 只看 session id、掃所有 slug 目錄（lib/detail.js:750-770）。
  Claude Code 官方（63-claude-resume-research.md:9-11）：transcript 在 `projects/<非英數→'-'>/<id>.jsonl`，`--resume <id>` 自 v2.1.223 跨所有 projects 搜尋（本機 2.1.317），也接受絕對 .jsonl 路徑；「複製到另一台後能否 resume」官方未寫、只有 issue #58591 回報成功 → unverified，成功準則拿它當失敗條件。
  A 不可：brief 1 已拒 registry/build 進 git（每 prompt 重寫；build/ 現在 3.0G、57,952 檔，transcripts 2.5G 且私人）。C 不可：brief 41 :72 明寫共用 configDir／同步 checkout 會讓 serve.json、remote.json、手機收件匣互蓋，liveness 只認本機 pid（live.js:41-49）。D 單做不夠：slug 算法、configDir 重寫、遮蔽都是手抄會錯的（closed-task-zip :59）。
  與 brief 1 的 A 一致：進行中狀態仍本機、不同步；搬移是一次性交接（pack 時來源停機、unpack 到達即待 adopt），不碰 liveness；brief 62 的條件式 TODO「shelf 匯出／匯入」併入本條，不另開。
would flip if: B 上 `claude --resume <id>`（含 `--resume <絕對 .jsonl>`）對搬來的 transcript 一律 "No conversation found" → transcripts 只當 bundle 存檔（retro 可讀、不可 resume），pack 其餘不變；使用者的專案常無遠端可拉 → ZIP 加 `git bundle --all`（ask human 第二選項）。
unread: nothing（`.fankeel/map.md` 只查狀態目錄段未整讀；`.fankeel/build/` 3.0G 的內容組成未查）
delegated: sonnet — .fankeel/.gitignore, .gitignore, .gitattributes, .fankeel/* du 與 ls, git ls-files/worktree list/branch fk/*, .fankeel/worktrees/1e1e18e7/.git 與 .git/worktrees/1e1e18e7/gitdir, lib/sensitive.js, .claude/, .fankeel/cards/, .fankeel/map.md:62-65；sonnet — lib/registry.js, scripts/task.js（adopt、USAGE）, lib/live.js, lib/shelf.js, docs/90-agent/reference/registry.md, C:\Users\user\.claude\fankeel\, .fankeel/sessions/ 一筆樣本；sonnet — lib/profile.js, docs/90-agent/reference/station.md, scripts/station.js, lib/peers.js, <configDir>/fankeel/{serve,remote,profile,roots,rc-seen}.json 鍵名, .fankeel/station/；opus — scripts/conversation.js, lib/detail.js, scripts/memory-check.js, lib/shells.js, <configDir>/projects/ 目錄清單, F--ymlab-fankeel/ 計數與最新 transcript 欄位, C:\Users\user\.claude.json 鍵名, <configDir>/ 頂層；sonnet — scripts/record.js, lib/bundle.js, skills/fankeel-retro-all/SKILL.md, judgements/2026-11-02-closed-task-zip.md, lib/handoff.js, .fankeel/bundles, .fankeel/imports；sonnet — judgements/2026-11-01-shared-session-state.md, 2026-10-27-one-phone-three-pcs.md, 2026-10-20-retro-full-record.md, 2026-11-06-git-workflow.md, docs/90-agent/todo/（record-2、registry-1、data-1、collisions-1、audit-1）, scripts/todo.js；sonnet — lib/chartroom/README.md, lib/board.js, lib/judgepage.js, docs/90-agent/reference/plain-language.md, judgements/2026-10-28-writer-segmentation-rules.md；researcher sonnet — code.claude.com/docs/en/{sessions,cli-reference,claude-directory,how-claude-code-works,settings-reference}, github anthropics/claude-code issues #58591 #27473 #5768, CHANGELOG → .fankeel/build/ask/63-claude-resume-research.md
checklist: 1 .fankeel 各目錄在不在 git／大小／絕對路徑或 pid — answered；2 registry 位置、條目欄位、liveness、shelf／adopt／handoffSha、有無匯出入指令 — answered（無 export/import/pack/migrate 指令；todo.js migrate 是舊格式轉換）；3 profile 機器層／專案層與 station 狀態（pid、port、token） — answered；4 transcript slug、大小、cwd 欄位、.claude.json 結構 — answered；5 record.js bundle／export／import、retro-all ZIP、closed-task-zip 判決、handoff 路徑 — answered；6 brief 1、brief 41 的 pick 與翻轉條件、todo 樹既有條目 — answered（無遷移條目；record-2、registry-1 最近）；7 chartroom 行格式與白話規則 — answered；8 Claude Code 官方：transcript 位置、--resume 範圍、搬移後可否 resume — answered（前兩項證實；跨機複製後 resume 為 unverified）
ask human:
  - q: 你會搬的專案，另一台電腦是否都拉得到同一個 git 遠端（GitHub／Gitea）？還是有些專案只在本機或 NAS、沒有遠端？
    option: 都有遠端，程式碼走 push/pull (assumed)
      pro: ZIP 只裝 git 不載的狀態，體積小、不重複存程式碼
      con: 搬之前必須先 push，忘了就會在 B 看到「handoffSha 不在歷史裡，先 pull」
    option: 有些沒有遠端、或 NAS 才是主存放 → pick 不變，但 pack 加 `--with-repo`：ZIP 多放一個 `git bundle --all`（含 fk/* 分支），unpack 先從它 clone／fetch
      pro: 一個 ZIP 就是完整專案，NAS 只當運輸
      con: ZIP 多出整個 git 歷史的大小，B 上要先 fetch 再 checkout
    option: 程式碼也不想靠 git，整個資料夾連 .git 直接複製 → pick 不變，unpack 多做 `git worktree prune` 並重寫 worktree 的 .git 指標，手冊頁加「複製前先刪 .fankeel/worktrees/」
      pro: 最接近現在的習慣
      con: worktree 的 .git 檔與 .git/worktrees/*/gitdir 都是絕對路徑，不處理就壞
    reason: 其他專案有沒有遠端、B 上連不連得到 Gitea，是你的環境與習慣，倉庫裡沒有檔案記錄

## 白話

建議做一個「打包／拆包」指令：把 git 帶不走的任務條目、設計過程檔、對話紀錄與記憶裝成一個 ZIP，到另一台拆開就能接手。
像搬家：傢俱（程式碼）走貨車（git），抽屜裡的文件和相簿（對話）要另外裝箱貼標，到新家照新門牌歸位。
直接用 NAS 或 ZIP 複製的後果已經在這個專案裡：一半任務條目還指著舊電腦的使用者資料夾，那些對話一份都找不回來。
兩台電腦同時開同一份，彼此會把對方當成還活著的 session；拆包時任務先停在「待接手」，你按下接手才啟用。
不全放進 git：設計過程檔有 3 GB、五萬多個檔案，對話紀錄 2.5 GB 且含私人內容，git 歷史裝不下也不該裝。
第一步先做「試算」：只列出會搬什麼、多大、哪些欄位要改成新電腦的，不動任何檔案；你看過表再真的打包。

## Summary

### 一、盤點：fankeel 一個專案的狀態住在哪

| 位置 | 在 git？ | 機器相依？ | 大小（本專案） | 敏感？ | 證據 |
|---|---|---|---|---|---|
| 程式碼＋docs/90-agent/（judgements、todo 499 則、records、plans）＋ `.fankeel/{.gitignore,audit.json,docs.json,profile.json,prose.md,render.json,suite.json,verify/}` | 是（`git ls-files .fankeel` = 9 檔） | 否 | — | 否 | reader 1 |
| `.fankeel/sessions/<uuid>.json`（registry 條目） | 否，`.fankeel/.gitignore:1` | **是**：`configDir` 絕對路徑（296 筆 `C:\Users\Owner\.claude`、231 筆 `C:\Users\user\.claude`）、`host` 是 Desktop 的 `local_` id；`worktree.path` 相對（task.js:1225）、`claims` 相對；無 pid、無 hostname | 7.1M／527 檔，active 4、帶 handoff 8 | 低（任務文字） | lib/registry.js:140-141、task.js:1439、自查計數 |
| `.fankeel/build/task-<started>/`（handoff、context.md、survey/design/plan） | 否，`:3` | 低：`checkout` 存相對路徑（lib/handoff.js:23-25、:44-48 由 `started` 推目錄）；抽樣 context.md 0 個絕對路徑 | **3.0G／57,952 檔**（組成未查） | 可能含對話摘錄 | reader 5 |
| `<configDir>/fankeel/shelf/<basename>-<sha1(絕對路徑)[0:8]>/`（結束 ≥14 天的 session＋其 build 目錄，index.sqlite） | 否 | **是**：目錄名含絕對路徑雜湊（shelf.js:24-27）；索引 `root`、`file`、`build` 欄都是絕對路徑（shelf.js:152-173） | 本機尚無（還沒 shelf 過） | 同 build | 自查 |
| `.fankeel/station/`（前端資產＋`station-data.js` 6.9MB 生成資料） | 否，`:5` | 重生即可 | 117M／1028 檔 | 含 session 資料 | reader 3 |
| `.fankeel/worktrees/<id8>`＋`fk/<id8>`、`.claude/worktrees/*`（12 個） | 否，`:6`、root `.gitignore:3` | **是**：`.git` 檔 `gitdir: F:/ymlab/fankeel/.git/worktrees/1e1e18e7`，回指檔也是絕對路徑；Temp 下已有 5 個 prunable | 67M＋760M | 否 | reader 1 |
| `.fankeel/bundles/*.jsonl.gz`、`.fankeel/imports/` | 否，`:10`、`:11` | 否（bundle 只遮 sensitive 字，不遮 `[HOME]`；export ZIP 才遮） | 82M／11、57M | 已遮蔽 | record.js:244-248、:431-445 |
| `.fankeel/tmp/`、`map.md`、`index.html`、`station.bat/sh` | 否，`:12,:2,:4,:8,:9` | 重生 | tmp 26,905 檔 | 否 | reader 1 |
| `.fankeel/cards/<sid>.json`（＋`.json.<pid>.tmp` 殘檔） | **未追蹤也未 ignore**（`??`） | 檔名含 pid | 281K／79 | 否 | lib/taskcard.js:98-104 |
| `.fankeel/sensitive.txt` | 否，`:7` | 每台各一份；本機不存在 | 0 | 本身即敏感 | lib/sensitive.js:5,:16 |
| `.claude/settings.local.json`（ignored）、`.claude/agents/`、`.playwright-mcp/`（未追蹤） | 否 | 專案層 Claude 設定與 log | 小 | 低 | reader 1 |
| `<configDir>/fankeel/profile.json`（機器層 profile） | 否 | 是：`notify.topic`、`quota.*` 綁帳號；`station.configDirs` 存絕對路徑；專案值優先、`ui.lang` 只讀機器層（profile.js:536-545） | 294B | `notify.topic` 準敏感 | reader 3 |
| `<configDir>/fankeel/{serve.json, remote.json, peers.json, roots.json, rc-seen.json, index.html, station/cache, weekly/}` | 否 | **全是**：serve.json pid/port；roots.json 絕對 root 清單（每次 write 重寫，station.js:57-70） | 129M | **remote.json（配對碼＋裝置 token）、peers.json（token）絕不可搬**（lib/peers.js:5-6） | reader 3 |
| `<configDir>/projects/F--ymlab-fankeel/<id>.jsonl`＋`<id>/{subagents/,tool-results/,custom-title.json}` | 否 | **是**：slug＝絕對路徑非英數→`-`（官方；scripts/memory-check.js:93 同式）；每行 `cwd` 絕對路徑（149/354 行）；worktree 內的 session 另有自己的 slug 目錄 | **2.5G**：184 jsonl＋239 目錄；整個 projects/ 6.5G | **私人**：含 home 路徑與對話全文；官方預設 30 天清除 | reader 4、研究檔 :9-11 |
| `<configDir>/projects/F--ymlab-fankeel/memory/`（MEMORY.md＋9 檔） | 否 | slug 綁定；內容含機器筆記（Chrome 路徑） | 44K | 低 | reader 4 |
| `C:\Users\user\.claude.json`（`projects["F:/ymlab/fankeel"]`：trust、history、lastSessionId；`machineID`、`oauthAccount`） | 否 | 是（帳號、機器） | 小 | 帳號 | reader 4 |
| `<configDir>/sessions/<pid>.json`（Claude Code 自己的 liveness 檔） | 否 | 只有本機有意義（live.js:41-49） | — | 否 | reader 2 |

### 二、直接用 NAS／ZIP 複製會壞什麼

1. **configDir 絕對路徑 → 鬼 session**：B 上 `isLive` 看到條目的 configDir 與本機不同就去掃那個目錄，目錄不存在 `runningIds` 回 null，`!ids` → 永遠判活（live.js:152-155）。只要搬來的條目仍 `active:true`，guard 與 suite（guard.js:130-131、suite.js:74-76）就一直看到一個不存在的鄰居。本機現況：296 筆 Owner 條目正是這種，只因都已結束才無害。
2. **對話找不回**：fankeel 以 session id 掃 `projects/*`（detail.js:755-770），transcript 沒一起搬就全失：Owner 的 296 筆在本機 0 份找得到；user 的 231 筆也只剩 130 份（其餘是 30 天清除或 bench 探針，未查）。retro、station 詳情頁、`record.js session` 全部報 "no transcript … under <configDir>/projects"。
3. **slug 改變**：磁碟或資料夾不同 → `F--ymlab-fankeel` 變別的名字；Claude 的 picker 與 `--continue` 只看當前目錄的 slug；`--resume <id>` 自 2.1.223 跨 projects 搜，但同一 id 兩份就報找不到（研究檔 :9-10）。
4. **pid liveness**：`<configDir>/sessions/<pid>.json`、`serve.json` 的 pid/port 到另一台全無意義。
5. **兩台同時活**：A 的條目仍 active、B 又複製一份 → 兩個擁有者；registry 無機器欄（`host` 只是 Desktop id），guard 跨機看不到（brief 1 :59）。
6. **worktree 絕對指標**：`.fankeel/worktrees/1e1e18e7/.git` 與 `.git/worktrees/1e1e18e7/gitdir` 兩向都是 `F:/ymlab/...`，搬了就全壞，要 `git worktree prune` 重建。
7. **shelf 錯位**：目錄名含絕對路徑雜湊、索引三欄絕對路徑（shelf.js:24-27、:173），B 找不到 A 的架子，adopt 從 shelf 撈回（task.js:1414）會失敗。
8. **roots.json**：絕對 root 清單，B 的 station 要等第一次 write 才列出此專案（station.js:61-70 自癒，不嚴重）。
9. **CRLF**：`.gitattributes:1` `* text=auto eol=lf` 只管追蹤檔；忽略的 JSON/JSONL 由 Node 以 `\n` 寫，ZIP 與 NAS 複製位元不變 → 不壞；風險只在 Windows 編輯器重存。
10. **秘密**：`remote.json`（配對碼＋裝置 token）、`peers.json`、`.credentials.json`、`profile.json` 的 `notify.topic` 若隨 configDir 整個複製就外流；transcript 含 home 路徑與可能的金鑰。`sensitive.txt` 每台不同、本機沒有，遮蔽結果會因機器而異（retro-full-record :113）。
11. **30 天清除**：Claude Code 預設 `cleanupPeriodDays` 清 transcript（官方 claude-directory），拖久了沒得搬。
12. **memory/** 搬得過去但內容有機器筆記（Chrome 路徑），B 上會誤導一行。

### 三、設計：B，`scripts/migrate.js plan | pack | unpack`

**建在什麼上**：`lib/zip.js`＋record.js export 的 manifest/sha256/`imports/` 慣例（record.js:555-574、:583-650）；`lib/bundle.js filesOf`（主 transcript＋`<id>/subagents/*.jsonl`，bundle.js:16-27）；`lib/sensitive.js redact`（`--mask` 時）；`lib/shelf.js`（跨磁碟 copy-count-delete、`shelfDir(root)`、`index(rows)`）；`lib/handoff.js dirFor`（由 `started` 定 build 目錄）；`task.js adopt`（已會從 shelf 撈回、重寫 configDir/host、報 handoffSha 後變了哪些 claims）；`scripts/memory-check.js:93` 的 slug 式子抽成 `lib/slug.js`（含官方 200 字截斷規則）；station peers 不動（兩台都開時仍可互看）。

**pack（A 機）**：選取＝`.fankeel/sessions/` 全部條目＋此 root 的 shelf 條目（`--since`、`--task` 可縮）→ 每筆的 build 目錄（dirFor）→ 每筆 `sessions` 清單的 transcript＋subagents＋`tool-results/`＋`custom-title.json` → `projects/<slug>/memory/` → `--with-bundles`、`--with-imports`、`--with-repo`（`git bundle --all`）選帶。條目寫進 ZIP 前去掉 `configDir`、`host`、`version`、`worktree`。對 `active:true` 的條目：要求工作樹乾淨且 HEAD 已 push（`--allow-dirty` 可略），寫 `handoffSha=HEAD`，來源改 `active:false, ended:{reason:'migrated'}`（`--copy` 只複製不停機）。manifest：`{export:1, migrate:1, root:'[ROOT]', slug, hostname, platform, fankeel, claudeCode, gitHead, remotes, files:[{path,bytes,sha256}], counts}`。transcript 預設不遮（搬給自己）、`--mask` 走 `bundle.pack`。不裝：`station/`、`tmp/`、`worktrees/`、`cards/`、`map.md`、`index.html`、機器 profile、serve/remote/peers/roots.json、`.claude.json`。

**unpack（B 機）**：`--root <已 clone 的 repo>`（檢查 `git cat-file -e <gitHead>`，否則「先 pull」）、`--config-dir` 預設 `liveConfigDir()`。重算 `slug=projectSlug(root)`；條目寫入 `.fankeel/sessions/`，`configDir`＝B 的、`active:false`、`ended.reason='migrated'`，保留 `task/route/stage/claims/notes/next/handoff/handoffSha/started/sessions`，id 已存在者跳過並列出（同 import 的 bundle 跳過規則）；build 目錄放回 `.fankeel/build/`；shelf 條目進 B 的 `shelfDir(root)` 並重建索引；transcript 與 sidecar 放 `<configDir>/projects/<slug>/`；memory 不覆蓋既有 `MEMORY.md`（寫 `MEMORY.migrated.md` 並說明）；roots.json 蓋章。接著使用者：`/fankeel` → Adopt → `task.js adopt <id>` → `claude --resume <id>`（保險用 `--fork-session`）。

**plan**：兩邊都可跑，只印清單（會搬什麼、各多大、哪些欄位改寫、哪些跳過），不寫任何檔。

**取捨**：多一支指令與測試；ZIP 可能到 GB 級（故預設不帶 bundles/imports，plan 先報大小）；transcript 不遮就不能順手送別人（那是既有 export 的工作）；兩台同時進行同一任務仍不支援（符合 brief 1 的 A）。

**第一刀與測試**：(1) `lib/slug.js` 的 `projectSlug(abs)`，memory-check.js:93 改用它；(2) `scripts/migrate.js plan --root <r> [--config-dir <c>]` 只讀清單。`tests/migrate-plan.test.js`：臨時 root 放 `.fankeel/sessions/<id>.json`（configDir `X:\nope\.claude`、started `2026-01-01T00:00:00Z`、sessions `[id]`）、`.fankeel/build/task-20260101T000000/handoff.md`、`.fankeel/station/x.js`、`.fankeel/tmp/x`；假 configDir 放 `projects/<別的slug>/<id>.jsonl` 與 `projects/<slug>/memory/MEMORY.md`。斷言：plan 列出該條目並標 `configDir: rewrite`、列出 build 目錄、在別的 slug 下仍找到 transcript、列出 memory；`station/`、`tmp/` 不出現；`projectSlug('F:\\ymlab\\fankeel')==='F--ymlab-fankeel'`、`projectSlug('/home/u/a.b_c')==='-home-u-a-b-c'`。

**可失敗的成功準則**（B 機，或同機第二個 clone＋`CLAUDE_CONFIG_DIR=<tmp>` 模擬，suite 可跑）：
1. `unpack` 回 0，報表數量＝manifest 數量，每個 build 檔 sha256 相符。
2. B 的 `/fankeel`／`task.js show` 列出任務為待接手（`active:false`、`ended.reason=migrated`、handoff 保留）。
3. `task.js adopt <id>` 在 gitHead 上印 `no claim changed since handoff <sha8>`；gitHead 不在歷史時明確失敗「先 pull」。
4. `conversation.js <id>` 在 B 的 configDir 找到 transcript；`record.js session --closed` 能打包它。
5. `claude --resume <id>` 在 B 的 root 開啟該 session（人工；印 "No conversation found" 即失敗；備援 `--resume <絕對 .jsonl>`）。
6. B 的 guard／suite liveness 列出 0 個來自搬入條目的活鄰居。
7. ZIP 內不含 `remote.json`、`peers.json`、`.credentials.json`、`serve.json`、`station/`、`tmp/`、`worktrees/`。
8. plan 估的大小與實際 ZIP 差距 <10%。

**TODO 條目（標題）**：
1. 「migrate.js pack／unpack／plan：整個專案的 fankeel 狀態連 session 跨機搬移」（label registry）— 取代 brief 62 的條件式第三件。
2. 「跨機搬移手冊：什麼靠 git、什麼靠 ZIP、什麼在新機重建」（label docs）。
3. 「.fankeel/cards/ 加進 .fankeel/.gitignore」（label registry；brief 62 與本次都看到 `??`）。

**仍手動**：B 裝 Claude Code（≥2.1.223 才有跨 projects resume）與同版 fankeel plugin；`git clone`／pull 到 gitHead；Tailscale、`station.remote`、手機與 peers 配對（token 從不搬）；`FANKEEL_BROWSER` 等機器 profile；`.fankeel/sensitive.txt`；worktree 由 task.js 需要時重建（unpack 已把 `worktree` 欄去掉）；`.claude.json` 的首次信任對話；實際執行 `claude --resume`。

### 四、與既往判決的關係

brief 1（2026-11-01 :58-65）pick A 不變：進行中狀態不共享、不同步；本設計是一次性交接，D 的翻轉條件（多人同時）未達。brief 41（:72）正是 C 的否定證據。closed-task-zip（:57-62）的 ZIP／遮蔽／import 慣例直接沿用，不另創格式。todo/record-2.md:13 使用者原話「電腦是獨立的，需要跨網路跨電腦給資料，所以才需要 ZIP 包」與本設計同一哲學。todo/registry-1.md:16 使用者的長期方向是「所有 session 跑在同一台機器、由雲端 API 回傳狀態」，pack 是過渡，不阻擋它。brief 62 的 (3) 由本條吸收。

```chartroom
{"chartroom":1,"title":"整個專案跨機搬移：什麼走哪條路","root":"main"}
{"view":"main","title":"整個專案跨機搬移：什麼走哪條路","dir":"LR"}
{"node":"git","in":"main","lane":"git","label":"git push/pull：程式碼、docs/90-agent、.fankeel/*.json","to":["b"]}
{"node":"p1","in":"main","lane":"pack","label":"ZIP：sessions 條目（去 configDir/host，到達即待 adopt）","to":["b"]}
{"node":"p2","in":"main","lane":"pack","label":"ZIP：build/task-* 與 shelf 裡已結束的","to":["b"]}
{"node":"p3","in":"main","lane":"pack","label":"ZIP：transcript＋subagents＋memory/","to":["b"]}
{"node":"p4","in":"main","lane":"pack","label":"ZIP（選）：bundles/、imports/、git bundle","to":["b"]}
{"node":"re","in":"main","lane":"rebuild","label":"B 重生：station/、map.md、worktrees/、tmp/、cards/、roots.json","to":["b"]}
{"node":"man","in":"main","lane":"manual","label":"手動：Claude Code＋plugin、Tailscale 配對、FANKEEL_BROWSER、sensitive.txt","to":["b"]}
{"node":"b","in":"main","lane":"target","label":"機器 B：/fankeel 列出 → Adopt（報 handoffSha 後的差異）→ claude --resume"}
```

### 五、抽查結果

每位 reader 抽一處，另自查數筆，全部相符：`.fankeel/.gitignore` 12 行全文；lib/live.js:149-158（他機 configDir 掃不到即判活）；scripts/task.js:1405-1454（adopt 從 shelf 撈回、configDir/host 改本 session、started 保留、sessions 串接）；lib/profile.js:536-545（專案值優先、ui.lang 例外）；lib/detail.js:750-770（以 id 掃所有 slug 目錄）；scripts/record.js:234-265（bundle 只含 transcript、寫 `.fankeel/bundles/`）；docs/90-agent/todo/record-2.md:13（使用者 ZIP 原話）與 registry-1.md:16；lib/shelf.js:1-28、:150-173；lib/chartroom/README.md:18-38；63-claude-resume-research.md:9-18。自查：task.js:1225 worktree.path 相對；bundle.js:16-27 含 subagents 不含 tool-results；taskcard.js:98-104 cards 用途；station.js:57-70 roots.json；`git remote -v` origin GitHub＋gitea；條目計數 527／active 4／configDir 分佈 296:231；`C:\Users\Owner\.claude` 不存在；Owner 條目 transcript 0/296、user 條目 130/231。

### 六、context.md

寫入 `.fankeel/build/task-20261108T032915/context.md` 三條：transcript 以 session id 掃所有 slug 目錄（detail.js:750）；shelf 目錄與索引含絕對路徑（shelf.js:24）；296/527 條目指向不存在的 Owner configDir 且 transcript 0 份（task.js:1439）。

### 七、未能查到的

跨機複製 transcript 後 `claude --resume` 是否成功（官方未寫，issue #58591 單一回報）；transcript 每行 `cwd` 在 resume 時是否被用到；`.fankeel/build/` 3.0G 的組成；user 條目缺的 101 份 transcript 是 30 天清除還是探針；shelf 的 index.sqlite 搬到 B 後除 root/file/build 三欄外是否還有別的絕對路徑。研究檔：`F:\ymlab\fankeel\.fankeel\build\ask\63-claude-resume-research.md`。

## 人類的回答

answered: 2026-11-08T04:18:12.480Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你會搬的專案，另一台電腦是否都拉得到同一個 git 遠端（GitHub／Gitea）？還是有些專案只在本機或 NAS、沒有遠端？ | 都有遠端，程式碼走 push/pull | 都有遠端，程式碼走 push/pull | 照 pick: |
decision: 照 pick:

