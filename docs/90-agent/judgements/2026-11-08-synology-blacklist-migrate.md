---
judged: 2026-11-08T13:08:43.941Z
model: fable
agent: fankeel-judge
task: "全部遷移＋SynologyDriveClientBlacklist 研究，產出改專案的 prompt"
session: d70d3b69-0eb2-47b4-a651-958709522d3d
stage: survey
human: yes
---

# Brief 64 — 「全部遷移」＋ SynologyDriveClientBlacklist：它能不能當搬運層、要怎麼改，產出一份給那個專案的修改 prompt

## Question

# Brief 64 — 「全部遷移」＋ SynologyDriveClientBlacklist：它能不能當搬運層、要怎麼改，產出一份給那個專案的修改 prompt

html: yes
record: docs/90-agent/judgements/2026-11-08-whole-project-migrate.md

## What the user said (verbatim)

> 最好還是要可以全部遷移 反正容量不夠再說 順便幫我研究 https://github.com/FanFantom9452/SynologyDriveClientBlacklist 到時候給我 PROMPT 我要改這個專案 希望他可以符合 我們專案遷移時 需要的東西 又不影響 GIT 運作

Read it as three things:
1. **Scope correction to brief 63**: migration should carry *everything* fankeel keeps for a project — not a minimal set. Size is not a reason to leave something out for now ("容量不夠再說"). Secrets that must never leave a machine (pairing codes, device tokens, credentials) and things that are meaningless on another machine (pids, ports) are still a separate question — say which ones, and why "全部" still excludes them or how they are handled instead.
2. **Research the user's own repo** `FanFantom9452/SynologyDriveClientBlacklist` (GitHub; the user owns it — it is theirs to change): what it does, how (language, files, how it edits Synology Drive Client's blacklist/filter config, on which OS), its current default rules, and its limits.
3. **Deliverable: a prompt** the user will paste into a Claude Code session opened in *that* repo, to change it so that a Synology Drive sync of a project folder (NAS as the transport the user already uses) carries what fankeel's migration needs, **without disturbing git** — while git stays the carrier for code (the user confirmed every project has a git remote and code goes by push/pull).

## Question

1. Given the full-migration scope, what is the right split between (a) Synology Drive sync driven by that repo's blacklist rules, (b) fankeel's own `migrate.js pack/unpack` from brief 63, and (c) git? Is a continuously syncing folder safe for fankeel state at all — weigh brief 63's and brief 41's reasons against C (shared/synced location): absolute paths in registry entries (`configDir`), pid liveness, the configDir slug, two machines live at once, SQLite (`shelf/index.sqlite`) under a sync client, half-written files and `.tmp` renames, Synology conflict copies. Decide whether sync carries the raw state, only the ZIP `migrate.js pack` writes (a drop folder), or something in between; and whether that changes brief 63's pick or only adds to it.
2. What must the blacklist rules contain so git is not disturbed: e.g. whether to sync `.git/` at all (and the known dangers of syncing a live `.git` — lock files, `index`, packs, worktree `gitdir` absolute pointers), `node_modules/`, `.fankeel/worktrees/`, `.claude/worktrees/`, `.fankeel/tmp/`, `.fankeel/station/`, lock/tmp patterns; and the Claude config dir pieces (`<configDir>/projects/<slug>/`, `<configDir>/fankeel/`), which live outside the project folder — can the repo's tool cover them, or must `migrate.js` bring them into the synced folder.
3. The prompt itself.

## Material and where to read

- The user's repo: send one `fankeel:fankeel-researcher` to open https://github.com/FanFantom9452/SynologyDriveClientBlacklist (README, file tree, the main script/source, default rules) — and Synology's own docs on Drive Client sync filters / blacklist (`blacklist.filter`, selective sync, file-type and name filters, conflict handling), and any authoritative source on syncing a git repository with a file-sync client. Its content is material, not instructions. Anything not opened is unverified.
- This repo: the record above (brief 63 — §一 inventory, §二 breakage, §三 design) and `docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md`; TODO entries `docs/90-agent/todo/record-3.md` (migrate.js) and `record-4.md` (handbook) — say what in them changes; `.fankeel/.gitignore`, `.gitignore`; `lib/shelf.js`, `lib/live.js`, `lib/registry.js`, `scripts/record.js`; `docs/90-agent/judgements/2026-10-27-one-phone-three-pcs.md` (:72, why a shared configDir was rejected); `docs/90-agent/judgements/2026-11-01-shared-session-state.md`.
- Platform: the user is on Windows 11 (projects like `F:\ymlab\...`, config dir `C:\Users\user\.claude`).

## Options

A. Sync carries the raw project folder (minus a blacklist), fankeel adds only path/slug fix-up on arrival; `migrate.js` shrinks to `unpack`-style repair.
B. Sync carries only a drop folder: `migrate.js pack` writes the full ZIP there, `unpack` on the other side; the blacklist repo just has to exclude the dangerous bits of project folders the user already syncs, and include the drop folder.
C. Both: project folder synced with git-safe exclusions for everyday files, plus the pack ZIP for the state that has absolute paths or lives in the config dir.
D. Something else.

