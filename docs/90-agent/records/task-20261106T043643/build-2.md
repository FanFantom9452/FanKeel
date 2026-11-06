# Build 第二輪 — await 那批（verify 退回的修正）

結論：verify 指出的四項都已處理並提交（36295d01c、b8698cc68）。`alive` 造成的 source.test 紅燈已消失；快速 suite 剩一個失敗，來自鄰近 session 的 station 工作，不在本次改動內，下面附單獨重跑結果。

- lib/suitelock.js +1/-1 — 從 `module.exports` 拿掉無人 import 的 `alive`（檔內第 57 行仍自用）
- hooks/guard.js +2/-2 — `AWAIT_CMD` 只認 `node`／`node.exe` 後接 `await.js` 路徑再接 `--session`，反斜線換行算同一行；第二次修正後引號路徑可含空白、`node` 與腳本間可有 `-flag`
- scripts/await.js +6/-1 — `handedBack` 改為與「since 和報告檔 mtime 取較晚者」比較
- lib/handoff.js +3/-1 — 改正 `awaitState` 標頭的過時註解
- docs/90-agent/reference/subagents.md +2/-2 — 行號改為 804-813、657、837-843、`guard.js:40,149-160`
- tests/guard-await.test.js、tests/await.test.js — 新增測試（見下）；await.test.js 一個既有測試的報告時間改早 5 秒，因為新規則正確地拒絕了「報告與交回同一毫秒」的假設

## 第 4 項的判定
- `AWAIT_CMD` 過寬：是真的。舊規則會擋 `grep await.js --session`，也漏掉 `\` 換行的真 await。已修；reviewer 另指出收緊後漏掉含空白的引號路徑與 `node --flag`，是我們修出的退步，已再修並補測試。未涵蓋：帶值的 node 旗標（如 `-r x.js`）。
- `since` 讓舊交回被算進來：是真的，較早一輪的成功 `SubagentHandback` 晚於 answer 檔就會被算。已改為必須晚於報告檔最後寫入時間。

## 新測試
- 只有 node 呼叫 await.js 才算 await — red when：`AWAIT_CMD` 還原成舊規則，或拿掉 `\` 換行分支
- 含空白的引號路徑／`node` 旗標仍算 await — red when：`AWAIT_CMD` 還原成第一次收緊的版本
- 舊一輪的交回不算本次交回 — red when：`handedBack(own, since)` 還原

## 檢查結果
- `node --test tests/guard-await.test.js tests/await.test.js tests/await-handback.test.js tests/source.test.js`：ℹ pass 57、ℹ fail 0（在 b8698cc68 上）。source.test 轉綠。
- 快速 suite（FANKEEL_BROWSER 設 chrome.exe、帶 --session）@ 13741a5c0：6568 pass、1 fail，失敗為 `tests/survey-affected.test.js` 的「lib/stages.js in this repository: lib/profile.js with its lazy require, and every direct test」。單獨重跑 `node --test tests/survey-affected.test.js`：pass 6、fail 1，仍紅。本次 diff 沒碰 lib/profile.js 與 lib/station.js；它們最近由 569f37d4b（鄰近的 station 帳號工作）改動，suite 也把紅燈歸給該 session。所以判定為該 session 造成，不是本批；但這是推斷，我沒有在本批之前的 commit 上重跑確認。
- 最後一次小修（b8698cc68）之後我沒有重跑完整快速 suite，只跑了上面四個測試檔。
- reviewer：一位，找出上述退步，已修；未再派第二輪 review。

docs-check：未另跑；實作者跑過，subagents.md 第 644、646 行無 finding，同頁其餘為既有的 profile.js 項目。

reads:
- lib/profile.js:224 — suite 紅燈所在，屬鄰近 station session
- tests/survey-affected.test.js — 單獨重跑仍紅的測試
- hooks/guard.js:40 — 最終的 `AWAIT_CMD`

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : await 那批已修 verify 退回的四項，快速 suite 剩一個鄰近 session 造成的紅燈","options":[{"label":"Go to Verify (Recommended)","description":"alive 紅燈、行號、過時註解已修，AWAIT_CMD 與 since 兩點確認為真並修好補測試；剩下的 survey-affected 失敗單獨重跑仍紅，來自 station 帳號工作。"},{"label":"Stay in Build","description":"先等鄰近 station session 修好 lib/profile.js 的 lazy require 再重跑完整快速 suite。"},{"label":"暫停","description":"停在 build，之後再決定是否進 verify。"}],"multiSelect":false}],"next":"Verify：重跑快速 suite，確認 survey-affected 紅燈是否已由 station 那邊修好"}
```
