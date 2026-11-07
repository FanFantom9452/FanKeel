---
label: eval
title: eval 重跑三次當回歸閘門
description: eval 腳本以 --runs 3 跑能無頭執行的 11 案、釘基準 json、比對各案通過率差；允許每案最多掉一次
state: done
link: scripts/eval.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: eaa95e372
  disposition: done
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。scripts/eval.js 已用 claude -p 跑每個案例，走登入方案不另計費，但單次執行有雜訊，skill 改動沒有可信的「一樣好或更好」判準。已查 eval-1（暫存目錄 EPERM）與 eval-2（無頭拒絕工具）：兩者只修個別問題，不含多次重跑與基準比對，故另立。

要做：eval.js 支援 --runs 3；11 個能無頭跑的案例跑三次，基準 json 釘在 docs/90-agent/reports/；新增 compare 印出每案通過率差；「一樣或更好」定為沒有任何一案三次裡掉超過一次；被無頭權限擋住的三案（gate-shape、handoff、stage-skip-said，見 eval-2）修好或標記排除。

涉及檔案：scripts/eval.js、evals/、docs/90-agent/reports/。

完成條件：--runs 3 能跑完 11 案；基準 json 已釘；compare 印出每案差；判準寫進腳本；三個被擋案已修或標記。
