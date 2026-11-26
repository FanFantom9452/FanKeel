# Verify 第二輪 — design-31 scenes 欄

結論：上一輪我找到的 3 條壞測試與 ledger lint 擋舊設計檔的問題都已修好；fast suite 剩 7 條紅，這 7 條在基底 bf7ab47fc 也同樣是紅的，所以不是這個分支造成的。可以進 Land。

```
$ npm run test:fast   （worktree，HEAD a42e0d3d7）
ℹ tests 8006 / ℹ pass 7990 / ℹ fail 7
$ npm run test:fast   （基底 bf7ab47fc，用 git archive 解到 scratch/base）
ℹ tests 7998 / ℹ pass 7967 / ℹ fail 22
```

兩份輸出的紅項我各取 `✖` 行去重後比對：分支獨有的紅 = 0 條；分支的 7 條紅全部也在基底出現。

分支剩下的 7 條紅（皆基底同紅）：
- a held port rejects well inside 60s and names EADDRINUSE（連接埠被占用）
- ask skill handles away: one image answered…（ask skill 文字）
- ask swaps nouns for verbs on open-ended questions only（ask skill 文字）
- every docs/ page that cites a sources.md report is in that row's Cited by（sources-doc）
- no test file but tests/tmp.js takes a scratch directory with mkdtemp（`tests/bench-foreign-runner.test.js` 184、198 行的 mkdtemp，基底就有，這個分支沒碰）
- the committed seen.md is current
- the section links the decision, names only paths on disk, and the page passes docs-check

```
$ node --test tests/design-scenes.test.js（adversary 與我各驗一次）  → 8/8 通過，含一次真實 ledger lint 子程序
$ wc -c skills/fankeel-design/SKILL.md → 22193（上限 22200）
$ node scripts/design-traits.js --scene bogus,auth → 印 bogus，exit 1；--scene auth,none → exit 0
$ node docs-check.js → 只有舊頁既有提示
```

- scenes 欄、詞表、--scene、5 條 lint — held
- 舊設計檔不被 ledger lint 擋（提醒行與缺欄行只列出、exit 0，真 finding 仍 exit 1）— held（scripts/ledger.js:1059-1065；adversary 另查：只有 sceneFindings 產生這兩種開頭，沒有別的呼叫端解析 lint 輸出）
- 上輪 3 條壞測試 — 2 條 held（design-guide 5/5、docs 56/56）；tmp.test.js:54 仍紅，但原因是基底就有的 bench-foreign-runner.test.js，不是這個分支，所以不算這次的缺陷
- fast suite 全綠 — did not hold（7 紅，0 條由此分支造成）
- docs: none（documents.md 已改成 411）
- fixed here: none，沒有 docs-only 修正，所以沒有 commit 檔
- adversary: 一次 fankeel-reviewer。它挑出「tmp.test.js:54 仍紅」，我查證是基底既有，不送回 build。它另指出一個小風險：design-scenes.test.js:66-76 暫寫 overlay.md，若別的測試恰在那幾毫秒讀 skills/ 目錄可能 ENOENT；測試被強殺時也會留下卡片。已列入風險，不阻擋。
- 未做：沒派 mutator，所以「測試能否失敗」靠 adversary 讀測試；基底是 git archive（沒有 .git 與 node_modules），所以基底有 15 條額外紅是環境造成，我只拿「分支的紅是否都在基底」這個方向作結論，沒有證明那 7 條在完整 checkout 上也一樣紅。

## 上游對照

