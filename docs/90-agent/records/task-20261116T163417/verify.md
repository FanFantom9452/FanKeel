# verify：station-react 有一類失敗是本任務造成的，退回 build 修

結論：快速套件 37 個失敗裡，我確認 12 個是本任務造成，其中 2 個已在這裡用 docs 修正，10 個 station-ui `.test.ts` 要回 build。其餘不是本任務造成，不阻擋 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 1f5af144-0c0f-4025-9cec-3eaa2275ed4f --fast
suite: 8856 pass, 37 fail @ 4a308cf6 — workers: 31 — halved for 1 other active session
```
這次輸出與 build 的數字完全相同，而且 HEAD 沒變，我不確定它是重跑還是沿用；我另外單獨重跑了兩個已修的測試，才當證據。

```
$ node --test --test-name-pattern="as many pages|lifetime table" tests/contract.test.js tests/docs.test.js
ℹ pass 2   ℹ fail 0
```

## 逐項歸因（比對 16e4eed85；我用 git archive 解開到 scratch/pre 跑，但該副本沒有 .git 與 .fankeel，凡靠 git tracked 檔案或 .fankeel 的測試在那裡是空轉，所以那幾項改用 git 檔案內容比對）

- 10 個 station-ui\src\lib\*.test.ts（ERR_MODULE_NOT_FOUND）：本任務造成。這些檔案在 a39d7cbf0（11-17，晚於 16e4eed85）才新增，是 vitest 寫法（`import { vi } from 'vitest'`），`node --test` 在 Node 24 會把 `.test.ts` 也撿起來執行。計畫前沒有 `.ts` 測試，所以不可能先紅。→ build。
- 1061 docs/README.md 頁數：本任務造成（新增 docs/03-decisions/2026-11-17-station-react-cutover.md，使 docs/ 由 37 頁變 38 頁）。已修，commit 檔見下。
- 1557 `.fankeel/app.js` 生命週期：本任務造成（a4adbd0c1 在 .fankeel/.gitignore 加了 app.js、app.css）。已在 documents.md 第 193 行把兩者併進 station 副本那一列。
- 4930 fankeel-land SKILL.md 33309 > 32100：不是本任務。16e4eed85 時 32072 bytes，是 95813489c `fix(land)` 長到 33309，本任務觸及檔案清單沒有它。
- 5080 profile-4 / title-6 / todo-9 的 description 帶路徑：不是本任務造成，是計畫前就紅。16e4eed85 的三個檔都已有 lib/guard.js、hooks/title.js、tests/source.test.js，tests/source.test.js 也沒變。（build 說 profile-4 是 S5 寫的，其實 7de36d630 早就有。）
- 5082、5083 sources.md；8303 prose-1 過期引用：計畫前就紅（scratch/pre 跑出同樣失敗，這三項不靠 git，可信）。
- 4767 seen.test：docs/90-agent/reference/tiktok-sources.md 是別的 session 的未追蹤檔，非本任務。
- 2800：build 判為機器上其他 node 程序汙染；tests/tmp-clean.test.js 在 pre 全綠，我沒能重現，未判定。
- 約 20 個舊頁測試（711、6506…6986、5077 等）：由被拒的舊頁刪除造成，仍排隊在收工清單；刪除後它們才會綠，這是已知，不是缺陷。
- tune 托盤 render 判定：評分沒有新截圖，這點屬實（render-s4-2b.txt 自己寫「reviewer did not re-shoot」）。但它的實質主張成立：d3f04bdb1 的 diff 沒有動 `.fk-live-btn` 規則，只是行號從 256 移到 287，規則本身（無 `white-space`）前後一樣，所以 412 換行是既有問題。這是 diff 證據，不是新圖；原先 s4-2-412 的截圖仍在 scratch。

## 兩個要記錄的發現（不在計畫內）
- 手機 `接手` 鈕（`POST /phone/attach`）漏了：舊 assets/station/mobile.js:2314 有，lib/peers.js:170 還放行，新的 station-ui/src 完全沒有 `phone/attach`。切換後手機無法接手 session。
- Composer 送出被拒就清空輸入：Mobile.tsx:542 的註解自己承認 Composer 在呼叫 onSend 時先清空草稿、onSend 無回傳，只能在下方以註記顯示沒送出的字；使用者要重打或複製。

## 其他
- assets/station-v2/app.js、app.css 為決定下的未提交重建，tests/station-v2-bundle.test.js 只對它們綠；不放進 commit 檔，land 前要確認它們被處理。
- docs-check 輸出只剩 todo 條目的舊式引用（如 wait-2.md:21），不是本次修正造成。

## 本階段結果
- 1061、1557 修了 — held
- 10 個 .ts 測試 — did not hold → build
- docs: 無其他頁被這次修正弄假
- fixed here: docs/README.md:9、docs/90-agent/reference/documents.md:193，docs-check 無新增問題
- adversary: 沒有派。我沒有跑 adversary 與 security 角度，這是這一關沒做完的部分，原因是我先把工作花在歸因上；請留意。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 10 個 .ts 失敗的完整訊息
package.json — test 與 test:fast 的 node --test 呼叫，要排除 station-ui 的 .test.ts
station-ui/src/components/Mobile.tsx — /phone/attach 缺口與 Composer 清空草稿
lib/peers.js — 仍放行 /phone/attach

```json gate
{
  "plain": {
    "done": "我逐項比對計畫開始前的提交判斷 37 個失敗誰造成，並用 fixer 修了兩個 docs 頁。",
    "result": "10 個 station-ui .test.ts 與頁數、lifetime 兩項是本任務造成，後兩項已修；其餘為先前已紅或舊頁刪除排隊中。",
    "decide": "是否退回 build 讓 node --test 不再撿起 .test.ts，並補手機 /phone/attach 與 Composer 送出被拒不清空輸入。",
    "risk": "我沒派 adversary，也沒有重現 2800；app.js、app.css 仍未提交，276 個舊頁刪除仍排隊。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，10 個 .ts 測試是本任務造成的，退回 build 嗎？",
      "options": [
        { "label": "Back to Build (Recommended)", "description": "讓 node --test 不再撿起 vitest 的 .test.ts，並補手機 /phone/attach 與 Composer 被拒不清空輸入。" },
        { "label": "Stay in Verify", "description": "先留在 Verify，補跑 adversary 與重現 2800，再決定。" },
        { "label": "Go to Land", "description": "帶著 10 個 .ts 紅進 land；land 要求整套綠，會被擋下。" },
        { "label": "暫停", "description": "先停，由你看過歸因再決定。" }
      ]
    }
  ],
  "next": "10 個 .ts 測試是本任務造成，退回 build 修；兩個 docs 頁已修待提交。"
}
```
