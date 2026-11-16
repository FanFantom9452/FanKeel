---
judged: 2026-11-16T06:16:00.774Z
model: fable 5.2
agent: fankeel-judge
task: "兩個 session 交棒後停在 land 的原因（/fankeel-ask）"
session: 38dcb7d2-b90b-4e91-8a4c-7b1c76405d97
stage: survey
human: yes
---

# 交棒任務併完、測過就清掉 worktree 與分支：清掉後怎麼保證還查得到

## Question

record: docs/90-agent/judgements/2026-11-16-handover-profile-priority.md

# 交棒任務併完、測過就清掉 worktree 與分支：清掉後怎麼保證還查得到

## Question

第二份判決（上面 record）的 pick：profile 直通，只放行 land 的本機合併；land 鎖排隊 main、wait.js 負責等；刪檔照舊排隊。它問了使用者兩題：

1. 併完、測過後，任務自己的 worktree 與分支要不要讓它自己清掉？使用者回答（不在選項內）：
   > 合併完成 測試過 清除掉 之後還可以回去查 之類的功能嗎?
2. 人回來開口後排著的事怎麼放行？使用者選：**維持現在這樣，交棒到任務結束才解除，排著的事由我照收工清單自己打指令**（判決假設的選項）。

主控當場回答了第 1 題的提問（沒驗證，請 reader 查證）：分支的 commit 合併後都在 main 的歷史裡，刪分支只是刪名字；各站報告、land 紀錄、判決、決策頁都在 main 的 `docs/` 與 `.fankeel/build/<task>/`，不在 worktree；`land.js tag` 能在主線打快照 tag；真正會消失的只有 worktree 裡沒 commit 的暫存檔。使用者之後選了「帶我的回答重問判官」，沒有補充。

要回答：**把第 1 題讀成「併完、測過就清，但要保證之後查得到」時，fankeel 最小要改什麼，才能讓 profile `land.integration: merge` 的交棒任務在 land 自己清掉 worktree 與分支，同時留下回頭查的路；其他刪檔照舊排隊。** 若主控對「查得到」的說法有錯（例如 `.fankeel/build/<task>/` 其實在 worktree 裡、land.js clean 會刪報告、merge 是 squash／fast-forward 讓分支 commit 不可分辨），要明講並修正方案。

## Options

- **A. 放行 `land.js clean`，前提由它自己檢查。** profile 是 merge、stage 是 land、而且 land.js 能證明分支已是 main 的祖先、main 上的合併後測試已綠、worktree 沒有未 commit 的變更時，guard 放行 `land.js clean`（只清這個任務自己的 worktree 與 `fk/<id8>` 分支）；任一條不成立就照舊排隊。
- **B. A＋清之前留快照。** 同 A，但 clean 前先保留一個回頭查的錨點：在 main 打 `land.js tag`，或把分支改成 tag（例如 `refs/tags/fk/<id8>`）再刪分支名，或把 worktree 未 commit 的檔打包進 `.fankeel/build/<task>/`。
- **C. 只清 worktree、留分支。** 刪 worktree 資料夾（佔空間的部分），分支留著當回頭查的錨點，branch.limit 之後再由 land 或 audit 清。
- 其他組合可以，最後給一個 `pick:`。

## Background

