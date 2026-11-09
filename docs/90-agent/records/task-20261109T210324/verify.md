結論：提交 193395926 的三項主張（標題只用同 build 的真版本、判官寫真版本、`claude-fable-5-2` 價格）都成立，但 adversary 抓到兩個新增的標題測試在整段還原後仍是綠的，不是有效證據。我建議進 land；測試補強可以在 land 前回 build，也可以記為 TODO，由使用者決定。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 74139e7c-d39f-4826-8882-8d6a83229d7d --fast
suite: 7304 pass, 1 fail @ 19339592 — TAP: F:\ymlab\fankeel\.fankeel\build\task-20261109T210324\suite.tap
```

```
$ node --test tests/sources-doc.test.js   (main 樹 e6874d776，只比 e5d7a9aa9 多三個純文件提交；worktree 同樣)
ℹ fail 1  — TODO-PATROL-261109 cites-but-not-listed: docs/90-agent/judgements/2026-11-09-fewer-dev-tools.md, docs/90-agent/records/task-20261108T222758/verify.md
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
gone: docs/90-agent/todo/render-gate.md:56 links to ../../../.fankeel/build/task-20261104T042157/research-*.md [todo]   （既有，與本次無關）
```

- 標題只採同 build 的 prefix.json 真版本 — held（adversary 讀碼確認 `buildVersion` 不符或 transcript 無 version 時回別名；10 個真實 prefix.json 都有 `buildVersion`）
- 判官 `model:` 與索引列寫 transcript 的真模型 — held（`scripts/judge.js:167`、`:198`，judge 測試在沒有修正時會紅）
- `claude-fable-5-2` 價格 8／40／0.2／10／16 — held；spend 預期 10 改 8 是因為找不到時取第一列 fable，現在是 5.2，不是掩蓋退步（副作用：未知的未來 fable id 估價從 $10 變 $8，仍標 estimated）
- 新增的標題測試能失敗 — did not hold（見下方 adversary）
- 快速測試 — 7304 pass、1 fail；那 1 個是 `sources-doc`，在 main 樹同樣失敗（同一句 TODO-PATROL-261109 cites-but-not-listed），所以確為既有紅燈，與本次無關。我沒有在恰好 e5d7a9aa9 的乾淨檢出上跑，main 比它多的三個提交都只改文件。
- docs: 無新增（`subagents.md` 已在提交內同步；adversary 沒讀該頁，我也沒有派 reader 逐頁複查）
- fixed here: 無（沒有派 fixer，沒有 verify-commit 檔）
- adversary: 一個 reviewer（sonnet）。抓到：`tests/title.test.js` 的「其他 build 的 prefix 檔不讀」與「同 build 但其他家族不指名」兩個新測試，因 `subagent()` 輔助函式只寫 `agent-*.prefix.json`，舊程式碼只 glob `*.jsonl`，完全還原後也找不到檔、回別名，兩個測試都仍綠 → build（各補一個同名 `.jsonl` 檔案當舊路徑的陷阱）。這是讀碼推論，沒有實際還原執行；我沒有再派 opus 確認者，因為它只有一列、我自己讀了 `tests/title.test.js:23-30` 的輔助函式，確認它只寫 prefix.json。其餘主張它都沒推翻；它沒逐一讀完 25 個 `lib/prices.js` 呼叫者，只 grep 確認沒有寫死的 fable-5-1 價格。

另外三件事：

1. `.fankeel/fix-title-tmp.js` 是 build 殘留：它只是一次性字串替換腳本（改 `tests/judge.test.js` 一個測試名稱），沒有任何程式碼、腳本或 package.json 引用它；只在 `build.md`、session 登記與 station 資料裡被提到（這些是紀錄，不是引用）。它是未追蹤檔，刪除需要使用者；建議 land 前由使用者刪。
2. 判決 `docs/90-agent/judgements/2026-11-09-fable-52-opus-nerf.md/.html` 與 `docs/README.md` 的第 936 行索引列，只存在 main 樹且未提交（`docs/README.md` 是已修改、兩個判決檔是未追蹤）。land 應該把這三者一起提交到 main，作為獨立的 docs 提交，並且只 add 這三個路徑：main 樹還有 `2026-11-08-ux-snacks-deep-extract`、`2026-11-09-ai-manage-all-fankeel` 等別人的未追蹤判決檔、`.claude/`、`.playwright-mcp/`，不要順手帶進去。索引列寫的是 `judged 2026-11-09, fable 5.1`，是這次改動之前的舊寫法，保留即可（它在描述當時的判官）。
3. 我沒有檢查：新增測試實際還原後的紅綠（只靠讀碼）、`subagents.md` 的文字是否與行為完全一致。

reads:
F:/ymlab/fankeel/.fankeel/worktrees/74139e7c/tests/title.test.js — 第 23-60 行，補 `.jsonl` 陷阱的位置
F:/ymlab/fankeel/.fankeel/worktrees/74139e7c/lib/title.js — versionFor
F:/ymlab/fankeel/docs/README.md — 第 936 行索引列（未提交）
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-09-fable-52-opus-nerf.md — 待在 main 提交

```json gate
{"plain":{"done":"跑了快速測試、docs-check，派一個 reviewer 當 adversary，並核對 sources-doc 紅燈、暫存檔和判決檔的現況。","result":"三項主張成立，快速測試 7304 通過、1 失敗；失敗的 sources-doc 在 main 樹同樣失敗，是既有紅燈。","decide":"是否直接進 land，還是先回 build 補兩個標題測試的 .jsonl 陷阱。","risk":"adversary 指出兩個新增標題測試在整段還原後仍是綠的（讀碼推論，沒實跑）；暫存檔 fix-title-tmp.js 需使用者刪；判決檔與索引列要在 main 單獨提交。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 真版本改動成立，兩個標題測試偏弱，進 land 還是先補測試？","multiSelect":false,"options":[{"label":"Go to Land (Recommended)","description":"進 land。行為與價格已驗證；偏弱的兩個標題測試記為 TODO，判決檔與索引列在 land 另提交。"},{"label":"Back to Build","description":"回 build 補兩個標題測試：在 subagent() 旁加同名 .jsonl 陷阱，讓整段還原時會變紅，再回 verify 重驗。"},{"label":"Stay in Verify","description":"留在 verify，先實際還原 title.js 跑一次兩個測試，確認 adversary 的讀碼推論，再決定。"},{"label":"暫停","description":"next 設為：verify 完成，等你決定進 land 或回 build 補測試。"}]}],"next":"等你決定：進 land，或回 build 補兩個標題測試的 .jsonl 陷阱"}
```
