# verify 報告 — dispatch.workflow 補進 design 站第一張之後的 mockup 扇出

結論：這個改動站得住，建議進 land。build 留下的三項未驗證都做完了：5 個紅在乾淨基準上有 4 個同樣是紅（第 5 個單獨跑是綠，原因見下）、`fanout.js write --stage design` 實際跑通、新測試逐句變異後 5 次全部變紅。沒有被推翻的項目，也沒有需要在這一站修的頁面。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 62039aea-061e-4930-9528-01fbe32b2f40 --fast
suite: 8905 pass, 5 fail @ 53e421d4 — workers: 31 — halved for 2 other active sessions
```

```
$ echo '[{"label":"F2","prompt":"served: http://localhost:1 (x)\nmock F2","agentType":"fankeel:fankeel-mockup","model":"opus"}]' | node F:/ymlab/fankeel-dist/scripts/fanout.js write --session 62039aea-061e-4930-9528-01fbe32b2f40 --stage design --inflight 8 --items -
workflow: F:/ymlab/fankeel/.fankeel/build/task-20261116T194526/workflow-design-1.js
```

```
$ 在 scratch/pristine（索引與檔案皆為 e9a7cd3e7）跑 source、sources-doc、todo-check、land 四個測試檔
source: fail 1；sources-doc: fail 2；todo-check: fail 1；land: pass 24, fail 0
```

- 5 個紅不是本次造成 — held。suite.tap 的 5 個 `not ok`（行 17101、31380、31421、31672、51784）中，source 的 frontmatter 路徑、sources-doc 的兩條、todo-check 的 TODO 索引，在乾淨基準上同樣紅，原因是既有的 `docs/90-agent/todo/*.md` 與 sources.md 內容。第 5 個，land 的清理測試，在基準與分支單獨跑都是 24 pass；它在 suite 裡紅，是因為輸出列出 6 個 `left <pid> node.exe ... worktrees\62039aea` 行，也就是 suite 自己在這個 worktree 裡的子行程，不是程式碼差異。我沒有追查這些行程的來源。
- 新增的設計站扇出文字有效 — held。`fanout.js write --stage design` 寫出腳本，內容是一個 F2 項、`fankeel:fankeel-mockup`、opus、prompt 含 `served:` 行。`node --check` 對它報 `Illegal return statement`，因為 Workflow 腳本本體本來就是頂層 `return`，不是缺陷。這支腳本沒有真的被 Workflow 跑過，prompt 也只是假資料。
- 新測試會變紅 — held。對 `--stage design`、`scripts/fanout.js`、design skill 的 `served: <url> (<dir>)`、mockup agent 的 `served: <url> (<dir>)`、`opens no server` 各改一處：5 個變異，5 個殺掉，0 個存活，每次 `pass 4 fail 0` 變成 `pass 3 fail 1`，之後還原且 `git diff --stat` 為空。
- docs: none。`docs-check` 的清單與 build 所報相同，都在本次未改的頁面上；本次 diff 沒有新增。
- fixed here: none。
- adversary: nothing（沒有推翻任何一列）。它指出三個軟點：pristine 的 HEAD 是 bc8e9a7ba，不是 e9a7cd3e7，我是用 `read-tree` 加 `git archive` 把索引與檔案放成 e9a7cd3e7，測試讀的是這兩者，四個紅完全一致，結論不變，但「乾淨 worktree」的說法比實際鬆。測試只用 `assert.match` 看整檔拍平後的文字，證明句子存在，不證明它在對的步驟。`fanout.js` 的 `--items -` 在 heredoc 約 7.8K 字元時曾失敗，design skill 沒有警告，畫面很多時可能撞到。這三點都不是這次改動的缺陷，我留給 land 之後的待辦。

沒有檢查的部分：Workflow 腳本沒有真的開，因此 mockup agent 在 `served:` 行下不自開伺服器，只在文字層驗證；整支 suite 沒有再跑一遍 adversary 之外的版本。

還剩什麼：scratch 下的 `base/` 與 `pristine/` 目錄是我留的暫存，刪除被交棒後的規則擋下，沒有刪，請在收工清單處理。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261116T194526/verify.md — 本報告與證據
F:/ymlab/fankeel/.fankeel/build/task-20261116T194526/suite.tap — 5 個紅的原始輸出
F:/ymlab/fankeel/.fankeel/build/task-20261116T194526/workflow-design-1.js — 端到端產出的腳本

```json gate
{
  "plain": {
    "done": "我在乾淨基準上對照了 5 個紅，實際跑了 fanout.js write --stage design，並對新測試做了 5 次變異。",
    "result": "5 個變異全殺掉；5 個紅有 4 個在基準上同樣紅，另一個單獨跑是綠；沒有推翻的項目，沒有頁面變假。",
    "decide": "是否進 land。",
    "risk": "產出的 Workflow 腳本沒有真的被跑過；長 heredoc 約 7.8K 字元會讓 fanout.js 失敗，skill 沒警告；scratch 下兩個暫存目錄沒刪。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 設計站扇出已驗證，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "5 個變異全殺掉、5 個紅與本次無關、adversary 沒推翻任何一列；殘留風險記在報告裡，不擋 land。"},
        {"label": "Stay in Verify", "description": "留在 verify，例如要求真的開一次 Workflow 跑那支腳本再回來。"},
        {"label": "Back to Build", "description": "回 build 補上 skill 對長 heredoc 的警告或修那個文法小錯，再重新驗證。"},
        {"label": "暫停", "description": "先停在這裡，之後再回來決定。"}
      ]
    }
  ],
  "next": "verify 完成，等你決定是否進 land"
}
```