- 第二份判決全文：`F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-profile-priority.md`（`## Summary` 第 3、6、7 節講 land 鎖、`land.js clean` 屬 delete、`SKILL.md:444` 允許 worktree 與分支留著、測試對照）。
- 第一份判決：`F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-land-stall.md`。
- 已定：優先順序「人當下的話 > profile > 交棒預答 > hook 預設」；刪檔照舊排隊（清理是唯一可能的例外，就是這一題）；併 main 要排隊；交棒到任務結束才解除，人回來開口不解除。
- `F:/ymlab/fankeel-dist/scripts/land.js`：`clean`（約 :263 起）、`tag`（:208-225，`docs/03-decisions/2026-11-16-snapshot-tag.md`，只能在 base 分支打）、merge（:108-160）。
- `F:/ymlab/fankeel-dist/lib/guard.js:546-547`（delete／merge 樣式）、`:872-877` `allowCovers`、`:914-937` `preanswerHit`／`preanswerStop`；`preanswer.deletes`（`docs/03-decisions/2026-11-16-away-stuck.md`）是「交棒時預先核准的刪檔」先例。
- 兩個 worktree 任務：`.fankeel/worktrees/930c6db1`、`.fankeel/worktrees/eba56fe9`；它們的 build 報告路徑寫在 `.fankeel/build/task-20261116T002344/`、`.fankeel/build/task-20261116T014749/`（看是 main checkout 還是 worktree 的）。
- `land.js` 的 merge 是不是 `--no-ff`：查 `git log --first-parent main` 上 26030eba9 這類合併 commit 的形狀。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-profile-priority.md`
- `F:/ymlab/fankeel-dist/scripts/land.js`（全檔，重點 merge、clean、tag）
- `F:/ymlab/fankeel-dist/lib/guard.js`（540–600、860–990 行）
- `F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md`（430–450 行一帶）
- `F:/ymlab/fankeel/docs/03-decisions/2026-11-16-snapshot-tag.md`、`2026-11-16-away-stuck.md`
- `git -C F:/ymlab/fankeel log --first-parent --oneline -10 main`、`git -C F:/ymlab/fankeel show --stat 26030eba9`
- `.fankeel/build/` 在 main checkout 與 worktree 各有什麼（`git -C F:/ymlab/fankeel worktree list`、`ls`）

## What counts as an answer

- 主控對「清掉後查得到」的四點說法逐點查證：對、錯、或要條件。
- 一個 pick；每個改動指到 path:line；清理放行的條件寫成 land.js 或 guard 可檢查的事實。
- 每個改動一個今天會失敗的測試，以及必須保持綠的對照（例如 worktree 有未 commit 變更時不清、分支不是 main 祖先時不清、profile 不是 merge 時不清、別的任務的 worktree 不清、其他 delete 照舊排隊）。
- 若有任何一點必須使用者決定，用 `ask human:`；沒有就 `nothing`。

## Answer shape

judge 的七個欄位，`ask human:` 最後；之後 `## 白話`（600 字內，給使用者看：清掉什麼、留下什麼、之後怎麼查）；再來 `## Summary`。

## Answer