| 上游 path:行 | 證據 |
|---|---|
| 判決 :313-331 詞表 14 詞加 `none`，一次定下 | lib/designtraits.js:16 `SCENES`（15 項）；tests/design-scenes.test.js:104 詞表與 README 一致，8/8 通過 |
| 判決 :333 沒有卡片的詞照樣可填、不載入東西 | lib/designtraits.js:86-87 只在 `scenes/<詞>.md` 存在時才輸出；tests/design-scenes.test.js:56 |
| 判決 :337-345 scenes 是流程表最後一欄，不新增區塊，欄位說明放步驟檔 | lib/plantasks.js:728-730 以表頭找 `scenes` 欄；skills/fankeel-design/SKILL.md:102 只加一欄與連結，SKILL.md 22193 位元組（上限 22200） |
| 判決 :345 nature:、kind:、## Use 不動 | git diff 只改 lib/designtraits.js 新增詞表與 `--scene`，沒有改 nature/kind 解析；kind 只多 KIND_SCENE 單向推導 |
| 判決 :349-352 lint 1：空格或未知詞報錯 | lib/plantasks.js:754-756；tests/design-scenes.test.js:24 |
| 判決 lint 2：步驟字面有對應詞而 scenes 缺則提醒 | lib/plantasks.js:759；tests/design-scenes.test.js:31 |
| 判決 lint 3：入口 kind 推得場景而 scenes 缺則提醒 | lib/plantasks.js:764；tests/design-scenes.test.js:38 |
| 判決 lint 4：`--scene` 未知詞報錯、exit 1，不靜默丟掉 | scripts/design-traits.js:23-28；tests/design-scenes.test.js:56（實測 `--scene bogus,auth` exit 1） |
| 判決 lint 5：一條測試釘住卡片清單、行數上限、來源標籤 | tests/design-scenes.test.js:104；卡片尚未寫，迴圈目前零次（設計延到 design-24，已列為已知缺口） |
| 判決 :349 之後 提醒不擋 | scripts/ledger.js:1059-1065；tests/design-scenes.test.js:50、:91 |
| 判決 :409-421 使用者四題都照判官假設（先寫 4 張卡、衝突規則先照現有） | 本任務沒寫任何卡片，只做欄位、詞表與檢查；沒有改現有規則 |
| 使用者原話（design-31.md）：「好 把 13 條開成 TODO」 | 本條是 design-31 的 TODO；done when「5 條檢查各有會失敗的測試、node --test 通過」：5 條對應測試如上，adversary 與我皆跑過 design-scenes 8/8 |
| 使用者原話：現有 design.md 解析測試照常通過 | fast suite 7 條紅皆基底同紅，其中沒有 design 解析測試；tests/design-guide.test.js 5/5、tests/plan-flows.test.js 通過 |

reads:
.fankeel/build/task-20261126T170645/scratch/fast2.txt — 分支 fast suite 完整輸出
.fankeel/build/task-20261126T170645/scratch/base-fast.txt — 基底輸出
tests/design-scenes.test.js — 66-76 暫寫卡片
scripts/ledger.js — 1054-1065 註記分流

```json gate
{
  "plain": {
    "done": "我重跑了 fast suite，也在這個分支的基底提交 (commit bf7ab47fc) 另外跑了一次，逐條比對紅項，並派一位 adversary 重查。",
    "result": "分支剩 7 條紅，全部在基底也是紅，分支獨有的紅是 0 條；上輪的 lint 問題與兩條壞測試已修好。",
    "decide": "要你決定：現在進 Land，還是先停下。",
    "risk": "基底是 git archive 解出的，沒有 .git，所以只證明分支的紅都在基底出現；沒派 mutator；design-scenes 測試暫寫 overlay.md 有極小的競態風險。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 流程表 scenes 欄驗過了，進 Land 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 Land；fast suite 剩的 7 條紅在基底同樣是紅，不是這個分支造成。"},
        {"label": "Stay in Verify", "description": "留在 Verify，例如再派 mutator 驗測試能否失敗，或在完整 checkout 上重跑那 7 條。"},
        {"label": "Back to Build", "description": "回 Build 讓測試不再暫寫真實的 scenes/ 目錄，需要 design-traits 能指到別的資料夾。"},
        {"label": "暫停 Verify", "description": "先停在這裡，不做任何改動。"}
      ]
    }
  ],
  "next": "分支獨有的紅為 0，剩 7 條紅在基底同紅；等你決定進 Land。"
}
```
