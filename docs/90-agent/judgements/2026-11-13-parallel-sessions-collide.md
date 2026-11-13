---
judged: 2026-11-13T07:50:27.506Z
model: fable 5.2
agent: fankeel-judge
task: "多 session 同專案平行 ask 會不會撞檔、能否自動化（判官）"
session: 9d7e05f6-7a12-4508-b91a-edbcc1f65b83
stage: survey
human: yes
superseded_by: 2026-11-13-parallel-sessions-overlap.md
---

# 87 — 多個 session 同時開在同一個專案、各問不同事，還會撞檔嗎？能自動化嗎？

## Question

# 87 — 多個 session 同時開在同一個專案、各問不同事，還會撞檔嗎？能自動化嗎？

## Question

使用者原話：「現在我如果一次開很多個 SESSION 同個 PROJECT 然後 ASK 不同事情 還會有互相撞檔案的問題嗎 有沒有辦法自動化?」

要回答兩件事：
1. **現況**（fankeel 0.218.0，F:\ymlab\fankeel 與發佈到 F:\ymlab\fankeel-dist 的 plugin）：使用者在 Claude desktop app 對同一個 repo 同時開 N 個 session，各自做不同任務時，哪些情況仍會互相撞檔（同檔被兩邊改、一邊的 commit 落到另一邊分支、一邊 `git checkout`/`stash`/`reset` 吃掉另一邊未提交的改動、registry/ledger/`.fankeel/build` 下的共用檔、`version.js` bump 時 package.json/CHANGELOG 衝突、plugin update 時的狀態等）。每一種要說 fankeel 目前有沒有擋、怎麼擋（警告／ask／deny／worktree），擋不到的漏洞在哪一行。
2. **自動化**：要讓使用者「開很多 session 不用想」就不撞，最小、最值得的一步是什麼。

## Options

- **A. 現況已夠，只改預設**：把 profile `worktree` 從 `bounded` 改成 `true`（每個任務一律開自己的 `.fankeel/worktrees/<id>` + `fk/<id>` 分支），`guard` 從 `ask` 改 `deny`；不寫新碼。
- **B. 起手自動進 worktree**：任何 session 一旦要寫檔（第一次 Edit/Write/Bash 寫入），若同一 checkout 已有別的 live session，guard 自動把這個 session 導到自己的 worktree（或拒絕並印出一行 `EnterWorktree`/`task.js start` 指令），連 spike／沒進 fankeel 模式的 session 都涵蓋。
- **C. 落地排隊**：worktree 照 A，另外補「land 排隊」—— 多個 fk/ 分支合回 main 與 `version.js` bump 時用鎖依序執行（一次只有一個在 merge + bump + plugin update），解決版本號與 CHANGELOG 撞。
- **D. 靠 desktop app**：叫使用者開 session 時勾 desktop app 自己的 worktree 隔離（`.claude/worktrees/*`，fankeel 偵測到就不再開），fankeel 不改。
- 其他組合或更好的答案也可以，但要收斂成一個 pick。

## Background