pick: A，加一行回頭查的指路；B 的三種快照與 C 的留分支都不做 — guard 只放行本任務自己的 `land.js clean --session <自己的 id>`，`land.js clean` 在動手前自證「分支已在 main 裡、main 上合併後測試綠、worktree 沒有未 commit 變更」，少一項就什麼都不動並照舊排進收工清單；合併後測試改用 `suite.js --tree <main>` 跑，才有紀錄可查。
why:
- 合併一律 `--no-ff`（`scripts/land.js:148`），任務的 commit 永遠是合併 commit 的第二個 parent，訊息帶 `Fankeel-Task`／`Fankeel-Session`（`:144`）。tag 或留分支只是同一個點的第二個名字。
- clean 今天沒有自己的檢查，而且先刪 worktree（`scripts/land.js:271`）才 `branch -d`（`:273`）。`SKILL.md:441-444` 是「綠了就清，只有紅才留」，第二份判決 `:248` 說「本來就允許留著」不對。
- 「合併後測試綠」今天沒有任何紀錄（`SKILL.md:441`：`it leaves no suite record`），不補就沒有可檢查的事實；`suite.js --tree` 已經存在（`scripts/suite.js:7`、`:14`）。
- guard 不跑 git，也沒有任何 `preanswer.deletes` 條目蓋得住 `land.js clean`（`lib/guard.js:889`、`:891`），所以要在 `:932` 另接一條只認自己 session id 的 allow。
- C 的前提不成立：`branch.limit` 只決定要不要問「推所有遠端」，從不刪分支（`lib/branchgap.js:90-91`）。未 commit 的檔會讓 clean 被 git 拒絕而不是消失，所以 B 的打包用不上。
would flip if: `suite.js --session <id> --tree <main>` 對紀錄上有 worktree 的 session 不能跑或不寫 `tree` → 綠燈事實改成 land-log 的 `test` 行，由第二份判決的放鎖動詞寫（`lib/landlog.js:31`）。
`preanswerHit` 回 null 後 hook 仍把命令送去權限確認框（`hooks/guard.js:192` 之後沒讀）→ 放行要改成 hook 明確回 allow。
unread: brief 點名的都由 reader 讀過。沒開的（brief 沒點名）：`lib/suite.js` 的 `readRecord`／`blocker` 本體（只看了 `:616`）、`scripts/suite.js` 對 worktree session 加 `--tree` 的實際行為、`hooks/guard.js:192` 之後、`scripts/record.js` 的 `fileClosing`、`lib/scratch.js`、`lib/preanswer-rules.js`。
delegated:
- `docs/90-agent/judgements/2026-11-16-handover-profile-priority.md`、`2026-11-16-handover-land-stall.md` — sonnet
- `F:/ymlab/fankeel-dist/scripts/land.js` 全檔，並與 `F:/ymlab/fankeel/scripts/land.js` 比對（相同）— opus
- `lib/guard.js` 540–600、860–990，`hooks/guard.js` 176–240，`lib/registry.js` 921–927、1010–1025，`lib/queued.js`，`docs/03-decisions/2026-11-16-away-stuck.md` — sonnet
- `skills/fankeel-land/SKILL.md`（dist 版），`docs/03-decisions/2026-11-16-snapshot-tag.md`，`branch.limit` 的 grep（`lib/profile.js:30`、`lib/branchgap.js:90-91`、`scripts/task.js:1925`）— sonnet
- git 指令（`log --first-parent`、`show 26030eba9`、`worktree list`、`branch --merged`、兩個 worktree 的 `status --ignored`）與 `.fankeel/build/` 的 `ls` — sonnet
- `tests/land*.test.js`、`tests/guard-*.test.js`、`tests/away-*.test.js`，`lib/suite.js`，`scripts/task.js:1868-1903`，`scripts/version.js:228-229` — sonnet
- `ask human:` 的冷讀（不讀檔）— sonnet
checklist:
- 第二份判決的 pick、改動點、對 clean／SKILL.md:444／鎖／測試的說法 — answered
- 第一份判決對清理的限制 — answered（沒有相關內容）
- `land.js` merge 是不是 `--no-ff` — answered（是，`:148`）
- `land.js` clean 刪什麼、怎麼刪、查什麼 — answered（`:263-276`）
- `land.js` tag — answered（`:221`、`:232`）
- guard 怎麼擋 `land.js clean`、`preanswer.deletes` 怎麼比對、決定當下有哪些事實 — answered
- `away-stuck.md` 的先例與限制 — answered
- land skill 的順序與 430–450 行 — answered
- `snapshot-tag.md` — answered
- 合併 commit 的形狀 — answered（兩個 parent）
- 各站報告實際放在哪個 checkout、兩個 worktree 裡有什麼沒進 git — answered
- 現有測試位置；有沒有「合併後測試綠」的紀錄 — answered（測試有；紀錄沒有）
- `branch.limit` 誰執行 — answered（沒有人拿它刪分支）
- cold read: 通過
ask human:
  - q: 交棒的任務清掉自己的工作資料夾（每個任務開工時另外複製出來、只給它自己改的那一份專案資料夾）時，裡面有一批畫面截圖沒有進版本紀錄（版本紀錄就是 git 記下來、之後隨時叫得回來的每一版內容），會跟著資料夾一起消失。要不要在清掉之前先把截圖搬出來留著？
    option: 清掉前先把截圖搬到主資料夾裡、這個任務的報告旁邊 → 清理多一步：先搬截圖，搬成功才清工作資料夾與分支；搬不成就不清，照舊排進收工清單（任務結束時列給你看、等你回來自己決定的事）
      pro: 你回來後還能打開這個任務當時拍下的每一張畫面截圖。
      con: 每個任務會在你的硬碟上多留幾十個圖檔，之後沒有人會自動刪掉它們。
    option: 不搬，截圖跟工作資料夾一起消失 (assumed)
      pro: 清完之後硬碟上不多留任何檔案，結果跟你現在人在場、按「允許」讓它清理時完全一樣。
      con: 之後想看當時的畫面，只能把那一版程式叫回來重新拍一次，拍出來的不保證跟當時一模一樣。
    reason: 截圖算不算在「之後查得到」的範圍裡是你的偏好；程式和文件只寫了這些檔不進版本紀錄，沒有寫你想不想留。

## 白話

