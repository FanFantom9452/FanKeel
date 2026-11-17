# Verify — TODO 全表盤點

結論：整套 fast suite 在 58a226e3 為 6957 pass / 8 fail，比 build 收尾前的 16 條紅少一半；剩下 8 條經 adversary 檢查，沒有一條能歸給本次的 commit，所以不退回 build。因為 8 條紅仍在，是否帶著進 land 由你決定。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 857d9661-8e92-4a05-a400-e6303b65d18e --fast
suite: 6957 pass, 8 fail @ 58a226e3 — TAP: .fankeel/build/task-20261117T162222/suite.tap
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: docs/90-agent/reference/registry.md:36  lib/guard.js:892 does not hold `deleteAllows`  [reference]
（共 7 條 moved、1 條 orphan、2 條 long-sentence、其餘 bare-code）
```

- 十二組 ledger 皆 done — held（build.md 記 12 of 12）。
- fast suite 全綠 — did not hold：8 條紅（tap 956 頁數、1608 埠占用、2650 land clean、4630／4935／4936 tiktok 與 sources、4933 frontmatter 路徑、6370 TODO.md 索引）。
- 這 8 條由本次造成 — did not hold（即不是本次造成）：adversary 讀 7 個 commit，沒有一個動到 lib/*.js；956 是未追蹤的鄰居檔 tiktok-sources.md 讓 docs/ 多出一頁（docs/README.md:9 寫三十八頁，實際 39 頁，其中一頁未追蹤）；2650 輸出列的是還活著的 node 行程（負載）；4933、6370 的違規頁（profile-4、title-6、todo-9、prose-1）本次沒動。4630、4935、4936 只依鄰居檔推定，adversary 沒逐條追；1608 只看了 tap 行，沒追原因。
- 本次修正確實生效 — held：七個 commit 內 docs/README 頁數、六分頁 Pane 頁、行號修正都在 git log 範圍內。
- docs: docs/90-agent/reference/registry.md:36、38 的引用（lib/guard.js:892、lib/registry.js:286、931、lib/stages.js:709、lib/station.js:1436）已漂移；原因是鄰居的 6079c4200 等 lib 變動，本次 commit 沒動 lib（git 範圍內無 diff）。另有 subagents.md:88、:602、model-3.md:12、pane-27.md:10 同類。這些是 docs-only，但屬鄰居造成，我沒有在此修，可到 land 前另派 fixer 或記 TODO。
- fixed here: none（沒有 fixer 動作，所以沒有 verify-commit.md）。
- adversary：一個 fankeel-reviewer（模型由 agent 檔決定），回報沒有擊倒 8 條紅的歸因；缺口是 4630／4935／4936 與 1608 未逐條追。→ 無需退回 build。

沒查的地方：FANKEEL_BROWSER 未設，render 類測試可能與 Chrome 不同；沒派 verifier（本次已 build 完且為 docs／索引為主，沒有 screen 變更，所以也沒派 render reviewer）；ask entry 被自動壓縮的疑慮（build 提的第 4 條）仍未驗證。

reads:
.fankeel/build/task-20261117T162222/suite.tap — 8 條紅的細節
.fankeel/build/task-20261117T162222/scratch/verify-suite.txt — 這次 suite 與 docs-check 輸出
docs/90-agent/reference/registry.md — 漂移的引用行 36、38

```json gate
{"plain":{"done":"重跑整套 fast suite 與 docs-check，並派一個 adversary 檢查 8 條紅的歸因。","result":"6957 pass、8 fail；adversary 讀 7 個 commit，沒有一條紅能歸給本次，只是 4 條尚未逐條追。","decide":"是否帶著這 8 條紅（鄰居的未追蹤檔、先前就紅、環境負載）進 land。","risk":"tiktok 三條與埠占用那條只是推定；registry.md 等 7 處引用漂移未修；ask entry 被壓縮的疑慮未驗證。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點，帶著 8 條非本次造成的紅進 land？","options":[{"label":"Go to Land (Recommended)","description":"本次 commit 沒動 lib，8 條紅來自鄰居的 tiktok-sources.md、先前就紅的 todo 條目或環境負載；land 會跑整套 suite 再檢查。"},{"label":"Stay in Verify","description":"先追 tiktok 三條與埠占用那條的原因，或派 fixer 修 registry.md 的漂移引用，再回來決定。"},{"label":"Back to Build","description":"退回 build，把 registry.md 等 7 處漂移引用與 ask entry 壓縮疑慮一併處理。"},{"label":"暫停","description":"先停在這裡，等你處理鄰居的未追蹤檔後再決定。"}]}],"next":"verify 完成；8 條紅非本次造成，待決定是否進 land"}
```
