---
status: current
last_verified: 2026-11-09
source_of_truth: scripts/migrate.js, docs/90-agent/judgements/2026-11-08-whole-project-migrate.md, docs/90-agent/judgements/2026-11-08-synology-blacklist-migrate.md
---

# 換電腦：專案狀態怎麼搬

fankeel 一個專案的狀態分三處放：git 帶得走的、要打成 ZIP 帶的、新機自己重建的。直接複製整個資料夾或用 NAS 同步會壞：registry 條目裡的 configDir 是絕對路徑，到新機會被當成一個永遠活著的鄰居；對話檔的目錄名由專案的絕對路徑算出來，路徑一變，fankeel 就找不到對話。

先看會搬什麼。舊機或新機都能跑，只印清單，不寫任何檔：

    node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]

輸出每行一件事。第一行 `plan: slug <slug>` 是對話目錄名。`session <id> configDir: rewrite` 是一筆會被改寫 configDir 的條目。`build` 印檔數與位元組，`transcript` 只印 `<id> <相對路徑>`，`memory` 只印檔數。有 session json 壞掉時，`total` 前多一行 `unreadable <n>`。最後一行 `total` 是總數。`pack` 和 `unpack` 還沒有，進度在 `docs/90-agent/todo/record-3.md`。

## 靠 git

程式碼、`docs/90-agent/`（judgements、todo、plans）、`.fankeel/` 裡 git 追蹤的檔：`audit.json`、`docs.json`、`profile.json`、`prose.md`、`render.json`、`suite.json`、`verify/`。這些不必特別處理，換機前在舊機 `git push`，新機 `git clone` 或 `git pull` 就到了。每個專案都有遠端，所以 ZIP 不帶 git 歷史。

## 靠 ZIP

git 不載、對話與設計過程所在的狀態，由 `migrate.js pack` 裝成一個 ZIP（尚未實作）。內容如下：`.fankeel/sessions/` 的條目（到新機後 `active:false`，等你接手）、`.fankeel/build/task-*/`（handoff、context.md、survey／design／plan）、`<configDir>/fankeel/shelf/` 裡這個專案的已結束 session、`<configDir>/projects/<slug>/` 的 transcript 與 subagents、`memory/`。

用 Synology Drive 運送時只同步這個 ZIP。不同步 `.fankeel/` 本身，否則兩台機器會互相改寫對方的狀態檔。

## 在新機重建

`.fankeel/station/`、`.fankeel/tmp/`、`.fankeel/worktrees/`、`.claude/worktrees/`、`map.md`、`index.html`、`roots.json` 都是可再生的產物。新機第一次 `/fankeel` 就會重生，不必搬，搬了反而帶來舊機的絕對路徑。

## 絕不可搬

`remote.json`（配對碼與裝置 token）、`peers.json`（token）、`.credentials.json`、`serve.json`（pid 與 port）。搬了等於讓新機冒充舊機。機器 profile 裡的 `notify.topic` 與 `station.configDirs` 也不搬，到新機重設。

## 搬完仍要手動做

- 新機裝 Claude Code（2.1.223 以上才能跨 projects `--resume`）與同版 fankeel plugin。
- `git clone` 或 `git pull` 到舊機交接時的 commit；該 commit 不在新機歷史裡，就先 pull。
- Tailscale、`station.remote`、手機與 peers 重新配對。
- `FANKEEL_BROWSER` 等機器 profile。
- `.fankeel/sensitive.txt`：每台各一份，內容不同，記在 `sensitive.txt` 的規則不會跟著 git 走。
- Synology Drive 的 `blacklist.filter`：每台每個同步工作階段都要套，在 `[Directory] black_name` 加 `.fankeel`、`worktrees`、`.worktrees`。
- `.claude.json` 的首次信任對話，與實際執行 `claude --resume <id>`。

## 一次只在一台做

同一個被 NAS 同步的專案，一次只在一台電腦上做，換機時才 pack。新機的 `git checkout` 會經同步改寫舊機還沒 commit 的檔。
