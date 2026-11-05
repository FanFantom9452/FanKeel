fankeel map — 1756 個 markdown、6 份 planned not built、439 retired、361 undeclared（皆與本題無關）。

scanner：`survey.js seenOf dirtyPaths mineClaims 'also in progress'`，來源 git，39296 檔；命中三個宣告：lib/dirty.js:78 `dirtyPaths`、lib/registry.js:1075 `seenOf`、scripts/tune.js:384（另一個無關的 `dirtyPaths`）。

- lib/render.js:289 — `touched:` 整串 `join(', ')`，沒有上限。
- lib/render.js:293-295 — `seen:` 整串 join，沒有上限、沒有過濾。
- lib/render.js:54 與 :335-337 — `also in progress` 每個鄰居的 `(touched: …)` 整串 join，也沒有上限。
- lib/dirty.js:78-96 — `dirtyPaths` 回傳 `git status --porcelain -uall` 的全部路徑，沒有 `.fankeel/` 過濾；`.fankeel/.gitignore` 沒有 `tmp/`，所以 tmp 內的檔案全成了 seen。
- .fankeel/tmp/vcfg/projects — 符號連結，指向 C:/Users/user/.claude/projects，只能刪連結本身。
- lib/render.js:834 — brain 簡報已有「touched: … N earlier」截斷形式，而 tests/brief.test.js:1235 要求簡報含全部 touched 路徑；因此每回合區塊的限長不可動簡報那條路。
- tests 影響面：tests/inject.test.js:513 斷言 `seen:` 行的完整格式；tests/dirty.test.js:59、:208 用 `seen()` 與 MAX_CLAIMS，加 `.fankeel/` 過濾後要補一條測試。

planned, not built: none（與本題相關者無）
not found: 無（`also in progress` 只是字串，由 grep 在 render.js 找到）
unknown: 前 N 條的 N 取多少（建議 5，與判決一致）；touched 與 also in progress 是否同樣取 5（建議是，並在行尾補「… 另 N 條，task.js show 可列」）。
skipped: 37148 個無宣告樣式的檔與 34 個巢狀儲存庫，絕大多數在 .fankeel/tmp 下，正是要被忽略的雜訊，不影響結論。
users: none — 本題是 hook 注入文字，沒有前端
class: bounded — 流程（render.js 注入、dirty.js 偵測）已在本庫，改動限於一個函式加一個過濾與測試
route: unchanged
reads:
lib/render.js — 289、293、54、335 四處要加同一個限長 helper；834 是簡報路徑，不要動
lib/dirty.js — 78-96 在此過濾 `.fankeel/`
tests/inject.test.js — 513 的 seen 行格式斷言
tests/dirty.test.js — 59、208 補過濾測試

試算（真實 session 57fb42de、96f9bdc4、ff6b3a94）：前兩行由約 8,000 至 10,000 字降到 160 至 390 字；touched 由舊到新排列，取前 5 條多半是 .fankeel/build 的文件，取最新 5 條才是正在改的檔。

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 注入瘦身，touched 取哪 5 條","options":[{"label":"Go to Build (Recommended)","description":"touched 取最新 5 條，seen 與 also in progress 取前 5 條；.fankeel/ 只在顯示時濾掉，registry 資料不動。"},{"label":"Stay in Survey","description":"touched 照原判決取最舊的前 5 條；試算顯示前 5 條常是 survey.md 與 design.md，不是正在改的檔。"},{"label":"暫停","description":"先不動，保留試算結果，之後再繼續。"}],"multiSelect":false}],"next":"確認後進 build：touched 取最新 5 條、顯示時濾 .fankeel/、共用 helper"}
```