- profile 現值（`task.js profile show`）：`worktree bounded`（起任務時 bounded 以上才開 `.fankeel/worktrees/<id 前 8 碼>`、分支 `fk/<id 前 8 碼>`；session 已在 `.claude/worktrees/*` 就不開）、`guard ask`（別的 session 佔檔時 ask/deny/off）、`dispatch.inflight unlimited`（描述說它擋 API 用量、context 與「共用 checkout 的檔案衝突」）、`land.integration merge`、`land.push false`。
- 使用者記憶（`C:\Users\user\.claude\projects\F--ymlab-fankeel\memory\`）：
  - `fankeel-shared-checkout-branches.md`：平行 session 共用一個 checkout，鄰座的 commit 會落在你的分支；要 cherry-pick 才能落地，plugin update 前先切回 main。
  - `fankeel-release-every-change.md`：每次改動都要 bump（patch/minor）、commit、plugin update；fk/ worktree 任務在 merge 回 main 後才 bump。
  - `fankeel-worktree-root-trap.md`：worktree 裡用 `--root main` 跑 record.js/todo.js 會寫進 main checkout。
  - `fankeel-version-script-source.md`：version.js 要從 source repo 跑。
- `why.js worktree guard "shared checkout"` 抓到的列：
  - `docs/99-archive/2026-11-12-survey-module-miss.md:30` — implementer 改的檔不一定記進 claims：`hooks/touch.js` 只聽 Edit、Write、NotebookEdit，用 Bash 寫的檔不記；claims 滿 60 個擠掉最舊；worktre…
  - `docs/90-agent/judgements/2026-11-09-ai-manage-all-fankeel.md:223` — lib/guard.js 是機械擋（ask 模式），但 :13-15 自承漏第一次編輯；cherry-pick／分支規則是記憶與散文。
  - `docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md:122` — 平行派工共用狀態 `ledger.js ready` + groups 檔案不重疊；`hooks/guard.js:116-123` 以 `agent_id` 分辨 subagent；隊友也是同一 checkout 的完整 session，鄰座問題乘上隊伍人數。
- 目前 registry 另有一個 live session（`untitled @ init`，14h 前）。這個 session 本身沒在 worktree，跑在 main。
- 使用者情境：常常同時開多個 desktop session 在同一 repo（fankeel 自己最常見），各自跑 /fankeel 任務或 /fankeel-ask；發佈規則是每個改動都 bump 版本 + plugin update。

## Read

- `F:\ymlab\fankeel\lib\guard.js`、`F:\ymlab\fankeel\hooks\guard.js`、`F:\ymlab\fankeel\hooks\touch.js`（claims 怎麼記、怎麼擋、漏哪裡）
- `F:\ymlab\fankeel\lib\profile.js`（`worktree`、`guard` 的定義與預設）、`F:\ymlab\fankeel\scripts\task.js`（start 開 worktree 的邏輯、`intends`）
- `F:\ymlab\fankeel\skills\fankeel-land\SKILL.md` 與 `scripts/land.js`（worktree 合回、bump 的順序）、`scripts/version.js`
- `F:\ymlab\fankeel\skills\fankeel-build\SKILL.md:133-147, 242-267`（worktree + cherry-pick 的段落）
- 上面列的三份記憶檔與兩份判決
- `git log --oneline -30` 看最近有沒有「merge main into claude/…」「post-merge reds」這類撞出來的修補（例：`26b8f58e9 fix: four post-merge reds after merging main`）

## What counts as an answer

- 第 1 題要一張表：撞的情境 × fankeel 現在怎麼處理 × 漏洞（附 path:line）。只列讀到的，不猜。
- 第 2 題收斂成一個 `pick:`，說清楚要改哪幾個檔／哪個 profile key、它擋得住表裡哪幾列、擋不住哪幾列。
- 若 pick 需要寫碼，給出最小範圍（幾個檔、要不要新 profile key），以及它會不會破壞 spike／不在 fankeel 模式的 session。
- 這是半開放題：先把名詞換成動詞（「隔離」「排隊」「合併」「宣告佔用」），再從另一個領域借一兩個做法當候選（例如資料庫的 optimistic locking、CI 的 merge queue、monorepo 的 CODEOWNERS），點名借的是哪個做法，最後仍收斂成單一 `pick:`。

## Answer shape

七個欄位（`ask human:` 最後；不需問就寫 `nothing`），然後 `## 白話`（≤600 字，繁體中文，給使用者看），然後 `## Summary`（含上面的表）。

## Answer

