---
judged: 2026-11-15T17:19:41.517Z
model: fable 5.2
agent: fankeel-judge
task: "判官：從 Trovara 分支管理看 fankeel skill 對長期 SaaS 開發的缺陷"
session: 1916517e-428f-450d-91db-f87a3b838aba
stage: survey
human: no
---

# 96 — Trovara 的分支管理暴露了 fankeel skill 哪些缺陷

## Question

# 96 — Trovara 的分支管理暴露了 fankeel skill 哪些缺陷

## Question

Trovara（`F:\ymlab\SBIR\ProjectWorkspace\Trovara`）是一個用 fankeel 跑了八個月的長期 SaaS 專案。
從它的分支管理現況看，fankeel 的 skill／script／profile 預設，對「長期開發的 SaaS 平台」有哪些缺陷？
請排出最該先修的缺陷（最多五條），每條說清楚：在 Trovara 看到的證據、是 fankeel 哪一段造成或沒擋住、
建議怎麼改（改 skill 文字、script、還是 profile 預設），並 `pick:` 一條最先做的。

使用者要的是**白話**、能拿來討論的結論，不是一份報告。

## Options（起點，可增刪）

- A. **長命分支沒有上限**：fankeel 不偵測「一條功能分支離 main 太久／太多 commit」，也不催合回。
- B. **共用 checkout 停在功能分支**：`worktree` 內建 `false`，Trovara 沒設，所有任務都疊在主 checkout 當下那條分支上，不同主題的任務混進同一條分支。
- C. **agent worktree 殘留**：`isolation: "worktree"` 的 implementer 留下 `worktree-agent-*` 分支與 `.claude/worktrees/*`，清理只在 land 的 `land.js clean`／init，沒跑到就堆積。
- D. **沒有 release／環境概念**：SaaS 需要的 tag、release 分支、hotfix 回 main、部署前凍結，fankeel 的 land 只有 merge／pr／keep。
- E. 其他你從讀到的東西看出的缺陷（例如 init 沒問分支策略、survey 沒報分支健康、station 沒顯示）。

## Background（主控已量好的數字，2026-11-16）

Trovara git：
- 共 87 條本地分支；66 條 `worktree-agent-*`，其中 65 條已併進 main；13 個 worktree 還掛著（`.claude/worktrees/agent-*`，多數 detached HEAD）。
- 主 checkout 目前在 `feat/role-workbench`，不在 main；工作樹有 22 個未提交變更；1 個 stash。
- `feat/role-workbench`：從 main 分出於 2026-11-07，第一個自己的 commit 是 11-08「角色工作台 spec、index 與七組計畫」，到 11-15 已**領先 main 667 個 commit、落後 13 個，0 次從 main 合回**。commit 類型 feat 227／docs 173／fix 161／test 60／refactor 23／chore 22。
- 同期 `.fankeel/build/` 有多個不同主題的任務目錄（`2026-11-09-trovara-role-homes`、`2026-11-10-longde-deck-screens`、`2026-11-10-nsn-suggest`、`2026-11-11-longde-operator-flow`、`2026-11-13-longde-v3-interactive`、`2026-11-14-professor-screens`），看起來都疊在這條分支上。
- main：2814 commits，最早 2026-03-19；first-parent 合併次數 2026-06:3、09:4、10:20、11:1。tags 6 個。
- 其他命名分支：`archive/compose-flatten-20260706`、`archive/orphans-20260801` 各領先 1、未併；其餘 feat/fix/docs 分支都已併入但沒刪。
- 沒有任何 `fk/<id8>` 分支 → fankeel 自己的 worktree 機制在 Trovara 從沒啟用。
- remotes：origin（GitHub）＋ gitea。
- Trovara `.fankeel/profile.json`：`land.integration merge`、`land.push false`、`stage.agents` 含 land、`design.mockup auto`；**沒設 `worktree`**（內建 `false`）。

