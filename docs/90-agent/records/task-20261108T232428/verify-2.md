結論：build-2 的修正成立，`jobSections` 的區段邊界與單引號都對；巢狀 `data-job` 只在「同一種工作互相巢狀」時會誤報，而這正是文件已寫明不支援的情形。14 個紅燈歸給鄰居的說法，以檔名與錯誤內容來看成立，但這次無法重跑 fast suite 來重新確認。

```
$ node --test tests/design-lint-jobs.test.js
ℹ pass 6   ℹ fail 0
$ （變異，不改檔：在記憶體中把 jobSections 換回舊的 split 一行式後呼叫 lint）
footer2 <section data-job="decide"><div><b>A</b></div></section><footer><i data-recommended>x</i></footer> → []（應為 job-decide-one）
單引號 decide → []（應為 job-decide-one）；單引號 compare → []（應為 job-compare-order）
```

- 區段邊界與單引號 — held。新實作從 `data-job` 開標籤讀到自己的閉標籤，新測試 6 個全綠。
- 對舊切法的真實變異 — 部分 held。因為分派給 mutator 的 worktree 落在舊的 commit（沒有這個函式），它拒絕執行，我改在記憶體中載入替換版本，沒有動任何檔案。結果：頁尾區段測試的第二個斷言與整個單引號測試，在舊切法下會變紅；但頁尾測試的第一個斷言（`A` 加上頁尾 `data-recommended`）在舊切法下我實測仍回 `[]`，所以它自己並不會變紅，我沒查出原因。紅燈靠的是其餘斷言，測試整體仍能抓到退回。
- 巢狀 `data-job` — 只有同種工作巢狀才有誤報。實測：decide 內再放一個各有一個 `data-recommended` 的 decide，外層算到 2 個，回報 `job-decide-one`，這是誤報；decide 放在 compare 裡則 `[]`，因為兩條規則讀的標記不同。`screen-jobs.md:19` 已明說不支援且標記會算兩次，所以是已記載的限制，不是新缺陷。
- 14 個紅燈歸鄰居 — 大致成立。依 `suite.tap` 的錯誤內容：`scripts/quota.js`（尚未追蹤）、三個 station live 測試（尚未追蹤）、`sources-doc` 因 `2026-11-09-fewer-dev-tools.md` 等未列入 Cited by、`todo-check` 因 `test-22.md` 引用 judgements，全都沒碰 `design-lint`、`screen-jobs.md`、survey SKILL 或該計畫。未能確認：我跑 `suite.js --fast` 時，被另一個 session 的 suite 鎖擋住而沒有輸出，所以紅燈清單是 build-2 當時的紀錄，不是現在的新跑；`sources-doc` 與 `todo-check` 的重跑也沒在時限內完成。
- docs: none（`docs-check` 剩的 `gone` 在鄰居未追蹤計畫，與本次改動無關）
- fixed here: 無，沒有 fixer，也沒有 commit 檔
- adversary: 未派。這輪的主張都能用輸出直接檢驗，也受時間限制；未做對抗審查。

reads:
scripts/design-lint.js — 第 133 行起的 `jobSections`，以及第 208、213 行兩條規則
tests/design-lint-jobs.test.js — 頁尾與單引號兩個新測試
skills/fankeel-design/rules/screen-jobs.md — 第 19 行巢狀限制的措辭
.fankeel/build/task-20261108T232428/suite.tap — 14 個紅燈的原文

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : uxerflow 畫面任務配方，第二輪驗證 design-lint 修正成立，進入 Land？","options":[{"label":"Go to Land (Recommended)","description":"jobSections 邊界與單引號修正成立，同種工作巢狀的誤報已寫入文件限制；14 個紅燈歸鄰居，但這次沒能重跑 fast suite 確認。"},{"label":"Back to Build","description":"退回 Build，處理頁尾測試第一個斷言在舊切法下不變紅的疑點，或讓同種工作巢狀不再誤報。"},{"label":"Stay in Verify","description":"等鄰居的 suite 鎖釋放後重跑 fast suite 與 sources-doc、todo-check，再決定。"},{"label":"暫停","description":"先停在這裡，改動已提交（commit c8f52dd1b）。"}]}],"next":"Land：提交 design-lint 區段邊界修正並收尾"}
```