可以清，而且清完照樣查得到：讓交棒的任務在「併進主線、主線上測試全綠」之後自己清掉它那份工作資料夾和分支，不必另外打標籤或留分支。
好比搬家前先確認每箱東西都已經進了新家，才把舊紙箱丟掉：清之前程式會自己核對三件事——這條分支的每一筆修改都已經在主線裡、併完之後在主線上跑的測試是綠的、工作資料夾裡沒有還沒存進版本紀錄的修改。少一件就不清，照舊排進收工清單等你。
留下來的：主線歷史裡這個任務的每一筆修改（用任務編號就找得到那次合併）、主線上每個階段的報告，以及主資料夾裡這個任務的原始報告夾。
會消失的：工作資料夾本身，還有裡面刻意不進版本紀錄的東西，例如驗收時拍的畫面截圖（其中一個任務有 61 個檔）。先前的回答說「只會少掉沒存的暫存檔」不對：沒存的檔反而會讓清理停下來，真正無聲消失的是這類截圖。
其他刪檔完全照舊排隊。截圖要不要先搬出來留著，請你決定；沒回答就當作不留。

## Summary

以下路徑沒寫磁碟代號的都相對於 `F:/ymlab/fankeel`（main，`f329d704c`，0.232.0）。`F:/ymlab/fankeel-dist` 停在 `8cd756d9b`（0.230.2）；我比對過 `lib/guard.js`、`hooks/guard.js`、`scripts/land.js`、`lib/landlog.js` 兩邊相同，`skills/fankeel-land/SKILL.md` 不同，但 source 的 `:432-449` 我自己讀過，和 reader 從 dist 引的句子一致。

### 1. 主控四點說法的查證

1. **「分支的 commit 合併後都在 main 的歷史裡，刪分支只是刪名字」— 對。**
   - `scripts/land.js:148` 是 `run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch])`，沒有 squash，也不可能 fast-forward。
   - `28e66b1a7` 的 parents 是 `fe03505e5 bd23fd500`，`26030eba9` 是 `a50f574b5 a39c8a555`；兩個第二 parent 正是 `fk/930c6db1`、`fk/eba56fe9` 的 tip。兩條分支現在都是 main 的祖先（我自己跑 `merge-base --is-ancestor`，rc 都是 0）。
   - reader 回報 `git log 28e66b1a7^1..28e66b1a7^2` 不靠分支名就列出 20 筆任務 commit（這一條我沒重跑）。
   - 合併訊息帶 `Fankeel-Task`、`Fankeel-Session`、`Fankeel-Class`（`scripts/land.js:144`、`SKILL.md:438`），所以從任務編號找得回那次合併。
2. **「各站報告、land 紀錄、判決、決策頁都在 main 的 `docs/` 與 `.fankeel/build/<task>/`，不在 worktree」— 要條件。**
   - 進版控的副本在 `docs/90-agent/records/task-20261116T002344/`（15 檔）與 `task-20261116T014749/`（11 檔）；判決與決策頁也在 main 的 `docs/`。
   - `.fankeel/build/` 被 git 忽略（`.fankeel/.gitignore:3`）。兩個任務的 `task-…/` 資料夾只存在主 checkout 的磁碟上，不在 worktree 裡，也不在 git 歷史裡；clean 不刪它（`scripts/land.js:241`：`its reports beside it stay`）。
   - `land.md`、`land-log.jsonl` 只在這個被忽略的資料夾裡；`014749` 進版控的 11 個檔裡沒有 `land.md`。
   - worktree 自己另有一個被忽略的 `.fankeel/build/`，那個**在** worktree 裡：`eba56fe9` 有 `render/` 61 個檔（png、html、json），`930c6db1` 有 `tune/serve.json`。main 上 `014749` 的紀錄沒有任何一檔引用 `build/render`。
3. **「`land.js tag` 能在主線打快照 tag」— 對，但和回頭查無關。**
   - `scripts/land.js:221` 只准在 base 分支，`:232` 打 `snap-YYYY-MM-DD` 的 annotated tag 在 main 的 HEAD，不是分支 tip。
   - skill 只在 theme line 合併時問一次（`SKILL.md:380-385`）；`snapshot-tag.md:28` 寫明 `land.js merge` 不打 tag。最新的版本 tag 是 `v0.45.0`。
4. **「真正會消失的只有 worktree 裡沒 commit 的暫存檔」— 錯一半。**
   - 改過或沒追蹤的檔不會消失：`scripts/land.js:271` 的 `git worktree remove` 沒有 `--force`，git 會拒絕，什麼都不刪；`SKILL.md:484-487` 也寫明不自己加 `--force`。
   - 無聲消失的是被 git 忽略的檔：`930c6db1` 是 `.fankeel/build/`、`.fankeel/map.md`、`.impeccable/`；`eba56fe9` 是 `.fankeel/build/`、`.fankeel/map.md`。再加上任務的 scratch（`scripts/land.js:240-241`）與指著這個 worktree 的 node 行程（被關掉）。
   - 「被忽略的檔不擋 `worktree remove`」是 git 文件上的規則，這次沒有實測。
   - 兩個 worktree 目前都是 0 個修改、0 個未追蹤。

