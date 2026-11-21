# H docs — notes for the plan-stage session

## 1-4. 已併進計畫

- render-9 的常駐測試：`tests/build-page-rulers.test.js` 現在是 Task 1 的 `Test:`，第 1 步新建（比對 `lib/probes/a11y.js` 的 `TAP`、`GAP`，另一條鎖住三段事故括號已刪）。
- brain 規則的測試：`tests/brief-group.test.js` 現在是 Task 2 的 `Test:`，第 1 步照 k-ready 計畫 :570-578 加在檔尾。
- 遠端 chip 句：`## 共用介面` 已有 users.md 那一列；Task 2 的 `Produces:` 寫明 H 只寫 nature、Shell 句與 Screens，chip 句由 G 實按後寫。
- k-ready notes 檔：現在是 Task 2 的 `Delete:`，由 `archive.js` 搬走。

## 4b. 封存區的新路徑仍不在任何 owns

`scripts/archive.js` 會在封存區新增 k-ready 計畫與 notes 的兩個新路徑。這兩個路徑不在任何組的 owns；這是 station-ui-21 完成條件指定的指令，照做。

## 5. 刪掉的三段事故括號

為了讓 `skills/fankeel-build/SKILL.md` 留在 46900 bytes 以內（`tests/skill-size.test.js:19`），Task 1 刪掉 reviewer prompt 裡 2026-11-10、2026-11-03、2026-11-06 三段事故括號（共 486 bytes），規則本身沒刪。要留下這段歷史，可以搬到 `docs/90-agent/reference/rationale-build.md`，那個檔不歸 H。

## 6. implementer 的回傳契約

回傳契約的正本是 `scripts/ledger.js` 的 brief footer（`agents/fankeel-implementer.md:99-105`）。Task 1 讓頁面 task 的 dispatch 那一行要求多回傳 `a11y <width>:` 行，footer 沒改。要讓 footer 也寫明，得由擁有 `scripts/ledger.js` 的組來做，這次沒有任何組擁有它。
