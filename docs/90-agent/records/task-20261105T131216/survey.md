# Survey：把判決列出的缺漏補回來

結論：十個缺漏裡，這個任務該做的只有兩件小而明確的程式改動（量測每回合注入、讓 map.md 帶 HEAD hash）；其餘不是已有 TODO、就是需要人在真實環境操作、或不值得做，應留著。

fankeel map — F:\ymlab\fankeel\.fankeel\map.md
  1618 markdown files, 5 planned, not built, 439 retired, 226 undeclared
  Read it before designing anything. It is regenerated, so it cannot be stale;
  if it is wrong, the project's own documents are what is wrong.

fankeel survey — 3498 files, matching: input-check, blockSizes, cannot be stale, decider
skipped: 1 over the size cap, 1529 with no pattern for their extension
  scripts/input-check.js、tests/input-check.test.js 存在；lib/render.js:757 `function blockSizes(profile, root, now)` 已存在；docs/01-guide/scanners.md:48 `## input-check：每輪讀進來多少` 是它的說明頁。

## 逐項分類

- scripts/input-check.js（lib/render.js:757 已有 blockSizes）— 真缺口、無 TODO。input-check 目前只算 CLAUDE.md / MEMORY.md 與 skill（scripts/input-check.js:81-106,198），不算 hook 每回合注入的區塊。blockSizes 已寫好，只差接上輸出與測試與 scanners.md 一段。屬於本任務。
- lib/map.js 寫 HEAD 短 hash、scripts/map.js:54 刪「so it cannot be stale」— 真缺口、無 TODO。scripts/map.js:54 那句我剛剛執行 map.js 時還在印，而 map.md 只在 land 第 3 步重畫，兩次 land 之間句子是假的。屬於本任務；survey 第 2 步「比對 hash 再決定是否重跑」是 skill 文字改動，風險較大，建議只做程式與那句話，比對步驟留 TODO。
- orient.js 輸出量：已補量。無參數真跑 3,903 B（本 repo），與判決當時的「0.9 KB（click）」不是同一專案，沒有衝突。不需另開工作，可寫進 input-check 的說明頁。
- task.js cmdStart 表頭行位元組：未量。可在 input-check 新增輸出時順手用同一方式量（render 在記憶體裡呼叫，不寫 registry）；屬本任務的附帶項，量不到就在報告寫明，不阻擋。
- 跑 skill-slim evals（eval-1/2）：已有 TODO 且是前置阻礙。docs/90-agent/todo/eval-1.md 是 scripts/eval.js 在 Windows 清暫存目錄噴 EPERM，eval-2.md 是 `claude -p` 無頭執行時 Bash/Edit/task.js 被拒、gate-shape 與 handoff 量不到行為。這兩個不先修，跑 eval 沒有意義，而且會花 API 費用。留作 TODO，不在本任務。
- 真實 auto mode 檢查 guard decider:'person'：這是要在使用者的互動 session 開 auto mode 操作的手動驗證，stage agent 做不到，也無從自動化。與 away-1（hooks/guard.js stopped 核准後仍顯示，state: ready）同一區，適合另開一個任務連同 away-1 一起做。留給使用者或下個任務。
- brief-9（plan brief 的 task 過長超過 BRIEF_MAX）、guard-4、guard-5、away-1、away-2、away-3、skills-6：全部已有 TODO，狀態 ready 或 decision。guard-4/5 與 away-3、skills-6 是 decision，需要先決定方向，不是補洞。away-2（band 與手機差一分鐘）很小但屬於另一個主題，混進來會讓這個任務的 verify 難以對焦。留作 TODO。
- inject-2：docs/90-agent/todo/inject-2.md 已是 state: done，disposition: measured-no-change（2026-09-30）。判決寫「可併進 inject-2」是記錯，不需要動它；新的量測應直接附在 input-check 這件事上。
- 「沒能查到的」之 graphify 整側：不值得追。這台機器沒有 graphify 二進位、沒有 click checkout，clone 是空殼；要查得重新 clone 不受信任的程式到乾淨目錄並安裝，成本高。10-22 的 run-it 判決已經決定移除、只借 import-cycles 的點子，數字查出來也不會改變任何決定。處置：在判決已把這些數字標為未驗證，就停在那裡。
- 三個 Merge 分支 commit 未逐一看、commit 數 332/338/345 邊界差：不影響任何結論，不補。

## 建議範圍

本任務補兩件：(一) scripts/input-check.js 加印 hook 每回合注入區塊（用 lib/render.js 的 blockSizes 與目前 entry 的 render 長度），並附帶量 orient 與 cmdStart；(二) lib/map.js 在 map.md 表頭寫入 HEAD 短 hash，scripts/map.js:54 改成不再宣稱「不會過期」。兩者各加測試（tests/input-check.test.js、tests/map.test.js 或 map-cli.test.js），並更新 docs/01-guide/scanners.md。碼與文件都動，所以 verify 要跑完整測試套件並 bump 版本。

planned, not built: 5 頁 design-intent（map 摘要所列），與這兩件無關。
not found: 無。
unknown: lib/render.js 的 blockSizes 在 hook 之外能否不需 registry entry 就呼叫（若要 entry 才行，input-check 只能印上限與取樣，需在 build 時確認）。
skipped: 1 個超過大小上限、1529 個無宣告樣式的檔案——都不是本任務的程式或文件。
users: none — 這兩個都是給 agent 與維護者看的掃描輸出，不是使用者介面。
class: bounded — 兩個互相獨立、各只動一兩個檔案與測試，不改站的流程或 skill。
route: 已執行 task.js route "survey,build,verify,land"。輸出：fankeel — route: survey / now: survey → build → verify → land / skipping: design, plan, audit — say which and why。略過 design（沒有新介面）、plan（兩件各自單一檔案、沒有相依）、audit（沒有搬檔或改文件結構）。

reads:
scripts/input-check.js — 要接上注入區塊輸出的地方，先看 sources() 與 report()（約 81-106、209 行）
lib/render.js — blockSizes（約 757 行）與 BLOCK_CAP（約 747 行）怎麼取得一個 entry
lib/map.js — buildMap 表頭，HEAD hash 要寫在這裡
scripts/map.js — 第 54 行那句要改
tests/input-check.test.js — 現有測試風格
tests/map.test.js — map 輸出測試風格
docs/01-guide/scanners.md — 第 48 行 input-check 段要補

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 補回判決列出的缺漏，做 input-check 注入量測與 map.md 的 HEAD hash 嗎？","options":[{"label":"Go to Build (Recommended)","description":"只做兩件：scripts/input-check.js 加印每回合注入區塊（附帶量 orient、cmdStart），lib/map.js 寫 HEAD 短 hash 並改掉 scripts/map.js:54 的「cannot be stale」。其餘缺漏留在既有 TODO。路線 survey→build→verify→land 已排好。"},{"label":"Stay in Survey","description":"範圍要先改：例如也要把「eval 暫存目錄 Windows EPERM」或「離開分鐘數兩邊差一分」一併做進來，我再重新分類與排路線。"},{"label":"暫停","description":"先停在這裡，任務保留 survey 站，之後再決定範圍。"}]}],"next":"Build：input-check 注入量測與 map.md 的 HEAD hash，其餘缺漏留 TODO"}
```