### 2. 今天 clean 怎麼跑、怎麼被擋

- `scripts/land.js:263-276`：對象只來自 `--session`（`:87-95` 的 `locate`），沒有檢查呼叫者是誰。先重歸檔收尾卡並關行程（`:266`），再 `worktree remove`（`:271`），再 `branch -d`（`:273`，從不 `-D`）。沒有祖先檢查、測試檢查。分支沒併時，worktree 已經先被刪掉，才輪到 `branch -d` 拒絕。
- `lib/guard.js:546` 的 delete 樣式最後一段是 `\bland\.js\b[^\n]*\bclean\b`，所以 `land.js clean` 是照名字被擋。hook 看不到腳本裡面跑的 git。
- `lib/guard.js:892-907` 的 `deleteAllows` 只認 `rm` 類程式（`:889`），而且 `.fankeel/`、`.git/` 永遠不列（`:891`）；沒有任何清單條目蓋得住 `land.js clean`。
- 被擋後由 `hooks/guard.js:233-240` 以 `registry.setStopped(…, { queued: true })` 排進收工清單（`lib/registry.js:1020`、`lib/queued.js:12`）。
- `scripts/task.js:1868-1908`：`task.js land` 先過 `suite.blocker`，再把 `d.land = { integration: kind, at }` 寫進紀錄。這是「這個任務確實以 merge 收尾」的現成事實。

### 3. 三個改動

**改動 1 — guard 放行（只看文字與紀錄，不跑 git）**
- `lib/guard.js:932`：delete 的 allow 再接 `landAllows('delete', data, extra)`，與第二份判決在同一行為 merge 加的 `landAllows` 是同一個函式。以下全成立才回傳一條正則，否則回空陣列：
  - `awayInForce(data)`（`lib/guard.js:971`）
  - `extra.values['land.integration'] === 'merge'`
  - `data.stage === 'land'`
  - `data.land && data.land.integration === 'merge'`（`scripts/task.js:1903` 寫的）
  - `worktreeOf(data)` 不是 null（`lib/guard.js:212`）
- 正則要求整段就是 `node <路徑>/land.js clean --session <本 session 的 id>`，id 跳脫後嵌入，段尾 `\s*$`。別人的 id、多一個 `--root`、後面接別的字，都不符合。
- 這條 allow 不受 `:932` 的 `DIRCHANGE` 影響：那個規則是為相對路徑設的（`:931` 的註解），這個命令沒有相對路徑。
- `lib/guard.js:914`、`:937`：第二份判決已要多收一個參數帶 profile values，同一個參數再帶 `sessionId`。
- `hooks/guard.js:189-190`：把 `payload.session_id` 一起傳進去（`:176-177` 的註解說 `mine` 就是這個 id 的任務）。
- `lib/guard.js:546`、`:889`、`:892` 不動。`allowCovers`（`:872-877`）要求每個被擋的段都有 allow，所以 `land.js clean … && rm -rf x` 仍然被擋。

**改動 2 — `land.js clean` 動手前自證（只在交棒或離開生效時）**
- 位置：`scripts/land.js:265` 之後、`:266` 之前，免得拒絕時已經關了行程。`awayInForce(at.data)` 且有 `at.wt` 時檢查四項：
  - (a) land-log 的 merge 是 done 且有 sha（同 `:118-120` 的讀法，sha 由 `:157` 寫入）。
  - (b) 主 checkout 在 land 目標分支上（同 `:121-123`），而且 `git merge-base --is-ancestor <at.branch> HEAD` 成立（同 `:131` 的呼叫）。
  - (c) `suite.readRecord(root, at.data)`（`lib/suite.js:549`）的紀錄 `ok === true`、`tree` 解析後等於 `at.main`、而且 (a) 的 sha 是紀錄 `sha` 的祖先。也就是綠的那一次是在含這次合併的主線上跑的。
  - (d) `git -C <at.where> status --porcelain` 沒有輸出（同 `:136-139`）。