pick: 「起手自動進 worktree」的窄版——同一個工作目錄裡還有別的 live session 時，guard 攔下「動到整棵樹」的 git 指令（切分支、stash、reset --hard、clean、`add -A`、`commit -a`）並印一行改到 worktree 或改用限定路徑的做法；只動 `lib/guard.js`、`hooks/guard.js` 加測試，不加 profile key，預設值、落地排隊、desktop 隔離都先不動。
why: 目前唯一完全沒人擋的一類是 shell 指令：guard 的 shell 分支在 `hooks/guard.js:242` 就 return，到不了鄰座檢查，所以 checkout/stash/reset 旁邊有 live session 也不問不擋；這正是「吃掉別人未提交的改動」「commit 落到別人分支」的來源。
「只改預設」不夠：`worktree: true` 在 `docs/03-decisions/2026-11-07-worktree-bounded.md:23,28` 已被否決（40 筆裡 39 筆是小改，每筆多一次合併加六分鐘 suite），而且 ask 不呼叫 `task.js start`、開了也只印「edit there」（`lib/render.js:282`）。
「落地排隊」現在沒有事故支持：近 300 筆 commit 有 13 次升版、零重複；`land.js` 衝突會自己 abort（`scripts/land.js:91-96`）。「靠 desktop app」每次要手動勾，且把每個小改和 ask 都留在 `claude/` 分支等合併。
借的是資料庫的多粒度鎖（表鎖對列鎖）：別人還握著列鎖時，整表操作要被擋。指令樣式 `lib/guard.js:366` 已有、同樹鄰座判斷 `lib/guard.js:138-140` 已有，只差接線。
一處不合：讀者引的決定頁 `2026-11-07-worktree-bounded.md:14` 寫「`guard deny` 都不變」，但 `.fankeel/profile.json:13` 現在是 `ask`；何時改的沒查到。
would flip if: 若殭屍鄰座很常見（`lib/live.js:149`「unknown means live」、沒有 TTL），這道閘會在你一個人時也跳出來，就該先修存活判定再做。
若之後真的出現同版號重複或兩個 land 互踩的實例，下一步改成先給 `scripts/land.js` 加鎖並檢查主 checkout 在 main 上。
unread: brief 點名的路徑都由讀者讀過，我自己沒有整檔讀任何一個。沒查的：`F:\ymlab\fankeel-dist` 怎麼被更新（plugin update 當下的狀態）、`hooks/mod.ts`、`CHANGELOG.md`（repo 根目錄沒有這個檔）、`.fankeel/profile.json` 的 guard 值何時從 deny 變 ask。
delegated: `lib/guard.js`、`hooks/guard.js`、`hooks/touch.js`、`.claude-plugin/plugin.json`（sonnet）；`lib/profile.js`、`scripts/task.js`、`lib/stages.js`、`lib/render.js`、`skills/fankeel-ask/SKILL.md`（opus）；`skills/fankeel-land/SKILL.md`、`scripts/land.js`、`scripts/version.js`、`lib/release.js`、`lib/suitelock.js`、`docs/01-guide/development.md`（sonnet）；`skills/fankeel-build/SKILL.md:133-147,242-269`、`scripts/judge.js`、`.fankeel/docs.json`、`.fankeel/.gitignore`（sonnet）；`lib/registry.js`、`lib/live.js`、`lib/handoff.js`、`scripts/ledger.js`、`scripts/todo.js`、`scripts/record.js`、`scripts/context.js`、`lib/taskcard.js`（sonnet）；五份記憶檔、兩份判決、`docs/99-archive/2026-11-12-survey-module-miss.md`、`docs/03-decisions/` 三頁（sonnet）；git log/show/worktree/branch（sonnet）；`hooks/inject.js`、`hooks/carry.js`、`README.md`、`docs/01-guide/concepts.md`、`docs/01-guide/profile.md`、`tests/` 計數（sonnet）；`ask human:` 冷讀（sonnet）。
checklist: 1 guard/touch 擋什麼漏什麼 — answered；2 profile 與 task.js start 的 worktree 邏輯 — answered；3 land 與 version 的順序和鎖 — answered（CHANGELOG 不存在、dist 更新沒查）；4 build 段落與 ask 寫哪些檔 — answered（133-147 與 worktree 無關）；5 共用狀態檔與存活判定 — answered；6 記憶與舊判決 — answered（guard 值與決定頁不合）；7 git 歷史的撞擊證據 — answered（最近 100/300 筆內的 merge 數沒有可靠數字）；8 desktop worktree 偵測與起手提醒 — answered（兩個 desktop worktree 會不會被當成同一棵樹只是推論）；cold read: 通過（問題與兩個選項都復述正確；依它指出的含糊處補了四個說明詞，沒有重寫）。
ask human:
  - q: 同時開著兩個以上的 session（Claude 的對話視窗）時，連「改一行文件」這種小任務，也要各自先複製一份專屬的工作資料夾（git 的 worktree：同一個專案的另一份完整檔案，各改各的，做完再合併回主線）嗎？
    option: 要，只要旁邊還有別的 session 開著，每個任務都自動開專屬資料夾 → 改成「任務起手時發現同一個資料夾還有別的 session 開著，就一律開專屬資料夾，小任務也隔離」
      pro: 各 session 完全碰不到彼此的檔案，就算同時改同一個檔也不會互相蓋掉。
      con: 每個小改動做完都要多一次合併、多跑一輪約六分鐘的完整測試；有一個沒關乾淨的舊 session 掛著時，你一個人工作也照樣要多做這些。
    option: 不要，小任務繼續共用同一個資料夾，只擋「會動到整個資料夾」的指令（切換分支、把還沒提交的改動整包收走或丟掉、一次把所有檔案都加進提交） (assumed)
      pro: 小改動照舊幾分鐘做完直接進主線，不多合併也不多測試。
      con: 兩個 session 剛好同時改同一個檔時，畫面仍然只會跳出確認視窗問你要不要繼續，不會自動分開。
    reason: 這是你願不願意用「每個小改動多等一輪測試」換「完全不會撞」的取捨。11 月 7 日的決定紀錄裡你選過「小任務不開專屬資料夾」，但那次問的是「永遠都開」，不是「只有同時開很多個的時候才開」；現有檔案裡查不到你對後者的答案。

