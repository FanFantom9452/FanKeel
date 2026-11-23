# 第二輪 verify 報告：handoff-upstream（TODO handoff-5）

結論：四項退回的修正都成立，可以進 audit。唯一的缺口是冷讀重跑回覆被 reader 截短，`tally` 是跑在截短版上的；另外沒派對抗審查者。

```
$ node scripts/suite.js --session <id> --fast --root F:/ymlab/fankeel
suite: 7519 pass, 0 fail @ aaae5f2f
```

```
$ node scripts/upstream.js tally scratch/reply3.txt --upstream 判決107 --upstream 判決108
cold read: 16 MISSING, 3 CHANGED, 0 bad cite
```

```
$ node --test tests/task-upstream.test.js （每次改一行，改完手動還原）
原始 18 過 0 敗；四次變異各 17 過 1 敗，git diff --stat 還原後為空
```

- 離開 design 會讀冷讀回覆並重算 — held。把 scripts/task.js:1121 的無判定檢查整句關掉，「空回覆 0 MISSING 0 CHANGED」測試變紅；拿掉 OK 行放行子句，測試也變紅；數字不符、壞引用兩個案例只靠 build-2 的測試，我沒另外變異（數字不符那條變異沒跑）。
- words-only 的 TODO 在 survey／design／verify 離開時被擋 — held。把 scripts/task.js:1091 的 `!up.words.length` 拿掉，「a TODO with words and no judgement still holds verify and design」變紅。
- docs/02-architecture/layout.md 列出 scripts/upstream.js（第 146 行）與 lib/upstream.js（第 134 行）— held。
- 冷讀重跑（spec §8）MISSING > 0 — held，但有限制。我用 `upstream.js brief` 對判決 107、108 與 ask-4 草稿產生 brief，派一位 sonnet reader。它回覆時自行截短到約 3000 字，把相鄰的 MISSING 併成範圍，所以我存檔的 reply3.txt 是我依它的回覆還原成完整路徑的 19 行（16 MISSING、3 CHANGED），`tally` 的 0 bad cite 只代表這 19 行的引用都在上游；完整逐條回覆沒有取得。並列：原冷讀 21 MISSING／7 CHANGED（handoff-5 記 16／7）；build-2 手數 33／0；本輪 tally 在截短版上 16／3。新 brief 不再讓 reader 回 0。
- 新 task.js 測試是否真的會變紅 — held。build-2 說沒觀察到的 OK 行測試與 words-only 測試，這輪各變異一次，都變紅（測試名見上）。
- `todo.js new --from` 會不會對片段關鍵字過度拒絕 — 有，did not hold 的是精準度，不是功能。`upstream.js negations` 對 ask-4 草稿回報 23 行，其中「靠」「每次問」「圖可不可以進 git」「這件要不要保價」這類片段，或問句裡的「要不要」，不是真正的規定。「一題多選」「It never opens the gate」是真漏。我沒用 `todo.js new` 本身跑，因為它需要設好的 todo 資料夾，改跑它用的同一個 `negations` 函式。
- docs: none（layout.md 已補）。docs-check 沒有新 finding；它列的 166 筆是舊的「無引文」提示。
- fixed here: none。
- adversary: 沒派。我這輪沒有開對抗審查者，也沒有 `lenses.js` 與 verifier 分派；這不是它「什麼都沒找到」。
- 範圍外：mutator 第一次用 `isolation: worktree` 失敗（那個副本取自 main，沒有這個 task 的檔案），改成在 task worktree 逐個跑；沒改動留下。

reads:
.fankeel/build/task-20261123T160542/scratch/reply3.txt — 冷讀回覆（截短還原版），tally 輸入
.fankeel/build/task-20261123T160542/scratch/neg.txt — ask-4 草稿的 23 行 negations 輸出
scripts/task.js — 第 1085-1130 行，離開 design／words-only 的檢查
lib/upstream.js — `negations` 的關鍵字切法（片段過度拒絕的來源）

## 上游對照

判決 107、108 是這個 task 的冷讀測試材料（ask-4 草稿拿它們逐條對），不是這個 task 要實作的規定；所以下面列的是使用者在 handoff-5 的原話與它列的四個要查的問題，各自對到這輪的證據，再加兩條判決裡冷讀抓到的例子。

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/todo/handoff-5.md:8（使用者原話：每層 LLM 都會漏細節） | 冷讀重跑 16 MISSING、3 CHANGED（scratch/reply3.txt，tally 0 bad cite）：新 brief 不再回 0 |
| docs/90-agent/todo/handoff-5.md:15（每個換手點都有同樣的流失） | scripts/task.js:1086-1130 在 survey、design、verify 離開時檢查；words-only 變異（task.js:1091）變紅 |
| docs/90-agent/todo/handoff-5.md:19（問題 2：哪幾層有對回上游的檢查） | 離開 design 讀冷讀回覆並重算；空回覆變異（task.js:1121）變紅，OK 行變異變紅 |
| docs/90-agent/todo/handoff-5.md:20（問題 3：冷讀放在哪幾層、成本） | 本輪跑一位 sonnet reader；成本沒另外量 |
| docs/90-agent/todo/handoff-5.md:21（問題 4：verify 該對最上游） | 本報告這張表就是對判決與使用者原話；stage audit 因缺這張表被擋，驗證檢查有效 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:138（不用一題多選） | 冷讀重跑列 MISSING（reply3.txt）；negations 也列出（scratch/neg.txt） |
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:153（It never opens the gate） | negations 列 MISSING（scratch/neg.txt）；ask-4 草稿確實沒寫 |

```json gate
{
  "plain": {
    "done": "我重驗四項修正：跑了快速 suite、冷讀 brief 與 tally、三個新測試的變異，還對截圖留存那份 TODO 草稿跑了 negations；派了 1 位 reader 與 4 位 mutator（皆 sonnet，第一輪 mutator 因副本取自 main 失敗後重派）。",
    "result": "快速 suite 7519 過、0 敗；三個變異都讓對應測試變紅；tally 在截短回覆上算出 16 MISSING、3 CHANGED、0 壞引用。",
    "decide": "是否接受進 audit，並把 negations 對片段關鍵字過度拒絕這點留作後續。",
    "risk": "reader 回覆被它自己截短，tally 不是完整逐條回覆；沒派對抗審查者；數字不符的檢查沒做變異；negations 對截圖留存草稿有 23 行，其中不少是片段。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 換手｜四項修正都成立，帶著上面三個限制進 audit 嗎？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：四項修正與變異都成立，片段關鍵字過度拒絕與完整冷讀回覆留給 audit 或後續 TODO 處理。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：我補派對抗審查者，並要 reader 把完整逐條回覆寫進檔案再 tally 一次。"
        },
        {
          "label": "Back to Build",
          "description": "回 build：先把 negations 的關鍵字切法改得不再把片段當規定，再重驗。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從這份第二輪 verify 報告接手。"
        }
      ]
    }
  ],
  "next": "第二輪 verify 完成，等你決定進 audit、留在 verify、回 build 或暫停"
}
```