fankeel（`F:\ymlab\fankeel` 原始碼、`F:\ymlab\fankeel-dist` 發佈版）相關定位（`why.js worktree land.integration` 的結果摘要）：
- `skills/fankeel-init/SKILL.md:61` — `worktree` 內建 `false`，可設 `true`／`bounded`／`architectural`。
- `docs/03-decisions/2026-11-07-worktree-bounded.md` — fankeel 自己的 repo 決定 bounded 以上開 worktree，版本合併後才升。
- `docs/90-agent/judgements/2026-11-06-git-workflow.md`、`2026-11-13-parallel-sessions-collide.md`、`2026-11-13-parallel-sessions-overlap` — 以前判過的 git 工作流與平行 session 題目；這次不要重判它們，而是看 Trovara 這個**外部長期專案**證明了哪些還沒解。
- `skills/fankeel-land/SKILL.md:393,414,420` — land 合併後 `git branch -d`、`land.js clean` 清 `worktree-agent-*`。
- `skills/fankeel-build/SKILL.md:260`、`agents/fankeel-brain.md:160` — implementer 用 `isolation: "worktree"`，`scripts/commit.js` 負責移除。
- `skills/fankeel-init/SKILL.md:221` — init 會看 `.claude/worktrees/` 與用完的 `worktree-agent-*`。

## Paths to read

- Trovara：`git -C F:/ymlab/SBIR/ProjectWorkspace/Trovara log/branch/worktree`、`.fankeel/profile.json`、`.fankeel/map.md`、`.fankeel/build/`（近期任務的 land／verify 紀錄，看它們為什麼沒合回 main）、`docs/` 下的 TODO 與 records。
- 這些任務的 session 紀錄：用 `node F:/ymlab/fankeel-dist/scripts/task.js show --all --project F:/ymlab/SBIR/ProjectWorkspace/Trovara`（或 registry 所在處）找出 11-08 之後的任務走到哪一站、land 選了什麼。
- fankeel：`skills/fankeel-land/SKILL.md`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-init/SKILL.md`、`skills/fankeel-survey/SKILL.md`、`lib/profile.js`、`scripts/land.js`、`scripts/task.js`、上面列的決策與判決。

## What counts as an answer

- 每條缺陷都有 Trovara 的實際證據（指令輸出或 path:line）與 fankeel 的 path:line；沒證據的推測標成推測。
- 分清「fankeel 的缺陷」與「使用者在 Trovara 的使用選擇」（例如沒設 `worktree`）——後者若 fankeel 該在 init／survey／land 提醒卻沒提醒，才算 fankeel 的缺陷。
- 這是開放題：先把名詞換成動詞（例如「分支」→「讓一段工作離開 main 多久、怎麼回來」），再從別的領域借一兩個做法當候選並寫出借的是哪個做法（例如 trunk-based development 的短命分支上限、DORA 的 lead time、SRE 的 error budget／release train、會計的月結），借做法不扮角色；最後仍收斂成單一 `pick:`。
- `ask human:` 只在真的需要使用者決定時才問（例如 Trovara 的 role-workbench 現在要不要先合回 main），否則 `nothing`。

## Answer shape

七個欄位（`ask human:` 最後），然後 `## 白話`（600 字內，給使用者讀的、能討論的口語），再 `## Summary`（缺陷表：缺陷｜Trovara 證據｜fankeel 位置｜建議改法｜改動大小）。

## Answer

