# Verify — await 那批

結論：這批**有一項沒過**，要回 build。build 報告把快速 suite 唯一的失敗說成「與本次無關的 serve 時序」，但我跑的這一輪失敗的是 `tests/source.test.js` 的「every exported name is imported by something」，而且單獨重跑也穩定紅，不是時序問題。原因是 72a0331a6 把 `lib/handoff.js` 對 `lib/suitelock.js` 的 `alive` 引用換成自帶的 `pidAlive`，於是 `lib/suitelock.js` 的 `alive` 輸出沒有任何人 import。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 98589126-41c1-4771-a662-b1652bb9f3fc --fast
suite: 6547 pass, 1 fail @ 1b4bffcc
$ node --test tests/source.test.js
ℹ pass 6 / ℹ fail 1   (actual: 'lib/suitelock.js — alive')
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
8 references that no longer resolve（皆為舊 todo／decision 頁，與本次無關）
```

- 快速 suite 全綠 — did not hold：1 失敗，`lib/suitelock.js` 的 `alive` 成為無人 import 的 export（build 誤判為 serve 時序）。→ build：刪掉該 export，或讓 `pidAlive` 的來源合理化。
- mutation（這次真的由 mutator 跑，3 個，3 個全被殺，0 存活）— held：
  - `hooks/guard.js:155` 的 `if (live)` 改成 `if (false && live)`，`tests/guard-await.test.js` 由 4 過變 2 過 2 敗。
  - `lib/handoff.js:841` 的 `return null` 改成 `return 'handoff'`，`tests/await-handback.test.js` 由 2 過變 1 過 1 敗。
  - `lib/handoff.js:810` 的 `since` 比較改成 `> 0`，同一個測試檔由 2 過變 1 過 1 敗。
  - 三次 `git diff --stat` 都顯示已還原。
- 測試缺口（`handedBack` 端到端、guard 的 `--root`）— 沒補：仍只有 `awaitState`／`handedBack` 的單元測試，與手做 payload 的 guard 測試。這是 build 已知並選擇不動的缺口，不另列為失敗。
- `subagents.md:646` 的文字符合程式行為，但行號引用有誤 — 部分 held：內容正確；`handedBack` 實際在 `lib/handoff.js:804-813`（文中 805-814）、`HANDBACK_POLL_MS` 在 657（文中 658）、略過分支含 `workflow` 在 835-841（文中 840-841）。`guard.js:40,149-159` 正確。
- docs: `docs/90-agent/reference/subagents.md:646` 上述三個行號引用差一行；其餘 docs-check 項目為既有。
- fixed here: 無。行號與 source.test 紅燈同屬 build 的一次修，不在這裡分開改。
- adversary（1 位 fankeel-reviewer，讀 transcripts 目錄，回 4 列）：
  1. 行號引用錯（上述，我已自行核對屬實）→ build。
  2. `lib/handoff.js:821` 的 `awaitState` 標頭註解仍寫「`handoff` — the report written after `since`」，已過時 → build。
  3. `hooks/guard.js:40` 的 `AWAIT_CMD` 會誤擋同一行含 `await.js` 與 `--session` 的其他指令（如 grep、commit message），且 `\` 換行的真 await 會漏擋；拒絕路徑未用真 hook 跑過 → 建議 build 一併收緊（可信，未另派確認者）。
  4. `since` 是 answer file 的 mtime，SendMessage 續跑若沒寫新 answer，更早一輪的成功 `SubagentHandback` 仍晚於 since，會不經新交回就報 handoff → 可信但未追到實際呼叫者，建議 build 判斷。
  未派第二位 `opus` 確認者：第 1、2 列我已自己核對，第 3、4 列已標為「可信、未確認」交由 build 判斷。我未能檢查 2 秒輪詢在真實環境的行為。

reads:
- lib/suitelock.js:27 — `alive` 現在無人 import，source.test 紅燈的來源
- lib/handoff.js:821 — 過時的 `awaitState` 標頭註解
- hooks/guard.js:40 — `AWAIT_CMD` 過寬與 `\` 換行漏擋
- docs/90-agent/reference/subagents.md:646 — 三個差一行的行號

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : await 那批 — 快速 suite 有一個真失敗（source.test 的 alive 無人 import），建議回 build","options":[{"label":"Go to Land","description":"不建議：快速 suite 有一個確定的紅燈，land 跑完整 suite 會被擋下。"},{"label":"Back to Build (Recommended)","description":"修 lib/suitelock.js 的 alive 無人 import（source.test 紅）、subagents.md:646 的三個行號、handoff.js:821 的過時註解，並判斷 AWAIT_CMD 過寬與 since 舊交回兩點。"},{"label":"Stay in Verify","description":"留在 verify，先派 opus 確認者驗證 AWAIT_CMD 與 since 兩個可信但未確認的 adversary 列，再決定是否回 build。"},{"label":"暫停","description":"先停在 verify，之後再決定是否回 build 修紅燈。"}],"multiSelect":false}],"next":"Build：修 source.test 紅燈、行號與過時註解，再判斷 AWAIT_CMD 與 since 兩點"}
```
