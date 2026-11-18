---
status: current
last_verified: 2026-11-18
source_of_truth: lib/plain.js, lib/prose.js
---

# 中文受控規則

這頁的五條規則是 profile 的 `prose.style` 設成 `plain` 時的寫法，規則文字在 `lib/prose.js` 的 `STYLES.plain`。其中句長（第 2 條）和不用代號（第 4 條）由程式檢查，不論選哪種風格都適用：主 session 對使用者說的話、gate 的提問與選項、guide 目錄的頁面、TODO 條目的完成紀錄。

做法取自航空維修文件用的受控英語（ASD-STE100）：句子短、一句一件事、用字固定。

## 五條規則

1. 一句只講一件事。兩件事就寫兩句。
2. 一句最多 160 欄，中文字一個算兩欄，也就是大約 80 個中文字。
3. 先講結果，再講原因。
4. 不用代號。TODO 條目寫它的標題，task 寫它做什麼；hex 一定要在前面寫 commit 或 session。
5. 寫誰做了什麼。主詞是人、agent 或某支程式，不寫「已處理」這種看不出是誰的句子。

## 哪裡會擋

- 受控 stage 的 gate：`lib/handoff.js` 的 `ruleProblem` 在最後呼叫 `proseProblem`，第一個違規的欄位會讓 gate 被退回，訊息寫出欄位與原因。
- docs-check：`proseFindings` 檢查 audience 是 `human` 的 reference 頁，以及 TODO 條目 `## 完成紀錄` 以下的段落，回報 `long-sentence`、`bare-code` 與 `stock-opener`（句首用「值得注意的是」「Notably」這類套語）。
- docs-check：audience 是 human 的決策頁，last_verified 不早於 2026-10-10（`DECISION_RULE_FROM`）時，同樣查句長與代號，另查 `decision-shape`：開頭一句「一句話」結論，並有「決定／為什麼／放棄了什麼」三個標題。舊頁改動時把日期改到當天，就會被查。

這些規則也套到判官回覆的 `ask human:`：選項不用 A–H 代號，`judge.js record` 會退回。

程式碼片段（反引號裡的字）與連結的目標不算句子，也不算代號：寫在 code 裡的名字是引用，不是稱呼。

句子的切點是 `。！？；|`，以及後面接空白的 `. ! ? ;`。

## Gate 前的白話說明

每個 stage gate 的四行白話說明寫在 `json gate` 區塊的 `plain` 物件，一般 stage 和 stage agent 模式都一樣。主 session 不必另外印這四行。

- `done`：這一站做了什麼。
- `result`：結果如何。
- `decide`：現在要使用者決定什麼。
- `risk`：還沒驗過或有風險的地方。

寫法有四條規則：

1. 主語和動詞緊鄰，中間不塞長修飾語。
2. 不把活物的動作套在無生命的東西上，要寫清楚誰做了什麼。
3. 保留「因為」「所以」這類銜接詞。
4. 不用一個抽象動詞代替整句說明。

`lib/plain.js` 的 `plainProblem` 檢查第 1、2、4 條能用程式看出來的部分：一個子句最多 60 欄、最多兩個「的」，以及兩份詞表。第 3 條程式查不出來。

`hooks/gate.js` 放行 stage gate 時，從報告檔的 `json gate` 區塊取出 `plain`。它用 `updatedInput` 把四行接在第一題的題目下方，中間空一行，每部分一行。使用者在題目卡片裡看到這四行。題目已經帶著這四行時，程式不會再接一次。`plain` 的格式不對時，gate 會被退回，退件訊息一次列出所有問題。

## 候選寫法的並排比較

2026-11-15 的判決比了 20 種讓 AI 說人話的寫法，挑出「白話文加第一句講結論」。使用者當時決定先保留預設的 `writer`，之後再比。判決檔是 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`，候選規則在它的第六節。

候選規則全文如下，共 145 字：

> 先講結論：第一句就是結果或要讀者做的事，原因放後面。用讀者平常說的詞；檔名、設定名、指令這類正式名稱第一次出現時，用一句日常話說它是什麼。一句只講一件事，主詞寫出是誰做的。要讀者照做的步驟用編號，一步一個動作。比喻最多一個，後面要接原本的名稱，不拿比喻取代事實。不寫客套開頭，不在結尾重述。

比較照下面四步做：

1. 挑一份使用者讀過的階段報告和它的關卡。原文就是預設寫法的那一版。
2. 用同一批事實，照候選規則重寫一次。
3. 兩版放進同一頁並排。頁面不標哪一欄是哪種寫法。
4. 使用者挑讀起來比較輕鬆的一欄。

2026-11-18 的比較頁取材自 TODO 全表盤點任務的 survey 報告，檔名是 `prose-compare.html`，放在那個任務的 build 目錄。頁上有第三欄，照 `.fankeel/prose.md` 裡較早的英文草稿重寫。這樣不必另外問要不要比那份草稿。

使用者挑完以後，照挑的那一欄做：

- 挑候選規則：把規則存進 `.fankeel/prose.md`，再跑 `task.js profile set prose.style custom`。跑完兩個任務後，再問一次要不要留。
- 挑較早的草稿：`.fankeel/prose.md` 不動，只跑 `task.js profile set prose.style custom`。
- 挑預設寫法：設定不動，`prose.style` 維持 `writer`。

三種結果都補在判決檔的末尾。`task.js profile show` 印出的 `prose.style` 要和挑的一致。

這個設定只管三種文字：build 階段以外代跑階段的報告、關卡文字，以及 fankeel-writer 寫的頁面。主對話裡的聊天回覆不受它影響。

## 完成紀錄

每個任務 land 時都寫一份完成紀錄，不論有沒有 TODO 條目。用 `scripts/record.js write` 寫，六欄：要求、做了什麼、為什麼這樣做、驗過・沒驗過、花費、還剩什麼。

- 花費由程式算，自己寫的會被丟掉。主 session 與 subagent 分開列金額，例如「合計 $21.95，2 小時 20 分；主 session（opus-5-5）$12.30；subagent 43 個（sonnet-5-5）$9.65。」
- 紀錄存在兩處：registry 條目給監控站讀，`docs/90-agent/records` 的月檔給 git 留底。
- 紀錄不寫 `path:line`，免得程式改動後 todo 的行號檢查誤報。
- 紀錄寫好就不再改。
- 寫紀錄的 commit 記不到自己的 sha，所以不列 sha。

有 TODO 條目的任務，條目檔底下也寫一段 `## 完成紀錄`。station 的 TODO 面板在已完成的條目上只看這一段；沒有這一段的舊條目，照舊顯示整個 body。
