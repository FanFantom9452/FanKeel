---
label: away
title: 硬停核准後 stopped 仍顯示
description: 預答模式的硬停 ask 發出時 guard hook 寫 stopped，只有使用者下一句話才清；在權限視窗按核准後工作已繼續，band、Pane 與手機仍寫「停在…」直到使用者打字
state: done
link: hooks/guard.js
done:
  at: 2026-11-07
  sha: e1c180d8a
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：task-20261104T200130 的 verify（docs/90-agent/records/task-20261104T200130/verify.md）。設計本來就說 stopped 由下一句話清（docs/03-decisions/2026-11-05-away-entrance.md），但有一個缺口：人回來在權限視窗按核准，不算一句話，代理接著跑完，三個畫面卻還顯示「停在 push：git push」，要等人真的打字才消失。第二次硬停會覆蓋第一次，所以只會錯一條，不會累積。

可能的做法：PostToolUse 看到被硬停的那條指令已經執行完就清掉 stopped；或 stopped 加一個 answeredAt，畫面只畫還沒被回答的那一條；或改成只在 session idle 時才畫。三者各動 hooks/guard.js、lib/registry.js 與三個畫面之一，先決定哪一種再做。

完成的樣子：核准硬停後，下一次 band 重畫時「停在」那一行消失，tests/guard-preanswer.test.js 有一條鎖住這個時序。

## 驗收證據

2026-11-30 實跑輸出（away-1.txt，163 行，末 40 行）：

```text
  ...
# Subtest: the merge stays queued off land, without merge in the profile, and for any other merge
ok 21 - the merge stays queued off land, without merge in the profile, and for any other merge
  ---
  duration_ms: 0.6483
  type: 'test'
  ...
# Subtest: after the handover at land, this session's own land.js clean runs and no other deletion does
ok 22 - after the handover at land, this session's own land.js clean runs and no other deletion does
  ---
  duration_ms: 0.6317
  type: 'test'
  ...
# Subtest: through the hook, the profile lets land's merge and the own clean through after the handover
ok 23 - through the hook, the profile lets land's merge and the own clean through after the handover
  ---
  duration_ms: 712.321
  type: 'test'
  ...
# Subtest: through the hook, with land.integration pr, keep or unset the merge and the clean stay queued
ok 24 - through the hook, with land.integration pr, keep or unset the merge and the clean stay queued
  ---
  duration_ms: 1522.1088
  type: 'test'
  ...
# Subtest: a task with no pre-answer is left to the user's own rules whatever the profile says
ok 25 - a task with no pre-answer is left to the user's own rules whatever the profile says
  ---
  duration_ms: 318.2193
  type: 'test'
  ...
1..25
# tests 25
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4339.6779
```

## 完成紀錄

核准後第一次 PostToolUse 清掉 stopped. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit e1c180d8a
