---
judged: 2026-11-15T08:15:37.962Z
model: fable 5.2
agent: fankeel-judge
task: "比較 AI 說人話的 output 規則（ELI5、ASD-STE100 等 10–20 種）"
session: 22128841-e4d6-4bbb-a1e4-d66dc4793565
stage: survey
human: yes
---

# 判官 brief 2：使用者決定先保留現在的寫法，之後再比——TODO 該怎麼寫

## Question

record: docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md

# 判官 brief 2：使用者決定先保留現在的寫法，之後再比——TODO 該怎麼寫

## 問題

上一份判決（record 行）找了 20 種讓 AI 說人話的寫法，pick 是「白話文＋第一句講結論」，先用 `prose.style custom`（`.fankeel/prose.md`）在本專案試。

使用者看完頁面後的回答（原話）：「好吧 現在這個專案適用好了 不然也不知道區別 可以保留原本的 現在的風格 到時候看看那個好 記錄到todo」。
判官第一題（哪種最好懂）他答在選項外：「先不選，保留現在的風格；記到 TODO，之後實際用一陣子再比較哪個好」。第二題選了「先只在這個專案試用，把規則寫進自訂檔」。追問選「帶我的回答重問判官」，沒有補充。

這是一個封閉問題，不要做名詞換動詞，也不要再上網。要決定：
1. 現在要不要動 `prose.style`？（選項：A 完全不動，維持預設 `writer`；B 現在就寫 `.fankeel/prose.md` 但不切換，等比較時再切；C 現在切到 `custom` 試。）
2. TODO 條目怎麼寫：標題、內容、「完成條件：」一行——要讓之後的人知道比什麼、怎麼比（例如同一段報告用 `writer` 和候選寫法各跑一次並排讓使用者挑）、比完要做什麼。

## 要讀的（派 fankeel:fankeel-reader，sonnet）

- `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 的 pick、第六節（`custom` 怎麼試、草稿規則文字）。
- `lib/prose.js` 第 17–62 行（`custom` 機制與上限）。
- `TODO.md`（或專案的 TODO 檔；看條目格式與「完成條件：」寫法，查有沒有已存在的同題條目）。
- `scripts/todo.js` 的 `new` 用法（`node scripts/todo.js --help` 或讀檔頭）。

## 什麼算答案

- 一個 `pick:`（A／B／C）。
- 一段可以直接交給 `todo.js new` 的 TODO 文字：標題、內容、`完成條件：` 一行。
- `ask human:` 預設 `nothing`——使用者已經說了要什麼，只有在讀到衝突時才問。

## 答案形狀

judge 的七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字）；然後 `## Summary`。繁體中文。

## Answer

pick: A（完全不動，維持預設寫法 writer），另記一筆 ready 的 TODO（label prose，會成為 prose-1）：之後拿同一份報告用兩種寫法各寫一次、並排給使用者挑。TODO 全文在 Summary 第一節。
why: 使用者原話有「可以保留原本的 現在的風格 到時候看看那個好」，不動設定是唯一不違反這句的做法；切換要等他明講。
  先寫檔不切換沒有好處：writer 之下程式在讀檔之前就返回（lib/prose.js:43），而 .fankeel/prose.md 已有一份 2026-10-28 進了版控的較早英文草稿，現在寫會蓋掉它。
  候選規則不會丟：145 字原文在上一份判決第 507 行，TODO 指回那裡。
  沒有現成的並排工具，所以 TODO 把比法寫死：同一份階段報告、同一批事實、兩種規則各寫一次、不標示、使用者挑。
  兩位讀者的行號有出入，內容相符，不影響 pick：scripts/todo.js 的拒絕條件實際在 :66–:80（讀者報 :70–:82），lib/askhuman.js 的欄位清單實際在 :114（讀者報 :127）。
would flip if: 那份 2026-10-28 的舊草稿確認可以丟，「先把候選存進規則檔但不切換」就不再有壞處，可以改採；現在查不到還有誰要它。
unread: TODO.md 不存在（專案是 docs/90-agent/todo/ 底下一條一檔），讀者改讀那個資料夾；其餘 brief 點名的都讀了。讀者沒打開 docs-12、gate-27、guard-exe-1 這三條沾到 prose／writer 字眼的條目。
delegated: docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md、docs/90-agent/reference/plain-language.md（sonnet）；lib/prose.js、lib/profile.js、docs/01-guide/profile.md、.fankeel/prose.md、.gitignore、scripts/station.js 的 grep 命中行（sonnet）；docs/90-agent/todo/ 的 pane-23、flaky-8、explain-2、judge-5 與整個資料夾的 grep、scripts/todo.js、scripts/todo-check.js、lib/todo.js、docs/90-agent/reference/todo.md（sonnet）；fankeel-dist 的 scripts/judge.js、lib/askhuman.js、lib/plain.js、lib/judgepage.js、agents/fankeel-judge.md（sonnet）；TODO 草稿試算用到的 lib/todo.js、lib/handoff.js、lib/refs.js、scripts/docs-check.js（sonnet）；cold read 沒讀檔（sonnet）。
checklist: 1 上一份 pick 與第六節草稿 — answered（pick 在第 63 行，草稿在第 507 行，145 字）
  2 writer 之下規則檔會不會被讀 — answered（不讀，lib/prose.js:43）
  3 現況 — answered（規則檔已存在且進版控；prose.style 是內建預設 writer；stage.agents 是 survey,plan,build,verify,audit；沒有現成並排工具）
  4 TODO 格式與同題條目 — answered（一條一檔，沒有同題的未結條目；讀者沒有逐字 grep 完 617 檔的每個詞）
  5 todo.js new 與 todo-check — answered（草稿用函式庫試算會被接受；沒有實跑 new，也沒跑整套 todo-check）
  6 judge.js record 的檢查 — answered（字母代號只查 ask human 的欄位；cold read 與欄位行數程式不查）
  7 白話段規則 — answered
  cold read: 通過
ask human:
  - q: 你說「現在這個專案適用好了，不然也不知道區別」。這是要現在就讓這個專案改用新的白話寫法，還是先照原本的寫法寫、之後再把兩種並排比一次？
    option: 先照原本的寫法，只記一筆待辦，之後並排比 (assumed)
      pro: 每個階段結束時給你看的報告和問你的問題，寫法跟今天完全一樣。
      con: 在有人去做那筆待辦之前，你看不到新寫法用在真的報告上是什麼樣子。
    option: 現在就讓這個專案改用新的白話寫法 → pick 變成「現在切換」：把上一份判決裡那段 145 字的規則存進專案的自訂規則檔（一個放寫作規則的文字檔），再把寫作風格設定改成讀這個檔；待辦改成「試用兩個任務後回頭決定留不留」
      pro: 之後這個專案由另一個 AI 代跑的階段，它寫給你的報告和問你的問題會改用新寫法，你可以邊用邊感覺差別。
      con: 自訂規則檔裡原本有一份較早的英文草稿會被蓋掉，要從版本紀錄才找得回來；而且主對話直接回你的話不吃這個設定，你平常看到的字可能沒什麼變。
    reason: 這句話兩種讀法都說得通，「適用」的是新寫法還是原本的寫法只有你知道；檔案裡查得到的只有你這句原話。

## 白話
現在什麼設定都不動，報告照原本的寫法寫，另外記一筆待辦：之後拿同一份報告用新舊兩種寫法各寫一次，並排給你挑。
這像換洗衣精前先拿同一件衣服各洗一次比較，而不是直接整櫃換掉。
你說了「保留原本的、現在的風格」，所以我不替你切換。
專案裡放自訂寫作規則的那個檔，已經有一份十月留下的舊草稿，現在寫新規則進去會蓋掉它。不切換的時候程式也不讀那個檔，所以先寫檔沒有好處。
新規則的 145 字原文留在上一份判決裡，待辦會指回去，不會弄丟。
你那句「現在這個專案適用好了」也可以讀成「現在就換」，所以我留了一題請你確認；你若是這個意思，就改成現在切換。

## Summary

### 一、可以直接交給 todo.js new 的文字

沒有執行，下面是要傳的欄位。`--body` 只能用參數傳，沒有檔案或 stdin 的入口，三段之間各空一行。

- `--label prose`（資料夾裡沒有 prose 開頭的條目，會成為 prose-1；label 不必先宣告）
- `--title 報告寫法｜白話版待並排比較`（寬 26 欄，上限 28）
- `--state ready`
- `--link docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`
- `--description`：

```text
現在：階段報告和關卡文字照預設寫法 writer 寫；判決挑出的候選「白話文加第一句講結論」只有 20 段示範，使用者看完決定先保留原本的寫法，之後再比。缺什麼：拿同一份真的報告，用兩種寫法各寫一次，並排給使用者挑。不補會怎樣：候選規則一直躺在判決檔裡沒人試，換了會不會比較好懂永遠沒有答案。
```

- `--body`：

```text
來源：2026-11-15 的判決 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 比了 20 種讓 AI 說人話的寫法，挑出「白話文加第一句講結論」，建議先在這個專案用自訂規則檔試。使用者看完 20 段示範後回答「可以保留原本的 現在的風格 到時候看看那個好」，所以設定沒有動。候選規則的草稿在那份判決的第六節，共 145 字，開頭是「先講結論：第一句就是結果或要讀者做的事」。

要變成：做一次並排比較。從這個專案最近的任務挑一份使用者讀過的階段報告，連同它的關卡問題，這是預設寫法的那一版。再派一個代理，給它同一批事實，只把寫作規則換成候選草稿，重寫一次。兩版放進同一頁左右並排，不標哪邊是哪種寫法，請使用者挑讀起來比較輕鬆的一邊。使用者挑候選：把草稿存進 `.fankeel/prose.md`，跑 `scripts/task.js` 的 profile set prose.style custom，再跑兩個任務後問一次要不要留。使用者挑預設：設定不動。兩種結果都把挑選結果補在判決檔末尾。動手前先知道兩件事。第一，`.fankeel/prose.md` 已經有一份較早的英文草稿，六百多字，覆蓋前先問使用者要不要把它當第三版一起比。第二，這個設定只管代跑階段的報告、關卡文字和 fankeel-writer 寫的頁面，主對話的聊天回覆不在內。

完成條件：使用者在並排頁上挑了一邊，挑選結果寫進判決檔；而且 profile show 印出的 prose.style 和他挑的一致，挑候選時是 custom、`.fankeel/prose.md` 的內容是候選草稿，挑預設時是 writer。
```

這份文字的檢查狀況：

- 一位讀者用函式庫的檢查函式試算過前一版：標題寬 26 欄且有全形直線；描述通過「現在／缺什麼／不補會怎樣」的格式檢查；內文 746 字，過 200 字門檻；「完成條件：」那行符合 lib/todo.js:35 的樣式。
- 歸檔後的參照檢查（scripts/todo.js:92）只查反引號裡帶斜線的路徑、`path:N` 引用和反引號裡的函式名。判決檔在磁碟上存在就過（未進版控也過），`scripts/task.js` 存在，`.fankeel/` 底下的路徑被跳過。沒加反引號的 prose.style、writer、custom 不查。
- 試算之後我改了三處用字，都不碰反引號和路徑：描述與來源段裡把「分不出哪個好」改成引用使用者原話（原句有兩種讀法，不替他詮釋）；「共 656 字」改成「六百多字」（讀者算 656 字，我用 wc 得 681，可能是位元組數，兩個數字我無法對齊）。描述因此約 146 字，參考頁建議 80 到 150 字。改後的版本沒有再試算一次。
- 沒有實跑 `todo.js new`（它會寫檔），也沒跑整套 todo-check。

狀態選 ready 的理由：參考頁對 ready 的定義是「條目本身就是規格，巡邏會去做」，watch 是「只有碰到的人才知道的事件」，blocked 是「session 查得到的日期或前置工作」（docs/90-agent/reference/todo.md:76-79）。「之後再比」不是事件也不是日期，而比較本身隨時可做，做完才輪到使用者挑。副作用要知道：ready 的條目下一次 TODO 巡邏就可能被撿起來做，不會放很久。

如果使用者在 ask human 選了「現在就換」，這份 TODO 要改寫：來源相同；要變成「已經切換，跑完兩個任務後問使用者留不留」；完成條件是「使用者答了留或不留，profile show 與答案一致」。這個改寫版我沒有寫全，也沒有試算。

### 二、各讀者查到什麼

上一份判決（F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-15-plain-output-rules-compare.md）：
- 第 63 行的 pick 是先試「白話文加第一句講結論」，用現成的 `prose.style custom` 試，不加內建值。
- 第 507 行是 145 字的草稿規則；第 509 行的切換指令判官當時沒有實跑。
- 第 511 行說這個設定只進兩種 brief：非 build 階段的 stage agent 報告與關卡文字，以及 fankeel-writer 的頁面；主對話的聊天回覆沒找到套用點。
- 整份判決沒有任何一句講候選要怎麼和 writer 比。20 段示範是 20 種寫法互比，不是候選對現行。所以比法是這次新寫的。
- 第 562 行記的使用者回答是「先不選，保留現在的風格；記到 TODO，之後實際用一陣子再比較哪個好」。

