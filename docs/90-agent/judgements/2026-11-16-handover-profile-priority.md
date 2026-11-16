---
judged: 2026-11-16T05:53:17.435Z
model: fable 5.2
agent: fankeel-judge
task: "兩個 session 交棒後停在 land 的原因（/fankeel-ask）"
session: 38dcb7d2-b90b-4e91-8a4c-7b1c76405d97
stage: survey
human: yes
---

# 交棒後 land 的 merge：照「人 > profile > 交棒預答 > hook 預設」怎麼改

## Question

record: docs/90-agent/judgements/2026-11-16-handover-land-stall.md

# 交棒後 land 的 merge：照「人 > profile > 交棒預答 > hook 預設」怎麼改

## Question

第一份判決（上面 record）的 pick 是 B＋C：人回到 land 開口就結束交棒，並修卡住時印的指令。使用者沒選判官給的三個選項，回答：

> 現在邏輯都打架 一個設定檔案 一個是 自動化 又有 HOOK 一般來說 應該都是 PROFILE 優先 請在這邊先和我討論 再走第二輪判官

主控和使用者討論後，使用者定了三件事（supplement）：

> 同意這個順序，刪檔照舊排隊，併 main 要排隊

「這個順序」指主控提的優先順序：**使用者當下說的話 > profile > 交棒預答（自動化）> hook 預設**；hook 只執行，不自己決定。

所以已經定了的是：
1. 交棒中，profile 寫 `land.integration: merge` 時，land 的本機 merge 不再被 handover 擋，直接做；`land.push: false` 照樣永遠不推。
2. 刪檔（以及 profile 沒有對應設定的硬停）照舊排進收工清單，除了交棒題已預先核准的 `preanswer.deletes`。
3. 兩個 session 都要併 main 時要排隊：一次只有一個在動 main，後到的等前一個併完、測完再併。

要回答：**照這三條，fankeel 最小要改哪裡、改成什麼樣，才能讓交棒任務自己收完 land，而且兩個同時收尾的任務不會同時動 main。** 第一份判決的 C（`task.js stuck --run "...git merge..."` 被自己擋下、deny 文字沒說什麼能解除、wrap-up hook 在人已開口時仍說 user is away、land SKILL.md 沒有交棒段落）要不要一起做、哪些在新順序下變多餘。

## Options

- **A. profile 直通。** `lib/guard.js` 的硬停判斷先讀 profile：`merge` 這類在 profile 有明確答案（`land.integration: merge`）時，交棒中不 deny 也不 ask，直接放行；`push` 照 `land.push`；沒有 profile 設定的（delete、launch、rules）照舊排隊。排隊 main 用現有的鄰座等待（930c6db1 正在落地的 `wait.js --for` 與 land/down 通知等待者）或 land.js 自己拿一把 main 鎖。
- **B. profile 直通＋人開口也解除。** A 之外，再照第一份判決 B：人在交棒後的 land 開口就清 `handoverAt`，讓 profile 沒寫到的硬停回到平常的 ask。
- **C. 只把 profile 存進交棒預答。** 不改 guard 的判斷順序；交棒那一刻把 `land.integration`、`land.push` 轉成 `preanswer` 的允許清單（類似 `preanswer.deletes`），guard 只認預答。
- 其他組合可以，但最後給一個 `pick:`。

## Background

- 第一份判決全文：`F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-land-stall.md`（機制鏈、要改的檔、會失敗的測試、順帶觀察都在 `## Summary`）。
- 三層各說各的：
  - profile：`F:/ymlab/fankeel/.fankeel/profile.json` 的 `land.integration: merge`、`land.push: false`；`task.js profile show` 說明「收尾時怎麼整合」。
  - 交棒預答：`task.js preanswer` 說明「push, deletions, land's merge and launching programs still ask」；`lib/registry.js:847` `PREANSWER_STOPS = ['push','delete','merge','launch']`；`preanswer.deletes` 已是「交棒時預先核准」的先例（`docs/03-decisions/2026-11-16-away-stuck.md`）。
  - hook：`lib/guard.js:956`、`hooks/guard.js:229` 只看 `handoverAt` 就 deny；`lib/guard.js:872-877` `allowCovers` 可事先放行某類硬停，交棒當下凍結在 `preanswer.rules`（`hooks/guard.js:186`）。
