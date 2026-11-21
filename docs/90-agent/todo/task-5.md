---
label: task
title: render 判定｜算到別人 commit
description: 現在：`scripts/task.js:953` 的 git log 帶 `--since=` data.started 決定任務改了哪些檔，共用 checkout 時連平行 session 的 commit 都算進來；2026-11-21 一個只動 `scripts/tune.js` 與 `tests/tune-queue-page.test.js` 的任務，被 `stage verify` 以鄰座 TODO 全表盤點的 15 個 station-ui 檔拒絕。 缺什麼：只算本任務自己的改動（claims 或自己的 commit）。 不補會怎樣：平行 session 一多，無關任務被誤擋 render 判定，得人工繞過。
state: done
done:
  at: 2026-11-21
  sha: 3c46cb56
  disposition: done
  session: fa35a5b7-898b-42c4-8c9b-7440f2ea8a62
---

來源：build 階段, task-20261121T003957, scripts/task.js:953
要做成：改動檔清單只取本任務的 claims 或本任務自己的 commit，不再用 --since 掃整個 HEAD。
完成條件：測試：共用 checkout 上鄰座 commit 了 station-ui 檔，本任務只動非 UI 檔時，離開 build 不被 render 判定拒絕。