pick: 先修「一段工作離開 main 多久，沒有任何一站在量」——從 land 下手：人在功能分支又沒開 worktree 時，land 不再記成 merge，改印「領先 main 幾筆、落後幾筆、離開幾天、幾筆沒推」，並問要不要併回
why: Trovara 從 11-08 起 10 個任務的 land 都記 `merge`，main 一筆沒收到：`scripts/land.js:100` 沒 worktree 就回 `nothing to merge`，`scripts/task.js:1806-1812` 仍把 `merge` 寫進紀錄。
  全 fankeel 沒有一處算領先、落後或分支年齡（reader 全庫 grep）；`scripts/orient.js:135` 只印分支名；上次補的檢查 `scripts/land.js:107` 只護有 worktree 的任務。
  把 `worktree` 預設打開救不了 Trovara：它的 E2E 打主樹的容器、worktree 的改動看不到（`Trovara/docs/plans/2026-10-22-trovara-sales-deck.md:21`），所以要補的是「回 main」這一步。
  agent 分支殘留已有待辦（`docs/90-agent/todo/land-18.md:4`，ready）；release 與環境在 Trovara 還沒有痛點證據（未上線、無 CI），排最後。
  出入兩處：reader 說 11 筆 merge，我自己數 registry 是 10 筆；現在沒有 `fk/` 分支，但十月的合併訊息出現過三條手取名的 `fk/…`（reader 回報，未抽查）。
would flip if: 使用者是刻意把 `feat/role-workbench` 當成 11/20 展示線、展示後才併——pick 不變，但「超過門檻就問」要改成專案可宣告，展示線與發版那條往前排。
  重現 land-18 後若發現「工作區根不是 git、專案是子目錄」時清理整段沒跑，agent 分支殘留升到第二。
unread: Trovara `.fankeel/build/` 各目錄的檔案沒逐一讀（reader 回報 11-08 後的目錄沒有 land、verify 檔，紀錄在 registry 與 `docs/90-agent/records`）；Trovara `docs/archive`、meetings、milestone；fankeel `hooks/` 的 pane-*.ts、`lib/landlog.js`；`skills/fankeel-init/SKILL.md`、`skills/fankeel-survey/SKILL.md`、`lib/profile.js` 我沒抽查，只收 reader 的行號；外部做法（短命分支上限、帳齡表、release train）沒上網查證，用通識；遠端沒 fetch，「沒推」的數字以本機的遠端追蹤參照為準。
delegated: Trovara git（branch、worktree、log、reflog、tags）— sonnet；Trovara `.fankeel/profile.json`、`.fankeel/map.md`、`.gitignore`、`docker-compose.yml`、`README.md`（CLAUDE.md 不存在）— sonnet；Trovara `.fankeel/build/` 與 `F:/ymlab/SBIR/ProjectWorkspace/.fankeel/sessions/*.json` — sonnet；Trovara `docs/90-agent/records`、`docs/agent/todo`、`docs/judgements`、`docs/decisions`、`docs/plans` — sonnet；fankeel `skills/fankeel-land/SKILL.md`、`scripts/land.js`、`scripts/task.js` land 段、`scripts/residue.js`、`lib/stages.js` — opus；fankeel `skills/fankeel-build/SKILL.md`、`agents/fankeel-brain.md`、`agents/fankeel-implementer.md`、`scripts/commit.js`、`skills/fankeel-verify/SKILL.md`、`hooks/` — sonnet；fankeel `skills/fankeel-init/SKILL.md`、`skills/fankeel-survey/SKILL.md`、`lib/profile.js`、`scripts/task.js`、`scripts/orient.js`、全庫 grep — sonnet；fankeel `docs/03-decisions/2026-11-07-worktree-bounded.md`、`docs/90-agent/judgements/2026-11-06-git-workflow.md`、`2026-11-13-parallel-sessions-collide.md`、`2026-11-13-parallel-sessions-overlap.md`、`docs/90-agent/todo/` — sonnet
checklist: 1 Trovara git 數字與主題混雜 — answered（主題分類是關鍵字粗分）
  2 Trovara profile、map、CLAUDE.md、部署 — answered
  3 Trovara 任務走到哪站、land 選什麼 — answered（為什麼沒回 main：沒有任何紀錄寫下這個決定）
  4 Trovara docs 的痛點與政策 — answered
  5 fankeel land 在功能分支上實際做什麼 — answered
  6 agent worktree 誰建誰清 — answered（detached 時分支留下是讀程式得出，沒實跑）
  7 fankeel 哪一站看分支 — answered（沒有一站）
  8 以前的決策與判決留下什麼 — answered
  cold read: 不適用（ask human 為 nothing，沒有題目可冷讀）
