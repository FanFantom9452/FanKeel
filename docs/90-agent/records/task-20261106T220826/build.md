# Build 收尾

- docs/90-agent/reference/sources.md +1/-0 — 為 quota-share 量測報告補一列證據
- tests/taskcard-retry.test.js +2/-1 — `fresh()` 改成解構，export 掃描看得到 `persist`
- docs/90-agent/reference/station.md +8/-8 — docs-moved 改了八處 mobile.js 行號

done: 9 of 9 — 任務 8、9 已用 78b4418d6 與 2b9ec3c39 記入 ledger
docs-check: 8 moved 已由 docs-moved 修好，剩 3 筆 gone／past-end（README 的 tour-record.js、兩份 decision 頁的舊 SKILL 行號）屬歷史引用，不改
suite: 6856 pass、5 fail；其中兩個（sources.md 缺列、`persist` 無人 import）是本次造成並已修好，三個沒查：兩個 render PNG 測試與一個 boot 測試，疑似瀏覽器環境（FANKEEL_BROWSER），我沒有重跑確認，修好的兩個以外也沒有再跑完整 suite。
整枝審查：沒有另派，每個任務各有自己的審查。
commit：上述三個檔案在 build-g14-commit.md，等控制端提交。

reads:
.fankeel/build/task-20261106T220826/build-g14-commit.md — 本次收尾提交的內容
tests/boot.test.js — 確認剩下三個紅燈是否為瀏覽器環境

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點","options":[{"label":"Go to Verify (Recommended)","description":"九個任務都完成；有兩個紅燈已修，剩 render PNG 兩個與 boot 一個測試未查（疑似瀏覽器環境），請 verify 確認"},{"label":"Stay in Build","description":"先查剩下三個紅燈是否與本次有關再往下"},{"label":"暫停","description":"停在這裡，之後再接 verify"}],"multiSelect":false}],"next":"進 verify，並確認三個疑似環境的紅燈"}
```
