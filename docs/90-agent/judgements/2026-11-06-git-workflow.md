---
judged: 2026-11-06T19:30:23.734Z
model: fable
agent: fankeel-judge
task: "評估更好的 git workflow 設計（含讓 Claude agent 開分支／PR 的做法）"
session: 9d500d91-b78e-4ee0-922b-8addfc200be6
stage: survey
human: yes
---

# Ask 1 — 這個 repo 的 git workflow 該怎麼設計得更好（含讓 Claude agent 自己開分支／PR）

## Question

# Ask 1 — 這個 repo 的 git workflow 該怎麼設計得更好（含讓 Claude agent 自己開分支／PR）

html: yes

## Question

使用者原話：「有沒有方法可以更好的設計出 git workflow 像是有些會開 claude agent」。

F:/ymlab/fankeel（fankeel plugin 本身的 repo）目前的 git workflow 該不該換、換成哪一種？
特別是「讓 Claude agent 開分支、開 PR、在 PR 上自己審／修」這類做法，對這個 repo 值不值得，
值得的話第一步做什麼。

## Options

- **A. 維持現狀**：多個 session 共用一個 checkout、直接 commit 到 main，平行時靠 cherry-pick 收尾
  （`land.integration merge`、`land.push false`、`worktree false`）。
- **B. 每個任務一個 worktree**：把 profile `worktree` 設成 `true` 或 `bounded`，每個任務在
  `.fankeel/worktrees/<id8>`、分支 `fk/<id8>`，land 時 merge 回 main。
- **C. PR 驅動的 agent workflow**：任務在分支上做完開 PR（GitHub origin），由 Claude agent 在 PR 上
  審查／修 CI（Claude Code GitHub Action `@claude`、desktop app 的 PR Auto-fix、`/code-review`、
  雲端 session 開 PR），人只按 merge；Gitea 當鏡像。
- **D. 混合**：本地 B（worktree per task）＋ 只對 architectural 或多 session 平行的任務走 C 的 PR＋agent 審查，
  其餘照 merge。
- 判官若看到更好的第五種，可以提出。

## Background

- 一人開發、常同時開多個 Claude Code session（desktop app），全部在 F:/ymlab/fankeel 同一個 checkout。
- 2026-10-16 發生過：一個 session 開的分支被鄰居 session 的 commit 污染，只好 cherry-pick 收尾
  （記憶：`C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/fankeel-shared-checkout-branches.md`）。
- marketplace 從乾淨 clone F:/ymlab/fankeel-dist 安裝（`git -C F:/ymlab/fankeel-dist pull --ff-only`），
  每次 land 都 bump 版本並 `claude plugin update`
  （記憶：`.../memory/fankeel-release-every-change.md`）。版本 bump 動 18 個檔，平行分支必然在這裡衝突。
- 兩個 remote：origin = GitHub（FanFantom9452/FanKeel），gitea = gitea.cillab.me（推送要試兩次）。
  profile `land.push false`，從不自動 push。
- `git branch -a` 目前留著 `claude/*` 四條、`worktree-agent-*` 六條（帶 `+`，即仍掛著 worktree）、
  origin 上 `design/observed-scope`、`fix/lead-keeps-the-stage`、`todo-classification`、`worktree-directory-tree`。
- 完整 suite 約六分鐘，要 Chrome（FANKEEL_BROWSER）。
- fankeel 已有的相關機制：profile `worktree`、`land.integration merge|pr|keep|direct`、`guard deny`
  （鄰居 session 佔檔就擋）、`dispatch.inflight unlimited`。

## Read

- `docs/03-decisions/2026-10-02-worktree-habit.md` — 之前對 worktree 的決定
- `docs/03-decisions/2026-10-09-workflow-review.md`
- `docs/03-decisions/2026-10-16-build-workflow-script.md`
- `docs/01-guide/profile.md`（`worktree`、`land.*` 段）、`docs/01-guide/development.md`
- `docs/02-architecture/pipeline.md`（land 怎麼整合）
- `F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md`、`F:/ymlab/fankeel-dist/scripts/task.js`（worktree 與 land 實作）
- `scripts/version.js`（bump 動哪些檔）
- `git log --oneline -40`、`git branch -a -vv`、`git worktree list`
- `.github/`（有沒有 workflow、CI）
- `docs/90-agent/judgements/` 裡與 land／worktree／branch 相關的舊判決