ask human: nothing

## 白話

最該先修的是：收尾時 fankeel 要說實話，並算出這段工作離主線（main）多遠、回去了沒。
這像記帳只寫「已入帳」卻從不對存摺。Trovara 從 11 月 8 日起有 10 個任務收尾都記成「合併」，主線卻一筆都沒收到。這些任務全疊在同一條分支上，現在領先主線 667 筆、落後 13 筆，也從沒推上遠端。
原因是 fankeel 沒有任何一站會算這個距離。收尾的程式發現沒有獨立工作目錄，就回「沒東西可合」，紀錄卻照樣寫合併。
建議改法：收尾時印一行「領先幾筆、落後幾筆、離開幾天、幾筆沒推」。人不在主線時，fankeel 改問「要併回，還是留在分支」。
排在後面的四條：任務起跑時不看自己站在哪條分支；沒推送的筆數沒人報；agent 用完的分支沒清（已有待辦）；沒有展示線與發版的概念（Trovara 還沒上線，先放）。
把「每個任務開獨立工作目錄」改成預設救不了 Trovara，因為它的 docker 環境綁在主目錄上。

## Summary

### 先把名詞換成動詞

- 「分支」換成：一段工作離開 main 多久、誰在量、怎麼回來。
- 「worktree」換成：兩件工作要不要分開放。
- 「release」換成：哪一刻的程式拿給別人看。

用這三句去看 Trovara，問題不在「分支太多」，而在「離開之後沒有人量距離，收尾還說已經回去了」。

### 借來的兩個做法（通識，這次沒有上網查證）

- 會計月結的帳齡表：結帳時每一筆還沒入帳的款項都要列出金額和放了幾天。借到 fankeel：land 就是結帳，要印出「還沒回 main 的有幾筆、放了幾天」。
- trunk-based development 的短命分支上限：分支活一兩天就該回主線。借到 fankeel：當成門檻，超過才問，不超過只印一行。
- 第五條另外借 release train：到日子就從主線切一版，沒趕上的等下一班，不為了一次展示把整條線停在分支上。

### 缺陷表（依先後）

