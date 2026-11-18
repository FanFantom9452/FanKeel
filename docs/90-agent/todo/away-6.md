---
label: away
title: 外部事件叫醒｜五前提未成立
description: 現在：這是觀察中的方向，想讓 GitHub issue、飛書訊息這類外部事件叫醒 fankeel，沒人在旁邊也能自己開工。 缺什麼：五個前提都還沒成立：誰能下令的委託人模型、task 結束後還留著的狀態與佇列、對外訊息只送一次、host 能以伺服器模式常駐、無人在座時的硬性花費上限。 不補會怎樣：前提不到就先建，可能沒人授權就開工、重複送信、花費沒有上限；五個都成立後再另開判決決定建不建。
state: done
link: docs/01-guide/what-runs.md
group: 無人值守開工
timing: if: 五個前提都成立，或使用者要開始做外部事件觸發
stamp: 2026-11-09
done:
  at: 2026-11-18
  sha: 0d5140fde
  disposition: abandoned
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-09 使用者回覆判決 docs/90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md（DeepSeek 的 dsh-superagent 與 fankeel 比較），選擇把「fankeel 能被 GitHub issue、飛書訊息等外部事件叫醒並無人值守開工」列為一個方向。這是一個觀察中的方向，不是待辦：在判決 Summary 第 6 節的五個前提全部成立之前，不要開始建。五個前提是：一、委託人模型：誰可下令、admission 表、Mandate 重驗（fankeel 現在只有一個使用者），可參考 dsh 的 src/policy.ts。二、超出 session JSON 的持久狀態與 durable 佇列（registry 的記憶隨 task 結束）。三、exactly-once 對外送信（phone 目前只有單訊息信箱）。四、host 的 server 模式：Claude Code hooks 以互動會話為前提，stop.js 是撐回合不是 daemon。五、無人在座時的硬成本上限（現在只有揭露與有界 fan-out）。相關的既有條目有 away-5（真正 auto mode 的硬停）與 notify-3（手機通知）。完成條件：五個前提都成立後，另開一份新判決決定要不要建以及從哪一站開始；否則續放觀察。

## 完成紀錄

survey 時使用者沒有勾保留，所以關掉，沒有寫程式。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 0d5140fde
