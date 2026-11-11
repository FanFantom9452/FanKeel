---
status: decision
last_verified: 2026-11-11
---

# 先問完、剩下自己跑：單一 task 的預答 gate（11-03）

一句話：plan 站結束（沒有 plan 的路線是 design 站結束）時一次問完後面幾站的 gate 要不要代答，答案只存在這個 task 的紀錄上；之後那幾站照寫報告，由 `hooks/gate.js` 帶上報告裡標 `(Recommended)` 的那一項放行並標 `preanswered`，push、刪除、land 的 merge、啟動外部程式四類動作照樣停下等人。

人離開時硬停不再「停下等人」：已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 修訂為拒絕並排隊。

預答題的時機與範圍：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂。預答不再是 plan 關卡之後另問的一題，而是 plan 關卡的選項本身；交棒後只有一題、恰好一個 `(Recommended)` 的站內題也代答；硬停在交棒後不分在場一律排隊。

依 [2026-10-19 不讓常備答案代答 gate](2026-10-19-no-unattended-gate.md) 第 31 行「有具體案例再開新條目重議」重議，案例與經過在 [gate-22](../90-agent/todo/gate-22.md)。

## 決定

- `node scripts/task.js preanswer <stage>[=暫停]... --session <id>` 把 `preanswer = { answers, stops, at }` 寫進這個 session 的紀錄；`answers[<stage>]` 是 `Recommended`（只給站名時）或暫停選項的 label，其他 label 一律拒絕；`task` 與 `down` 清掉，profile 沒有對應的鍵。
- 在 plan gate 核准之後、進下一站之前另問一題 `預答`（`lib/stages.js` 的 `preanswerRule`，進站時由 `task.js` 印一次），不併進 gate 本身。另問一題：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂為併進 plan 關卡的選項；`task.js preanswer` 仍在，只是不再為它另問。
- 已預答的 gate：只有一題、是這站的 gate 時，`hooks/gate.js` 讀這站報告最後一個 `json gate` 區塊。問出去的選項 label 要跟它一致，且恰好一個 label 以 `(Recommended)` 結尾，就走 station 已有的 allow + `updatedInput.answers` 路徑帶那一項過，紀錄寫 `preanswered[<stage>] = { label, at }`。預答是暫停時帶暫停選項。沒有標 `(Recommended)`、標了不只一個、問的跟報告不一致、或題數不只一題，都照常問，不會退回 option one。11-04 以前寫下的紀錄（`verify=Land`）一律當 `Recommended` 讀。
- 預答期間 `lib/guard.js` 的 `preanswerStop` 對五類回 `ask`，前四類是 shell 指令。這四類是：push（`git push`）、刪除（`rm`、`del`、`Remove-Item`、`git branch -d/-D`、`git reset --hard`、`land.js clean`）、land 的 merge（`git merge`、`land.js merge`、`gh pr merge`）、啟動外部程式（`Start-Process`、`start`、`-ComObject`、Office 與其他 GUI 程式）。`registry.PREANSWER_STOPS` 只列這四類。第五類 `rules` 是改 `preanswer.rules` 的指令與檔案（`HARD_STOPS.rules`、`preanswerFileStop`），`lib/guard.js` 自行補上。回 `ask`：已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 與 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂，`leavingAt` 或 `handoverAt` 有值時改為 `deny` 並排隊。兩者都沒有值時仍回 `ask`。
- 「spec 與 plan 沒列的手段」不做機械檢查，由進站規則承擔：要用就在站中另問 AskUserQuestion 等人，那種問題不會被預答。站內題不預答：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂，交棒後只有一題、不是多選、恰好一個選項以 `(Recommended)` 結尾的站內題由 `hooks/gate.js` 代答；沒列的手段仍不做機械檢查。

## 為什麼

10-19 拒絕的是 profile 上的常備答案：它跨 task、沒人看過就代答，而且 gate 的去重、逐字複製檢查與 resume 都假設 gate 一定被問。這次不同的地方有三個。答案是使用者在同一個 task 的 plan gate 上、看過 plan 之後親口給的，不跨 task。gate 照樣被問，只是 hook 帶著答案：去重、逐字複製與 resume 走的都是 station 已在用的同一條路，不需要「沒問」的分支。報告照寫，使用者回來時每一站的報告與答案都在。

10-21 夜的案例說明不設形狀也會發生：使用者說「GATE 自己判斷」，controller 用 note 代答了三站，還以 COM 開了 Word 119 次。只允許 option one 通過，是因為 option one 是這站自己根據證據推薦的路（11-04 起改看 `(Recommended)` 標記，見下節）；預答落在別的選項，表示報告和預先的答案不一致，正是要人看的時候。暫停選項例外，因為停下永遠安全。

第四類不做機械檢查，是因為允許清單會在這個 task 沒見過的每一條指令都停下，無人值守的跑法一晚會停很多次；事故真正用到的手段（COM、Office）已經由第三類攔下。

host 是否真的接受「allow + answers、不顯示問題」沒有驗過。若 host 仍把問題顯示出來，使用者回來答就好，不會誤過；紀錄上的 `preanswered` 只代表 hook 帶了答案。

## 11-04 改為走 (Recommended)

原本的代答對上的是 option one：預答存的是寫死的下一站（`verify=Land`），hook 只在 option one 名字含它時放行。使用者在 station token 組成圖那個 task 選了「全部預答：每站走 option one、land 收工」之後指出，option one 不一定是這站建議的那一項；而 gate 本來就統一把建議標在 label 結尾的 `(Recommended)`（gate 規則的 option one 標記），用這個標記代答，等於直接採用這站自己根據證據寫下的建議，不必先猜每站會推薦什麼。

所以預答改成只記「哪幾站代答」，答案在那一站報告寫好時才決定，取自報告的 `json gate` 區塊而不是問出去的那份，免得問的時候多加一個標記就過關。沒有標記或標了兩個，代表建議不清楚，交給人。硬停（push、刪除、land 的 merge、啟動外部程式）不變。預答題的選項改為 `全部預答：每站走標 Recommended 的那一項`。

## 放棄了什麼

- profile 常備答案：維持 10-19 的拒絕，跨 task 的代答仍不做。
- 把預答題併進 plan gate：stage agent 寫的 gate 要改格式，控制站的逐字複製也要跟著改；另問一題兩邊都不用動。這一項：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂，預答併進 plan 關卡的選項。
- 第四類用允許清單機械攔下：一晚停太多次，等於沒有無人值守。
- 只檢查刪除被 git 追蹤的檔：要從指令裡解析路徑再問 git，hook 的成本與誤判都高；一律問，代價是多按一次鍵。
- station 另列預答清單：報告本來就在 gate 頁上。
- （11-04）沒有 `(Recommended)` 時退回 option one：那正是這次要拿掉的猜測，停下來問的代價只是使用者回來時多答一題。
