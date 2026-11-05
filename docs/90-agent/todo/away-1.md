---
label: away
title: 硬停核准後 stopped 仍顯示
description: 預答模式的硬停 ask 發出時 hooks/guard.js 寫 stopped，只有使用者下一句話才清；在權限視窗按核准後工作已繼續，band、Pane 與手機仍寫「停在…」直到使用者打字
state: ready
link: hooks/guard.js
---

來源：task-20261104T200130 的 verify（docs/90-agent/records/task-20261104T200130/verify.md）。設計本來就說 stopped 由下一句話清（docs/03-decisions/2026-11-05-away-entrance.md），但有一個缺口：人回來在權限視窗按核准，不算一句話，代理接著跑完，三個畫面卻還顯示「停在 push：git push」，要等人真的打字才消失。第二次硬停會覆蓋第一次，所以只會錯一條，不會累積。

可能的做法：PostToolUse 看到被硬停的那條指令已經執行完就清掉 stopped；或 stopped 加一個 answeredAt，畫面只畫還沒被回答的那一條；或改成只在 session idle 時才畫。三者各動 hooks/guard.js、lib/registry.js 與三個畫面之一，先決定哪一種再做。

完成的樣子：核准硬停後，下一次 band 重畫時「停在」那一行消失，tests/guard-preanswer.test.js 有一條鎖住這個時序。
