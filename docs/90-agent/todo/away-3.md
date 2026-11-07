---
label: away
title: 第二次說離開覆寫計時
description: away 指令與離開題的第三個答案都無條件重寫 leavingAt 與 preanswer，第二次說要離開時離開計時歸零，決定頁與測試都沒說這是否有意
state: done
link: lib/registry.js
done:
  at: 2026-11-07
  sha: fc2414d81
  disposition: done
---

來源：task-20261104T200130 的 verify adversary（docs/90-agent/records/task-20261104T200130/verify.md）。lib/registry.js 的 leave() 每次都寫新的 leavingAt 與 preanswer，scripts/task.js away 與 hooks/resume.js 的第三個離開答案都直接呼叫它。使用者離開、回來打一句話（clearAway 清掉），再說一次要離開，是新的一次離開，歸零合理；但使用者沒回來、只是在 station 或手機上又按了一次離開，計時從頭算，band 的「離開中 N 分」就少報。

要決定的：leave() 看到 leavingAt 已存在時是保留原時間只更新預答，還是照現在重寫；哪一種，決定頁 docs/03-decisions/2026-11-05-away-entrance.md 要補一句，tests/away-leave.test.js 要鎖住。

完成的樣子：決定頁有一句說第二次離開怎麼算，測試對應那一句，band 與手機的分鐘數跟著那一句走。