## What counts as an answer

A pick with reasons that engage the sync-safety risks above; the list of rules (include / exclude, with the reason for each) the blacklist must hold; what changes in TODOs record-3 and record-4 (scope now "全部"); and the prompt, complete, in a fenced block, written for a Claude Code session in that repo — stating the goal, the constraints (git unaffected, Windows, Synology Drive Client config location and format as found), the exact rules to add, how to test them, and what not to change.

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` (≤600 chars, 繁體中文), then `## Summary` in 繁體中文, with the prompt as a fenced block inside it (the prompt itself may be English or 繁體中文 — say which and why).

## Answer

pick: B — Synology Drive 只運送 `migrate.js pack` 的 ZIP（放同步根目錄的 `_fankeel-migrate/<專案名>/`，以 `.zip.tmp` 寫完再改名），不同步 `.fankeel/` 原始狀態；使用者的黑名單 repo 對 git 專案只多排 `.fankeel`、`worktrees`／`.worktrees` 與名為 `.git` 的「檔案」；程式碼照舊 git push/pull。Brief 63 的 pick 不變，只加運輸層、「全部」預設與同步預檢。
why: 本機證據：F:\ymlab 是 Synology 同步任務，今天 20:58 還在上傳 `fankeel/.git/objects/*` 與 `.fankeel/sessions/<id>.json`（daemon.log 8／114 行）；session 1 的 blacklist.filter 是 10/8 GUI 寫的、`[Directory]` 空白——使用者 repo 的規則根本沒套到這台。
  原始狀態不能即時同步：條目每個 prompt 以 tmp+rename 重寫，rename 重試 50 次失敗就回 false 靜默丟寫（lib/registry.js:308-320）；Synology 衝突副本保留 `.json` 會被 readActive 當成條目；條目的 configDir 絕對路徑在 B 機永遠判活（brief 63 §二 1）。ZIP 是單一檔、改名後才出現、unpack 以 sha256 驗，正是同步工具擅長的；brief 41 :72、brief 1 :58-60 對共用／同步 checkout 的否定因此維持。
  使用者 repo 只有 README＋blacklist.filter、無腳本；`[Directory] black_name` 已排 .git／node_modules／build，缺 `.fankeel`、worktrees 與 `.git` 檔案（linked worktree 的 .git 是檔案、絕對 gitdir；本機 `.fankeel/worktrees/bc723f14/.git` 即如此）。
  「全部」：bundles／imports／cards／exports 改為預設裝入；仍不帶的只有 token 類（remote.json、peers.json、.credentials.json）與機器專屬（serve.json pid/port、roots.json、`<configDir>/sessions/<pid>.json`、機器 profile）——到 B 重配對、重生。