- 任一項不成立：什麼都不動，呼叫 `registry.setStopped(root, sessionId, 'delete', <這行命令>, { queued: true, … })`，回 `land.js: not cleaning while away — <哪一項>`，code 1。這樣收工清單上的那一行和今天一樣。
- 全成立：照 `:271-275` 走，成功時多印一行，例如 `proved: fk/<id8> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`。這一行就是回頭查的指路。只有 away 時才多這一行，所以 `tests/land.test.js:111`、`:123` 的全等斷言不用動。
- (c) 不走 `suite.blocker`：`lib/suite.js:616` 顯示紀錄上有 worktree 時 blocker 不看 `rec.tree`。
- `awayInForce` 是否已從 `lib/guard.js` 匯出沒有確認；沒有就補匯出。

**改動 3 — 讓「合併後測試綠」留下紀錄**
- `skills/fankeel-land/SKILL.md:441`：把「`npm test` once in the main checkout … it leaves no suite record」改成用 `node <plugin>/scripts/suite.js --session <id> --tree <main checkout>` 跑。同段補一句：交棒中 clean 拒絕時兩者留著，那一行已在收工清單。
- 沒驗證的一點：`suite.js` 對紀錄上有 worktree 的 session 加 `--tree <main>` 是否照跑並寫出 `tree` 與主線的 `sha`。所以先寫一個定性測試；它不過，就走 `would flip if` 的 land-log `test` 行。

### 4. 測試

**今天會失敗的**
- guard（`tests/guard-preanswer.test.js:160` 旁）：紀錄是已交棒、`stage: 'land'`、`land.integration: 'merge'`、有 worktree，profile 是 merge，`preanswerHit(data, 'node /p/scripts/land.js clean --session <A>', …)` 應回 null。今天回 `'delete'`。
- hook（`tests/guard-preanswer.test.js:217` 旁）：同樣情境經過 hook 不被 deny。今天 hook 不傳 session id 也不傳 profile values。
- land（`tests/land.test.js:126` 旁，用 `started()` `:24` 加 `registry.handover` `lib/registry.js:921`）：
  - 已交棒、還沒 merge 就 clean：code 1，worktree 還在，分支還在，紀錄的 `stopped` 多一筆 queued 的 delete。今天 worktree 先被刪掉。
  - 已交棒、已 merge、沒有主線上的綠紀錄：code 1，兩者都還在。今天兩者都被刪。
  - 已交棒、已 merge、紀錄 `ok` 且 `tree` 是主 checkout、`sha` 是合併 commit：兩者被清掉，輸出含 `proved:` 行與合併的 sha。今天沒有這一行。
- skill 文字：`SKILL.md` worktree 那一段的合併後檢查要出現 `suite.js` 與 `--tree`。今天寫的是 `npm test` 與 `leaves no suite record`。

**必須保持綠的對照**
- 回 `'delete'` 不變的情境：
  - `--session` 是別的任務的 id
  - profile 是 `pr`、`keep` 或沒設
  - 紀錄沒有 `land`（`task.js land` 還沒跑）
  - 紀錄沒有 worktree
  - 不在交棒或離開中
  - 命令多帶 `--root`，或後面接 `&& rm -rf …`
- `git branch -d fk/…`、`git worktree remove --force …` 直接打仍是 delete（`tests/guard-split.test.js:38`、`:35`）。
- 清單上的 `rm src/old.js` 放行、清單外的 `rm src/other.js` 排隊（`tests/guard-preanswer.test.js:160`）；`stop delete` 規則仍贏過一切（`:205`）。
- 沒有預答的任務不讀 profile（`hooks/guard.js:186`），行為不變。
- 不在交棒中的 clean 完全照舊：`tests/land.test.js:105`、`:116`、`:126`，`tests/land-branch.test.js:144`，`tests/land-clean-procs.test.js:50-124`，`tests/land-sweep.test.js:15`。
- 新增一個今天就該綠的對照：worktree 有未 commit 的檔時 clean 回 code 1、檔案還在。今天沒有任何測試釘住這件事。

### 5. 不做的與理由