## 白話

還是會撞，但真正沒人管的只剩一類；建議先補一道閘：旁邊還有別的 session 開著時，不准對整個資料夾下手，其餘先不動。
好比幾個人共用一張大桌子：各自改自己那幾張紙，現在已經有人看著（兩人要改同一張會先問你）；但「把整桌的紙一把收走」或「把桌面換成另一疊」目前沒人攔，別人寫到一半的東西會不見，或你的東西被收進別人的資料夾。
對應到實際，就是切換分支、把還沒提交的改動整包收走或丟掉、一次提交所有檔案這幾種指令；補上後，旁邊有人時會先被攔下，並提示改到自己專屬的資料夾去做。只改兩個程式檔，不加新設定。
「每個任務一律開專屬資料夾」你 11 月 7 日否決過（每個小改動多合併一次、多跑六分鐘測試）；「合併回主線時排隊」至今沒出過事，先不做。
只問問題的 session 幾乎不會撞：各寫各的檔，只共用一張索引表，要同一瞬間寫入才可能漏一列。
要你決定的只有一件：同時開很多個時，小任務要不要也各開一份專屬資料夾。

## Summary

以下路徑都相對於 `F:\ymlab\fankeel`。標「推論」的是讀者或我從程式碼推出、沒有實跑驗證的；其餘是讀者引的原文，我每個讀者抽查了一處。

### 先把名詞換成動詞

- 宣告佔用：fankeel 的 claims 加 guard。等於資料庫的列鎖，但鎖是「寫完才上」（`lib/guard.js:11-14`），而且只認 Edit/Write。
- 隔離：worktree。等於每筆交易拿自己的快照，衝突留到合併時才驗。
- 合併：`land.js merge`，加上 SKILL 裡「先把 main 併進分支、重跑 suite」這句散文。
- 排隊：目前只有 suite 有鎖（`lib/suitelock.js:155`），合併和升版沒有。

借來比的三個做法：

- 資料庫的多粒度鎖（表鎖對列鎖）：別人還握著列鎖時，要動整張表的操作必須被擋。這是 pick 借的做法。
- CI 的 merge queue（一次落一個、驗合併後的結果）：對應「落地排隊」。fankeel 已經有一半（suite 鎖、併 main 重跑），缺的是把合併加升版串成一個。
- CODEOWNERS（先講誰管哪些檔）：對應 `task.js intends`，但它「prints and blocks nothing」（`scripts/task.js:1899,1922`），guard 也不讀它。

### 第 1 題：現況表

