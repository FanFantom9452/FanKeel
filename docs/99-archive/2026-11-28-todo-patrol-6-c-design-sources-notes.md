# C design-sources：寫計畫時留給 session 的事

1. 〔已套用 2026-11-28〕測試原本不在 `tests/`，因為 C 列 owns 沒有它。index 已把 `tests/design-sources.test.js` 加進 C 的 owns，計畫改成三份測試併進這一個檔：Task 1 建檔（`require('../docs/90-agent/reference/design-sources/build.js')`，`DIR` 指那個資料夾），Task 3 把自己的 `test(...)` 接在檔尾，Task 2 的在 `tests/design-sources-fill.test.js`（見第 6 條）。`npm test` 與 suite 因此跑得到。
2. `docs/README.md` 沒有一列連到新的 `design-sources.md`（ui-guide 在 `docs/README.md:53`）。README 不在任何一組的 owns 裡，要連就得指一組來改。
3. design-34 的 13 份判決，census 只點名 5 份（`docs/90-agent/judgements/2026-11-26-design-extract-census.md:237`）。另外 8 份是我挑的，挑法寫在 build.js 的 `JUDGEMENTS34` 註解。reviewer 要換哪一份，只改那個陣列。
4. Task 2 遇到和現有規則相反的條目，只標「待決」並寫進回報，由 session 問使用者（design-29「只有遇到和現有規則相反的才問使用者」）。implementer 不問。
5. 寫計畫時，我在 `.fankeel/build/task-20261127T172551/scratch/c-dry/` 把計畫裡的程式碼抽出來試跑過一次。結果是 1347 列：ux-snacks 368、uxerflow 327、ux-dose 100、designmotionhq 512。12 個測試裡過了 11 個；沒過的那個是判決檔存不存在的檢查，因為 scratch 不在 repo 的那個位置，放回 repo 就會過。uxerflow 抓到先痛點 28 則，census 數的是 37 則。
6. 〔已套用 2026-11-28〕三個 task 寫同一個測試檔會超過 SHARED_CAP（`lib/plantasks.js:892`）。index 已把 `tests/design-sources-fill.test.js` 加進 C 的 owns：Task 2 的測試自成那一檔，Task 1、Task 3 共用 `tests/design-sources.test.js`。
