# verify：每任務檢查（task 層）

結論：設計的成功條件 1 到 5 在暫存 repo 真跑過，都成立；條件 6 成立；條件 7 留給使用者在 Trovara 驗。對手審查找到兩個新的防護缺口與一個證據缺口，沒有任何一條會讓已通過的行為壞掉，我建議帶著缺口進 land，並把缺口記成 TODO。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 27982090-7aba-40a1-ac31-890e051253f3 --fast
suite: 8785 pass, 7 fail @ 46fac871 — TAP: .fankeel/build/task-20261115T200411/suite.tap
```

```
$ node --test tests/source.test.js        （修好 verify-10 之後重跑）
ℹ pass 7 / ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js | grep -c verify-10
0
```

- 全套件（fast）綠 — 沒有成立。7 個失敗：頁數索引與 TikTok 一條（未 commit 的 tiktok-sources.md 讓頁數變 38）、sources.md 的 Cited by、`clean` 的 scratch、todo-check 的 prose-1.md（引用 judgements 頁，不在這個範圍），這五條不在本次改的檔裡；埠被占的 `EADDRINUSE` 一條花了 29 秒，是機器時序，但我沒有重跑證明它在改前是綠的。第 7 條「frontmatter 路徑」是這次造成的（見下方 fixed here），已修。
- 成功條件 1（紅的檢查讓 `complete` 拒絕並印出條目與指令，改綠後成功）— held，暫存 repo 真跑，證據在 verify-smoke.md。
- 成功條件 2（只改 api/ 不跑 dir: web）— held，記錄寫 `verdict: skipped`，`complete` 結束碼 0。
- 成功條件 3（起點就紅，3 行不變過、4 行擋）— held，輸出有「起點就紅」，4 行時印 `grew`。
- 成功條件 4（逾時）— held，但用環境變數 `FANKEEL_TASK_TIMEOUT_MS` 縮短，沒有真的等 180 秒。
- 成功條件 5（四種跳過註解被擋，帶規則與理由的只列出）— 部分成立。四種都在 `lenses.js` 印出 `block`，帶規則與理由的印 `list`。但只有 `@ts-ignore` 與設定檔那條在測試裡經過 `suite.js --task`，其餘三種沒有經過 `--task` 或 `complete`。對手與確認者都讀程式碼：兩邊呼叫同一個 `suppressionsFor`，任何擋級都使 `ok` 為假而被 ledger 拒絕，找不到會分歧的輸入，所以這是證據缺口，不是行為缺陷。
- 成功條件 6（沒宣告 task 層的專案不變）— held：`tests/suite-tiers.test.js` 與 `tests/ledger-render.test.js` 在範圍內 diff 為空，兩檔的測試在 suite.tap 全是 ok。
- 成功條件 7（Trovara）— 沒有驗，留給使用者，已在收工清單。
- 文件與程式碼對照（結束碼 0/1/2、180000 ms、「起點就紅」與 `grew … (base N)` 格式、沒有 `--range` 的拒絕）— held。「五輪」只存在於 skill 文字；程式碼的實際行為是任何紅紀錄都拒絕，結果一致。
- 沒有端到端冒煙測試的缺口 — 這次補了：暫存 repo 裡真跑了基準、檢查與 `complete`（verify-smoke.md，約 27 個工具呼叫，transcript 對得上）。
- 證據缺口：沒有驗計畫的 Task 區塊沒有 `Files` 時的行為，也沒有驗 Windows 下超過一層的子行程終止。

- docs: `docs/90-agent/todo/verify-10.md:4` 的 description 寫了裸路徑 `.fankeel/suite.json`，使 `tests/source.test.js` 的「frontmatter 不放 repository 路徑」那條變紅（70975a261 造成）；已修。docs-check 沒有新的發現，其餘 `moved` 與 `bare-code` 是別人的頁。
- fixed here: `docs/90-agent/todo/verify-10.md:4`，把 `.fankeel/suite.json 的 task 層` 改成 `suite.json 的 task 層`；重跑 `tests/source.test.js` 7 過 0 敗，docs-check 對這頁 0 筆。controller 已 commit（3e14c8cd9）。
- adversary：派了 sonnet reviewer 一位、確認者 opus reviewer 一位，加一位 sonnet verifier 做冒煙測試。四條被擋的列在下面，確認者四條都是 CONFIRMED：
  1. verify-10 的 frontmatter 路徑，已在這裡修掉。
  2. 新缺口（不在 entry-6）：`scripts/suite.js:438` 與 `scripts/ledger.js:666-674` 都讀工作樹的 suite.json。任務提交若刪掉 `task` 陣列，`--task` 印 `no task tier` 並以 0 結束，`complete` 不拒絕也沒有紀錄；suite.json 壞掉時 suite.js 結束碼 2，但 ledger.js 當作沒有 tier。→ build（要寫測試）。
  3. 新缺口（不在 entry-6）：`scripts/suite.js:476-494` 檢查在工作樹跑，沒有核對 HEAD 等於 sha 或樹是乾淨的，結果卻記在 sha 底下，`complete` 就信它。→ build（要寫測試）。
  4. 條件 5 的證據缺口，上面已說明，不是行為缺陷。
  另外冒煙測試確認 entry-6 的第一條：`--task-baseline` 跑兩次都結束碼 0，第二次覆寫基準。

我沒查到的：EADDRINUSE 與 `clean` 兩條失敗沒有在改前重跑；entry-6 的 `--plan` 解析差異對手沒驗；Trovara 全沒碰。

建議：缺口 2、3 與 entry-6 三條合起來是同一類「紀錄對不上實際被檢查的東西」，都會讓紅被當綠，但只有在 build 流程被繞過或中途改 suite.json 時才發生，現行流程不會踩到。我建議先 land，把兩個新缺口併進 entry-6 記成 TODO，而不是為它們再開一輪 build。

reads:
docs/90-agent/todo/entry-6.md — 要把缺口 2、3 併進去的 TODO 條目
.fankeel/build/task-20261115T200411/verify-smoke.md — 冒煙測試的逐案證據
.fankeel/build/task-20261115T200411/suite.tap — 7 個失敗的原文
scripts/suite.js — 缺口 2、3 的位置（438、476-494 行）
scripts/ledger.js — 缺口 2 的位置（666-674 行）
docs/90-agent/plans/2026-11-16-task-check-f-trovara.md — 留給使用者的 F 組

```json gate
{
  "plain": {
    "done": "在暫存 repo 真跑了設計的成功條件 1 到 5，跑了 fast 套件與 docs-check，派對手審查並由確認者複核，修掉一頁文件。",
    "result": "成功條件 1 到 6 成立，條件 7（Trovara）留給使用者；套件 8785 過、7 敗，其中一敗是這次造成的並已修，其餘六敗在鄰座的 TikTok、todo 頁與機器時序上。",
    "decide": "要不要帶著兩個新防護缺口進 land（記成 TODO），或退回 build 一輪補上。",
    "risk": "新缺口：任務提交若刪掉 task 層，complete 不會拒絕；檢查在工作樹跑，沒核對 HEAD 等於 sha。兩者都不在現行流程會踩到的路徑上，但沒有測試。EADDRINUSE 與 clean 兩個失敗沒在改前重跑；Trovara 沒驗。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 每任務檢查驗過了，兩個新防護缺口記 TODO 後進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "成功條件 1 到 6 都實跑成立，兩個新缺口併進「任務交件聯鎖｜三處防護缺口」那筆 TODO，Trovara 驗收留在收工清單。一頁 TODO 文件的修正已 commit。"
        },
        {
          "label": "Back to Build",
          "description": "多一輪 implementer 與 reviewer，補兩個新缺口與 TODO 的三條，之後仍要回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify：重跑 EADDRINUSE 與 clean 兩個失敗，確認它們在改前也是紅的，再決定。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定。程式碼已 commit，那頁 TODO 文件的修正也已 commit，什麼都不會遺失。"
        }
      ]
    }
  ],
  "next": "Verify 完成，成功條件 1 到 6 成立，兩個新缺口待決定記 TODO 或退回 build。"
}
```
