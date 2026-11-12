---
status: decision
last_verified: 2026-11-12
---

# TODO 大批次（11-12）：報告

一句話：這一輪走完七站，一份 spec 九節、一份 plan 索引加 13 組 plan，收 35 條 TODO 裡現在能做的與使用者定案的部分：交棒與排隊、守門分類、plan 分組規則、完結任務卡與 station 分頁、schema 紅線與 ERD、流程圖由腳本生成並防漂移、station 鑽入。兩項付費實驗、一個互動再現與 gate 頁真瀏覽器標記要使用者在場，這一輪沒有跑。

design 見 [../../../99-archive/2026-11-12-todo-batch-design.md](../../../99-archive/2026-11-12-todo-batch-design.md)，索引見 [../../../99-archive/2026-11-12-todo-batch-index.md](../../../99-archive/2026-11-12-todo-batch-index.md)。

## 定了什麼

- 任務卡只寫日期與各站耗時；schema 視圖連 ERD 一起做（紅線、diff、ERD 切換）。
- registry 的 `later` 另存一欄，不再混在 notes 裡。
- plan 分組：索引先定共用介面，組間擁有的檔不重疊，每組最多 3 個 task、估 800 行；`ledger.js --plan <index> lint` 照這些規則擋。
- 流程圖四種（stage 路線、hook 順序、每站 agent、gate 檢查）由 `lib/flows.js` 生成，嵌進現有頁的標記區，docs-audit 比對防漂移；生成不了的圖標 `hand`。
- 通知與 station 導覽維持 Watch；design class 依使用者決定結案。
- 交棒或 away 期間，排隊的硬停指令一律不跑也不問，留到收工清單（使用者 11-12 的指示，hooks/inject.js 已照做）。

## 量到什麼

- land 的完整套件（含 @slow）：8144 過、0 失敗 @ 75e1e71d。前一次 8143 過、1 失敗：audit 新開的四條 TODO 在 `description` 放了檔案路徑，修掉後重跑綠燈。
- verify 的 fast 全套 7941 過、0 失敗；13 組逐項對 plan，沒有功能列不成立。
- build 第一輪全套 7938 過、3 失敗：兩個是行號釘與引用，一個是 serve 的 fingerprint 測試在並行下偶發紅，之後沒再出現，記成 Watch。

## 在哪裡回頭

- render review 回 `recapture`：任務卡分頁、流程圖、ERD 在 412 寬與淺色主題沒有截圖格，ERD 英文備註塞不塞得下沒有答案。開成 TODO。
- `bench.js` 的 `--cap` 迴圈、`record.js` show 的卡片路徑行、`gatereport.js` 與 `erd.js` 的零連線，都沒有測試。各開一條 TODO。
- audit 沒有派 adversary 與三個程式碼 lens 的 reviewer，只修了四處單行文件。
- 交棒後 merge、刪除與推送都被擋下排進 `queued.sh`，包含把 `fk/605f7e5a` 合回 main。