- eba56fe9 已經用 `task.js land` → `down` → `land.js merge` 繞過並併進 main（26030eba9，0.231.0）；930c6db1 已把 main 併進 `fk/930c6db1`，`land.js merge` 會再被擋。
- 930c6db1 的任務就是「鄰座等待：任何 gate 暫停等鄰座都跑 wait.js --for；land/down 主動通知等待者」——排隊 main 可能直接用它；確認它的 `scripts/wait.js`、`lib/registry.js` waiters 在 `fk/930c6db1` 上做到什麼程度。
- 使用者另外要開一條 TODO：審查所有 profile 怎麼影響 fankeel 規則與 skill 注入。這一份判決只管 land 的 merge／push／delete，不必盤點全部 profile，但若發現同類「hook 不讀 profile」的地方，列在 Summary 給那條 TODO 用。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-16-handover-land-stall.md`
- `F:/ymlab/fankeel-dist/lib/guard.js`（530–600、855–1000 行）
- `F:/ymlab/fankeel-dist/hooks/guard.js`（170–240 行）
- `F:/ymlab/fankeel-dist/lib/registry.js`（825–960 行）
- `F:/ymlab/fankeel-dist/lib/profile*.js` 或 profile 讀取處（`grep -rn "land.integration" lib hooks scripts`）
- `F:/ymlab/fankeel-dist/scripts/land.js`（merge 子指令、有沒有鎖或等待）
- `fk/930c6db1` 上的 `scripts/wait.js`、`lib/registry.js` waiters（`git show fk/930c6db1:<path>`）
- `F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md`
- `F:/ymlab/fankeel/docs/03-decisions/2026-11-11-plan-handover.md`、`2026-11-16-away-stuck.md`

## What counts as an answer

- 一個 pick，說明它怎麼落實三條已定的事；每個改動指到 path:line。
- 「排隊 main」的具體做法：誰拿鎖／誰等、等多久、前一個失敗時後一個怎麼辦；能不能直接用 930c6db1 的 wait.js。
- 第一份判決的 C 各項：留、改、或在新順序下不必做。
- 每個改動一個今天會失敗的測試條件；外加一條必須保持綠的對照（例如 profile `land.integration: pr` 或 `keep` 時交棒中不會自己 merge；`land.push: false` 永不推）。
- 如果有地方三條已定的事彼此衝突或做不到，明講並用 `ask human:` 問。

## Answer shape

judge 的七個欄位，`ask human:` 最後；之後 `## 白話`（600 字內，給使用者看：改完以後交棒任務會怎麼收尾）；再來 `## Summary`。

## Answer

pick: A（profile 直通，只放行 land 的本機合併）＋用現有的 land 鎖排隊 main、由 wait.js 負責等；第一份判決的 C 四項都留但改寫；B（人開口就解除交棒）與選項 C（凍結進預答）這次不做。
why:
- 硬停判斷處 guard 只讀 profile 的 preanswer.rules（hooks/guard.js:186），沒有任何 hook 讀 land.*；在現成的允許清單（lib/guard.js:932-933）接一份由 land.integration 推出的放行就夠，:229 的 deny/ask 不用動。
- 選項 C 讓 guard 仍只認預答，順序還是預答在 profile 前面，交棒後改 profile 也不生效；A 現讀才符合定下的順序，自我授權的洞用現有的 rules 硬停補（lib/guard.js:560、:593 今天只護 preanswer.rules）。
- 排隊 main 的鎖已經有（scripts/land.js:124-128 拿 .fankeel/land.lock，被佔就拒絕不等）；缺的是「等」那一步（wait.js --for）和放鎖時機（scripts/version.js:229 在 main 的合併後測試之前就放）。
- B 會推翻 plan-handover.md:22，三件已定的事沒要求它；做不做是偏好，放 ask human。
- 抽查有一處不符：reader 給的 wait.js 行號與「HEAD 動了要帶對方 trailer 才醒」是 source 分支的版本；fankeel-dist 的 scripts/wait.js:159-163 沒有 trailer 篩選，dist 還沒更新到 0.232.0。其餘抽查相符。
would flip if:
- guard 用的 profileFor 在 worktree 任務讀不到主 checkout 的 profile（docs.projectRootsFor 沒人開過）→ 改成交棒當下把 land.integration 凍結進預答（選項 C 的做法）。
- lib/guard.js:601 之後的 rulesEdit 其實已把 `profile set land.*` 算成硬停 → 改動 2 不必做；land.lock 的 acquire（lib/suitelock.js，沒開）不是原子操作 → 排隊要另寫鎖。
unread: lib/registry.js 825–960 與 docs/03-decisions/2026-11-16-away-stuck.md 只由 reader 讀，我沒抽查；fk/930c6db1 的版本我沒用 git show 開，抽查的是 fankeel-dist 的 scripts/wait.js；其餘具名路徑都開過片段。
delegated:
- docs/90-agent/judgements/2026-11-16-handover-land-stall.md — sonnet
- lib/guard.js（530–600、855–1000）、hooks/guard.js（170–240）、handoverAt 全部出現處 — opus
- lib/registry.js（825–960）、lib/profile.js、.fankeel/profile.json、scripts/task.js 的 preanswer 用法 — sonnet
- scripts/land.js、lib/landlog.js、skills/fankeel-land/SKILL.md — sonnet
- fk/930c6db1 的 scripts/wait.js、lib/registry.js waiters、scripts/task.js 通知處 — sonnet
- docs/03-decisions/2026-11-11-plan-handover.md、2026-11-16-away-stuck.md — sonnet
- scripts/task.js（stuck）、hooks/wrap-up.js、hooks/gate.js、lib/stop.js、hooks/inject.js、tests/guard-*.test.js、tests/land.test.js、package.json — sonnet
- lib/profile.js 的鍵表與 hooks/*.js 的 profile 讀取處 — sonnet
- ask human 區塊冷讀 — sonnet
checklist:
- 第一份判決 B、C 各項與順帶觀察 — answered
- lib/guard.js 硬停分類、交棒分支、讀不讀 profile — answered
- hooks/guard.js deny 文字、rules 凍結處 — answered
- lib/registry.js PREANSWER_STOPS、預答形狀、handoverAt 誰設誰清、鎖 — answered（reader 讀，我沒抽查）
- profile 讀取處與 profile.json — answered；worktree 內怎麼解析 not answered
- scripts/land.js merge、鎖與等待 — answered
- fk/930c6db1 的 wait.js 與 waiters — answered（已併進 source main；dist 還是舊版）
- land SKILL.md 有沒有交棒段落 — answered（沒有）
- 兩份 decision 為何把 merge 列硬停 — answered（沒有給 merge 個別理由）
- stuck／wrap-up／現有測試 — answered（沒有人跑測試）
- 其他「hook 不讀 profile」之處 — answered（列在 Summary，未窮盡）
- cold read: 重寫一次
ask human:
  - q: 你把任務交給它自己跑完（在計畫確認那一步選「交棒」然後離開）之後，任務把成果併進主線、測試也過了，這時那個任務專用的工作資料夾和分支要不要讓它自己清掉？工作資料夾是 fankeel 替每個任務另開的一份程式碼副本，併完就用不到了。
    option: 併完、測過就讓它自己清掉 → 這個專案的 fankeel 設定寫「收尾時併回本機主線」時，合併後清掉這個任務自己的工作資料夾與分支也一起放行；其他刪檔照舊排隊
      pro: 交棒的任務收尾後什麼都不留，收工清單（任務結束時交給你的那張清單，列出它沒做、等你回來決定的事）不會每個任務都多一行清理指令。
      con: 你回來時那份副本已經不見，想看任務當時的樣子只能從主線的紀錄看；「刪除一律等你回來」從此有一個例外。
    option: 照舊排隊，留到我回來再清 (assumed)
      pro: 你回來時那份副本還在，想回頭看隨時看得到，「刪除一律等你回來」沒有例外。
      con: 每個交棒的任務收尾後都會留下一個資料夾和一條分支，收工清單上多一行要你自己打的指令。
    reason: 你說過「刪檔照舊排隊」，而 fankeel 把這個清理動作也算成刪除；它算不算你說的「刪檔」是你的意思，沒有檔案能回答。
  - q: 交棒的任務做到最後一站（合併、測試、清理）時，還是會有幾件事排著沒做，例如上一題的清理、你事先沒核准的刪檔。你回來在那個對話打了字之後，這些排著的事要怎麼放行？
    option: 我在最後一站一打字，交棒就結束，排著的事逐條跳出平常的「允許／拒絕」確認框 → 除了照設定自己合併之外，再加上：你在最後一站打字就結束交棒，設定沒寫到的事回到平常的確認框由你按
      pro: 你回來說一句「清掉」，它就能接著做，你只要在確認框按允許。
      con: 你打完字又走開的話，它會停在確認框等你，可能一等好幾個小時。
    option: 維持現在這樣，交棒到任務結束才解除，排著的事由我照收工清單自己打指令 (assumed)
      pro: 交棒之後不會有確認框跳出來等你；它把不必問你的事都做完，再把剩下的列成清單交給你。
      con: 你回來親口說「清掉」它還是做不了，只會把要打的那一行指令印給你，由你自己貼到終端機執行。
    reason: 你回來開口之後，排著的事該由它接手還是由你自己動手，是你想怎麼用的偏好，沒有檔案能回答。

## 白話

改完以後，交棒的任務做到最後一站，會照專案設定自己把成果併回本機主線、自己測完，不再停下來等你；不推送，刪檔照舊留在清單上等你回來。
就像出門前在冰箱貼了字條「做完收進櫃子、不要寄出去」：現在幫手每做完一件還是站在門口等你點頭，改完後它照字條做。
兩個任務同時收尾時，像共用一把鑰匙的工作間：先到的拿鑰匙，併完、測完才交出來；後到的在門外等，最久一小時，拿到後先把前一個的成果接進來重測，綠了才併。前一個若把主線弄壞，後一個重測就會紅，它會停下來記一筆，不會硬併。
卡住時印給你的那行指令、被擋時的說明、收尾步驟的說明也一起修。
還要你決定兩件事：併完後那個任務的工作資料夾要不要自己清掉；你回來開口後，排著的事由它接手還是你自己打指令。

## Summary

行號取自 `F:/ymlab/fankeel-dist`（@8cd756d9b），除非另外標明。`lib/guard.js` 與 `hooks/guard.js` 和 `F:/ymlab/fankeel` 的 source 逐位元相同（reader 比過 hash）。`scripts/wait.js`、`scripts/task.js`、`lib/registry.js` 在 source main（@f9022b9d8，0.232.0）上行號不同，動手前以 source 為準。除了一個 reader 用 `node -e` 實跑過 `preanswerHit`，沒有人跑過任何測試。

### 1. 三層現在怎麼各說各的

- **profile 說「併」**：`F:/ymlab/fankeel/.fankeel/profile.json:2-3` 是 `land.integration: merge`、`land.push: false`。`lib/profile.js:805-813` 的 `landClause` 把它注入 land 站：「profile: land merge, no push — do that, say so, skip the menu」。
- **預答說「還是要問」**：`lib/registry.js:847` 的 `PREANSWER_STOPS` 固定含 `merge`；`scripts/task.js:2132-2134` 與 `lib/stages.js:676` 寫「land's merge … still ask」。
- **hook 自己決定**：`lib/guard.js:547` 的 merge 樣式同時命中 `git merge`、`land.js … merge`、`gh pr merge`。`hooks/guard.js:229-230` 只看離開或交棒就 deny。
- **guard 讀 profile 只讀一個鍵**：`hooks/guard.js:186` 只取 `preanswer.rules`，而且凍結的那份存在時根本不讀 profile。reader 回報沒有任何 hook 讀 `land.*`。
- **兩份 decision 沒給 merge 個別理由**：`docs/03-decisions/2026-11-11-plan-handover.md:25` 寫「五類一律 deny」，:33 的理由是「問人沒擋下任何事，只換來等待」。:29「profile 常備答案仍不做」講的是跨任務代答關卡，兩份都沒提 `land.integration`（reader 回報）。

### 2. 落實第 1 件：profile 寫 merge 時，land 的本機合併直接做

**改動 1：guard 的 merge 允許清單接上 profile。**

- `lib/guard.js:932`：merge 這一類除了使用者規則 `own.allow.merge`，再接一份新函式 `landAllows(data, values)`。只有 `values['land.integration'] === 'merge'` 且 `data.stage === 'land'` 時回傳兩條，其餘回空陣列。
  - 第一條放行 `node …/scripts/land.js merge …`。它自己拿 land 鎖、檢查 main checkout、衝突會 abort（`scripts/land.js:121-153`）。
  - 第二條放行 `git [-C dir] merge … main|master`，也就是把主線併進目前分支。`skills/fankeel-land/SKILL.md:436` 要求先做這步；在 main checkout 上跑是空動作，動不到主線。930c6db1 當時被擋的就是這條（第一份判決 :166、:172）。
  - 不放行 `git merge fk/…` 直接併進主線（會繞過鎖）與 `gh pr merge`。
- `lib/guard.js:914`、`:937`：`preanswerHit`、`preanswerStop` 多收一個 profile values 參數。
- `hooks/guard.js:186-190`：同一個 try 裡把 `profileLib.profileFor(root, mine).values` 留下來，傳進 :189、:190。profile 讀不到時 values 是 null，內建硬停照舊，這和 :185 註解的約定一致。
- `hooks/guard.js:229-230` 不用改。merge 被允許後 `stop` 是 null，既不 deny 也不 ask。副作用是人在場的預答任務也不再為同一個合併多問一次，這和 `landClause` 的話一致。
- 現成的防線仍在：
  - `allowCovers`（`lib/guard.js:872-877`）要求每一段命中的指令都被允許，所以 `land.js merge && git merge other` 仍擋。
  - `stops.find` 先判 push、delete（`:921-923`），所以 `land.js merge && git push` 仍判 push。
  - 使用者在 `preanswer.rules` 寫的 `stop merge` 在 allow 之前判（`:927`），仍然贏。

**改動 2：護住 `land.integration`，不讓交棒中的 session 改設定來放行自己。**

- `lib/guard.js:560` 的 `PROFILE_KEY` 只認 `preanswer.rules`，`:593` 要它與 `PROFILE_SET` 同時成立才算 `rules` 硬停。所以 `task.js profile set land.integration merge` 今天不算硬停（由這兩行推得，沒跑）。
- 把 `land.integration` 與 `land.push` 加進 `PROFILE_KEY`，`:551` 的 `says` 一併改寫。
- 直接寫 profile.json 的路已經擋了：shell 走 `lib/guard.js:556-572`，Edit/Write 走 `hooks/guard.js:283-295`。
- 我選現讀而不是凍結，理由是使用者在交棒後改 profile 要立刻生效。`preanswer.rules` 目前是凍結的（`hooks/guard.js:186`），兩者不一致，留給 profile 盤點那條 TODO 決定。

**push 不改程式。** 交棒中的 `git push` 今天就是 deny。`land.push: true` 要不要在交棒中自己推，三件已定的事沒說，這次不動，列進第 7 節。

**說明文字要跟著改**，否則三層還是各說各的：

- `scripts/task.js:2132-2134` 與 `lib/stages.js:676`：補「land 的合併照 profile 的 `land.integration`；沒寫或不是 merge 才排隊」。
- `docs/03-decisions/2026-11-11-plan-handover.md:25`：補例外，並寫一頁新的 decision 記下「人 > profile > 預答 > hook」。

### 3. 落實第 3 件：排隊 main

**現況**

- 鎖已經有。`.fankeel/land.lock`（`lib/landlog.js:64`），`land.js merge` 的兩種形式都先拿（`scripts/land.js:125`、`:182`）。別的活著的 session 佔著就拒絕，文字結尾是「— not waiting」（`:128`、`:185`）。
- 「佔著」的定義是持鎖 session 的紀錄還 active，且鎖不超過 60 分鐘（`lib/landlog.js:78-85`、`lib/suitelock.js:18`）。
- 放鎖只有一處：`scripts/version.js:229`，也就是升版那一步。land skill 的順序是合併、升版、`task.js land`、main 上 `npm test`、`land.js clean`（`SKILL.md:436`、`:441`）。所以今天鎖只蓋到「併完」，沒蓋到「測完」；不升版的專案則要等 60 分鐘或 `down`。
- 930c6db1 的鄰座等待不能單獨拿來排隊。reader 回報它已併進 source main（28e66b1a7，0.232.0），`wait.js --for <session>` 在對方 down、行程不在、或 main 的 HEAD 動了時回 0，540 秒到回 3。它只寫自己紀錄上的 `waitingFor`，不拿鎖、不排序；兩個等同一人的會同時醒。

**要改**

- `scripts/version.js:229`：升版時不放鎖。
- `scripts/land.js`：新增一個放鎖的動詞，例如 `land.js release --session <id>`，在 main 的合併後測試綠了之後跑。名字與參數不能含 merge 或 clean，否則會被 `lib/guard.js:546-547` 當成硬停。`clean`（`:263`）成功時也放一次當保險。
- `scripts/land.js:128`、`:185`：把「— not waiting」換成照打就能等的一行，`node <plugin>/scripts/wait.js --for <持有者 id8> --session <id>`，並說明之後重跑同一條 merge。
- `skills/fankeel-land/SKILL.md:436` 一帶：寫明上面的順序。
- 建議但可在 design 決定：`scripts/land.js:123` 之後加一條，main 不是任務分支的祖先就拒絕。`SKILL.md:436` 自己寫著「no script checks it」；有了這條，後到的一定是在前一個的成果上重測過才併。

**誰拿、誰等、等多久、前一個失敗怎麼辦**

- **誰拿**：先跑到 `land.js merge` 的 session。
- **誰等**：被拒的那個跑 `wait.js --for`，回 0 或 3 都重跑 `land.js merge`，還被鎖就再等。wait.js 會在持有者升版的 commit 提早醒一次，重跑只會再被拒一次，無害。
- **等多久**：鎖從拿到起算最長 60 分鐘，沒有續期。所以最多 7 輪 540 秒，之後鎖自動失效。
- **三個以上**：同時醒、同時重跑，鎖只給一個，其餘改等新的持有者。不保證先到先併。
- **前一個合併衝突**：land.js 已 abort，main 沒動（`scripts/land.js:152`）。持有者處理不了就放鎖並記 stuck。
- **前一個在 main 上測紅**：持有者不放鎖，能修就修，修不了記 stuck；鎖在 60 分鐘後或 `down` 後失效。後到的拿到鎖後先把 main 併進自己的分支、在 worktree 跑整套，紅會在這裡出現，它就不併並記 stuck。
- **持有者行程死了**：wait.js 回 0，或回 4「presumed gone … ask the user」（`scripts/wait.js:153-157`）。交棒中不能問人，回 4 就記 stuck。

### 4. 第一份判決 C 的四項

| 項 | 處置 | 新順序下的做法 |
|---|---|---|
| `task.js stuck --run "…git merge…"` 被自己擋 | 留 | `lib/guard.js:380` 的 `NOTE_VERBS.task` 加 `stuck`，讓 `:928` 把引號裡的字遮掉。merge 以後少走到，但 push、launch 排隊時 `:946` 教的那條指令照樣會被擋。 |
| deny 文字沒說什麼能解除（`lib/guard.js:956-959`） | 留，改寫 | 說出是哪一層擋的：profile 的 `land.integration` 是什麼值；直接 `git merge` 進主線請改用 `land.js merge`；profile 沒有答案的要到 `task.js down` 才解除，請使用者說一句話不會解除；`land.push` 是 false 時不要排也不要重試。`stopReason` 要多收 values。 |
| wrap-up 在人開口後仍說「The user is away」（`hooks/wrap-up.js:33-37`、`:55`，`hooks/gate.js:296` 同） | 留，只改字 | `spokeAt` 晚於 `handoverAt` 時改說「交棒中，題目照 Recommended 走」。和 profile 順序無關，可排最後。 |
| land SKILL.md 沒有交棒段落 | 留，內容換掉 | 原本要寫「merge 被排隊就立刻 stuck」，現在只剩 `land.integration` 是 pr 或沒寫時才用得到。新段落寫第 2、3 節的順序、被鎖時怎麼等、清理與刪檔會排隊不重試、不推、不承諾「說一句就繼續」。 |

沒有一項完全變多餘。第一份判決 B 的兩條（`lib/registry.js:829-834` 清 `handoverAt`、`hooks/inject.js:314` 列清單並問一次）這次不做，見 ask human 第二題。

### 5. 今天會失敗的測試

夾具照 `tests/guard-split.test.js:277-291` 的寫法：在暫存目錄寫 session 紀錄與 `.fankeel/profile.json`，把 payload 餵給 `hooks/guard.js`。

1. 紀錄 `stage: 'land'` 加 `handoverAt` 加預答，profile 是 `land.integration: merge`、`land.push: false`。`node <plugin>/scripts/land.js merge --session <id>` 與 `git merge main --no-edit` 期望 hook 不輸出 deny。今天兩條都 deny。
2. 預答中 `preanswerHit(PRE, 'node scripts/task.js profile set land.integration merge')` 期望是 `'rules'`。今天是 null（推論）。
3. `preanswerHit({handoverAt, preanswer}, 'node scripts/task.js stuck "land: merge main" --run "cd wt && git merge main" --session x')` 期望 null。今天是 `'merge'`（reader 實跑）。
4. `stopReason({handoverAt, preanswer}, 'delete')` 期望含解除條件。今天沒有。
5. A 跑完 `land.js merge` 再跑 `version.js` 之後，B 的 `land.js merge` 期望仍被拒。今天 B 會通過，因為 `scripts/version.js:229` 已放鎖。A 跑 `land.js release` 後 B 才通過。
6. B 被拒的文字期望含 `wait.js --for <A 的 id8>`。今天結尾是「— not waiting」。
7. `skills/fankeel-land/SKILL.md` 期望找得到交棒段落與 `wait.js --for`。今天 grep 交棒、handover、away、stuck、收工清單、preanswer 全無。
8. 紀錄有 `handoverAt` 與較晚的 `spokeAt` 時，wrap-up 的拒絕文字期望不含「The user is away」。今天含。

### 6. 必須保持綠的對照

- profile 是 `pr`、`keep` 或沒寫，其餘同測試 1：`land.js merge` 與 `git merge main` 仍 deny。
- profile 是 merge 但 `stage: 'build'`：`land.js merge` 仍 deny。
- profile 是 merge、stage land：`git merge fk/abc12345`、`gh pr merge 12`、`land.js merge --session x && git merge other` 仍 deny。
- `land.push` 是 false 或 true：`git push origin main` 仍 deny（`tests/guard-split.test.js:277` 一族不動）。
- `land.js clean` 在交棒中仍 deny；`tests/guard-preanswer.test.js:160` 的刪檔清單行為不動。
- `preanswer.rules` 的 `stop merge` 仍贏過 profile 的放行。
- `tests/land.test.js:185` 的「另一個活著的 session 持鎖時拒絕」仍拒絕。它的斷言若釘了「not waiting」要重釘，我沒開那條斷言。
- 沒有預答的任務，guard 不讀 profile（`hooks/guard.js:186` 的條件），行為不變。

### 7. 三件已定的事彼此卡到的地方

- **「刪檔照舊排隊」對上「自己收完 land」。** `land.js clean` 屬 delete（`lib/guard.js:546`）。交棒任務會併完、測完，但 worktree 與分支留著排隊。`SKILL.md:444` 本來就允許兩者留著，所以 land 算收完，只是不是什麼都不留。這是 ask human 第一題。
- **「刪檔照舊排隊」對上「測完才放鎖」。** 最自然的放鎖點是 clean，但 clean 會被排隊，所以需要獨立的放鎖動詞。不衝突，只是多一個動詞。
- **「使用者當下說的話」排第一，但 A 沒給它機制。** `handoverAt` 只有開新任務或 `down` 才清（`scripts/task.js:1195`、`:1512`，`plan-handover.md:22`）。人回來說「清掉」仍被擋。這是 ask human 第二題。
- **順帶**：交棒中的 session 可以自己 `down` 來解除所有硬停（第一份判決 :180）。新順序下合併不需要這招了，但對刪檔這個洞還在，三件事沒涵蓋。

### 8. 給「盤點 profile」那條 TODO 的清單

reader 回報，除標明外我沒開。

- **push**：`lib/guard.js:545` 不看 `land.push`。true 不會放行，false 也只是剛好被擋，還會被排進收工清單。
- **刪除與 worktree 清理**：沒有對應的 profile 鍵，`land.js clean` 一律算 delete。
- **`guard: ask|deny|off`**：離開或交棒時 `awayVerdict`（`lib/guard.js:976` 起）把 ask 改成排隊的 deny，蓋過這個設定。
- **`dispatch.floor`、`judge.model`、`design.mockup`**：沒有 hook 讀。
- **`model.lang`**：guard 的排隊與硬停字串、`STUCK_EXIT`（`lib/guard.js:946`）、`lib/stages.js:675`、`:680` 都是固定英文。
- **說明文字與 profile 相反**：`landClause`（`lib/profile.js:805-813`，我開過）叫 session 照 profile 併，`lib/stages.js:676` 與 `scripts/task.js:2132-2134` 同時說「land's merge still ask」。
- **凍結或現讀不一致**：`preanswer.rules` 在交棒當下凍結，這份判決的 `land.integration` 是現讀。
- **有在讀 profile 的 hook**：guard（`sensitive.mode`、`preanswer.rules`、`stage.agents`）、dispatch-gate（`dispatch.inflight`）、gate（`stage.agents`、`gate.station`、`gate.away`）、stop（`phone.hold`）。

### 9. 抽查與沒查的

每個 reader 我各開了至少一段：

- 第一份判決 :160-190：C 四項、順帶觀察、:190 的提醒都如 reader 所述。
- `hooks/guard.js:180-239`、`lib/guard.js:536-567`、`:866-975`：分類樣式、`allowCovers`、`preanswerHit`、deny 文字都相符。
- `lib/profile.js:802-814`：`landClause` 相符。
- `scripts/land.js:108-160`、`lib/landlog.js:56-106`、`scripts/version.js:212-235`：鎖與放鎖處相符。grep 確認 `dropLock` 只在 `version.js:229` 被呼叫。
- `scripts/wait.js:150-198`：退出條件相符，但行號與 trailer 篩選不符，見 why 第五行。
- `plan-handover.md:18-37`：:22、:25、:29、:33 逐字相符。
- `lib/guard.js:372-391`、`tests/guard-split.test.js:270-291`、`hooks/wrap-up.js:28-57`：相符。
- 冷讀：兩題都複述正確，但指出「設定檔」「收工清單」「收尾階段」「三件事」沒有解釋，已重寫一次。

沒查的：

- `docs.projectRootsFor` 怎麼在 worktree 裡解析 profile。
- `lib/guard.js:601-855`。
- `lib/suitelock.js` 的 `acquire` 是否原子。
- `land.js clean` 的內容（`:263` 起），包括它會不會強制移除。
- `wait.js` 會不會撞到 `hooks/guard.js:192` 的 `AWAIT_CMD`；它不命中 launch 樣式是由 `lib/guard.js:548` 推論的。
- `task.js land` 的 suite 檢查會不會抓到「併進 main 之後沒重測」。
- 930c6db1 已併進 main 是 reader 用 git 查的，我沒自己跑。

已寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261116T045731/context.md` 五條：land 鎖已存在、version.js 放鎖太早、guard 只讀 `preanswer.rules`、`stuck` 不在 `NOTE_VERBS`、930c6db1 已併且 wait.js 不排序。

## 人類的回答

answered: 2026-11-16T05:56:08.856Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你把任務交給它自己跑完（在計畫確認那一步選「交棒」然後離開）之後，任務把成果併進主線、測試也過了，這時那個任務專用的工作資料夾和分支要不要讓它自己清掉？工作資料夾是 fankeel 替每個任務另開的一份程式碼副本，併完就用不到了。 | 照舊排隊，留到我回來再清 | 合併完成 測試過 清除掉 之後還可以回去查 之類的功能嗎? | 分支外 |
| 交棒的任務做到最後一站（合併、測試、清理）時，還是會有幾件事排著沒做，例如上一題的清理、你事先沒核准的刪檔。你回來在那個對話打了字之後，這些排著的事要怎麼放行？ | 維持現在這樣，交棒到任務結束才解除，排著的事由我照收工清單自己打指令 | 維持現在這樣，交棒到任務結束才解除，排著的事由我照收工清單自己打指令 | 照 pick: |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-16T06:01:21.505Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