| # | 撞的情境 | 現在怎麼處理 | 漏洞 |
|---|---|---|---|
| 1 | 兩個 session 用 Edit/Write 改同一個檔（同一棵樹） | 後到的一邊被 `ask`（`.fankeel/profile.json:13`）。條件是對方 live、對方的 claims 蓋到這個檔（`lib/guard.js:145`）、先佔的贏（`:146`） | claim 在編輯完成後才記，第一次編輯的當下鄰座看不到（`lib/guard.js:11-14`）；claims 上限 60、擠掉最舊（`lib/registry.js:59, :987`）；session 不是 active 就整個不檢查（`hooks/guard.js:156`） |
| 2 | 用 Bash/PowerShell 寫檔（`sed -i`、重導、`node -e`） | 不擋，也不記 claim | shell 分支在 `hooks/guard.js:242` return；touch 只掛 `Edit\|Write\|NotebookEdit`（`.claude-plugin/plugin.json:50`） |
| 3 | `git checkout/switch/stash/reset --hard/clean` 吃掉鄰座未提交的改動 | 不擋、不警告。只有「離開或交接中」的任務才把 reset --hard、clean、stash drop 當硬停（`lib/guard.js:544-552`） | 同 `hooks/guard.js:242`；`lib/render.js:611` 自己寫「no hook stops a shell command」 |
| 4 | 一邊的 commit 落到另一邊的分支 | bounded 以上的任務開 `fk/<id8>` worktree（`scripts/task.js:691, :1254-1255`），所以不會去切主樹的分支；其餘靠記憶規則 | 主樹被切分支沒有任何機械檢查；task card 的 commit 落在 projectRoot 當下的分支（`scripts/record.js:691-696`）；cherry-pick、plugin update 前切回 main 只寫在記憶裡 |
| 5 | `git add -A`、`commit -a` 把鄰座未提交的檔掃進自己的 commit | 只有散文規則（`docs/99-archive/2026-11-12-survey-module-miss.md:25`）；`record.js` 自己用 `commit -o -- <paths>` | 沒有 hook 擋；`lib/guard.js:366` 把 `git add` 只歸成「寫入」，不分 `-A` |
| 6 | 誰拿得到自己的 worktree | `worktree: bounded`，bounded 以上才開（`lib/profile.js:430-434`、`scripts/task.js:691`）；已在 `.claude/worktrees/*` 就不開（`scripts/task.js:694`） | spike 級不開；`/fankeel-ask` 從不呼叫 `task.js start`（`skills/fankeel-ask/SKILL.md:68-69`）；沒進 fankeel 的 session 不開；開失敗就退回主樹（`scripts/task.js:698`） |
| 7 | 開了 worktree 之後 | 只印 `worktree: <path> (<branch>) — edit there`（`lib/render.js:282`） | 沒有東西保證後續寫入落在 worktree；guard 只比同一棵樹（`lib/guard.js:140`），worktree session 寫進主樹不算撞（推論）；`--root` 陷阱（`scripts/record.js:137, :298`、`scripts/todo.js:50`） |
| 8 | 多條分支同時合回 main | `land.js merge` 在主 checkout 跑 `git merge --no-ff`，衝突就 abort 並回 `conflict <paths>`（`scripts/land.js:91-96`） | 沒有鎖；只檢查 worktree 乾不乾淨（`scripts/land.js:80`），不檢查主 checkout 是否在 main；併進「主 checkout 當下所在的分支」（`skills/fankeel-land/SKILL.md:400-401`）；兩個同時 land 只會在 git 的 index.lock 相遇（推論） |
| 9 | 版本號 | 規則是合併後才在 main 上升版（`skills/fankeel-land/SKILL.md:405`、`2026-11-07-worktree-bounded.md:22`） | `version.js` 不算下一版、不擋非 main、不偵測重複（`scripts/version.js:179-184, :189`）；`unbumped` 在 `fk/` 分支回 null（`lib/release.js:19`）。實測近 300 筆 commit 有 13 次升版，沒有重複 |
| 10 | 合併後才紅 | `26b8f58e9` 的四個紅：兩個是 main 新加的檢查碰上分支的檔，兩個是共用的東西（`skills/fankeel/SKILL.md` 的位元組上限、`sources.md` 的一列） | 隔離擋不住這種；只能靠「併 main 再重跑 suite」，這步是散文（`skills/fankeel-land/SKILL.md:400`） |
| 11 | suite 同時跑 | 機器層級的鎖（`lib/suitelock.js:155`、`scripts/suite.js:96-103`） | 已解 |
| 12 | registry、claims | 每個 session 一個檔，temp 加 rename，每 session 一把 mkdir 鎖（`lib/registry.js:200-204, :362-372, :402-418`） | 鎖約一秒拿不到就丟掉那次寫入（讀者所述，未抽查） |
| 13 | ledger、任務目錄、context.md | 每個 plan 或任務各一份，都不進 git（`scripts/ledger.js:51-53, :145`、`lib/handoff.js:39-48, :131-134`） | 同一個任務有兩個寫手才會掉（推論） |
| 14 | todo 編號 | `<label>-<max n+1>`（`scripts/todo.js:409-418`） | 兩個 session 可拿到同一號，先查後寫（`scripts/todo.js:550`），後寫的蓋掉前面（推論）；兩條分支各自編號要到合併才撞（我的推論） |
| 15 | 平行的 `/fankeel-ask` | brief 在不進 git 的 `.fankeel/build/ask/`（`.fankeel/.gitignore:3`）；判決檔 `<date>-<slug>.md`，重名加 `-2`（`scripts/judge.js:91-95`） | 編號由 session 手選（`skills/fankeel-ask/SKILL.md:49-50`）；索引 `docs/README.md` 是整檔讀、插一列、整檔寫（`scripts/judge.js:108-123`），同一瞬間會漏一列；`judge.js` 不 commit，判決檔留在共用樹裡等別人提交 |
| 16 | plugin update | 只有記憶規則 | land 的 SKILL 裡找不到「plugin update」；發佈要等 main 被 push（`docs/01-guide/development.md:280-282`）；dist 怎麼更新沒查 |
| 17 | 鄰座存活判定 | 以行程為準、沒有 TTL、「Unknown means live」（`lib/live.js:139-158`）；12 小時只改措辭（`lib/registry.js:24`） | 讀者回報 `793ce3fd` 這筆 active:true 又帶 ended 戳記，14 小時了仍算鄰座；任何以「有鄰座」為條件的擋都會被它觸發 |
| 18 | 兩個 desktop worktree 的 session | `task.js` 記 `checkout` 欄（`scripts/task.js:645-660`） | `treeOf` 只比 `worktree.path`，兩邊都是空字串（讀者引 `guard.js:210-218`，沒寫明是 lib 還是 hooks）；可能被當成同一棵樹（推論，未驗證） |

