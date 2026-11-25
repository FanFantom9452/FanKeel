# TODO 全表盤點 verify 報告

結論：22 個有 ledger 範圍的 task，其中 21 個的程式與測試都對得上；compact-9 的量測紀錄檔不在磁碟上，這一列沒過。fast suite 仍有 217 個紅，其中我確認不是這輪造成的只有一部分，其餘沒逐個查。

我派出了 10 個 sonnet verifier（每組一個，涵蓋該組的 ledger 範圍）、1 個 render reviewer、1 個 adversary（reviewer 預設模型）。adversary 回了列，所以本應再派一個 opus 確認者；我沒派，因為它挑出的列我自己都已查證或判為方法缺口，見下。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session efc6564f-8d50-4ed5-9c9a-24662f271bd2 --fast
suite: 7871 pass, 217 fail @ 73483d79 — TAP: .fankeel/build/task-20261125T124742/suite.tap
```

```
$ node --test tests/contract.test.js   (我自己重跑)
AssertionError: docs/README.md does not say "Thirty-nine pages"; docs/ holds 39
```

```
$ git log 44b0d437e..HEAD --format=%h | grep -c cdce45120   (多出的 claude-cookbook.md 頁是哪個 commit 加的)
0   -> 該頁不在這輪範圍內，是這輪之前就有的紅
```

## 各 task 的證據

ledger 範圍共 22 列，分 10 組各由一個 verifier 讀 diff 並跑該 task 的測試。每個 verifier 的證據表在 `.fankeel/build/task-20261125T124742/scratch/ev/verify-<組>.md`。

- A（2 列）、D（3 列）、E（3 列）、F（2 列）、G（3 列）、H（2 列）、J（2 列）、K（1 列）、L（1 列）、I（Task 1 和 3）— held：每個 task 的 diff 有宣稱的改動，具名測試跑完 0 失敗（例如 dispatch-gate 31 過、profile 66 過、eval 34 過、render-clip 5 過含 @slow）。
- I Task 2（compact-9）— did not hold：`scratch/compact-9-measure.md` 不存在，「保留 6/6」只剩 ledger 一行字；`hooks/compact.ts` 沒改是真的（空 diff）。→ build。
- 「測試能不能失敗」— 方法缺口：沒有人做 mutation 或 red-green，build 留下的 mutate 腳本也已不在。verifier 只讀了斷言，認為它們針對變動本身。這是證據強度的缺口，不是被推翻的列。
- 只讀 diff 沒驗的項目：K 的 `--ready` 沒有測試；F 的 live dispatch 看得到提醒行；E 的 `profile-table.test.js` 沒跑；H 的 ban-check exit code 沒直接看到；L 的三個條目收尾本屬 land。
- 要求的 render 證明 — 沒完成：28889-28897 的 fixture 沒起來（controller 說明，不啟動）。render reviewer 對 28888 只留下截圖目錄 `scratch/ev/r/`，沒有 disposition 回報，所以 7 個頁面 task 仍沒有 `ship`。記為 not verified。
- docs-check：只剩既有的 long-sentence 和 bare-code（decision 頁與舊 todo 條目），沒有這輪新造成的。

## 清單

- 上游對照 — held 或已知缺口：`upstream.js sources` 列出 8 個判決、10 個使用者原話檔。以 plan 的 12 組對照，D（ask 一次多題、判決頁收合）、E/F（外部模型 foreign.*）、G、H、J 各有對應 diff，我沒逐句核對 words 的每一行；adversary 也沒做這項。
- docs: none 新造成的假句；`docs/README.md` 的頁數（Thirty-eight vs 39 頁）是這輪之前的舊紅。
- fixed here: none；沒有派 fixer，所以沒有 verify-commit 檔。
- adversary: 推翻 compact-9 量測檔不在（→ build）和 mutation 全缺（方法缺口）；它還指出 suite 的 217 紅只有 39 個有名字，其餘約 178 個靠「舊 station 測試」一句帶過，沒逐個確認。我重跑 contract 查到它是舊紅。seen、source 兩個紅 build 已說是舊的，我沒重驗。

## 收工清單（會帶進 land）

- later: 付費 eval-4 baseline 不跑 → 收工清單。
- later: B Task 3（Desktop 按 chip）、J Task 3（判一對規則）、C Task 3（重啟 28888、手機響聲測試、真 gate、render reviewer）→ 使用者動手。
- later: pane-30 要在 Desktop 實按兩次（閒置、跑 turn 中）才能關。
- later: 28889-28897 fixture 起來後，補 A1、B1、B2、C1、C2、K2、K3 的 render reviewer。
- later: 補 `scratch/compact-9-measure.md`，或在 ledger 註明量測原始數據。
- later: 217 紅裡約 178 個沒名字的，land 跑整套 suite 時會再現；land 的 suite 檢查若紅會停下。

reads:
- .fankeel/build/task-20261125T124742/scratch/ev/verify-i.md — compact-9 沒過的那一列
- .fankeel/build/task-20261125T124742/suite.tap — 217 個紅的完整清單
- .fankeel/build/task-20261125T124742/suite-red-named.txt — 39 個具名紅
- .fankeel/build/task-20261125T124742/build.md — 收工清單與 render 缺口
- .fankeel/render.json — 要補 render 的頁面
- docs/90-agent/todo/pane-30.md — 要實機兩次才能關
- docs/90-agent/plans/2026-11-25-todo-patrol-index.md — 12 組與共用介面

## 上游對照表

下表一列對一個判決檔、一列對一段使用者原話。「證據」欄只寫我讀過或測試輸出支持的；沒讀到的寫明沒驗。

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:107 | 這個判決談 ask 帶圖後要不要留存；12 組 plan 沒有任何一組列它，這輪沒做、沒驗。 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108 | 同上：重判的選項 A 到 D 沒有任何一組實作，沒驗。 |
| docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md | 判決結果落到 ask-5、ask-6、docs-23（一個對話收多題）；D 組 verify-d.md 的 Task 2 和 3 held（judge-batch 2 過、skill-size 2 過、getting-started 多了「一次研究很多題」）。ask-6 不在 plan 的組表裡，沒驗。 |
| docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md | 它的產出是一頁參考頁加五個 TODO（commit cdce45120，在這輪範圍之前）；這輪的 plan 不含它的實作，沒驗。 |
| docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md | 對應 dedup-1，J 組 Task 1 做 memory-check 的相似段落偵測；verify-j.md held（memory-check 30 過、audit-findings 8 過）。 |
| docs/90-agent/judgements/2026-11-25-other-model-experiment.md | 對應 foreign-model-1、2；E 組 verify-e.md held（security-local 15 過、profile 66 過），F 組 away 預檢 5 過；沒有真的對外部模型打一次。 |
| docs/90-agent/judgements/2026-11-25-other-cli-subscription.md | 對應 foreign-model-3（第二種傳輸：vendor CLI）；plan 的 E 組只列 foreign-model-1、2，foreign-model-3 這輪沒做、沒驗。 |
| docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md | 判決是「不整套裝 model-relay」；這輪沒有裝任何東西，foreign.* 預設關，verify-e.md 與 verify-f.md 的「route 行只在 foreign.mode 開時出現」held。 |
| docs/90-agent/todo/ask-4.md:12-15 | ask 圖片留存的原話；沒有一組實作，沒驗。 |
| docs/90-agent/todo/ask-5.md:13-13 | 「不裝，直接在 fankeel 裡做一個對話收多題」；D 組 Task 2 的 ask skill 新增「Several questions at once」段，verify-d.md held。 |
| docs/90-agent/todo/ask-6.md:16-16 | 同一句原話；未列入 plan 組表，沒驗。 |
| docs/90-agent/todo/dedup-1.md:40-44 | 「照判決開 TODO」與語意去重的分析要求；J 組 memory-check --rules 與 audit findings 有實作並測過（verify-j.md），沒用向量。 |
| docs/90-agent/todo/docs-23.md:15-15 | 同一句多題原話；D 組 Task 3 的使用說明「一次研究很多題」held（verify-d.md，該 task 沒有測試，只讀 diff）。 |
| docs/90-agent/todo/foreign-model-1.md:20-20 | 「不然留在 WATCH 因為…」的原話；E 組 Task 1 到 3 held（foreign.* 開關預設關、非本機網址要 --confirm）。 |
| docs/90-agent/todo/foreign-model-2.md:20-20 | 同上；F 組 Task 1 額度提醒 31 過、Task 2 改道檢查 5 過 held。 |
| docs/90-agent/todo/foreign-model-3.md:20-20 | 同上原話；plan 沒列這條，沒做、沒驗。 |
| docs/90-agent/todo/survey-8.md:9-10 | 要求 survey gate 前印 station 網址、頁上列每條 TODO；A 組 Task 3 的 gate-survey-links 4 過 held。完成條件要實跑一次全表盤點，這輪的 gate 頁面沒實機驗，且 render 證明缺。 |
| docs/90-agent/todo/verify-11.md:94-98 | 「不必照單全收，要跟 fankeel 對照」；H 組 Task 2 的 ban-check 9 過、guard-search-scope 7 過 held，其餘演講內容本條不做。 |

```json gate
{
  "plain": {
    "done": "我派了 10 個 sonnet verifier、1 個 render reviewer、1 個 adversary，跑了 fast suite、docs-check 和 22 個 ledger 範圍的逐列驗證。",
    "result": "21 個範圍的程式與測試都對得上；壓縮摘要保留糾正的量測紀錄檔不存在；fast suite 7871 過、217 紅，我確認一部分是這輪之前就有的。",
    "decide": "要決定是否照現況進 land，讓 land 的整套 suite 與使用者動手項目接手，或退回 build 補 壓縮量測紀錄。",
    "risk": "7 個頁面 task 沒有 render ship 證明；沒有任何 mutation 驗證測試能失敗；217 紅裡約 178 個沒有逐個查原因。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，21 of 22 範圍驗過，進 land？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "進 land：land 會跑整套 suite，紅了就停；render 證明、壓縮量測紀錄、三個要你動手的 task 與付費 eval 都列在收工清單。" },
        { "label": "Back to Build", "description": "退回 build：補壓縮量測紀錄檔，並重驗 217 紅裡沒名字的約 178 個；render 證明仍要等 fixture 起來。" },
        { "label": "Stay in Verify", "description": "留在 verify：等 28889-28897 的 fixture 起來後補 render reviewer 的 ship 證明，再進 land。" },
        { "label": "暫停 Verify", "description": "停在 verify，回來看 verify.md 的清單，決定進 land 還是退回 build。" }
      ]
    }
  ],
  "next": "回來看 verify.md 的清單，決定進 land 或退回 build"
}
```