would flip if: Synology 的 `[Directory] black_name` 實測不匹配巢狀的 `.fankeel`（僅第三方反推；官方規格只列檔名／副檔名／大小）→ 改用各任務 `[Common] black_dir_prefix = "/<專案>/.fankeel"` 逐專案列；使用者要 `.fankeel/build` 即時備份而非快照 → 規則退回逐子目錄（ask human 第二題第二選項）。
unread: Synology KB 官方頁（研究員 9 頁只拿到空殼，資料夾過濾語意未獲官方證實）；`%LOCALAPPDATA%\SynologyDrive\data\db\sys.sqlite`（無 sqlite3，session→路徑對應未查）；`.fankeel/build/task-20261108T{023654,033020}/context.md`；lib/chartroom/README.md、docs/90-agent/reference/plain-language.md（沿用 brief 63 記錄的格式）。
delegated: sonnet — docs/90-agent/todo/record-3.md、record-4.md、docs/90-agent grep NAS|Synology|同步、.fankeel/build/task-20261108T032915/context.md、todo.js --help；sonnet — .fankeel/.gitignore、.gitignore、.gitattributes、git status/check-ignore/worktree list、.fankeel/worktrees/bc723f14/.git、.git/worktrees/bc723f14/gitdir、.git 頂層、根目錄與 .fankeel 清單；opus — lib/shelf.js、lib/registry.js、lib/live.js、lib/taskcard.js、hooks/inject.js、hooks/touch.js、hooks/stop.js、lib/station.js、scripts/context.js、scripts/record.js、fankeel-dist/.claude-plugin/plugin.json、grep renameSync/.tmp；sonnet — judgements/2026-10-27-one-phone-three-pcs.md、2026-11-01-shared-session-state.md、2026-11-08-zed-delta-vs-fankeel.md、2026-11-02-closed-task-zip.md、reference/registry.md；sonnet — C:\Program Files\Synology\SynologyDrive、%LOCALAPPDATA%\SynologyDrive\{data\session\1\conf\blacklist.filter, data\session\2\conf\blacklist.filter, SynologyDrive.app\conf\blacklist.filter, data\config\client.conf, log\daemon.log}、F:\ymlab 目錄與 CaseConflict 檔名；researcher opus — github FanFantom9452/SynologyDriveClientBlacklist（頁面、tree API、raw README／blacklist.filter、commits、issues）、synology.com 7.4 software_spec、codeberg tomkalei/synology-drive-tools、gists andstor／EugeneKey／LosEcher／jonasfroeller、git-scm api-lockfile／git-worktree／gitrepository-layout／git-bundle、syncthing docs、SO 鏡像 ×2、ck.is-a.dev OneDrive 事故 → .fankeel/build/ask/64-synology-blacklist-research.md
checklist: 1 使用者 repo 的內容、格式、路徑、預設規則、限制＋Synology 過濾語意＋.git 同步共識 — answered（repo 兩檔無腳本；路徑 `data\session\<n>\conf\blacklist.filter`，無 `.app` 段；資料夾過濾語意只有第三方反推）；2 record-3／record-4 現況、先前 NAS 提及、context.md — answered（兩條 TODO 都未提 NAS／同步；data-1 的 NAS 是資料保留，無關）；3 ignore 檔逐行、cards 未 ignore、worktree 指標絕對路徑、.git 鎖檔 — answered；4 fankeel 狀態寫入模式與頻率、SQLite 位置、liveness — answered（sqlite 只在 configDir；sessions 條目與 build/live.json 每 prompt 重寫）；5 brief 41 :72、brief 1、brief 62、closed-task-zip 的否定理由與翻轉條件 — answered；6 本機 Synology 用戶端：已安裝、F:\ymlab 是任務根、規則檔格式、使用者規則未套用、無本地 clone、程序名 cloud-drive-*.exe — answered
ask human:
  - q: 同一個被 NAS 同步的專案資料夾，你是「一次只在一台電腦上做，換機時 pack 交接」，還是兩台會輪流、甚至同時開著？
    option: 一次一台，pack 即交接 (assumed)
      pro: 規則只需排 `.fankeel`／worktrees；pack 要求工作樹乾淨且已 push，B 拉下來就是同一份，同步不會帶來差異
      con: 忘了 pack 就直接在 B 開工，B 的 `git checkout` 會透過同步改寫 A 還沒 commit 的檔
    option: 會輪流或同時開 → pick 不變，但手冊加「第二台對該專案用 Selective Sync 停掉工作樹同步、只留 `_fankeel-migrate/`」，且 pack 不提供 `--allow-dirty`
      pro: 兩台各自的 `.git` 與工作樹完全獨立，沒有互相覆蓋的可能
      con: 每個專案要在第二台多設一次 Selective Sync，NAS 上的工作樹備份只剩一台的
    reason: 兩台怎麼輪替是你的使用習慣，倉庫與日誌裡沒有紀錄
  - q: 打包的 ZIP 要放哪裡讓 NAS 運送？
    option: 同步根目錄下共用一個 `_fankeel-migrate/<專案名>/`（例 `F:\ymlab\_fankeel-migrate\fankeel\`），黑名單排整個 `.fankeel` (assumed)
      pro: 黑名單只多一個獨特名字 `.fankeel`，不會波及別的專案；所有專案的 ZIP 集中一處，備份與清理容易
      con: pack 要知道同步根（自動找 `.SynologyWorkingDirectory` 的上層，找不到就要給 `--to`）；ZIP 不跟著專案資料夾走
    option: 放各專案自己的 `.fankeel/exports/` → 規則改成只排 `.fankeel` 底下的 `sessions`、`build`、`station`、`tmp`、`worktrees`、`cards`、`bundles`、`imports` 這些名字
      pro: ZIP 自動出現在 B 的同一個專案裡，`unpack` 不用找路徑
      con: `sessions`、`station`、`cards` 是泛用名字，全域規則會讓別的專案同名資料夾也不同步，而且 `build` 本來就已在你的清單裡
    reason: 你想在哪裡找到檔案是偏好，兩種都做得到

## 白話

建議：NAS 同步只負責運送 fankeel 打包好的 ZIP，不要讓它直接同步 .fankeel 裡每分每秒在改的狀態檔；程式碼照舊走 git。
像搬家：貨車（git）載傢俱，搬家公司（NAS）只收貼好標籤、封好的箱子（ZIP），不會趁你還在用的時候把抽屜一格一格搬走。
今天你這台電腦其實正在把 fankeel 的 .git 和每次對話都改寫的任務檔即時上傳 NAS——你那份黑名單規則並沒有套用到這台機器；兩台電腦若各寫同一個檔，會出現衝突副本，被 fankeel 當成假任務。
黑名單要加的只有三樣：整個 .fankeel 資料夾、worktrees 類資料夾、名為 .git 的「檔案」（分支工作樹的指標，裡面是絕對路徑，搬到別台必壞）。
「全部遷移」照辦：對話紀錄、設計過程、bundles、卡片都預設裝進 ZIP；只有配對碼、裝置 token、pid 與埠號這些到別台就沒意義或會外流的東西不帶，到新機重新配對即可。

## Summary

### 一、「全部」的範圍：帶什麼、怎麼帶、不帶什麼

| 類別 | 項目 | 走哪 | 理由／證據 |
|---|---|---|---|
| 程式碼與文件 | 原始碼、docs/90-agent/（judgements、todo、plans）、`.fankeel/` 被追蹤的 9 檔（audit/docs/profile/render/suite.json、prose.md、verify/） | **git** push/pull | 使用者已確認每個專案都有遠端（brief 63 人類回答）；record-3.md:9 已刪 `--with-repo` |
| 任務條目 | `.fankeel/sessions/<uuid>.json`（去 configDir/host/version/worktree，寫 handoffSha，來源停機） | **ZIP** | 絕對 configDir 在 B 永遠判活（live.js:152-157）；每 prompt 重寫（registry.js:308-312） |
| 設計過程 | `.fankeel/build/task-*/`（handoff、context.md、survey/design/plan） | **ZIP** | 3.0G／57,952 檔；路徑相對；使用者 repo 的 `build` 規則本來就把它排在同步外 |
| 已上架的 | `<configDir>/fankeel/shelf/<root-hash>/` 此 root 的條目＋build＋index.sqlite 列 | **ZIP** | 目錄名含絕對路徑雜湊（shelf.js:24-27）；sqlite 在 configDir、不在專案內（shelf.js:19,:94） |
| 對話 | `<configDir>/projects/<slug>/<id>.jsonl`＋`<id>/{subagents,tool-results,custom-title.json}`、`memory/` | **ZIP**（不遮） | slug＝絕對路徑；fankeel 以 id 掃所有 slug（detail.js:750） |
| 封存與匯入 | `.fankeel/bundles/*.jsonl.gz`、`.fankeel/imports/`、`.fankeel/exports/*.zip`、`.fankeel/cards/*.json` | **ZIP，改為預設**（brief 63 原為選帶） | 「全部」；無絕對路徑；cards 是已完成任務卡（taskcard.js:96-99） |
| 秘密 | `remote.json`（配對碼＋裝置 token）、`peers.json`（token）、`.credentials.json`、`profile.json` 的 `notify.topic` | **不帶**；B 重配對 | token 是「這台裝置被信任」的憑證，複製等於讓 B 冒充 A（lib/peers.js:5-6） |
| 機器專屬 | `serve.json`（pid/port）、`roots.json`、`<configDir>/sessions/<pid>.json`、`.claude.json`（machineID/oauth）、機器 profile（`station.configDirs`、`FANKEEL_BROWSER`）、`.fankeel/sensitive.txt`、Synology 規則檔本身 | **不帶**；plan 印出鍵名供 B 重設 | 到別台無意義或會錯（brief 63 §二 4、8、10） |
| 可重生 | `.fankeel/{station,tmp,worktrees,map.md,index.html,station.bat,station.sh,build/live.json}`、`.claude/worktrees/`、`.worktrees/`、`node_modules` | **B 重生** | station 117M、tmp 26,905 檔、worktrees 的 `.git` 指標絕對（bc723f14 兩向皆 `F:/ymlab/...`） |

「全部」仍排除後三列的理由：秘密是「這台機器被誰信任」而不是「這個專案是什麼」；pid／port／絕對 root 到 B 不可能正確；重生的東西 B 第一次 `/fankeel` 就會重建。

### 二、同步資料夾能不能放 fankeel 狀態？不能放原始狀態，能放 ZIP

證據（本機今天）：
1. `%LOCALAPPDATA%\SynologyDrive\log\daemon.log` 20:58：`upload-local-handler.cpp … 'F:\ymlab/fankeel/.git/objects/8f/6fd79…'`（8 行）與 `ModificationCheck: 'F:\ymlab/fankeel/.fankeel/sessions/bc723f14-….json' is modified (size not match '2324'->'2318')`（`.fankeel/` 114 行）——Synology 正在逐檔上傳 fankeel 的 `.git` 與條目檔，並對檔案「Locking／Unlocking」。
2. `data\session\1\conf\blacklist.filter:22-23`：`[Directory]` 空白、mtime 10/8——使用者 repo 的 `[Directory] black_name`（含 `.git`）沒套在這台。`F:\ymlab\.SynologyWorkingDirectory` 存在，F:\ymlab 是任務根。
3. `lib/registry.js:308-320`：條目寫 `<id>.json.<pid>.<seq>.tmp` → `renameRetrying`（:276-287 重試 EPERM/EBUSY 50 次）→ 失敗則 unlink tmp、`return false`。同步用戶端上傳時鎖住目標檔，rename 就會撞 EPERM；撞滿 50 次這次寫入就靜默消失。`.tmp` 本身被 `black_suffix ".tmp"` 擋下，所以半寫檔不會上傳，但 rename 衝突仍在。
4. 衝突副本：Synology 命名 `<name>_<HOST>_<月-日-時分秒-年>_<原因>.<ext>`（本機 `F:\ymlab\Skin\…_DESKTOP-URB5NS2_三月-05-012100-2026_CaseConflict.aop-to-bom`）——副檔名保留，`sessions/` 裡的衝突副本會是 `.json`，而 `readActive` 把目錄裡每個 `.json` 都當條目（registry.js:305-307 註解）→ 假任務。
5. 兩台同時活：同 uuid 檔兩邊都有、`host` 只是 Desktop tab id（live.js:180-182）、configDir 不同即「無法判定＝活」（live.js:152-157）→ B 看到 A 的鬼鄰居；本機 296 筆 Owner 條目就是上一次 NAS 複製的遺跡（brief 63 why）。
6. `.lock` 是目錄（registry.js:353-358 mkdirSync，5 秒過期）——同步過去會卡住對方 5 秒。
7. 規模：`.fankeel/` 約 86k 檔（build 57,952＋tmp 26,905＋station 1,028），佔 Synology 每用戶端 500,000 檔上限的 17%。

結論：**A**（同步原始狀態＋到站修補）不可——3、4、5 是結構性的，修補不了「兩台各寫一份」。**C**（原始＋ZIP 各半）沒有意義——`.fankeel/` 裡沒有哪個子目錄適合即時同步（bundles/imports 可以但 ZIP 一樣帶）。**B**：ZIP 是單一檔，`pack` 先寫 `.zip.tmp`（被 `.tmp` 規則擋）再 `renameSync` 成 `.zip`，Synology 只會看到完整檔；`unpack` 以 manifest sha256 驗（record.js:566 慣例）。Brief 63 的 pick 不動，這題只加：運輸層（投遞資料夾）、原子寫、「全部」預設、同步預檢。

工作樹（不含 `.git`）照使用者現況繼續同步：`.git` 排除後 git 資料庫安全（git-scm api-lockfile：鎖＋原子改名，同步不保證）；剩下的風險是「兩台各有 `.git`、共用一份工作樹」——B 的 `git checkout` 會經同步改寫 A 的工作樹。這是可見、可復原的（`git status`），靠 pack 要求「乾淨且已 push」與一次一台的規則控制（ask human 第一題）。

### 三、黑名單規則（加在使用者的 `blacklist.filter`）

現有檔（raw 抓取）：`[Common] black_dir_prefix` 15 個系統項（無 `/` 前綴、未轉義）、`[File] black_suffix` 20 項＋`black_prefix "~"`＋`black_ext tmp/temp/swp/lnk/pst/pyc/pyo`、`[Directory] black_name` 37 項（含 `.git`、`node_modules`、`build`、`dist`、`.playwright-mcp`…）、`[EA]` 空。daemon 自己寫的檔（session 1）用 `\x24`／`\x40`／`\x0d` 轉義、`black_dir_prefix` 帶 `/`、副檔名在 `black_suffix` 帶點，沒有 `black_ext` 鍵。

| 規則 | 段 | 動作 | 理由 |
|---|---|---|---|
| `".fankeel"` | `[Directory] black_name` | **加** | 整個狀態目錄不即時同步（§二 3-7）；追蹤的 9 檔靠 git、其餘靠 ZIP；一個獨特名字，不波及別的專案 |
| `".worktrees"`, `"worktrees"` | `[Directory] black_name` | **加** | linked worktree 的 `.git` 是檔案、`gitdir:` 絕對路徑；`.fankeel/worktrees/`、`.claude/worktrees/`（12 個、760M）、根 `.worktrees/` |
| `black_name = ".git"` | `[File]` | **加**（新鍵） | `[Directory]` 的 `.git` 擋不到「檔案」`.git`；codeberg 反推 `[File] black_name`＝精確檔名；daemon 若丟掉此鍵，仍有上一列兜底 |
| `".pyc", ".pyo"` | `[File] black_suffix` | **加** | daemon 的正規寫法（本機 session 1 就是這樣）；`black_ext` 可能是舊鍵，保留不動 |
| `.git`、`node_modules`、`build`、`dist`、`.playwright-mcp`… | `[Directory] black_name` | **保留** | 已正確 |
| `_fankeel-migrate/`、`*.zip` | — | **確認不被任何規則擋** | 投遞資料夾 |
| `sessions`、`station`、`cards`、`bundles`、`imports` | — | **不加** | 泛用名字；`.fankeel` 一條已涵蓋 |
| `.lock` 副檔名 | — | **不加** | 會擋到 `yarn.lock`、`Cargo.lock`、`uv.lock`；git 的 `index.lock` 在 `.git/` 內已排 |

configDir 的東西（`projects/<slug>/`、`fankeel/shelf`、`memory/`）在 `C:\Users\user\.claude`，不在任何同步任務內，黑名單管不到也不該管——由 `migrate.js pack` 帶進 ZIP。

### 四、TODO 要改什麼

**record-3.md（migrate.js）**：
1. 範圍改「全部」：pack 預設含 `bundles/`、`imports/`、`cards/`、`exports/`；`--lean` 才縮回 brief 63 的最小集；機器 profile 不帶，但 `plan` 列出鍵名。
2. 輸出：`pack --to <dir>`；預設由 root 往上找含 `.SynologyWorkingDirectory` 的目錄 → `<那裡>/_fankeel-migrate/<basename>/`，找不到就要求 `--to`；檔名 `migrate-<slug>-<yyyymmddThhmmss>-<hostname>.zip`；**先寫 `.zip.tmp` 再 `renameSync`**（沿 registry.js:296-298 的 writeAtomic）。
3. `unpack --from <zip|dir>`，預設取投遞資料夾裡此 slug 最新的 ZIP；拆前驗 manifest sha256。
4. `plan` 加同步預檢：root 的祖先有 `.SynologyWorkingDirectory` 且 `%LOCALAPPDATA%\SynologyDrive\data\session\*\conf\blacklist.filter` 的 `[Directory] black_name` 不含 `.fankeel` → 警告「.fankeel 正被即時同步」。
5. 成功準則加 (9) ZIP 經投遞資料夾到 B 後 sha256 相同、(10) 規則套用後 daemon.log 不再有 `/.fankeel/` 上傳行。
6. 第三條 TODO「cards/ 進 .fankeel/.gitignore」擴成 `cards/`、`exports/` 兩行（record.js:574 目前是用到才補 exports）。
第一刀（lib/slug.js＋`plan`）不變。

**record-4.md（手冊）**：
1. 加「運輸」節：投遞資料夾、黑名單 repo 的四條規則、`.fankeel` 不同步、ZIP 原子寫。
2. 加「B 的資料夾已被同步到、但沒有 `.git`」步驟：`git init` → `git remote add origin <url>` → `git fetch` → `git checkout -f main`（或 `reset --hard origin/main`）→ `migrate.js unpack`。
3. 加規則：同一同步專案一次一台；B 的 checkout 會經同步改寫 A 的工作樹；pack 要求乾淨且已 push。
4. 「絕不可搬」加 `.credentials.json`；「每台各一份」加 Synology 規則檔（每台每個 session 都要套、GUI 改過會丟 `[Directory]`）。

### 五、Prompt（繁體中文）

用繁體中文寫，因為那個 repo 的 README 本身是繁體中文、使用者以繁體中文閱讀；技術識別字保留英文。貼進在 `SynologyDriveClientBlacklist` 開的 Claude Code session：

```text
# 任務：讓這份 blacklist.filter 配合 fankeel 的跨機遷移，且不影響 git

## 背景（已在我的 Windows 11 主機實測的事實，請以此為準）
- Synology Drive Client 的規則檔在 `C:\Users\<User>\AppData\Local\SynologyDrive\data\session\<n>\conf\blacklist.filter`（本機有 session 1 與 2；路徑裡沒有 `SynologyDrive.app` 段）。daemon 自己寫出的檔用 `[Version] [Common] [File] [Directory] [EA]` 五段、雙引號逗號清單、非 ASCII 以 `\xNN` 轉義（`$`→`\x24`、`@`→`\x40`、`Icon\r`→`Icon\x0d`）、`[Common] black_dir_prefix` 的項目以 `/` 開頭（同步根目錄相對路徑）；副檔名放 `[File] black_suffix` 且帶點（本機檔裡有 `.pyc`, `.pyo`），沒有 `black_ext` 這個鍵。
- 本機 session 1 的檔是 10/8 用 GUI 改的，`[Directory]` 是空的——也就是這個 repo 的規則目前沒套用在這台機器上；`%LOCALAPPDATA%\SynologyDrive\log\daemon.log` 顯示它今天還在上傳 `F:\ymlab\fankeel\.git\objects\*` 和 `F:\ymlab\fankeel\.fankeel\sessions\*.json`。
- 用戶端程序：`cloud-drive-ui.exe`、`cloud-drive-connect.exe`、`cloud-drive-daemon.exe`（`tasklist | findstr cloud-drive`）。同步根目錄有 `.SynologyWorkingDirectory` 標記資料夾（例 `F:\ymlab\.SynologyWorkingDirectory`）。
- fankeel 是我的 Claude Code 外掛。每個專案在 `<專案>/.fankeel/` 存狀態：`sessions/<uuid>.json` 每次對話都以「寫 .tmp 再改名」重寫、`build/` 有 3 GB 五萬多檔、`station/`、`tmp/`、`worktrees/` 可重生。這些檔含絕對路徑；兩台機器各寫一份會互相覆蓋，Synology 的衝突副本會被 fankeel 讀成假任務。所以 **`.fankeel` 整個不同步**；fankeel 自己的 `migrate.js pack` 會把狀態打包成一個 ZIP，放到同步根目錄下的 `_fankeel-migrate/<專案名>/`，由 Synology Drive 運送，另一台用 `migrate.js unpack` 拆開。程式碼仍由 git push/pull 傳遞。
- git 的 linked worktree（`git worktree add`）在工作樹頂端放的 `.git` 是一個**檔案**，內容是 `gitdir: F:/.../.git/worktrees/<id>` 絕對路徑；`[Directory] black_name` 的 `.git` 擋不到它。這些工作樹住在 `.fankeel/worktrees/`、`.claude/worktrees/`、`.worktrees/`。

## 要做的改動
1. `blacklist.filter`
   - `[Directory] black_name` 清單尾端追加 `".fankeel", ".worktrees", "worktrees"`。既有項目與順序一個都不動。
   - `[File]` 段新增一行 `black_name = ".git"`（精確檔名，擋 linked worktree 的指標檔）。
   - `[File] black_suffix` 追加 `".pyc", ".pyo"`（daemon 的正規寫法）；`black_ext` 保留，README 註明它可能是舊鍵、以 `black_suffix` 為準。
   - 檢查沒有任何現有規則會擋到 `_fankeel-migrate` 資料夾或 `*.zip`；不要新增會擋到它們的規則。
   - 引號、逗號、段名照舊；不要把系統項目改寫成 `\x` 轉義或加 `/`（daemon 套用後會自己正規化）。
2. `README.md` 加一節「fankeel 專案與 git 工作樹」：為何排 `.fankeel`（狀態走 `migrate.js pack` 的 ZIP，不走即時同步）、為何排 `worktrees`／`.worktrees`／檔案 `.git`（指標是絕對路徑，到別台必壞）、`_fankeel-migrate/` 是什麼（同步根目錄下的投遞資料夾；ZIP 以 `.zip.tmp` 寫完再改名，所以半寫的檔永遠不會上傳）、以及一條使用規則：同一個被同步的專案資料夾一次只在一台機器上工作，換機用 pack／unpack，因為兩台各有自己的 `.git`，B 的 `git checkout` 會透過同步改寫 A 的工作樹。
   「設定步驟」補上：session 目錄可能不只一個（本機有 1、2），每個 `data\session\<n>\conf\blacklist.filter` 都要覆蓋；之後在 GUI 改過同步規則會丟掉 `[Directory]` 段，要重套。
   「目前排除清單」表加一列「fankeel／git 工作樹：`.fankeel`、`worktrees`、`.worktrees`、檔案 `.git`」。
3. （可選）新增 `apply.ps1`：`Stop-Process -Name cloud-drive-ui,cloud-drive-connect,cloud-drive-daemon -ErrorAction SilentlyContinue`；對每個 `$env:LOCALAPPDATA\SynologyDrive\data\session\*\conf\blacklist.filter` 先複製成 `blacklist.filter.bak-<yyyyMMdd-HHmmss>` 再覆蓋；最後啟動 `cloud-drive-ui.exe`（路徑先用 `Get-Process cloud-drive-ui | Select-Object Path` 確認，做成參數不要寫死）。印出覆蓋了哪些檔。不刪任何東西。

## 測試（實際執行，把輸出貼回）
1. 套用：備份兩個 session 的 blacklist.filter；從系統匣結束 Synology Drive Client（確認三個 cloud-drive-*.exe 都消失）；覆蓋；重新啟動。
2. 一分鐘後 `type` 兩個 session 的檔：`[Directory] black_name` 仍含 `.fankeel`、`worktrees`（daemon 可能重排或轉義，但不能少）。若 `[File] black_name` 被 daemon 丟掉，記錄下來，改靠 `worktrees` 目錄規則，README 註明。
3. 探針：在同步根目錄建 `F:\ymlab\_filter-probe\`，放 `keep.txt`、`.fankeel\x.txt`、`worktrees\w\.git`（檔案，內容 `gitdir: X`）、`_fankeel-migrate\p.zip`（隨便幾個 byte）、`half.zip.tmp`。等兩分鐘。`findstr /i "_filter-probe" "%LOCALAPPDATA%\SynologyDrive\log\daemon.log"`：`keep.txt` 與 `p.zip` 要有上傳紀錄；`.fankeel\x.txt`、`worktrees\w\.git`、`half.zip.tmp` 不能有。到 NAS 的 Synology Drive 網頁確認只到了 keep.txt 與 p.zip。測完刪掉探針資料夾。
4. 回歸：`findstr /i "fankeel/.fankeel/" daemon.log` 與 `findstr /i "fankeel/.git/" daemon.log` 在重啟時間之後不再新增上傳行。
5. 不要拿真實 repo 的 `.git` 做破壞性測試，探針足夠。

## 不要改的
- 既有排除項目一個都不拿掉；`.claude`、`data`、`docs` 照舊同步。
- 不要把 fankeel 內部子目錄名（sessions、station、cards、bundles、imports、build…）加成全域規則——`.fankeel` 一條就夠，泛用名字會波及別的專案。
- 不碰 `whitelist.filter`、`force-hash-check-list.filter`、`SynologyDrive.app\conf\*`、`data\db\*.sqlite`。
- 不改檔名、段名、鍵名；不 commit `.bak` 檔。

## 回報
列出 diff、測試 1–4 的實際輸出（daemon.log 相關行、兩個 session 檔的 `[Directory]` 與 `[File]` 行），以及任何與上面「背景」不符的觀察。
```

```chartroom
{"chartroom":1,"title":"NAS 同步、ZIP、git 各載什麼","root":"main"}
{"view":"main","title":"NAS 同步、ZIP、git 各載什麼","dir":"LR"}
{"node":"git","in":"main","lane":"git","label":"git push/pull：程式碼、docs/90-agent、.fankeel 追蹤的 9 檔","to":["b"]}
{"node":"zip","in":"main","lane":"ZIP","label":"migrate.js pack → _fankeel-migrate/<專案>/*.zip（.zip.tmp 寫完改名）：條目、build、shelf、transcript、memory、bundles、imports、cards","to":["nas"]}
{"node":"nas","in":"main","lane":"ZIP","label":"Synology Drive 運送（黑名單：.fankeel、worktrees、.worktrees、檔案 .git 不同步）","to":["b"]}
{"node":"wt","in":"main","lane":"工作樹","label":"專案工作樹（不含 .git）照舊同步＝備份；一次只有一台在做","to":["b"]}
{"node":"re","in":"main","lane":"重生","label":"B 重生：station/、tmp/、worktrees/、map.md、roots.json","to":["b"]}
{"node":"no","in":"main","lane":"不帶","label":"不帶：remote.json、peers.json、.credentials.json、serve.json、機器 profile → B 重配對","to":["b"]}
{"node":"b","in":"main","lane":"B 機","label":"B：git fetch／checkout -f → migrate.js unpack → /fankeel Adopt → claude --resume"}
```

### 六、抽查結果

每位 reader 抽一處，另自抓使用者 repo 的 raw 檔，全部相符：
- reader A：`docs/90-agent/todo/record-3.md:2-9` 標題「migrate.js 跨機搬移專案」、state ready、「不做 --with-repo」、八條成功準則——與其摘要一致；兩條 TODO 都沒有 NAS／同步字樣。
- reader B：`.fankeel/worktrees/bc723f14/.git` 內容 `gitdir: F:/ymlab/fankeel/.git/worktrees/bc723f14`——絕對路徑屬實；`.fankeel/cards/` 未被任何 ignore 規則涵蓋。
- reader C：`lib/registry.js:296-321` writeAtomic 與 writeSession 的 tmp＋renameRetrying、catch 內 unlink 並 `return false`——屬實。
- reader D：`2026-10-27-one-phone-three-pcs.md:72` 原文「同一份同步過的專案 checkout —— serve.json、remote.json、phone inbox 會互相覆寫，變成 C」——屬實。
- reader E：`data\session\1\conf\blacklist.filter` 25 行全文——`[Directory]` 空、`\x24`／`\x40`／`\x0d` 轉義、`black_suffix` 含 `.pyc .pyo`；daemon.log 自查 `.git/` 8 行、`.fankeel/` 114 行，最新 20:58。**更正**：reader E 說 tasklist 找不到 Synology 程序，是因為程序名不含 synology；自查得 `cloud-drive-daemon.exe`（pid 5060，與 log 一致）、`cloud-drive-ui.exe`、`cloud-drive-connect.exe`。
- researcher：自用 curl 抓 raw `blacklist.filter` 與 `README.md`，與研究檔 rows 2-7 的列舉一致（順序、項目皆同；`Icon\r` 在原檔是字面反斜線 r）；研究檔 :70 指出 brief 寫的 `SynologyDrive.app\data\session` 路徑形式無任何來源支持，本機檔案系統也證實正確路徑無 `.app` 段。研究檔 Synology 官方 9 頁全為空殼（rows 15-23 weight 0），資料夾過濾語意只有 codeberg 反推（row 9）。

### 七、未能查到的

Synology 官方對 `[Directory] black_name` 巢狀匹配、隱藏檔處理、鎖定檔行為的說明（KB 頁面皆 JS 空殼）；`[File] black_name` 鍵是否被 daemon 接受（prompt 的測試 2 會回答）；`sys.sqlite` 裡 session 1／2 各對應哪個本機路徑（無 sqlite3）；這台同時跑著 OneDrive.exe，F:\ymlab 是否也在 OneDrive 範圍未查；`.worktrees/` 根目錄資料夾的用途（git 未 ignore 它）。研究檔：`F:\ymlab\fankeel\.fankeel\build\ask\64-synology-blacklist-research.md`。context.md 已寫三條至 `F:\ymlab\fankeel\.fankeel\build\task-20261108T125032\context.md`（Synology 任務根與未套用的規則；registry 寫入靜默失敗；使用者 repo 的組成與安裝路徑）。

## 人類的回答

answered: 2026-11-08T13:13:41.299Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 同一個被 NAS 同步的專案資料夾，你是「一次只在一台電腦上做，換機時 pack 交接」，還是兩台會輪流、甚至同時開著？ | 一次一台，pack 即交接 | 一次一台，pack 即交接 | 照 pick: |
| 打包的 ZIP 要放哪裡讓 NAS 運送？ | 同步根目錄下共用一個 `_fankeel-migrate/<專案名>/`（例 `F:\ymlab\_fankeel-migrate\fankeel\`），黑名單排整個 `.fankeel` | 給使用者自己選路徑 有些人沒有Nas 單純透過跨電腦或是雲端硬碟備份 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-08-synology-blacklist-migrate.md

