# TODO 全表盤點 — verify（第二輪）

結論：spend-6 的新結論改得正確，但 fast suite 有 3 條失敗，需要使用者決定是否放行。這 3 條都在 station／serve 的測試，與本次只改一行 todo 文字無關，不過我沒有重跑去證明它們在改動前也紅。

```
$ git diff --stat ef26caca..91cff18c
docs/90-agent/todo/spend-6.md | 2 +-   (1 insertion, 1 deletion)

$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd --fast
suite: 6231 pass, 3 fail @ 34742bb9
not ok 1634 / 1635 (tests/inject.test.js:577, station 6665 vs 6666)
not ok 4956 (tests/station-serve.test.js:282, serve.json dead pid)

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
5 條舊問題（subagents.md:89、:608、model-3.md:12、judge-6.md:18、notify-2.md:18）

$ todo.js list
blocked spend-6 — 主對話 1h cache write 佔 29%
```

- spend-6 第 25 行改成「不結案，維持 blocked」，只記 28% → 18% → 15%，不歸因 — held（diff 只動這一行，front matter 的 `state: blocked` 沒變，數字與檔內第 16、23 行一致）
- land 不對 spend-6 執行 `todo.js done` — held（todo 清單仍列 blocked）
- fast suite 全綠 — did not hold：3 條失敗。inject.test.js 兩條是環境裡已有一個 station 在 6665、測試期望的是另一個；station-serve.test.js 一條是 serve 紀錄。這些檔都不讀 docs/90-agent，但工作樹有另一個 session 未提交的 tests/station-*.test.js 改動，我沒有重跑或檢查，無法分辨是環境狀態還是那些改動造成
- docs: none（docs-check 那 5 條在本次之前就存在）
- fixed here: none，沒有 commit 檔
- adversary: nothing（一個 reviewer，sonnet；沒有否決任何一列，也沒有證據說那 3 條與本次有關）

沒檢查：那 3 條失敗在改動前是否也紅；todo-check 另提示 11-03 這批到期，屬 land 的 todo 盤點。

reads:
- docs/90-agent/todo/spend-6.md — land 前確認第 25 行，且不對它執行 `todo.js done`
- .fankeel/build/task-20261103T101926/suite.tap — 那 3 條失敗的細節

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點","options":[{"label":"Go to Land (Recommended)","description":"1h cache write 那條的新結論已驗證，3 條 fast suite 失敗在 station／serve 測試、與 docs 單行改動無關（land 會跑完整 suite 再查）；land 不對「主對話 1h cache write 佔 29%」這一條執行 todo.js done。"},{"label":"Back to Build","description":"不放行那 3 條失敗，回 build 查是環境狀態還是另一個 session 未提交的 station 測試改動。"},{"label":"暫停","description":"先停在 verify；next 會設成「決定那 3 條 station 測試失敗是否放行」。"}],"multiSelect":false}],"next":"進 land；不對 1h cache write 那條執行 todo.js done，land 的完整 suite 再看 3 條 station 測試"}
```