- **B：在 main 打 `land.js tag`。** tag 落在 main 的 HEAD，不是分支 tip，而且合併 commit 已經是錨點。
- **B：把分支改成 `refs/tags/fk/<id8>`。** 和合併 commit 的第二個 parent 是同一個 commit，只是多一個名字。
- **B：打包 worktree 未 commit 的檔。** 那些檔存在時 clean 根本不會成功。唯一真會消失的是被忽略的檔，要不要留是 `ask human:` 那一題。
- **C：只清 worktree、留分支。** 沒有任何東西會之後去清分支，`branch.limit`（預設 `3d,100`，`lib/profile.js:30`）只影響推送的提問。clean 也沒有只刪一半的動詞。
- **擴充 `preanswer.deletes`。** 那份清單的意義是「人在交棒題看過的路徑」（`docs/03-decisions/2026-11-16-away-stuck.md:25`），worktree 清理不是那一類。

### 6. 對第二份判決的修正

- `:248` 的「`SKILL.md:444` 本來就允許兩者留著」不對。`SKILL.md:441-444` 是測試綠了就跑 clean，只有紅才留。今天交棒任務照 skill 做一定撞上 guard。
- 它的對照「`land.js clean` 在交棒中仍 deny」（`:241`）要改寫成本報告第 4 節的那組對照。
- 它的放鎖設計不受影響：clean 仍順手放一次鎖，獨立的放鎖動詞仍需要（clean 自證不過時用得到）。
- 使用者第 2 題選了維持現狀，所以自證不過而排隊的那一行，仍由使用者照收工清單自己打。

### 7. 抽查

- 每個 reader 抽一處，全部和引文一致：判決 `:248`、`scripts/land.js:263-276` 與 `:87-95`、`lib/guard.js:889-934`、`SKILL.md:432-449`、`tests/land.test.js:105-133`、`.fankeel/.gitignore:3` 與兩個合併的 parents。
- 我另外讀了 `scripts/land.js:117-158`、`scripts/task.js:1860-1919`、`hooks/guard.js:176-193`、`lib/registry.js:1004-1027`、`lib/landlog.js:8-33`、`lib/suite.js:616`。
- 我第一次跑的祖先檢查沒印出 `930c6db1`，是我自己的指令鏈被前一個失敗的 `rev-parse` 截斷；重跑後兩條分支 rc 都是 0。
- 已寫進 `context.md` 四條（clean 沒有自己的檢查、`.fankeel/build/` 被忽略與報告位置、合併後測試不留紀錄、`task.js land` 寫 `data.land`）。

### 8. 沒查到的

- Windows 上呼叫者的 cwd 在 worktree 裡時，`git worktree remove` 會不會失敗。
- `.fankeel/worktrees/` 下另有五個沒向 git 登記的資料夾（`48f63efa` 等），沒看內容。
- 現有兩個 worktree 在改動後不會自動清：`task-20261116T002344/suite.json` 是紅的（7 個失敗，sha `bd23fd50`，reader 回報），也沒有主線上的綠紀錄。它們照舊留在收工清單。
- 主線今天是不是紅的沒有查；是紅的話，照 skill「紅就兩者留著」，自動清理不會發生。

### 相關檔案

- `F:/ymlab/fankeel/scripts/land.js`
- `F:/ymlab/fankeel/lib/guard.js`
- `F:/ymlab/fankeel/hooks/guard.js`
- `F:/ymlab/fankeel/skills/fankeel-land/SKILL.md`
- `F:/ymlab/fankeel/scripts/task.js`
- `F:/ymlab/fankeel/scripts/suite.js`
- `F:/ymlab/fankeel/lib/suite.js`
- `F:/ymlab/fankeel/lib/landlog.js`
- `F:/ymlab/fankeel/lib/registry.js`
- `F:/ymlab/fankeel/tests/land.test.js`
- `F:/ymlab/fankeel/tests/guard-preanswer.test.js`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-profile-priority.md`
- `F:/ymlab/fankeel/.fankeel/build/task-20261116T045731/context.md`

## 人類的回答

answered: 2026-11-16T08:02:36.823Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 交棒的任務清掉自己的工作資料夾（每個任務開工時另外複製出來、只給它自己改的那一份專案資料夾）時，裡面有一批畫面截圖沒有進版本紀錄（版本紀錄就是 git 記下來、之後隨時叫得回來的每一版內容），會跟著資料夾一起消失。要不要在清掉之前先把截圖搬出來留著？ | 不搬，截圖跟工作資料夾一起消失 | 不搬，截圖跟工作資料夾一起消失 | 照 pick: |
decision: 照 pick:

