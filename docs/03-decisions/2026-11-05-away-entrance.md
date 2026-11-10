---
status: decision
last_verified: 2026-11-07
---

# 人離開的流程：一個入口（11-05）

一句話：使用者說要走，就是一個動作：`task.js away`（或 gate 上離開題的第三個答案「要離開，後面的站自己過」）一次寫 `leavingAt` 與這站起每一站的預答；硬停的 ask 由 mod 標成只有人能答，被擋的指令記成 `stopped`；band、Pane 與手機卡片從同一筆紀錄畫出「離開中多久、代答了哪幾站、停在哪等什麼」。

硬停「等人」與 `stopped` 單一物件已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 修訂。

接在 [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md) 之後：那次定了預答的形狀，這次定人離開的入口。來由在 task-20261104T200130 的 survey 與 design 紀錄。

## 決定

- `node scripts/task.js away [<stage>[=暫停]...] --session <id>`：沒有站名就是現在這站到路線尾每一站都走 `(Recommended)`，`land=暫停` 之類沿用 `preanswer` 的語法。邏輯在 `lib/registry.js` 的 `leave` 與 `awayAnswers`，`task.js` 只做路線檢查。
- 第二次說要離開：`leave` 看到 `leavingAt` 已存在就保留原時間，只換預答，所以使用者沒回來、在 station 或手機上又按一次離開時，band 與手機的「離開中 N 分」從第一次起連續累計；使用者回來打一句話（`clearAway` 清掉 `leavingAt`）之後再說離開，才是新的一次、從頭算（11-07 裁定，`tests/away-leave.test.js` 鎖住）。
- 現在這站也預答：`hooks/gate.js` 的 `preanswerFor` 讀 `answers[stage]`，build 做到一半說要走，build 自己的 gate 也放行。11-03 寫的「只在 plan gate 問一次」仍是 plan gate 那題的規則；`away` 是另一個入口，不改那題。
- `lib/context.js` 的離開題多第三個選項；`hooks/resume.js` 答到它時呼叫同一個 `leave`。第二個選項「要離開，繼續做」不變：擱題、壓縮、回來再問。
- `hooks/mod.ts` 的 `tool.check` 註冊一次，matcher 是 Agent、Bash、PowerShell 三個工具的陣列，reason 以 `GATE_PREFIX` 或 `STOP_PREFIX`（`lib/guard.js`）開頭的 ask 標 `decider: 'person'`。
- `hooks/guard.js` 發出硬停 ask 後寫（掃描擋下時不寫） `stopped = { kind, command, at }`（`lib/registry.js` 的 `setStopped`，指令切 120 字）；`clearAway` 在使用者下一句話連 `leavingAt`、`awayAt` 一起清。
- 回來摘要讀 `leavingAt`、`preanswered`、`stopped` 三個欄位：band 第一列 head 之後一段、Pane 一塊 `away`、/m 卡片一個晶片與展開一列。兩邊各一份 renderer，因為 mod 與 lib 不能互相 require。
- 鎖屏通知不做，留在 TODO「通知做回來，不走第三方」。

## 為什麼

- 10-21 夜的事故說明沒有形狀也會發生：使用者說「GATE 自己判斷」，controller 用 note 代答三站。11-03 給了預答，但只在 plan gate 問一次，build 做到一半要走的人沒有入口；`gate.away` 的離開題又只在 context 超過 200k 才出現。一個子命令加離開題的第三個選項，讓「我要走了」在任何一站都有同一個落點。
- 硬停回的是 `permissionDecision: 'ask'`；型別檔只說 ask 交給該 mode 的 decider，auto mode 的 decider 是分類器。dispatch-gate 已用 `decider: 'person'` 擋過一次（gate-21），硬停是同一類問題，用同一招。mod 沒載入時 ask 退回現況，符合 [2026-10-07 mod 重開](2026-10-07-mod-reopen.md) 的「沒載入必須無害」。
- 回來的人第一眼要的不是報告，是三行：哪幾站代答過、停在哪、在等什麼。前兩個欄位已有，「在等什麼」沒有存放處，所以多一個 `stopped`。

## 放棄了什麼

- 把離開做成 gate 的固定選項：會動 gate 的去重與逐字比對規則；離開題已經是 gate 上的額外一題，加一個答案就夠。
- 把離開放在 `/fankeel` 的 init 選項：只在開 task 時出現，要走的人多半在 build。
- 用 profile 常備答案：維持 10-19 的拒絕，跨 task 的代答仍不做。
- 鎖屏通知：sw.js 只快取外殼、/m 頁是輪詢，要做就是新通道，升 architectural 才做。
- 第四類硬停（spec 沒列的手段）機械檢查：沿用 11-03 的理由。

## 還沒驗的

- `decider: 'person'` 對 Bash 的 ask 在真實 auto mode 是否擋住分類器：型別檔沒有這個欄位，只有單元測試。
- host 對帶 `answers` 的 allow 是否不再顯示問題：沿用 11-03 的未驗項。

## 2026-11-11: re-entered stages are answered too

away-8, ruled at the survey gate of task-20261110T211738: `awayAnswers` names every stage on the route, not only this one and the later ones, so a verify that sends the task back to build finds build's gate answered. The brake on a loop is the Back-to cap in `hooks/gate.js` (preanswer-1), not a missing answer. `tests/away-leave.test.js` locks it.
