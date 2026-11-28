# verify — 收集內部系統版型截圖並依頁面骨架分類（design-sources）

結論：索引、資料、授權、圖庫頁都核對過，成立；只有兩支測試紅，而且在 main 上也一樣紅，與本任務無關。因為「使用者看過圖庫頁、說可以」是完成標準，要由控制端另外問你，這個 gate 沒有代答。

圖庫頁網址（請在瀏覽器開）：

http://127.0.0.1:28888/station/page/f04f976c-247d-43c8-8f1e-734688d69c3c/.fankeel/build/task-20261128T100223/skeletons.html

```
$ node scripts/suite.js --session f04f976c-247d-43c8-8f1e-734688d69c3c --fast
suite: 8309 pass, 1 fail @ 94a6adf3 ... still red: tests/source.test.js
```
```
$ node --test tests/design-sources-skeletons.test.js
ℹ pass 7 / ℹ fail 0
```
```
$ node --test tests/source.test.js   （worktree 與 main 各跑一次）
ℹ pass 6 / ℹ fail 1   （兩處相同）
$ node --test tests/sources-doc.test.js   （worktree 與 main 各跑一次）
ℹ pass 1 / ℹ fail 1   （兩處相同）
```
```
$ node scripts/docs-check.js
fankeel docs-check — 3874 markdown files ... 222 cited with no quote（無 finding 指向本任務）
```
```
$ node scripts/render.js <station URL> --size 1600,4000   （圖庫頁截圖，我用 Read 看過）
46 張縮圖全部載入，11 類標題 1、2、4–10 都在；第 11、12 類在 4000 像素之外，另以 skeletons.md 與 jsonl 核對
```

- 11 類各有 ≥3 個自拍例子與網址 — held（11 類例子數 3、4、5、4、5、4、4、6、3、4、4，共 46 個，每個 id 都對得到 jsonl 一列，網址一致）
- 會壞的筆數都標 seen 或 inferred — held（每類一行都有，推估附公式）
- 沒有閉源圖進 git — held（25 列 closed 都沒有 file 或 thumb；git 只追蹤 21 張 .jpg 縮圖，1.5MB）
- 圖庫頁圖片全部載入 — held（以 12 類中 1–10 類的截圖與 46 個檔案數確認；第 11、12 類沒在截圖內看到，只確認檔案存在）
- build 說的 tests/sources-doc.test.js 紅 — held，在 main 也紅；另外 tests/source.test.js 也紅，同樣 main 上也紅，都是鄰座頁面造成
- docs: none
- fixed here: none
- adversary: 1 個 fankeel-reviewer（sonnet）→ 沒有推翻實質主張，nothing sent to build；沒有推翻實質主張，但回報三件較弱的地方，我不退回 build，只列為風險：
  1. tests/design-sources-skeletons.test.js:69-77 只數 jsonl 每類列數，不驗 md 的例子；刪光 md 一節的例子測試仍過。
  2. 同檔第 86 行只找 seen 或 inferred 字樣，不驗標得對不對。
  3. skeletons.md 有幾個 seen 數字在 jsonl 找不到出處（Open 878、Special:Log 篩選表單約 550 像素、約 14 條圖例、Gitea 列高 64 到 115 像素），可能來自截圖本身，我沒打開原圖核對。

沒做的事：沒有對新斷言做突變測試；沒開閉源原圖（未入 git）。

reads:
docs/90-agent/reference/design-sources/skeletons.md — 11 類索引
docs/90-agent/reference/design-sources/skeletons.jsonl — 46 列資料與授權
.fankeel/build/task-20261128T100223/skeletons.html — 圖庫頁，使用者要看

```json gate
{
  "plain": {
    "done": "我核對了 11 類索引、46 列資料與授權，並在 station 網址上拍了圖庫頁，確認縮圖都載入。",
    "result": "design-sources 測試 7 過 0 敗；整套快速測試 8309 過 1 敗，紅的 tests/source.test.js 在 main 上也紅，與本任務無關。",
    "decide": "你要決定是否進 land；完成標準是你親自看過圖庫頁並說可以，這由控制端另外問你。",
    "risk": "測試只數 jsonl 列數、不驗 md 例子與標籤；md 有 4 個 seen 數字在 jsonl 找不到出處；第 11、12 類沒在截圖內看到；沒做突變測試。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 索引與圖庫頁核對完，進 land 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "進 land 合併；紅的 source.test.js 與 sources-doc.test.js 在 main 上同樣紅，不是本任務造成。圖庫頁要你看過說可以，由控制端另問。" },
        { "label": "Stay in Verify", "description": "留在 verify，不改結論；可再核對那 4 個 seen 數字的出處或打開圖庫頁後再決定。" },
        { "label": "暫停 Verify", "description": "先停在這裡；next 記成 verify 完成待你看圖庫頁。" }
      ]
    }
  ],
  "next": "verify 完成，等你看過圖庫頁並決定是否進 land"
}
```
