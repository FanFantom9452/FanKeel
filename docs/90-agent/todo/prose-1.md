---
label: prose
title: 報告寫法｜乙版試用兩個任務
description: 現在：並排比較已做完，使用者選了乙版「白話文加第一句講結論」，草稿已存進 `.fankeel/prose.md`，prose.style（選報告寫法的設定）是 custom。 缺什麼：要再跑兩個任務，讓使用者讀過兩份用乙版寫的報告，再問一次要不要留。 不補會怎樣：試用沒有收尾，乙版可能一直留著卻沒人確認它真的比較好懂，或者早該換回預設寫法卻沒人問。
state: done
link: docs/90-agent/reference/plain-language.md
group: 報告寫法試用
timing: after: prose.style 設成 custom 之後再跑完兩個任務
stamp: 2026-11-19
done:
  at: 2026-11-21
  sha: 26ae5b605
  disposition: done
---

來源：2026-11-15 的判決 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 比了 20 種讓 AI 說人話的寫法，挑出「白話文加第一句講結論」，建議先在這個專案用自訂規則檔試。使用者看完 20 段示範後回答「可以保留原本的 現在的風格 到時候看看那個好」，所以設定沒有動（第二份判決 `docs/90-agent/judgements/2026-11-15-plain-output-rules-defer.md`）。候選規則的草稿在第一份判決的第六節，共 145 字，開頭是「先講結論：第一句就是結果或要讀者做的事」。

要變成：做一次並排比較。從這個專案最近的任務挑一份使用者讀過的階段報告，連同它的關卡問題，這是預設寫法的那一版。再派一個代理，給它同一批事實，只把寫作規則換成候選草稿，重寫一次。兩版放進同一頁左右並排，不標哪邊是哪種寫法，請使用者挑讀起來比較輕鬆的一邊。使用者挑候選：把草稿存進 `.fankeel/prose.md`，跑 `scripts/task.js` 的 profile set prose.style custom，再跑兩個任務後問一次要不要留。使用者挑預設：設定不動。兩種結果都把挑選結果補在判決檔末尾。動手前先知道兩件事。第一，`.fankeel/prose.md` 已經有一份較早的英文草稿，六百多字，覆蓋前先問使用者要不要把它當第三版一起比。第二，這個設定只管代跑階段的報告、關卡文字和 fankeel-writer 寫的頁面，主對話的聊天回覆不在內。

完成條件：使用者在並排頁上挑了一邊，挑選結果寫進判決檔；而且 profile show 印出的 prose.style 和他挑的一致，挑候選時是 custom、`.fankeel/prose.md` 的內容是候選草稿，挑預設時是writer。

判決：docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md（原本放在 link，todo-check 不接受判決當 link，改記在這裡）。

2026-11-19 TODO 全表盤點（第二輪）survey：判決檔末尾的「並排比較的挑選」記著使用者在 task-20261118T155556 的 survey 選了乙，草稿已存進 `.fankeel/prose.md`，.fankeel/profile.json 的 prose.style 已是 custom（這個改動當天還沒 commit）。條目由 ready 改為 blocked，等再跑完兩個任務後問使用者要不要留：留就把結果補在判決檔末尾並關檔，不留就跑 node scripts/task.js profile set prose.style writer 再補記。

## 完成紀錄

你選了留著 custom：試用跑完三個任務，結果補在判決檔末尾，prose.style=custom 這一行進了 git。

- commit 26ae5b605
- commit 9941872