custom 機制與現況：
- F:\ymlab\fankeel\lib\prose.js:43 `if (want !== 'custom') {`，下一段直接返回內建文字，不讀檔。上限 1200 字，超過或空白退回 writer。
- `.fankeel/prose.md` 現在就存在，進了版控，沒被 gitignore。最後一筆是 commit 31dc92da2（2026-10-28，「keep a sealed custom prose draft」）。內容是三行英文，開頭「Conclusion first, then why.」。它在上限以內，所以現在若只切換不改檔，生效的會是這份舊草稿，不是判決的候選。
- `profile show`：prose.style 是 writer（內建預設，專案和機器都沒設值）；stage.agents 是 survey,plan,build,verify,audit。切換的話，非 build 的那幾站報告會受影響。
- 切換指令在 docs/01-guide/profile.md:101-102，預設寫進專案的 `.fankeel/profile.json`（lib/profile.js:16）。切回 writer 的指令是讀者照同一語法推出來的，沒有實跑。
- 沒有能把同一段文字用兩種風格各產一次的現成工具。最接近的是 lib/prose.js:56 的 `briefLines`，它只給出放進 brief 的規則文字，不產報告。
- tests 底下碰 prose.md 的測試都寫在臨時資料夾，沒有讀專案自己那份。

TODO 格式：
- 沒有根目錄的 TODO.md。一條一檔，在 docs/90-agent/todo/，共 617 檔、49 條未結。
- 檔頭欄位是 label、title、description、state、link；內文三段：來源、要變成、完成條件。
- 沒有談 prose.style、規則檔或白話寫法比較的未結條目。相近的只有已結的 judge-5、explain-1、explain-3、plain-1，題目不同。

judge.js record（fankeel-dist，與來源相同）：
- 字母代號只查 ask human 區塊裡的 q、reason、選項名、pro、con 和箭頭後的文字，pick 行寫 A 不會被退。
- cold read、why 五行、would flip if 兩行、欄位順序，程式都不查。
- 白話段超過 600 個 UTF-16 單位是截斷，不是退回。

### 三、抽查

- 判決第 503–511 行：草稿文字、145 字、適用範圍，與讀者所說一致。
- lib/prose.js:40–46：第 43 行如讀者所引。
- scripts/todo.js:64–99：內容一致，行號偏了三到四行。預設狀態在 :64（讀者報 :67），內文必填在 :66，完成條件檢查在 :70（讀者報 :73），標題檢查在 :78（讀者報 :82）。:92 的參照檢查行號正確。
- fankeel-dist 的 lib/askhuman.js:86–131：檢查範圍如讀者所說，行號不同。代號檢查在 :92（讀者報 :91），欄位清單在 :114（讀者報 :127）。
- git 紀錄與 profile show 我自己各跑了一次，與讀者一致。
- 讀者之間 HEAD 從 1648d2213 動到 c4a37e886，期間有別的 session 提交；上面的行號以我自己開檔看到的為準。

### 四、怎麼走到 pick

- 現在就切換：使用者原話有「可以保留原本的 現在的風格」，而且切換前還得先決定蓋不蓋那份舊草稿，兩件事都該他說了算，所以不當預設。
- 先寫檔不切換：對輸出零影響，卻要覆蓋一份有人特意留下的檔；候選原文在判決裡已經有一份，這一步只有代價。
- 完全不動：不違反原話，候選不會丟，比較留給 TODO。

為什麼仍留一題：brief 給的原話開頭是「好吧 現在這個專案適用好了 不然也不知道區別」。「不然」照字面是「不這樣做就不知道差別」，這比較像要現在試。後半句「可以保留原本的 現在的風格」則像不換。兩種讀法分別通到「不動」和「現在切換」，沒有檔案能裁決，所以 pick 先採不動（改不改都只差一道指令，而不動不會讓他看到沒同意過的變化），再請他確認。cold read 的讀者只看問題區塊就正確複述了題目和兩個選項的後果；它提到「pick」「(assumed)」這類格式用詞要猜，以及第二個選項的好處與壞處讀起來互相抵銷，後者是實情，我沒有改寫。

### 五、沒查到的

- 設定頁的自訂規則編輯器會不會在 writer 之下也讀那個檔，讀者沒看處理函式（scripts/station.js:690、:1344）。這最多影響設定頁的顯示，推測不影響報告寫法。
- 那份舊草稿是誰、為了什麼留的，只看到提交訊息，沒讀它當時的判決。
- 已寫進 F:\ymlab\fankeel\.fankeel\build\task-20261115T073720\context.md 的兩條事實：規則檔已存在且 writer 之下不被讀（lib/prose.js:43）；TODO 是一條一檔，todo.js new 的欄位與歸檔後的參照檢查（scripts/todo.js:92）。

## 人類的回答

answered: 2026-11-15T08:24:29.844Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說「現在這個專案適用好了，不然也不知道區別」。這是要現在就讓這個專案改用新的白話寫法，還是先照原本的寫法寫、之後再把兩種並排比一次？ | 先照原本的寫法，只記一筆待辦，之後並排比 | 先照原本的寫法，只記一筆待辦，之後並排比 | 照 pick: |
decision: 照 pick:

