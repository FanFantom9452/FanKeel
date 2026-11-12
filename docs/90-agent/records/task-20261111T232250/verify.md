# Verify：TODO 大批次

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 605f7e5a-... --fast --root F:/ymlab/fankeel
suite: 7941 pass, 0 fail @ fac4766d — workers: 31 — halved for 3 other active sessions

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js   (修完後)
14 references that no longer resolve   (其中 moved 只剩 3 條，其餘 11 條是舊 task 目錄連結)
```

結論：程式與 spec 九節大致成立，但有兩件事要回 build：真瀏覽器渲染沒有一張有效的圖（render reviewer 回 `recapture`），以及 `--cap` 迴圈與 socket 零連線兩項沒有測試。全套（fast）綠燈；build 時那個不穩的 serve 測試這次沒有失敗。

派工：13 位 verifier（每組一位，A 到N 除 L，agent 檔釘的模型）、1 位 reader 查 serve 測試、1 位 adversary、1 位 render reviewer、1 位 opus 確認者、2 次 opus fixer。

- 13 組逐項對 plan：A 13 成立、B 13、C 17、D 19、E 28、F 17（1 不成立）、G 17、H 15、I 16、J 16、K 15、M 17、N 11；沒有一列 did not hold 屬於功能缺陷。 — held（F 一列見下）
- F 組 `staleWhy` 在程式是物件 `{migrations, migrated, snapped}`，但 index.md:24 與 f-redline plan 還寫 string — did not hold（文件漂移，行為是刻意的）
- 全套 — held，但是 fast 紀錄：@slow 檔沒跑，land 會拒絕 fast 紀錄；`tests/source.test.js` 在 HEAD 之後沒有紀錄 — 未檢查
- serve「fingerprint 不符則重啟」不穩 — 根因判斷（約 65%，沒有重現）：測試在 tests/serve.test.js:394 立刻呼叫 `ensureServe`，探測逾時 1000 ms（lib/serve.js:176），負載下回 `busy` 而非重啟；同檔 `answering()` 已為 flaky-5 這樣處理，這個測試沒用。建議修法：先 `await answering(...)`，`probeMs: 3000`、`until` 放寬到 5 秒。
- 真瀏覽器渲染 — did not hold：render reviewer 回 `disposition: recapture`，完整設定超過 540 秒上限只重拍了 station 格；fixture 伺服器 28890 沒開；f-gate 與 schema 的圖早於 326a05379；render.json 沒有任務卡分頁、流程圖、ERD 412 寬、淺色主題的格。ERD 英文備註塞不塞得下仍是未答。

docs: `docs/90-agent/reference/station.md:1177`（`flow:<name>` 已無出處）、`docs/90-agent/reference/improvement-brief.md:1053`（lib/registry.js:512 無 `touch`）、`docs/90-agent/todo/model-3.md:12`（lib/stages.js:773 無 `model`）仍過期，加上 index.md:24 的 `staleWhy`；超過這裡兩頁的上限，交 build。
fixed here: `docs/90-agent/reference/collisions.md:204`、`docs/90-agent/reference/subagents.md:58`（引文補上 `!scratchOnly(command)`），docs-check 重跑後這兩條已清（過程中第一次修引入的 `guard.js:129` 引文錯位，第二次修好）。
adversary: 一位 opus 確認後 5 條 CONFIRMED、1 條 PLAUSIBLE、0 條駁回：
- `scripts/bench.js` 的 `--cap`（150、176、395 行）只有純函式 `capStop` 有測試，迴圈、`stopped.txt`、`left < 0.5`、loc 失敗都沒測；這是兩個付費實驗唯一的花費護欄 → build
- spec「整個測試程序不開 socket」只有 tests/schema-redline.test.js:190 一處監聽，`lib/gatereport.js`、`lib/erd.js` 沒有 → build
- `scripts/record.js:752` 的 `show` 任務卡路徑行沒有測試 → build
- `staleWhy` 型別與 index/plan 不一致 → build（改文件）
- render.json 缺格、圖過期 → build
- fast 紀錄（PLAUSIBLE）→ land 前要跑全套
Security、silent-failure、comment 三個 lens 沒有發現。station.js blast radius 的 41 個呼叫者，adversary 只讀了 diff（只加 `'card'` 分頁）並跑相關測試，沒逐檔讀。

要使用者在場才能做的三件事沒有跑（依指示不無人值守執行）：entry-4 在真 gate 頁面點標記；M 組兩個付費實驗（各 `--cap 15`，見 build-g8.md）；N 組 Task 3（在 2.1.322 重現 stage-agents-10，見 build-g60.md）。另 spec 第 6 節的手繪圖數（19 對 J 組算的 18 加 4）沒有任何一列對帳。

reads:
- .fankeel/build/task-20261111T232250/scratch/render-verify.md — 沒有寫成檔（reviewer 無 Write），重拍條件見上面「真瀏覽器渲染」；build 要補 render.json 的格
- .fankeel/render.json — 補任務卡分頁、流程圖、ERD 412 寬與淺色的格
- scripts/bench.js — `--cap` 迴圈要補測試
- tests/serve.test.js — 第 377 到 411 行不穩測試
- docs/90-agent/plans/2026-11-12-todo-batch-index.md — 第 24 行 `staleWhy` 改成物件
- docs/90-agent/reference/station.md — 第 1177 行過期引用

```json gate
{
  "plain": {
    "done": "13 組逐項對 plan 驗證，跑了 fast 全套與 docs-check，adversary 與 render reviewer 各一輪，並修了兩頁過期的守門引文。",
    "result": "fast 全套 7941 通過、0 失敗；功能列沒有不成立的，但真瀏覽器渲染沒有有效圖（recapture），`--cap` 迴圈與 socket 零連線兩項沒有測試。",
    "decide": "是否回 build 補渲染格、測試與三條過期引用，還是先進 audit；三件要你在場的事（gate 頁面節點標記、兩個付費實驗、子 agent 階段問題在 2.1.322 的重現）何時做。",
    "risk": "ERD 英文備註塞不塞得下、412 寬與淺色主題都沒有看過；付費實驗的花費護欄只有純函式測試；land 前仍要跑含 @slow 的全套。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 大批次，驗證完成，進 audit 嗎？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "功能列全部成立、fast 全套綠燈；渲染重拍、`--cap` 與 socket 測試這幾項記在 audit 之後處理，三件要你在場的事留到收工清單。"},
        {"label": "Back to Build", "description": "先回 build 補 render.json 的格並重拍、補 `--cap` 迴圈與 gate 報告的 socket 測試、修三條過期引用與 `staleWhy` 文件，再重驗；多一圈但渲染有真證據。"},
        {"label": "Stay in Verify", "description": "留在 verify：你現在在場時一起做 gate 頁面節點標記 的真頁面標記，或決定付費實驗與重現實驗。"},
        {"label": "暫停", "description": "先停在這裡；報告、commit 檔與各組證據表都已保存。"}
      ]
    }
  ],
  "next": "Verify 完成：全套綠燈，渲染與 cap 測試待補，進 audit 或回 build。"
}
```
