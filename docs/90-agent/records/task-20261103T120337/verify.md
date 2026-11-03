# Verify 報告：前端設計 角色分畫面少點擊

結論：測試全綠、頁數句已修，但 `render.js --layout` 有一個真實缺陷（載入失敗被當成功、偶發整批崩潰），而且規格沒有跟上重構規模那條規則。這兩項建議回 build 處理；其餘規格項目成立。

```
$ node scripts/suite.js --session 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd --fast   (FANKEEL_BROWSER=Chrome 全路徑)
suite: 6258 pass, 0 fail @ b788ba66

$ node --test tests/render-layout.test.js      (含 @slow 的真瀏覽器測試)
ℹ pass 6   ℹ fail 0

$ node scripts/render.js --config --layout --out .fankeel/build/task-20261103T120337/layout-full
index.json 寫出；21 個 guest 格有 layout，overflow/clipped/overlap 全空；exit 1（f-* 與 weekly-report 三格失敗）
```

- 頁數測試（tests/contract.test.js:359）— held：docs/README.md:9 由 Twenty-seven 改成 Twenty-eight，快速測試 0 失敗。
- 變異測試（build 留下的兩項）— held，各被殺掉：lib/layout.js:42 的 `b.clamp`→`b.cut`（13 通過→11 通過 2 失敗，實際殺死它的是 tests/render-layout.test.js，tests/layout.test.js 測的是另一支 scripts/layout.js）；agents/fankeel-render-reviewer.md:92 拿掉「或 overlap」（4→3 通過 1 失敗）；順帶 skills/fankeel-design/SKILL.md:98 規模句（5→4 通過 1 失敗）。三檔都已還原，git status 乾淨。分母：3 個變異，3 個殺死，0 存活；沒有對 layout.js 的 overlap 與 overflow 的其它分支做變異。
- `render.js --config --layout` 在本 repo render.json — 部分成立：能產出 layout，但見下面兩個缺陷。注意 fankeel-dist 裡安裝的 render.js 還沒有 `--layout`，我用的是工作樹的腳本。
- tests/skill-size.test.js survey 上限 24000→26000 — held 但無餘裕：survey SKILL 目前 25953 位元組，只剩 47；上限是為了放進去才調高，不是精簡出來的。
- 規格漂移 — did not hold：規格 §4 寫「不另畫導覽」，ededf6f6 之後 design skill（SKILL.md:96-113）允許換 shell 或導覽、由使用者在關卡選規模，規格與計畫沒有這一節。這是 docs/90-agent/plans 底下的檔，建議在 build 一併補一段，而不是在此改。
- docs: none — docs-check 剩 10 條皆為本次之前就存在的歷史引用（tour-record.js、rationale.md、guard.js、registry.js、model-3.md、兩個 bare-code），這一項是承襲 build 報告，本階段只跑了 docs-check 並確認總數仍是 10 條、無本次範圍內項目。
- fixed here: docs/README.md:9，docs-check 結果同上；由 fankeel-fixer 改一行。注意：commit.js 用 `git commit -o`，會連同工作樹裡別的 session 的 PACE 索引列（README 第 827 行起共 4 列中的第 1 列）一起提交，而 PACE 的兩個 judgement 檔沒有被提交，會造成一條暫時指向不存在檔案的連結。檔案已寫在 verify-commit.md；控制者若不想帶 PACE 列，需自己用 `git apply --cached` 暫存我們的 hunk 後以 `git commit` 提交，不要走 commit.js。
- adversary（opus 確認未另派；對抗者 sonnet，一位）：它推翻的列，我逐條開檔核對後保留：
  1. `render.js:373-394` 的 runAct 不檢查載入是否成功：port 28889/28890 沒開時，m-* 與 f-* 共 8 格被記成 ok:true、largest:null，而沒有 `--layout` 的截圖路徑會標失敗 → build。
  2. `render.js:392` 的 `loaded` promise 在 `Page.navigate` 前建立，navigate 若丟錯就變成沒人等的 rejection，30 秒後整個程序崩潰、不寫 index.json（我第一次整批執行就崩潰，第二次沒有；偶發）。`--layout` 讓每個 guest 格都走 runAct，所以這個舊缺陷現在會毀掉整批 → build。
  3. 完成標準的「roles ↔ render.json 對齊」「survey gate 選項一列出地圖」「最大區塊與 users.md 對應」只存在於 skill 文字，沒有程式或測試檢查；fankeel 自己的 users.md 只有 guest 一個角色，從未在兩角色以上的真專案跑過 survey→design。這是規格明說的失敗條件，無法在這個 repo 驗證；列為未驗，不當成通過。
  4. 反對者說快速測試不含 @slow：成立，所以我另跑了 render-layout 全檔（6 通過）。

未能檢查：沒有在有多個角色的專案做端到端的 survey→design；沒有對 mockup 的 `?state=extreme` 實跑 `--layout`（只有 @slow 測試的自建頁）；render reviewer 沒派（這次變更沒有對應的畫面頁，也沒有先前的 `Ruling: render skipped`，屬判斷；若要補，請說）；對抗者沒讀子代理逐字稿，「有沒有跑」只靠我自己的執行紀錄。

reads:
scripts/render.js — 373-394 行 runAct：載入檢查與 `loaded` 未被等待的 rejection
lib/layout.js — classify 與 EXPRESSION，確認載入失敗頁如何被量成空結果
docs/90-agent/plans/2026-11-03-saas-user-map-design.md — 補重構規模一節（§4、§5）
skills/fankeel-design/SKILL.md — 96-113 行規模與 shell 句
tests/render-layout.test.js — 新增載入失敗與 navigate 失敗的測試位置

```json gate
{"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Audit (Recommended)","description":"快速測試 6258 通過 0 失敗，render-layout 含 @slow 6 通過，三個變異全被殺；頁數句已修。render.js --layout 的載入失敗被記成功、偶發崩潰兩項缺陷，與規格未補重構規模一節，記進審計處理，不阻擋。"},{"label":"Back to Build","description":"回 build 修 render.js：載入失敗的格要標 ok:false、navigate 丟錯時不讓 loaded 變成未處理的 rejection，各加測試；同時在規格與計畫補重構規模一節。"},{"label":"Stay in Verify","description":"先決定 docs/README.md 怎麼提交：commit.js 會把 PACE 索引列一起帶進去（其 judgement 檔未提交，連結暫時失效）；或由控制者手動只暫存本任務 hunk 再 git commit。"},{"label":"暫停","description":"停在這裡；頁數句已改在工作樹但尚未提交，verify-commit.md 已寫好。"}]}],"next":"Audit：處理 render.js --layout 載入失敗與偶發崩潰、補規格重構規模一節"}
```