實際出過的事（讀者從記憶檔與決定頁抽出）：10-16 鄰座 commit 打到別人的分支；10-16 平行 suite 互相弄紅（已用 suite 鎖解掉）；11-11 在 dist 跑 `version.js` 又 `git add -A`；11-12 worktree 裡 `--root` 寫進主樹；11-13 四個合併後才紅。後兩件是「隔離」本身的代價，不是共用的代價。

### 第 2 題：為什麼是這個 pick

- 表裡第 3、4、5 列是破壞最大、又完全沒有機械防護的一類，而且都從同一個出口漏掉：`hooks/guard.js:242`。抽查確認那一行是 shell 分支的 `return`，後面才是檔案碰撞的程式碼。
- 需要的零件已經在：`lib/guard.js:366` 認得 `git add|commit|checkout|switch|restore|reset|stash|clean|…`（抽查確認）；`lib/guard.js:138-140` 會挑出同一棵樹的 live 鄰座（抽查確認）；`lib/guard.js:160-193` 有「一行說明加一行可照抄指令」的訊息格式（讀者所述）。
- 它成立之後得到一個不變量：共用的主樹在有人共用時不會被切到別的分支。第 4 列（commit 落錯分支）和第 8 列的一部分（land 併進錯的分支）就跟著消失。

最小範圍：

- `lib/guard.js`：加一個「整棵樹指令」的分類（不帶路徑的 checkout/switch、stash、`reset --hard`、clean、`add -A|--all|.`、`commit -a`）和它的訊息。
- `hooks/guard.js`：在 `:242` 的 return 之前，guard 沒關、且同一棵樹有 live 鄰座時，照現有 `guard` 的 ask 或 deny 輸出。
- `tests/guard*.test.js` 加案例；`README.md:6`、`docs/01-guide/concepts.md:90` 的承諾句各補一句。
- 不加 profile key，跟著現有的 `guard`（ask/deny/off）。

會不會弄壞別的 session：

- 沒進 fankeel 的 session 不受影響，`hooks/guard.js:156` 的提早 return 不動。
- spike 只在「同一棵樹有 live 鄰座」而且下了這幾種指令時才遇到；`guard: ask` 之下是一個確認，不是擋死。
- 風險在第 17 列：殭屍鄰座會讓它在你一個人時也跳出來。

擋得住：第 3、4、5 列，第 8 列的「併進錯的分支」。
擋不住：第 1 列的第一次編輯空窗、第 2 列（Bash 寫單一檔案）、第 6、7 列、第 9、10 列、第 14、15、16、18 列。

design 要決定的一件事：訊息裡印哪一行指令。`openWorktree` 目前只有 `scripts/task.js:696` 一個呼叫點，進行中的任務沒有「補開 worktree」的指令；`EnterWorktree` 在整個 repo 找不到。

### 其他候選為什麼不選

