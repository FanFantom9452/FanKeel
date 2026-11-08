# verify：TODO 盤點第二輪

結論：build 留下的三項裡，有兩項成立、一項沒過。任務 4 在 93 字元的長路徑副本上仍紅（done-condition 沒達成），要回 build；任務 5 的 `dt` 突變與 Shift 鍵測試都確實變紅；「11 個失敗是別人的檔案」的說法成立，但我另外抓到 build 結論 commit 自己造成的一個失敗，已在此修好。

```
$ node --test tests/brief.test.js tests/brief-task-cut.test.js   （主目錄，git archive HEAD 解出的 93 字元路徑副本）
主目錄：ℹ pass 86 / ℹ fail 0
長路徑副本：ℹ pass 85 / ℹ fail 1 — plan brain brief is 9533 chars（tests/brief.test.js:1113，上限 BRIEF_MAX 9500）
```

```
$ 突變 assets/station/mobile.js:2227 `if (what === 'dt')` → `if (false && …)`；node --test tests/station-mobile-gate-detail.test.js
突變前 pass 2 / fail 0；突變後 pass 1 / fail 1；已還原，git diff --stat 為空
```

```
$ 突變 lib/probes/a11y.js:124-125（刪兩行 Input.dispatchKeyEvent）；node --test tests/render-a11y.test.js
突變前 pass 12 / fail 0；突變後 pass 11 / fail 1 — 失敗的正是 "run sends a key event before it evaluates the page…"；已還原
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 40436814-… --fast   （主目錄，含別人的未追蹤檔）
suite: 7155 pass, 15 fail @ 67d2e253
$ 同樣的 test:fast 指令，在 git archive HEAD 解出的乾淨副本（沒有 quota.js 與 station-* 測試）
ℹ pass / ℹ fail 7（見下）
```

- 任務 4 長路徑副本測試 — did not hold。副本根 93 字元，`a build brain brief and a plan brain brief with a 1500-character task…` 的 plan 輪量到 9533，超過 9500。`sizeAtReference` 只補 `PLUGIN_ROOT` 出現的次數，這個 brief 裡顯然還有隨根長度增長的別的路徑；根因我沒有查到，未驗證。→ build
- 任務 5 `dt` 分支突變 — held（被殺死）。
- probe 第二條（Shift 鍵）測試 — held：拿掉兩行後只有該條變紅，所以它抓得到缺陷。
- 「11 個失敗是別人的檔案」— held。主目錄 15 個紅裡：`calibration is gone`（quota.js）與 `#/live`、stale row、gateAt 共 10 條在乾淨 HEAD 副本都不紅，確屬那些未追蹤檔。另外 `orient`（input-check）與兩條 sensitive-add 只在全套負載下紅，單獨重跑 26 pass、0 fail，是負載造成的，不是改動。乾淨副本沒有 `.git`，所以有幾條（exports、NUL、frontmatter、profile、`-f` 掃描）因此變紅，那是副本的限制，不能當成證據。
- 第 15 個紅是這次的：`sources-doc` 的 Cited by —— build 結論 commit 67d2e253a 新增了 `docs/90-agent/records/task-20261108T191719/build.md` 引用該報告，sources.md 沒列。已修，重跑 `tests/sources-doc.test.js` 2 pass、0 fail。
- 範圍變更（a11y probe、Task 6 方法）— 照使用者核准的範圍檢視，未另有發現。
- docs: none（修完後 docs-check 回 "Every reference resolves"）
- fixed here: docs/90-agent/reference/sources.md:95（Cited by 補 build.md），docs-check 乾淨；commit 檔 .fankeel/build/task-20261108T191719/verify-commit.md
- adversary: 沒有派。我只派了兩個 mutator 與一個 fixer；對照 adversary 的「是否真的跑過」這件事，上面每條都來自本輪親自執行的指令輸出。這是缺口，不是通過。
- 沒能查：任務 4 失敗的根因；全套 `--fast` 在無負載、無他人檔案下的單一綠燈（乾淨副本無 .git，無法給出）；沒有重跑 render reviewer。

reads:
tests/brief.test.js — 1107-1116 行的長路徑失敗
lib/render.js — 776-781 行 `sizeAtReference` 與 `REFERENCE_ROOT`
docs/90-agent/plans/2026-11-09-todo-patrol.md — 任務 4 步驟 5

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 盤點第二輪，任務 4 的長路徑測試仍紅，要怎麼處理？","options":[{"label":"Go to Land","description":"接受任務 4 只在主目錄綠、長路徑副本仍紅而收工；「brief 測試在較長路徑的副本也全綠」這則 TODO 的原問題會留著。"},{"label":"Back to Build (Recommended)","description":"長路徑副本（93 字元根）上 plan brief 量到 9533，超過 9500，任務 4 沒達成；回 build 查出隨路徑增長的那段並修正。"},{"label":"暫停","description":"停在這裡；sources.md 的修正已由 controller 提交（commit d35be9d8d），之後再從 verify 繼續。"}]}],"next":"verify 完成：任務 4 長路徑副本仍紅，等你決定回 build 或收工"}
```
