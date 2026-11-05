# Build 收尾

- scripts/input-check.js +29/-2 — 印出每個 stage 注入區塊的字元數（對照 2,400 上限）與 orient.js 輸出大小，量不到時印 `not measured`
- lib/map.js +11/-1、scripts/map.js +3/-3 — map.md 帶 `generated at HEAD <hash>`，不再宣稱 `cannot be stale`
- tests/input-check.test.js +22、tests/map.test.js +25 — 新增測試
- docs/01-guide/scanners.md +2、docs/90-agent/reference/documents.md +2/-2 — 說明與行號引用更新

done: 1 of 1 — 只有一組，無 plan 帳本
docs-check: 本次改動造成的缺漏為 0。殘留 7 筆 gone/moved/past-end/long-sentence 等皆在未動到的頁面（本次未改 `lib/render.js`、`skills/fankeel/SKILL.md`）；`registry.md:43-44` 的 `scripts/map.js:39 carries no quote` 在 BASE 即存在。

收尾三件事都在 ce315a44 上跑過：快速套件 6434 通過、0 失敗；整段 65b17a91..ce315a44 的 reviewer 回 `clean`（含先前沒有 reviewer 的 windowsHide 與行號引用兩個 commit）；docs-check 如上。reviewer 未實際執行測試，套件由我跑。

deferred: map.md 比對 HEAD 再決定是否重跑（skill 文字改動）依 survey 留作 TODO；cmdStart 表頭大小因 task.js 不呼叫 renderInit 而未量。

你選了留在 Build，所以補上 cmdStart 量測：scripts/input-check.js 在暫存 registry 實跑 `task.js start` 並印出其輸出大小（量不到印 `not measured`），tests/input-check.test.js 加兩個測試，docs/01-guide/scanners.md 加一句。已提交 ce315a44..c3d31947；reviewer 回 `clean`；快速套件 6436 通過、0 失敗（在提交前的同一份工作樹上跑）。

reads:
scripts/input-check.js — 新增的注入區塊輸出，驗證時看實際輸出
lib/map.js — headHash 與表頭的 HEAD hash
tests/input-check.test.js — 新測試是否真的會因行為移除而變紅

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : cmdStart 量測已補上並提交，進驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"input-check 現在量 hook 區塊、orient.js 與 task.js start 三項；套件 6436 通過、reviewer clean。"},{"label":"Stay in Build","description":"還有要在 build 補的項目，請說明是哪一項。"},{"label":"暫停","description":"先停在這裡，之後再回來驗證。"}]}],"next":"Verify：重跑 input-check 實測輸出，確認三項量測、map.md 的 HEAD hash 與測試會變紅。"}
```
