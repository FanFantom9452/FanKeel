# build — 收集內部系統版型截圖並依頁面骨架分類（design-sources）

- docs/90-agent/reference/design-sources/skeletons.jsonl (new) — 46 張截圖、11 類，每列含授權與縮圖路徑
- docs/90-agent/reference/design-sources/skeletons.md (new) — 11 類骨架索引，會壞的筆數標 seen 或 inferred
- docs/90-agent/reference/design-sources/skeletons/*.jpg (new) — 21 張開源產品縮圖（寬 1000，共 1.5MB）；25 張閉源圖不進 git
- docs/90-agent/reference/design-sources/skeletons-html.js (new) — 生成 station 圖庫頁 `.fankeel/build/task-20261128T100223/skeletons.html`
- tests/design-sources-skeletons.test.js (new) — 列數、縮圖、各類欄位與例子數；紅綠各有 red-when
- docs/90-agent/reference/design-sources/build.js +1 — 來源表加 `[skeletons]` 一列；design-sources.md 由它重新生成

done: 6 of 6 — 檔案表六列都做完；第一個 commit 範圍 6fb99c9fa..6d870a9e2 已提交；審查後修正（8 個檔案）的 commit 檔已寫好但尚未提交
docs-check: clean（無 finding）；tests/sources-doc.test.js 紅，原因是別人的頁面 docs/90-agent/judgements/2026-11-28-template-first-design.md，與本任務無關
task-check: none
listed: none
deferred: 瀏覽器啟動在交棒後被擋，opensearch Discover、zulip、refine、open.rocket.chat 沒拍；第 3 類只拍到 2 張，已併入第 2 類；raw/ 裡多餘 PNG 沒刪（刪檔被擋），都記到收工清單

測試：design-sources 三支共 25 過 0 敗。新增斷言我沒有真的做突變，只讀過斷言。

審查：fankeel-reviewer 回 5 點（Trello 筆數不一致、來源名稱重複 [skeletons]、閉源圖沒有測試守門、第 11 類標題寫無限捲動但沒有截圖看得到、輸出路徑寫死），全部修了。第二輪審查沒送。

沒查或較弱的地方：第 1 類只有 3 張且兩張沒有左側欄；第 10 類剛好 3 張；第 8、11 類各有一張較弱。授權多靠 GitHub API 查，Wikipedia 與 MediaWiki 查不到所以標閉源。圖庫頁已生成但我沒在 station 上開過，完成標準要你看過。

reads:
docs/90-agent/reference/design-sources/skeletons.md — 11 類索引，verify 逐類核對
docs/90-agent/reference/design-sources/skeletons.jsonl — 46 列資料與授權
tests/design-sources-skeletons.test.js — proves-it-done 測試
.fankeel/build/task-20261128T100223/skeletons.html — station 圖庫頁，給使用者看

```json gate
{
  "plain": {
    "done": "我拍了 46 張公開 demo 截圖，分成 11 類，寫了索引、資料、圖庫頁產生器與測試，並把 21 張開源縮圖放進 git。",
    "result": "design-sources 三支測試 25 過 0 敗，審查的 5 點意見都修了；審查後修正的 commit 還在等控制端提交。",
    "decide": "你要決定是否進 verify，並到 station 上看過圖庫頁說可以。",
    "risk": "第 3 類只拍到 2 張所以併入第 2 類，第 1 類兩張沒有左側欄，多個候選站在交棒後被擋沒拍，圖庫頁我沒開過。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 收集內部系統版型截圖，進 verify 檢查並看圖庫頁嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "核對 11 類索引與 46 列資料，並在 station 上開 skeletons.html 給你看；交棒後各站走建議選項。" },
        { "label": "Stay in Build", "description": "留在 build 補拍第 1 類或第 8、11 類較弱的例子；但瀏覽器啟動在交棒後被擋，可能拍不了。" },
        { "label": "暫停 Build", "description": "先停在這裡；next 記成 build 完成待你決定是否進 verify。" }
      ]
    }
  ],
  "next": "build 完成，等你決定是否進 verify"
}
```
