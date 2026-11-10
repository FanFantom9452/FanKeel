# Verify 第二輪 — task-20261110T080238

結論：第一輪列的七項缺陷都已關閉，但這一輪找到三項分支自己造成的新紅燈，所以還不能進 land。29 敗中，26 敗在基底（main）上同樣是紅的，與本分支無關；其餘 3 敗只在分支上紅：一項是 documents.md 的行號過期（我已在這裡修好），另兩項（`inject-machine` 與 `map-reading-order`）來自分支自己的提交 a6be73ea4，該提交讓 `lib/registry.js` 的 `rootFor` 內聯 require `profile.js` 與 `station.js`，把原本獨立的 `profile <-> stages` 迴圈併成一個大迴圈。

```
$ node scripts/suite.js --session 45cc0745-3130-4a97-a208-9fa14e363356 --fast --root F:/ymlab
suite: 7352 pass, 29 fail @ 360e6e7a
```

```
$ node --test ... --test-skip-pattern=@slow  （在 F:/ymlab/fankeel-dist 的 main，唯讀）
# pass 7321   # fail 26
名單差集：只在分支紅 3 項；只在基底紅 0 項
```

```
$ node --test tests/inject-machine.test.js tests/map-reading-order.test.js  （各自單跑）
main：pass 10 fail 0 ／ 分支：pass 8 fail 2
```

```
$ node --test tests/docs.test.js （修 documents.md 之後）
ℹ pass 55  ℹ fail 0
```

- 七項缺陷是否關閉 — held：標籤測試改比新標籤（archive-cited 等 43 測試全過）；`lib/docs.js:190-193` 與 `scripts/docs-move.js:184` 保留 `completions`；`moveBucket` 不在 `module.exports`（`docs-move.js:302`）；retro、cross、ZIP 三個寫入端都印 undeclaredLine，且 `tests/bucket-fallback.test.js:152` 有測試；所有 `projectRootsFor` 呼叫端都傳 `warnOnce`（或 judge/record 自己出聲）；land SKILL 與 pipeline.md 涵蓋 `cited` 與三個 `when`；英文標籤已跟上。
- 新測試曾見紅 — held：在 f85af36 解出的基底樹上，project-roots-warn 0 過 6 敗、docs-move 3 敗、bucket-fallback 7 敗。
- 29 敗是否為分支所致 — 26 項不是（基底同紅，多為 sparse checkout 缺 `docs/90-agent/reports` 與 `docs/99-archive`）；3 項是：`lifetime section lists every trackedFiles call site`（已修）、`first machine turn after a compaction gets the full block`、`two loops the graph tools found are on the map`。後兩項的迴圈成因由 adversary 以 `git log -S` 指到 a6be73ea4，我確認該提交只在分支、不在 main；`inject-machine` 的成因我沒追到，只確認它在分支單跑即紅、在 main 單跑即綠，是否同因不明。
- docs: `documents.md:220,233,234` 行號過期，已修；`documents.md:16` 指向 `registry.md#the-registry-field-by-field` 的 gone 在 main 上同樣存在，是舊的，不是分支所致。其餘 gone 皆指向缺的 reports 與 99-archive。
- fixed here: `docs/90-agent/reference/documents.md:220,233,234`（`lib/docs.js:259`、`scripts/docs-move.js:211`、`:238`），`tests/docs.test.js` 55 過；commit 檔 verify-2-commit.md。
- render：render-2.md 兩種語言皆 ship；英文 `v9-page x` 溢出在基底已存在，留給 land 的 TODO，不算缺陷。
- adversary：派 `fankeel-reviewer`（sonnet）一位，打開行號後核對如下。七項修正它都沒能推翻；它指出我漏看 `bucket-fallback.test.js:152`（已採納）；另指出 `lib/todo.js:170-180` 的 `completionsPage` 遇壞掉的 docs.json 仍無聲回預設頁（程式內註解說是刻意，不計為缺陷）；安全透鏡無發現；迴圈成因見上。未開子代理逐字稿。
- 未做：沒有對 `inject-machine` 做修前紅綠比對；快速套件不跑 `@slow`（`--cited` 刪封存的決定性測試）；沒有 per-task verifier（本分支無 ledger 範圍可派）。

reads:
lib/registry.js — :144-150 內聯 require profile.js 與 station.js，併成大迴圈（提交 a6be73ea4）
tests/map-reading-order.test.js — :48 期待 profile<->stages 獨立成行
tests/inject-machine.test.js — :72 單跑在分支紅、在 main 綠，成因未明
lib/todo.js — :170-180 壞 docs.json 無聲回預設頁

```json gate
{
  "plain": {
    "done": "我重跑快速套件與 docs-check，在 main 上跑同一套測試比對，在基底樹上確認新測試修改前為紅，修了 documents.md 三個過期行號，並派一位 sonnet adversary 審證據。",
    "result": "七項缺陷都已關閉；29 敗中 26 敗與 main 相同、不是分支造成，另 3 敗只在分支紅，其中 1 敗已在這裡修好，剩 2 敗要回 build。",
    "decide": "是否把剩下兩個分支造成的紅燈送回 build：registry.js 的內聯 require 把 profile<->stages 迴圈併大，造成 map-reading-order 紅；inject-machine 單跑也紅，成因未明。",
    "risk": "inject-machine 的成因沒追到；快速套件不跑 @slow；todo.js 壞 docs.json 無聲回預設頁未動；若直接進 land，land 跑完整套件會遇到這兩項紅燈。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel-dist : 分支另有兩個新紅燈，是否送回 build？",
      "options": [
        {"label": "Go to Land", "description": "直接進 land：會帶著 map-reading-order 與 inject-machine 兩個只在分支紅的測試合併，land 的完整套件會再遇到，不建議。"},
        {"label": "Back to Build (Recommended)", "description": "回 build：處理 registry.js 內聯 require 造成的迴圈合併（或調整該測試的期待並說明），查清 inject-machine 為何單跑即紅，再回 verify。"},
        {"label": "暫停", "description": "先停在這裡，文件行號修正在 verify-2-commit.md 待提交，兩個紅燈尚未處理。"}
      ]
    }
  ],
  "next": "verify 第二輪：七項已關，另兩個分支造成的紅燈（map 迴圈、inject-machine）回 build"
}
```