- 只改預設：`worktree: true` 六天前才被否決，理由寫在決定頁（抽查確認 `:23, :28`）。它也罩不到 ask 和沒進 fankeel 的 session。`deny` 當預設，`lib/guard.js:15-17` 自己寫了為什麼不行：沒人選的 deny 會賠掉工作。
- 起手自動進 worktree（照原樣）：hook 不能搬 session。沒有任何 hook 改 cwd，`updatedInput` 只用在 `gate.js:346,351` 和 `title.js:54`，不是改路徑（讀者所述）。要罩到沒進 fankeel 的 session 就得拿掉 `hooks/guard.js:156`，等於去打斷從沒選用 fankeel 的 session；再加上殭屍鄰座，第一次寫入就會被誤擋。
- 落地排隊：值得做，但不是第一步。沒有事故、沒有重複版號；真要做，`lib/suitelock.js` 的 `wx` 鎖可以照搬。
- 靠 desktop app：git 顯示你已經在用（`claude/nice-mendeleev-75b07b`、`claude/nice-panini-fa97f3`，`fk/` 分支目前 0 條），fankeel 也認得（`scripts/task.js:694`）。但每次要手動勾，不算「不用想」；每個小改和每份判決都會留在 `claude/` 分支等合併；而且這是把事情交給外部工具，和「fankeel 長成一整套」的方向相反。

### 各讀者找到什麼、抽查結果

- guard 讀者（sonnet）：hook 註冊、claims 上限、同樹判斷、三個情境走查。抽查 `hooks/guard.js:228-245` 與 `lib/guard.js:9-17`、`:136-147`、`:357-368`，都和它說的一致。
- profile/task 讀者（opus）：worktree 的四個值與門檻、`task.js start` 的條件、ask 不開 worktree、`profile show` 原文。抽查 `scripts/task.js:688-699` 一致。
- land/version 讀者（sonnet）：land 的順序、沒有鎖、`version.js` 改哪些檔、現有四把鎖。抽查 `scripts/land.js:78-97` 一致（merge 在 `:91`，它寫 `:89-91`）。
- build/ask 讀者（sonnet）：`133-147` 講的是 groups 派工，和 worktree 無關；ask 寫哪些檔、索引整檔重寫。抽查 `scripts/judge.js:106-124` 一致。
- 共用狀態讀者（sonnet）：各狀態檔的位置與寫法、存活判定、session 列表。抽查 `scripts/record.js:690-702` 與 `lib/live.js:136-159` 一致。
- 記憶/判決讀者（sonnet）：實際事故、只在散文裡的規則、舊決定。抽查 `docs/03-decisions/2026-11-07-worktree-bounded.md:8-29`：否決 `worktree: true` 屬實；但 `:14` 寫「`guard deny` 都不變」，和 `.fankeel/profile.json:13` 的 `ask` 不合。讀者照頁面轉述沒錯，是頁面和現值對不上。
- git 讀者（sonnet）：最近的整合 commit、分支與 worktree 現況。抽查 `26b8f58e9` 的訊息、`fk/*` 0 條與 `claude/*` 2 條、300 筆內 13 次升版無重複，一致。它自己說明最近 100/300 筆內的 merge 數沒有可靠數字。
- worktree 偵測讀者（sonnet）：`EnterWorktree` 找不到、沒有平行 session 的指南頁、起手只列鄰座的任務與碰過的檔（`lib/render.js:60-77`）、存活判定。與共用狀態讀者的 `lib/live.js` 抽查一致。
- 冷讀（sonnet）：問題和兩個選項都復述正確，也認出假設的是哪一個。它指出「pick 變成」、「完整測試」、「誰跳出詢問」、「11-07」四處含糊，我各補了一個說明詞。

已寫進 `F:\ymlab\fankeel\.fankeel\build\task-20261113T073612\context.md` 的四條：`hooks/guard.js:242`、`lib/live.js:149`、`docs/03-decisions/2026-11-07-worktree-bounded.md:23`、`scripts/land.js:91`。

## 人類的回答

answered: 2026-11-13T07:59:00.033Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 同時開著兩個以上的 session（Claude 的對話視窗）時，連「改一行文件」這種小任務，也要各自先複製一份專屬的工作資料夾（git 的 worktree：同一個專案的另一份完整檔案，各改各的，做完再合併回主線）嗎？ | 不要，小任務繼續共用同一個資料夾，只擋「會動到整個資料夾」的指令（切換分支、把還沒提交的改動整包收走或丟掉、一次把所有檔案都加進提交） | 那你再分析近期同時間開啟的相同任務 去分析看看 因為不是每個專案都適合這樣子做 除非我們是 ANTHROPIC CLAUDE 用 SCION | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-13T07:59:16.824Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