## What counts as an answer

一個 pick（A/B/C/D 或第五種），理由要落在這個 repo 的實際條件上（共用 checkout 事故、版本 bump 衝突、
dist clone 安裝、一人開發、不自動 push、六分鐘 suite），不是泛論 git flow。
要講清楚「讓 Claude agent 開 PR／審 PR」在這裡的實際收益與成本（例如 GitHub Action 要 API key 與 CI、
Gitea 鏡像怎麼辦）。若 pick 需要使用者決定的事（例如願不願意開始 push 到 GitHub、要不要裝 GitHub Action），
放進 `ask human:`。

## Answer shape

七個欄位（`pick:` 必有），`ask human:` 最後；然後 `## 白話`（≤600 字）；然後 `## Summary`，內含：
- 四個選項的比較表（隔離性、版本 bump 衝突、收尾成本、agent 能自動做的事、設定成本）
- 選定方案的具體第一步（哪個 profile key 設什麼、要不要清掉哪些舊分支／worktree、要加哪些檔）
- 一張 ```chartroom 或文字流程圖畫出選定方案的分支流向（session → 分支 → 審查 → main → dist → plugin update）

## Answer

pick: B — profile `worktree` 設 `bounded`（bounded 以上的任務開 `.fankeel/worktrees/<id8>`／分支 `fk/<id8>`，small 任務照舊直接在 main），並把版本 bump 從分支移到 merge 回 main 之後；C／D 現階段不做。
why: 10-16 事故的根因是「分支屬於 checkout、不屬於 session」，worktree 正是對症；`land.js` 已有 `--no-ff` merge、衝突即 abort、`branch -d` 清理，不必新寫。
  bump 動 18 檔，兩條平行分支都 bump 必衝突；bump 改在 merged 的 main 上做，分支間就沒有版本衝突，而 land 本來就要在 merged 結果再跑一次 suite。
  C 的前提全缺：main 領先 origin/main 567 commits、從不 push、沒有 `.github`、10-29 判決已拒 CI；GitHub Action 要 App＋secret＋runner 分鐘＋Chrome，Gitea 一律不支援，一人開發也沒有審查對象。
  取 `bounded` 不取 `true`：近 40 筆 commit 有 39 筆是 docs／fix 小改，每筆都開 worktree 並跑兩次六分鐘 suite 划不來。
  C 想要的「agent 審 PR」在本機已有：verify 的 adversary reviewer、audit、以及任何方案都能跑的 `/code-review`。
would flip if: 使用者決定開始定期 push main 到 GitHub 並接受 `.github` CI（含 Chrome）→ D；或同時只開一個 session → A 夠用。
unread: `docs/90-agent/judgements/2026-11-01-shared-session-state.md`（reader 列出 5 個命中但未開）；researcher 未開 claude-code-action README 的 docs/setup.md／FAQ，故「Gitea Actions 能否跑該 Action」未證實。
delegated: `docs/03-decisions/2026-10-02-worktree-habit.md`、`2026-10-09-workflow-review.md`、`2026-10-16-build-workflow-script.md`（sonnet）；`docs/01-guide/profile.md`、`docs/01-guide/development.md`、`docs/02-architecture/pipeline.md`（sonnet）；`F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md`、`F:/ymlab/fankeel-dist/scripts/task.js`、`scripts/land.js`、`lib/profile.js`、`lib/guard.js`、`lib/commit.js`（opus）；`git log/branch/worktree/remote/status`、`.github/`、`task.js profile show`、`.fankeel/profile.json`、`scripts/version.js`、兩個記憶檔（sonnet）；`docs/90-agent/judgements/*` 與 `docs/03-decisions/*` grep（sonnet）；網路：code.claude.com github-actions／desktop／code-review／code-review-local／claude-code-on-the-web／gitlab-ci-cd／self-hosted-environments、github.com/anthropics/claude-code-action（researcher, sonnet；表在 `F:/ymlab/fankeel/.fankeel/build/ask/1-git-workflow-research.md`）。
checklist: 1 worktree-habit 決定了什麼 — answered（:14、:20、:29）；2 workflow-review 對 land 說什麼 — answered（:19；分支／push 無結論）；3 10-16 決定 — answered（是 workflow script 決定，不是事故記錄）；4 profile.md 鍵值語意 — answered（:34-40、:58）；5 development.md 發版流程 — answered（:243-270）；6 pipeline.md land 整合 — answered（:867-875）；7 SKILL.md `pr` 做什麼 — answered（:403-408、:410-415）；8 task.js／land.js worktree 與 merge 實作 — answered（task.js:1209-1220、land.js:65-77、profile.js:434-439）；9 version.js 動幾檔 — answered（:29、:35-56，18 檔）；10 git 分支／worktree 狀態 — answered；11 `.github/` — answered（不存在）；12 profile 現值 — answered；13 記憶檔原文 — answered（:11-15）；14 舊判決 — answered（10-29 ci-cd-nightly :63/:98、10-29 anthropic-review-practice :66）；15 GitHub Action／auto-fix／code-review 需求 — answered（researcher）。
ask human:
  - q: 願不願意開始定期把 main push 到 GitHub，並裝 Claude GitHub App＋CI workflow？
    option: 不 push、不裝 (assumed)
      pro: 不用 API key／OAuth token、runner 分鐘、Chrome-in-CI，也不用處理 Gitea 鏡像落後的問題。
      con: 「agent 在 PR 上審／修」這條路完全關閉，只能靠本機 reviewer 與 `/code-review`。
    option: 開始 push 並裝 App＋CI → pick 變 D（本機 B，architectural 任務走 `land.integration pr`＋`@claude` 審查）
      pro: 大改動多一層獨立審查，PR 留下可讀的討論紀錄。
      con: 要先補 567 筆未 push 的 commit、寫 `.github/workflows`（suite 要 Chrome、約六分鐘）、設 secret，10-29 判決已拒過 CI，且 Gitea 只能當死鏡像。
    option: 只定期 push，不裝 App → pick 不變（B），`land.push` 仍 false，push 手動
      pro: GitHub 不再落後 567 筆，之後想走 D 時門檻低。
      con: 對 workflow 本身沒有改善，push 到 gitea 還是要試兩次。
    reason: 這是使用者的偏好與對外發布的承諾（profile `land.push false`、記憶「never push」都是使用者定的），沒有檔案或指令能替使用者決定要不要開始 push。
  - q: 開 worktree 的門檻要設在哪一級？
    option: `bounded` (assumed)
      pro: docs／TODO patrol 這類 small 任務照舊直接在 main，不多跑一次六分鐘 suite。
      con: 兩個 small 任務同時在主 checkout 時仍共用 main，只靠 `guard deny` 擋檔案衝突。
    option: `true` → pick 不變，但每個任務都開 worktree
      pro: 完全杜絕鄰居 session 污染，不用判斷 class。
      con: 每個 docs 小改也要 merge＋兩次 suite，約多六分鐘與一個 worktree 目錄。
    option: `architectural` → pick 不變，只有 architectural 任務開 worktree
      pro: 最省時間。
      con: 10-16 事故等級的 bounded 任務仍在共用 checkout 上跑，事故會重演。
    reason: 這取決於使用者願意為隔離付多少 suite 時間，是偏好不是事實。

## 白話

建議改成「每個中型以上的任務開自己的 worktree，做完合併回 main，版本號在合併後才升」，暫時不走 GitHub PR 讓 Claude 在上面審。
原因像兩個人共用一張書桌：10 月 16 日就是鄰居把自己的草稿混進你的分支，worktree 等於各給一張桌子，而收尾合併的腳本 fankeel 早就有了。
版本升級一次動 18 個檔，兩張桌子都升就一定撞，改成合併回 main 後才升，就不會撞。
至於「讓 Claude 在 GitHub PR 上審」：這個 repo 從不 push、沒有 CI，GitHub 已落後五百多筆，Gitea 也完全不支援，一個人開發也沒有審查對象；本機的 reviewer 與 `/code-review` 已經能做同樣的審查。
小改（文件、TODO）仍直接在 main 做，省掉多跑一次六分鐘測試。
第一步：profile 設 `worktree bounded`，清掉 9 個已消失的暫存 worktree 與 5 條已合併的舊分支，發版步驟改成「合併 → 升版 → 跑 suite → dist pull → plugin update」。

## Summary

### Reader 發現（含 path:line）

**決定頁（sonnet）**
- `docs/03-decisions/2026-10-02-worktree-habit.md:14` — agent isolation 的 worktree 以 `origin/main` 為底，「本 repo 從不 push」，所以實作者層只能 cherry-pick；`:20` `scripts/land.js merge|clean` 以 `--no-ff` 合 `fk/<id8>` 進 base 並帶 `Fankeel-Task`／`Fankeel-Class` trailer；`:29` 「`worktree` profile 預設仍是 `false`」。沒有寫重新檢視的條件。
- `docs/03-decisions/2026-10-09-workflow-review.md:19` — `task.js land` 沒有綠燈紀錄或紀錄後有 `.md` 以外的改動就拒絕記錄整合。對分支、push、平行 session 沒有結論。
- `docs/03-decisions/2026-10-16-build-workflow-script.md:8`、`:25` — 這頁是 build workflow script 的決定，不是共用 checkout 事故的記錄；事故原文只在記憶檔。

**指南頁（sonnet）**
- `docs/01-guide/profile.md:58` — `worktree`：`true` 一律開、`bounded` 對 bounded 以上、`architectural` 只對 architectural，目錄 `.fankeel/worktrees/<id8>`、分支 `fk/<id8>`，內建 `false`。`:34` `land.integration` 只收 `merge|pr|keep`；`:35` `land.push`；`:38` `guard` `ask|deny|off`。
- `docs/01-guide/development.md:250-252` bump 寫 18 處；`:258-259` `land.push false`，本機 merge 到 main 就是發版的終點；`:260-263` push 要另外問；`:264-270` push 過的終端仍持舊版，所以發版放最後。這頁沒有 dist clone、`claude plugin update`、PR、平行 session。
- `docs/02-architecture/pipeline.md:867-875` — land 選單三項：本機 merge、push 開 PR、keep；merge 後在 merged 結果重跑 suite，紅就留分支與 worktree，綠才清。

**land skill 與實作（opus）**
- `F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md:352-353` `task.js land merge|pr|keep`，`pr` 一律 push；`:403-408` PR 路徑：github.com 用 `gh pr create --fill`，其他主機視為 Gitea 用 `tea pulls create`，否則印 compare URL，**保留 worktree**；`:410-415` push 後跑一次 `ci-status.js`，從不等待、從不自己 merge PR；`:39-43`、`:189-200` 版本 bump 是 2a 步，在 suite 之前，因為 package.json 算 code。skill 裡沒有 `plugin update` 或 dist。
- `F:/ymlab/fankeel-dist/scripts/task.js:1209-1220` `git worktree add -b fk/<id8> .fankeel/worktrees/<id8>`，底是當下 HEAD；`lib/profile.js:434-439` `wantsWorktree` 依 class 與 `stages.js CLASSES` 排序判斷；`task.js:1716-1750` `cmdLand` 只記錄 `{integration, at, push}`，無 worktree 且在 base 上時 `merge` 轉 `direct`。
- `F:/ymlab/fankeel-dist/scripts/land.js:65` `git merge --no-ff --no-edit -m <subject> -m <trailers> fk/<id8>`；`:67-70` 衝突即列 `--diff-filter=U` 的檔案、`merge --abort`、回傳 `conflict <paths>`；`:76-78` clean 移除 worktree、`branch -d` 不用 `-D`。版本 bump 檔沒有特殊衝突處理。
- `lib/guard.js:235-243` `sharedWith`：同 checkout 的重疊算 clash，跨 worktree 算 land 時的 merge 衝突。`lib/commit.js:146-189` 實作者的 agent worktree commit 以 cherry-pick 落到 HEAD。scripts／lib 裡沒有 `gh pr create`（只有 `ci-status.js:177` 用 gh 讀 CI 狀態）。

**git 狀態、profile、version.js、記憶（sonnet）**
- `git log -40`：1 筆 `chore: 0.175.0`、39 筆 docs/fix/feat/test。
- `git branch -a -vv`：`main [origin/main: ahead 567]`，`origin/main` 與 `gitea/main` 都停在 `c631d1d9d`。`claude/*` 四條：3 條已完全併入 main、`claude/bold-clarke-b6690a` 有 1 筆（`fix: 0.159.1 …`）不在 main。`worktree-agent-*` 六條：2 條已併入、4 條各有 1 筆不在 main（可能是 cherry-pick 後的重複 sha，未查）。
- `git worktree list`：9 個 `C:/Users/user/AppData/Local/Temp/fankeel-ab-run-*/work/wt-r1-agents` 已不在磁碟、標 `prunable`；6 個 `.claude/worktrees/agent-*` 仍在；`.claude/worktrees/bold-clarke-b6690a`、`tune-proxy-websocket-621b9a` detached。`git status`：`?? .claude/`、`?? .playwright-mcp/`。
- `.github/` 不存在；無 CI。
- `task.js profile show`：`land.integration merge`、`land.push false`、`land.archivePlan true`、`guard deny`、`dispatch.inflight unlimited`、`stage.agents survey,build,verify`、`worktree false (builtin)`——`.fankeel/profile.json` 沒有 `worktree` 鍵。
- `scripts/version.js:29` `MANIFESTS = ['package.json', '.claude-plugin/plugin.json']`，`:35-47` 加 `skills/*/SKILL.md`，`:56` 合併；`:4` 自述 18 處。
- 記憶 `fankeel-shared-checkout-branches.md:11` 10-16 鄰居 session 把自己的 commit 打到本 session 開的 `build-workflow-script` 分支；`:13` 「git branches belong to the checkout, not the session」；`:15` 處置是 cherry-pick 到從 main 切的分支、在另一個 worktree 跑 suite、ff main、修 docs 裡的 sha。`fankeel-release-every-change.md:11` dist clone `git -C F:/ymlab/fankeel-dist pull --ff-only` 後 `claude plugin update`；`:17` docs-only 也過不了 `task.js land` 的 suite 門，因為 bump 動到 package.json；`:28` never push。
- 我另外確認：`git -C F:/ymlab/fankeel-dist remote -v` → `origin F:/ymlab/fankeel`，dist 從本機 main 拉，不經 GitHub。

**舊判決（sonnet）**
- `docs/90-agent/judgements/2026-10-29-ci-cd-nightly.md:63` 「Land's integration options are merge / pr / keep … `pr` pushes」；`:65` 使用者本人不喜歡 CI/CD；`:98` pick A — fankeel 不加任何 CI，land 的 suite 門就是 CI。
- `2026-10-29-anthropic-review-practice.md:66` 「在單人、本地 merge、不 push 的規模下沒有對象」。
- `2026-11-05-slim-quality-away-stops-review.md:35` away 模式下 push、刪除、land 的 merge 仍硬停。
- `2026-11-04-review-findings-pstack-compose.md:99` 記錄 profile `worktree false`。
- `docs/03-decisions/2026-09-28-guard-seen-ab-rerun.md:29` Windows 上 `git worktree remove` 遇過 Permission denied；`2026-11-06-away-queue.md:23` 632 次預測的刪除硬停裡 464 次是實作者在自己 worktree 跑 `git reset --hard`。

**網路（researcher, sonnet；`F:/ymlab/fankeel/.fankeel/build/ask/1-git-workflow-research.md`）**
- Claude Code GitHub Action：`/install-github-app`（github.com 限定、要 repo admin 與 `gh`），secret 為 `ANTHROPIC_API_KEY` 或 `CLAUDE_CODE_OAUTH_TOKEN`（Pro/Max 走訂閱額度）；無 `prompt` 時回應 `@claude`，有 `prompt` 時可在 `pull_request: opened` 自動審；成本＝GitHub runner 分鐘＋token。
- Managed Code Review：Team/Enterprise 限定、GitHub 限定、用 usage credits。本機 `/code-review`：任何方案、算在方案額度，`--comment` 只支援 GitHub PR 或 GitLab MR（`glab`）。雲端 session 與 cloud auto-fix 都要 GitHub App。桌面 auto-fix 要 `gh` 登入並有失敗的 checks（即先要有 CI）。
- 沒有任何官方頁提到 Gitea；GitLab 有 CI 範本，Gitea 只能自己仿 GitLab 那套跑 `claude -p`，且 claude-code-action 在 Gitea Actions 能不能跑未證實。

### 抽查結果
- `2026-10-02-worktree-habit.md:14`、`:20`、`:29` 原文與 reader 相符。
- `development.md:258-263` 原文相符：發版停在本機 merge，push 另問。
- `fankeel-land/SKILL.md:403-408` 原文相符：PR 路徑 push＋`gh pr create`／`tea`，保留 worktree；`:410-415` ci-status 只跑一次不等待。
- `fankeel-dist/scripts/land.js:65-73` 原文相符：`--no-ff` merge、衝突 abort 回 `conflict <paths>`；`:76-78` `-d` 不 `-D`。
- 記憶 `fankeel-shared-checkout-branches.md:11-15` 原文相符。
- `2026-10-29-ci-cd-nightly.md:63-65` 原文相符。
- 研究檔第 2、5、8、9 列與 32、37、38 行相符：GitHub 限定、`/code-review --comment` 只有 GitHub／GitLab、Gitea 未被任何來源提及。
- 沒有任何一處 reader 的敘述與原文不符。

### 四個選項比較

| | A 維持現狀 | B worktree per task（bounded） | C PR 驅動＋agent 審 | D 混合 |
|---|---|---|---|---|
| 隔離性 | 無；分支屬 checkout，10-16 事故會重演 | 有；bounded 以上各自 `fk/<id8>` worktree，`guard` 跨 worktree 只算 merge 衝突 | 有（分支＋遠端） | 有 |
| 版本 bump 衝突 | 無（序列在 main 上做） | 若在分支 bump 必撞 18 檔；改成 merge 後在 main bump 則無 | 同 B，且 PR 上 bump 後還要 rebase | 同 B |
| 收尾成本 | cherry-pick＋修 sha（事故時） | `land.js merge` 一次＋merged 結果再跑一次 suite（約 +6 分） | push（gitea 要試兩次）＋等 Action＋人按 merge＋本機 pull＋dist pull | 多數走 B，少數走 C |
| agent 能自動做的 | 本機 reviewer、audit、`/code-review` | 同 A，加上在 worktree 內的 `git reset --hard` 不再硬停 | `@claude` 審／修 PR、auto-fix 失敗 checks、雲端開 PR | 同 C（限 architectural） |
| 設定成本 | 0 | 一個 profile 鍵＋清舊 worktree／分支＋發版順序改一行 | 補 push 567 筆、寫 `.github/workflows`（suite 要 Chrome、六分鐘）、GitHub App、secret、runner 分鐘；Gitea 不支援 | B 的成本＋C 的全部 |

### 為什麼是 B
1. 事故是分支被鄰居污染（記憶 `:11-13`），worktree 讓每個 session 有自己的 checkout，`land.js:65-78` 的合併與清理已經存在，`profile.md:58` 的 `bounded` 一鍵即可。
2. 版本 bump 的 18 檔衝突（`version.js:29-56`）只在「分支上 bump」時發生；把 bump 移到 `land.js merge` 之後在 main 做，suite 本來就要在 merged 結果再跑（`pipeline.md:871-874`），bump 與 merge 共用這一次 suite，不多跑第三次。
3. C 的每一項前提這個 repo 都沒有：`origin/main` 落後 567、`land.push false`、`.github/` 不存在、10-29 判決明文拒 CI（`:98`）且使用者不喜歡 CI（`:65`）、一人開發「沒有對象」（`anthropic-review-practice.md:66`）。GitHub Action 另要 secret 與 runner 分鐘，Gitea 一律不支援；desktop auto-fix 要先有會失敗的 checks。
4. C／D 想要的「agent 審」在本機已有兩層（verify adversary、audit）加 `/code-review`（任何方案、不需 PR）。
5. `bounded` 而非 `true`：40 筆近期 commit 有 39 筆是小改；小改照舊 `direct` 進 main，不開 worktree、不多跑 suite。

### 選定方案的第一步
1. `.fankeel/profile.json` 加 `"worktree": "bounded"`（目前沒有此鍵，吃內建 `false`）。`land.integration merge`、`land.push false`、`guard deny` 不動。
2. 清理：`git worktree prune` 移除 9 個已消失的 `Temp/fankeel-ab-run-*` worktree；用 `residue`／`git cherry main <branch>` 確認後刪 3 條已併入的 `claude/*`（friendly-darwin、gracious-faraday、tune-proxy-websocket）與 2 條已併入的 `worktree-agent-*`（a312c…、aec37…）；剩下 5 條各有 1 筆「不在 main」的分支先查是否為 cherry-pick 的重複，再決定。兩個 detached 的 `.claude/worktrees/*` 目錄一併 remove。
3. 發版順序改一行（記憶 `fankeel-release-every-change.md:11` 與 `development.md:243-259`）：worktree 內 suite 綠 → `task.js land merge`（`land.js merge --no-ff`）→ 在主 checkout 的 main 上 `node scripts/version.js <next>` → suite → `chore: <x.y.z>` → `git -C F:/ymlab/fankeel-dist pull --ff-only` → `claude plugin update`。bump 不在分支做，平行分支就沒有 18 檔衝突。
4. 不加檔：不建 `.github/`、不裝 GitHub App。若要本機 agent 審查，在 land 前跑 `/code-review`（不加 `--comment`）。
5. 選擇性：若第一題回答「只 push」，則每次發版後手動 `git push origin main && git push gitea main`（gitea 失敗重試一次），但 `land.push` 仍 false。

### 分支流向（選定方案）

```chartroom
{"chartroom":1,"title":"B：worktree bounded 的分支流向","root":"main"}
{"view":"main","title":"session → worktree → main → dist → plugin","dir":"LR"}
{"node":"s1","in":"main","label":"session A（bounded 任務）"}
{"node":"s2","in":"main","label":"session B（small 任務）"}
{"node":"wt","in":"main","label":".fankeel/worktrees/<id8> 分支 fk/<id8>"}
{"node":"suite1","in":"main","label":"worktree 內 suite 綠（task.js land 門）"}
{"node":"review","in":"main","label":"verify adversary／audit／可選 /code-review（本機）"}
{"node":"merge","in":"main","label":"land.js merge --no-ff → main"}
{"node":"bump","in":"main","label":"main 上 version.js 升版（18 檔）"}
{"node":"suite2","in":"main","label":"merged＋bumped 的 suite → chore commit"}
{"node":"dist","in":"main","label":"fankeel-dist pull --ff-only（origin=本機 main）"}
{"node":"plugin","in":"main","label":"claude plugin update（重開終端）"}
{"node":"push","in":"main","label":"手動 push origin／gitea（只在使用者說要時）"}
{"edge":"e1","in":"main","from":"s1","to":"wt","label":"task.js start 開","arrow":"end"}
{"edge":"e2","in":"main","from":"wt","to":"suite1","arrow":"end"}
{"edge":"e3","in":"main","from":"suite1","to":"review","arrow":"end"}
{"edge":"e4","in":"main","from":"review","to":"merge","arrow":"end"}
{"edge":"e5","in":"main","from":"s2","to":"merge","label":"direct，不開 worktree","arrow":"end","dash":true}
{"edge":"e6","in":"main","from":"merge","to":"bump","arrow":"end"}
{"edge":"e7","in":"main","from":"bump","to":"suite2","arrow":"end"}
{"edge":"e8","in":"main","from":"suite2","to":"dist","arrow":"end"}
{"edge":"e9","in":"main","from":"dist","to":"plugin","arrow":"end"}
{"edge":"e10","in":"main","from":"suite2","to":"push","arrow":"end","dash":true}
```

文字版：session A（bounded）→ `task.js start` 開 `.fankeel/worktrees/<id8>`／`fk/<id8>` → worktree 內 suite 綠 → 本機 reviewer → `land.js merge --no-ff` 進 main；session B（small）直接在 main（`direct`）→ 同一個 main；main 上 `version.js` 升版 → suite → `chore:` commit → `fankeel-dist pull --ff-only` → `claude plugin update`；push origin／gitea 只在使用者要求時手動做。

### 沒做到的事
- 無法把事實寫進 context.md：dispatch 沒給 session id，`.fankeel/context.md` 不存在（context 似乎在 `.fankeel/sessions/<id>/` 下），且 PreToolUse hook 以「judge 為唯讀 agent」擋掉了含 `task.js status` 的指令。要記的事實：`profile.json` 無 `worktree` 鍵（內建 false）；`land.js:65-70` merge 衝突即 abort；`.github/` 不存在；`main` 領先 `origin/main` 567；9 個 prunable worktree；dist 的 origin 是本機 `F:/ymlab/fankeel`。
- 5 條各有 1 筆「不在 main」的分支，沒有用 patch-id 查是不是 cherry-pick 的重複；reader 跑 `merge-base --is-ancestor` 被 hook 擋，改用 `rev-list --count` 得出同樣結論。
- `2026-11-01-shared-session-state.md` 判決未開。

## 人類的回答

answered: 2026-11-06T19:34:02.086Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 願不願意開始定期把 main push 到 GitHub，並裝 Claude GitHub App＋CI workflow？ | 不 push、不裝 | 不 push、不裝 | 照 pick: |
| 開 worktree 的門檻要設在哪一級？ | `bounded` | `bounded` | 照 pick: |
decision: 照 pick:

