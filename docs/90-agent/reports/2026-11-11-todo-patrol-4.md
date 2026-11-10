---
status: current
last_verified: 2026-11-11
---

# TODO 全表盤點（11-11 第四輪）：做了什麼、沒做什麼

一句話：這輪關掉五條 TODO，預答多了兩條規則（離開時整條路線都預答、退回 build 每站只預答一次），預答期間改 session 記錄會被擋，在 `.claude/worktrees` 裡開工不再多開一層 worktree，週報標題在 305px 獨佔一列；英文封存設定頁與 serve 測試偶發失敗修了但沒證實，條目維持開放。

一份計畫，8 個任務，全部在 main 上落地，發版 0.206.0。

## 做了什麼

- 「預答快照可被改 session 記錄」：預答期間用 Edit 或 Write 改 `.fankeel/sessions/<id>.json`，guard 照 `rules` 停下來問人，和改 `profile.json` 一樣。
- 「兩層 worktree 時 gate 找錯檔」：session 已經在 `.claude/worktrees` 裡時，`task.js start` 不再開 `fk/` worktree，印 `worktree: not opened — already in ...`。
- 「週報 305px 標題被蓋住」：480px 以下標題獨佔一列，305px 與 412px 的畫面審查回 `ship`。
- 「verify 離開後被退回 build」：`task.js away` 預答路線上每一站，退回後再進的站也有答案；決定寫進 `docs/03-decisions/2026-11-05-away-entrance.md`。
- 「預答不認 Back to Build 排首」：第一個選項是 `Back to <站>` 的 gate 也能預答，同一站只預答一次，第二次停下來問人。

## 沒做什麼

- 「英文封存頁橫向溢出」改了 help tip 的寬度，探針測試在 1280、900、390 三種寬度都通過，但真頁沒有拍成畫面、沒有 render 判定，條目維持開放。
- 「serve 測試整套負載下偶發失敗」：測試改成先等測試站回應再呼叫 `ensureServe`；改前改後在負載下各跑 24 次都沒有重現，所以只算緩解，條目維持 Watch。
- 「knip unused exports 未開」：6.45.0 重量仍是 508 個誤報，`clearBadge` 還是追不到，維持關著，只重蓋日期。
- 「實走一次 worktree land」「iPhone 掃配對 QR」「在真的 iPhone 上驗證配對 QR」「schema 視圖：ERD 切換與 diff」：都在等外部事件或有手機的人。

## 中途改了什麼

- 計畫審查發現 `tests/task-away.test.js` 也寫死舊的預答範圍，補進任務。
- 改英文封存頁時動到共用的 help tip 規則，快速設定的 tip 寬度跟著變，補了一條修正和探針測試。
- 收尾時兩個精確比對的測試紅（設定表與 station-92 的手機規則），修正後快速套件 7582 過 0 敗。

## 驗過什麼

- 快速套件 7582 過 0 敗，全分支審查沒有阻擋項。
- 帳本 8 of 8；週報標題的畫面審查回 `ship`。

## 沒驗過什麼

- 英文封存設定頁在 390 寬度的說明框位置沒有人看過畫面。
- serve 偶發失敗的真正原因沒抓到，tap 只留下斷言差異。
- 週報頁既有的 a11y 錯誤（`button.gfs` 的焦點框、`button.btn` 101x32 點擊目標、412px 的點擊間距）在任務起點就有，還沒開 TODO。
- 全分支審查的三條小意見沒動：`backGate` 沒檢查問題屬於本站、`awayAnswers` 的 `stage` 參數沒用到、`PROFILE_PATH` 略寬。
