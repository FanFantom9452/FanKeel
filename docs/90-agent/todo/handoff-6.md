---
label: handoff
title: 交棒｜away 被當 handoff
description: 現在：使用者在 gate 的 Other 寫「GO TO BUILD AND 交棒」想要 away，controller 讀成 hand off 跑了 task.js next --handoff。 缺什麼：自由文字分不清 hand off 與 away 時不會先問；長 build 的 gate 沒有「設成 away」選項；--from-gate 在 stage 切換後讀錯 gate；Stop hook 不知道 entry 已交棒。 不補會怎樣：使用者要離開時 session 反而停下等 Adopt，工作沒人跑。
state: done
done:
  at: 2026-11-25
  sha: 4ae757c5f
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：使用者在 task-20261121T201432 design stage 貼來（2026-11-23），事件發生在 Trovara 專案 task-20261123T050413。
證據：session 577255d7-c765-4129-9880-11c2e7a83928，transcript C:/Users/user/.claude/projects/F--ymlab-SBIR-ProjectWorkspace/577255d7-c765-4129-9880-11c2e7a83928.jsonl；誤讀在 plan→build gate（plan.md 的 json gate）回答之後。同一輪 `task.js next --handoff --from-gate` 在 stage 已切到 build 後執行，報「No gate block with a next line in …/build.md」，因為 --from-gate 讀新 stage 的 gate 檔。Stop hook 隨後說「build is open and nothing in the background will wake this session」，沒提到 session 剛被標成 handed off。
要修的：
1. gate 自由文字出現「交棒」「away」「自己完成」「我要離開」時，分清 hand off（換 session 接手）與 away（同一 session 不停下來問、自己跑完）；分不清先用一題 AskUserQuestion 問，不要猜。
2. plan gate（或任何會進長時間 build 的 gate）加選項「Go to Build，設成 away」，選了就連跑 `task.js stage build` 與 `task.js away`。
3. `task.js next --handoff --from-gate` 在 stage 切換後執行時，讀剛答完那一關的 gate，或給清楚的錯誤說明。
4. Stop hook 遇到 entry 已標 handed off 時，說「這個 session 已交棒，等新 session Adopt」，不叫它派工作。
相關：`lib/stages.js:871` 附近的 controller 規則、`scripts/task.js` next --handoff。
完成條件：重放上面那段回答，controller 跑 `task.js away` 而不是 --handoff，或至少先問一題分清楚；--from-gate 在 stage 切換後不再報 No gate block；Stop hook 對已交棒的 entry 說明在等 Adopt。

## 完成紀錄

away 與 handoff 分開：只有 --from-gate 的交棒標記 handed off. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 4ae757c5f
- commit 9ab52150f
- commit bcf26aaa0
- commit 8208a0a34
- commit 7fa3a5b70