| 缺陷 | Trovara 證據 | fankeel 位置 | 建議改法 | 改動大小 |
|---|---|---|---|---|
| 1. 收尾記成合併，沒有任何一站量離 main 多遠（pick） | registry 自 11-08 起 15 筆 Trovara 任務：merge 10、keep 1、direct 1、沒記 3，全部沒有 worktree（我自己數 `F:/ymlab/SBIR/ProjectWorkspace/.fankeel/sessions/*.json`）。`git rev-list --left-right --count main...feat/role-workbench` 回 `13 667`；`git log --merges main..feat/role-workbench` 0 筆；reflog 只有 `2026-11-08 10:36:33 checkout: moving from main to feat/role-workbench`，之後沒回去。`Trovara/docs/90-agent/records/2026-11.md:236` 把「分支未推送未合併」寫在「還剩什麼」；`Trovara/docs/90-agent/records/task-20261115T013630/survey.md:14`「docs 裡也找不到任何併回 main 的計畫」 | `scripts/land.js:100` 沒 worktree 就 `no worktree — nothing to merge`、exit 0；`scripts/task.js:1806-1807` 只在 `onBase()` 有值時改記 `direct`，否則照記使用者打的 `merge`；`scripts/task.js:1844` 印 `land: merge, no push`；`skills/fankeel-land/SKILL.md:348` 基底是「這段工作分出來的那條」；`:353-356` profile 設了就跳過選單；`scripts/land.js:107` 的「主 checkout 不在 main」拒絕排在 `:100` 之後，只有 worktree 任務走得到 | script：`task.js land` 在「打 merge、沒 worktree、不在基底分支」時記成新的一類（留在分支），並印距離行；另補一個算領先、落後、天數、沒推筆數的小函式。skill：land 第 6 步在這個情況不套用 profile 的預先回答，改問「併回 main／留在分支」；補一段「把目前分支併進 main」的實際步驟（現在 `land.js merge` 只合 `fk/<id8>`） | 小到中 |
| 2. 任務起跑不看自己站在哪條分支，不相干的任務疊在一起 | 667 筆的主題（關鍵字粗分，會重疊）：bom 約 102、nsn 約 64、todo 約 38、role/workbench 約 17、deck/longde 約 17；每天 100、41、71、176、117、79、49、34 筆。registry 條目沒有 branch 欄（我看到的欄位清單）。Trovara 的計畫自己寫「分支 `feat/role-workbench`；本機 merge、不 push」（`Trovara/docs/plans/2026-11-13-trovara-closeout-p11-backend.md:16`，reader 回報） | `scripts/task.js:705` 只有要開 worktree 時才碰分支；`scripts/task.js:1276` 的 `fk/<id8>` 從當下 HEAD 切、沒有起點；`scripts/orient.js:135` 只印 `git <分支名>`；`skills/fankeel-init/SKILL.md:59-61` 列出 `worktree` 鍵但沒有建議規則，init 沒有一步問分支策略（後三項的 init 行號是 reader 回報） | script：`task.js start` 把分支、基底、領先筆數寫進條目，不在基底時印一行「這個任務會疊在哪條分支上」。skill：survey 的 gate 帶這一行。profile：init 加一題「工作線是哪條、多久回一次 main」 | 小；init 那題算中 |
| 3. 只存在本機的 commit 沒人報 | `feat/role-workbench` 沒有 upstream（我跑的：`fatal: no upstream configured`）；origin/main 停在 `113896ea 2026-10-16`（我跑的）；reader：本機 main 領先 origin/main 與 gitea/main 各 728 筆，兩個遠端都沒有這條分支。合計約 1,395 筆只在一顆硬碟。不推送是使用者在 gate 選的；fankeel 的缺口是從不報累計 | reader：`lib/profile.js:763` 的 `land.push false` 只多印 `no push`；land 的 skill 與 script 都沒有查未推送 | 併進第 1 條的距離行，station 也顯示同一個數字 | 很小 |
| 4. agent 用完的分支每次都留下，清理沒到 Trovara（已有待辦） | 66 條 `worktree-agent-*`，其中 64 條指向 `113896ea`（就是停在 10-16 的 origin/main，我跑的）；65 條已在 HEAD 也已在 main；13 個 worktree 還掛著。Trovara 的紀錄多次寫「待使用者決定是否清理」（`records/2026-11.md:220`、`:252`、`:268`，reader 回報） | `scripts/commit.js:162` 用 `symbolic-ref` 取分支名，`:210` 取得到才 `branch -D`；build 叫 implementer 先 `git checkout --detach`（`skills/fankeel-build/SKILL.md:268`，reader 回報），所以取不到、分支留下。`scripts/land.js:233` 用 state 根當清理的目錄；Trovara 的 session 根是非 git 的 ProjectWorkspace（我跑的：`not a git repository`）。`docs/90-agent/todo/land-18.md:4` 已記這題 | script：commit.js 在 detached 時改從 worktree 目錄名推出分支名再刪（目錄名對分支名的對應是推測）；land-18 照原訂補子目錄 repo 的清理與測試，並把 commit.js 這個成因補進去 | 小 |
| 5. 沒有「展示線／發版」的概念 | 這條分支是為 11/20 龍德展示開的（`survey.md:12`，我抽查）；6 個 tag 全是手動快照，沒有版本號；沒有 CI/CD、尚未上線、沒有 hotfix 紀錄（reader 回報）。推測：使用者把長命分支當展示線，因為 fankeel 沒有別處可以說「給客戶看的是哪一版」 | `skills/fankeel-land/SKILL.md:410`「no tag」；reader：`scripts/land.js:10`「never tags」，`lib/profile.js` 沒有基底、release、tag、deploy 的鍵 | profile 加展示／發版線的宣告，land 加「從 main 打快照 tag」一步；hotfix 與凍結等 Trovara 有正式環境再做。這一塊屬於 fankeel 要長出來的範圍，不交給外部工具 | 中到大 |

### 為什麼不是先改 worktree 預設

Trovara 沒設 `worktree` 是使用者的選擇，而且這個選擇有道理。它的 E2E 打主樹的容器，worktree 裡的改動看不到（`Trovara/docs/plans/2026-10-22-trovara-sales-deck.md:21`，我抽查）。另一筆 TODO 寫「獨立 worktree 開不起來，只能在主樹跑」（`Trovara/docs/agent/todo/backend-8.md:13`，我抽查）。

就算打開，`fk/<id8>` 也是從當下的功能分支切出來，`land.js merge` 會在 `scripts/land.js:107` 拒絕。使用者會看到錯誤，但問題還在。長期 SaaS 只有一套跑著的環境，工作就是得留在主 checkout，缺的是回 main 的那一步。

十月的 Trovara 可以對照：`feat/role-sidebar` 在 10-18 22:06 開、23:41 回 main，只活了一個半小時（我看到的 reflog）。十一月這條到今天九天。使用者的習慣沒變，變的是沒有人提醒，而每次收尾都印「merge」。

### 抽查結果

- Trovara git：`13 667`、0 次合回、reflog 那一行、65 條已併，全部吻合。
- Trovara profile：我在 Trovara 目錄跑 `task.js profile show`，吻合 reader 的回報。
- Trovara 任務紀錄：`2026-11.md:236` 吻合；merge 筆數不吻合，reader 說 11、我數 10。
- Trovara docs：`survey.md:12`、`:14` 吻合。
- fankeel land：`land.js:100`、`:107`、`task.js:1776`、`:1806`、`:1844`、`SKILL.md:348`、`:392-393`、`:414`、`:419-424` 吻合。
- agent worktree：`commit.js:162`、`:199-212` 吻合。
- 分支感知：`orient.js:135` 吻合。
- 以前的判決：`2026-11-13-parallel-sessions-collide.md:129`、`land-18.md:4` 吻合。

### 以前判過、這次不重判的

- `docs/03-decisions/2026-11-07-worktree-bounded.md` 只改 fankeel 自己的設定，內建值維持 `false`。
- `2026-11-13-parallel-sessions-collide.md:129` 當時指出 land「不檢查主 checkout 是否在 main」。之後補的 `scripts/land.js:107` 只蓋到有 worktree 的任務，Trovara 證明沒 worktree 的那條路還是靜悄悄。
- reader 回報：四份文件都沒談長命分支、不相干任務疊在一條分支、release 與 tag、在 survey／init／station 報分支健康；待辦裡也沒有這幾題，只有 land-18 管 agent 分支。

### 順帶看到的

- 在 Trovara 目錄跑 `task.js profile show`，印的是 `profile for F:\ymlab\SBIR\ProjectWorkspace`、`land.integration (ask)`，不是 Trovara 自己那份。session 實際吃到的是 Trovara 的（registry 記 merge、push false）。使用者自己查設定時會看錯。
- Claude Code 從 origin/HEAD 切 agent worktree。Trovara 不推送，origin/main 停在一個月前，所以 implementer 一定得先 detach，這正好觸發第 4 條的漏洞。第 3 條與第 4 條是連著的。

### 沒查到的

- 一筆 11-10 的 `direct`（session e703b6d0）怎麼記成的，當時 checkout 已在功能分支。
- 11-09 進 main 的 `198b0f80 merge: ILS AI…` 是從哪裡合進去的，當時主 checkout 已不在 main。
- `orient.js` 在「工作區根不是 git」時看的是哪個目錄。
- 22 個未提交變更與 1 個 stash 的內容。

### 已寫進 context.md 的四條

`F:/ymlab/fankeel/.fankeel/build/task-20261115T170642/context.md`：`scripts/task.js:1806`、`scripts/land.js:100`、`scripts/commit.js:162`、`docs/90-agent/todo/land-18.md:4`。
