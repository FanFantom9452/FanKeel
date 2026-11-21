---
judged: 2026-11-15T07:56:23.151Z
model: fable 5.2
agent: fankeel-judge
task: "比較 AI 說人話的 output 規則（ELI5、ASD-STE100 等 10–20 種）"
session: 22128841-e4d6-4bbb-a1e4-d66dc4793565
stage: survey
human: yes
---

# 判官 brief 1：網路上「讓 AI 說人話」的輸出規則，找 10–20 種並排比較

## Question

# 判官 brief 1：網路上「讓 AI 說人話」的輸出規則，找 10–20 種並排比較

html: yes

## 問題

使用者原話：「網路上有很多人在關注 AI 說人話這件事情 例如 ELI5 還是甚麼 AC啥的 那種 甚麼維修手冊 還有航空甚麼東西的 你可以至少幫我找 10 ~ 20 個 大家推薦不同的OUTPUT 規則 然後做比較嗎? 我要看看哪個我比較看的懂這樣」

（「AC啥的、維修手冊、航空」幾乎可以確定是 ASD-STE100 Simplified Technical English——航空維修手冊用的受控英語。）

要交出的東西：
1. **至少 10、最多 20 種**大家實際在推薦、拿來約束 AI 輸出的規則／格式。每種要有：名稱、出處（打開過的網址）、核心規則 3–5 條、適合什麼內容、缺點。
2. **同一段內容的改寫示範**：挑一段 fankeel 的真實技術說明（例如 `docs/90-agent/reference/plain-language.md` 開頭一段，或一段 stage 報告），用每種規則各改寫一次，繁體中文，讓使用者並排看哪個最好懂。改寫要短（每種 ≤ 150 字）。
3. **比較表**：欄位至少有 句長限制、用不用術語、結構（條列／段落／步驟）、有沒有先講結論、中文適用度、要多少 token。
4. **pick:** 推薦使用者先試的一種（或兩種組合），理由一句；並說它和 fankeel 現有 `prose.style`（writer／plain／sepia）的關係——已經有了、可以加成新值、還是不該加。

## 候選池（不限於此，請找滿並補上你找到的）

ELI5；ASD-STE100 Simplified Technical English；Plain Language（美國 plainlanguage.gov／Plain Writing Act）；Hemingway 式短句；BLUF（軍方 Bottom Line Up Front）；金字塔原理（Minto）；倒金字塔（新聞）；Feynman technique；Diátaxis（教學／操作／參考／解說四分）；SBAR（醫療交班）；FAA／航空 checklist 與 Do-Confirm／Read-Do；ICAO 航空英語／標準術語；Up-Goer Five／XKCD Thing Explainer（只用最常見 1000 字）；Basic English（Ogden 850 字）；Easy Read／Easy-to-Read（給認知障礙者）；Google／Microsoft developer style guide；Caveman／「too long; didn't read」類 prompt；Karpathy 2026 的 output-format ladder（STE → 圖 → HTML → 影片）；ADHD 友善格式；Smart Brevity（Axios）。

## 背景（已讀過、不必重讀全文，必要時抽查）

- `docs/90-agent/judgements/2026-10-19-explain-output-formats.md`：上次判 Karpathy ladder 對 fankeel 輸出的影響（STE 那一階已討論過）。
- `docs/90-agent/judgements/2026-10-22-i-have-adhd-explain.md`：ADHD 友善說明格式的判決。
- `docs/90-agent/reference/plain-language.md`、`lib/prose.js` 的 `STYLES`：fankeel 現有三種寫法與五條 plain 規則。
- `docs/90-agent/reports/2026-10-05-prose-styles.md`：同一段落六個版本的句長量測。
- 使用者偏好：繁體中文回覆；網址獨立一行（全形標點緊接網址會被吃進連結）。
- `seen.js find ELI5` 印 `not seen: ELI5`——這批來源之前沒分析過。

## 怎麼讀

- 網路部分派 `fankeel:fankeel-researcher`（只算打開過的頁面、每個來源給評分）；可以按候選分組平行派，數量照 `inflight`。
- repo 部分（上面四個檔）派 `fankeel:fankeel-reader`，只回決定 pick 的行。
- 這是開放式問題：請把名詞換成動詞（「規則」→「刪什麼、先放什麼、限制什麼、換成什麼」），再從別的領域補一兩個候選，說明借的是哪個做法（例如醫療 SBAR 的交班順序、航空 checklist 的 read-do），借做法、不角色扮演。最後仍收斂成一個 `pick:`。

## 什麼算答案

- 10–20 種，每種都有打開過的出處網址；沒打開的不算數。
- 每種都有同一段內容的繁中改寫示範。
- 一張比較表，一個 `pick:`。
- `ask human:` 可以問使用者「看完示範，哪幾個你看得懂」——用選項列出 3–4 個最不一樣的風格讓他選；他的選擇決定要不要把它做成 `prose.style` 新值。

## 答案形狀

judge 的七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字）；然後 `## Summary`，內含完整清單、改寫示範、比較表（可用 markdown 表格；`record` 會產 HTML 頁）。

## Answer

pick: 先試「白話文（美國聯邦 Plain Language）加上第一句講結論（BLUF）」這一組；它大半已在現有的 writer／plain 裡，缺的一條「把術語換成讀者平常說的詞」先用現成的 `prose.style custom`（讀 `.fankeel/prose.md`）試，暫不加新的內建值。
why: 20 種拆成動作後只有六種手法；其中「先講結論」「短句、一句一事、寫出誰做的」「步驟編號」已寫在 lib/prose.js:18-19 的 writer 與 plain。
why: 三種現有風格都沒有的只剩「把術語換成讀者的日常詞」；Plain Language 把它寫成規則（digital.gov 官方頁），又不像 ELI5 被批評像對小孩說話，也不像 Easy Read 會變長並拿掉精確數字。
why: BLUF 是四種結論先行寫法裡最輕的（只有一層、開頭 2–3 句）；Minto 是多層樹、Smart Brevity 要固定標籤。
why: 航空的 STE 就是現有的 `plain`（plain-language.md:11），2026-10-19 判決第 100 行已拒絕 `ste` 新值；唯一打開的實測（6 題、1 個模型）顯示硬套 STE 讓 AI 查證的來源從 66 降到 44。
why: `custom` 不改程式就能試（lib/prose.js:41-52，上限 1200 字）；加內建值要動三處程式再加測試（lib/prose.js:17、:22、lib/profile.js:811）。我抽查各讀者引的行，全部相符。
would flip if: 有對一般讀者的理解度實測顯示別種明顯較好（這 20 種目前沒有任何一份這種實測）。
would flip if: 你最常讀的是主 session 在聊天裡的回覆而不是階段報告——`prose.style` 的文字只進 stage agent 與 writer 的 brief（lib/render.js:734、:992），聊天回覆要改走每回合注入，而 2026-10-19 判決記的空間是 2397／2400。
unread: brief 點名的五個 repo 路徑都由讀者讀過。網路上沒能打開的原始頁：asd-ste100.org（403）、美國陸軍 AR 25-50、ICAO Doc 9432 與 SKYbrary、Boorman 的 checklist 原始 PDF、r/explainlikeimfive 版規、Inclusion Europe 的 PDF、《臺灣易讀參考指南》內文、Axios 官方頁、Karpathy 原貼文全文。這幾種的規則來自二手頁，Summary 逐條標明。
delegated: docs/90-agent/reference/plain-language.md、lib/prose.js、lib/profile.js（grep）（reader，sonnet）；docs/90-agent/judgements/2026-10-19-explain-output-formats.md、docs/90-agent/judgements/2026-10-22-i-have-adhd-explain.md（reader，sonnet）；docs/90-agent/reports/2026-10-05-prose-styles.md（reader，sonnet）；網路六組（researcher，sonnet），研究檔在 .fankeel/build/task-20261115T073720/scratch/ 下的 research-controlled-vocab.md、research-controlled-vocab-blocks.md、research-plain-language.md、research-conclusion-first.md、research-handoff-procedure.md、research-explain-devdocs.md、research-ai-prompts.md；ask human 冷讀（reader，sonnet）。
checklist: 1 plain-language.md 五條規則與示範底稿——answered。2 lib/prose.js STYLES、加新值成本、目前設定——answered（三處；目前是預設的 writer）。3 2026-10-19 判決——answered。4 2026-10-22 判決——answered。5 2026-10-05 句長量測——answered。6 受控詞彙類——answered，STE 官網沒打開、用二手頁。7 白話與無障礙類——answered，臺灣易讀指南內文沒讀到。8 結論先行類——answered，AR 25-50 與 Axios 官方頁沒讀到。9 交班與程序類——部分：SBAR 有官方頁，checklist 只有書摘，ICAO 沒有原文。10 解說與開發者文件類——answered，ELI5 版規沒打開。11 AI 專用類——answered，Karpathy 原貼文全文沒讀到。cold read: 重寫一次（冷讀能正確重述兩題與每個選項；「自訂檔」的解釋原本放在第二題，已移到第一次出現處，並寫明「改回」的是哪個設定）。
ask human:
  - q: 看完 Summary 裡的 20 個改寫示範，哪一種寫法你讀起來最輕鬆？
    option: 白話文，而且第一句先講結論（示範 3 和示範 5 合起來） (assumed)
      pro: 你會先看到結果，後面是完整的句子，難懂的詞會換成日常說法。
      con: 篇幅和現在差不多，不會變短；檔名和設定名這類正式名稱會比較少出現。
    option: 易讀版，一行一句，難詞當場用一句話解釋（示範 16） → pick 改成「先試易讀版」，一樣先用自訂檔（放在專案裡、寫著寫作規則的一個文字檔）試
      pro: 你每一行只會讀到一件事，難詞第一次出現就附一句解釋。
      con: 整段會變長，語氣像寫給小學生，精確的數字會被拿掉。
    option: 比喻版，先打一個生活裡的比方再講正事（示範 1 和示範 9） → pick 改成「先試比喻版」，一樣先用自訂檔試
      pro: 你會先看到一個生活裡的比喻，不必先懂任何術語。
      con: 比喻有時會講歪；想知道原本的檔名和設定名，你得再問一次。
    option: 貼標籤分段版，每一段前面有「為什麼重要」這類粗體小標（示範 8 和示範 20） → pick 改成「先試貼標籤分段版」，一樣先用自訂檔試
      pro: 你可以只掃粗體小標，幾秒內知道重點在哪一段。
      con: 畫面上會有很多粗體和斷行，一路講下來的因果說明會被切成碎塊。
    reason: 哪一種「看得懂」只有你讀過示範之後自己知道，檔案和指令都量不出來。
  - q: 選中的寫法，要先只在這個專案試用，還是直接做成每個專案都能選的內建選項？
    option: 先只在這個專案試用，把規則寫進自訂檔 (assumed)
      pro: 今天就能開始用，各階段的報告和請你做決定時的提問會先換成這種寫法；不合用時，把「寫作風格」這個設定改回原本的值就復原。
      con: 換到別的專案，要把那個檔再抄一次。
    option: 直接做成內建選項 → pick 改成「加一個新的內建寫法」，要等 fankeel 改版一次
      pro: 之後每個專案都能用一個指令切換到這種寫法。
      con: 你要等一次改版才能用；還沒試過就定案，之後想改又是一次改版。
    reason: 這是你打算怎麼用的偏好，沒有任何檔案記著你想在幾個專案用它。

## 白話

建議你先試「白話文，加上第一句就講結論」這一種：像看新聞，標題先說發生什麼事，內文再用平常的話講細節。
我找了 20 種寫法，每一種都把同一段說明改寫一次，放在下面讓你並排看。拆開來看，它們只在做六件事：先放結論、刪廢話、限制句子長度、把難詞換成日常話、貼小標、改成清單。
這六件事裡，fankeel 現在的寫法已經做了「先放結論」和「句子短」，沒做的只有「把難詞換成日常話」。所以不必新增內建寫法，把這一條寫進專案的自訂規則檔，今天就能試。
你提到的航空維修手冊那一套，fankeel 早就在用，就是現有的 plain 寫法。
請看完示範後回答兩題：哪一種讀起來最輕鬆；要先在這個專案試，還是直接做成內建選項。
有幾個來源打不開原始頁面（航空標準官網、美國陸軍規章、台灣易讀指南內文），那幾種的規則來自二手頁面，下面逐條標明。

## Summary

### 一、怎麼看這份

- 第二節是同一段話的 20 種改寫，先看這裡，挑你讀得最順的。
- 第三節是比較表。第四節把 20 種拆成六個動作。第五節是每一種的出處、規則、適合什麼、缺點。
- 第六節說它們和 fankeel 現有三種寫法的關係，以及怎麼不改程式就試用。
- 第七節是讀者與研究員各自查到什麼、我抽查了什麼、哪些沒查到。

### 二、同一段話，20 種寫法

底稿取自 `docs/90-agent/reference/plain-language.md` 第 9 行與第 11 行，原文 208 字（不計空白）：

> 這頁的五條規則是 profile 的 `prose.style` 設成 `plain` 時的寫法，規則文字在 `lib/prose.js` 的 `STYLES.plain`。其中句長（第 2 條）和不用代號（第 4 條）由程式檢查，不論選哪種風格都適用：主 session 對使用者說的話、gate 的提問與選項、guide 目錄的頁面、TODO 條目的完成紀錄。
> 做法取自航空維修文件用的受控英語（ASD-STE100）：句子短、一句一件事、用字固定。

每個示範都是我照該規則寫的，字數用 node 實際數過，全部在 150 字以內。

**示範 1　ELI5（當我五歲那樣解釋）——換掉術語、先給比喻**（131 字）

> 想像學校規定作文怎麼寫。這裡有五條這樣的規定，你選「白話」寫法時，AI 就照這五條寫。其中兩條有電腦老師隨時在檢查：句子不能太長、不能用看不懂的代號。這兩條不管你選哪種寫法都會查。這套方法是跟修飛機的說明書學的：句子短，一句只說一件事，同一樣東西永遠叫同一個名字。

**示範 2　ASD-STE100（航空維修手冊的受控英語）——一句一件事、用字固定**（148 字）

> 這頁有五條規則。把 `prose.style` 設成 `plain`，agent 就用這五條規則。規則的文字在 `lib/prose.js`。程式檢查第 2 條規則（句長）。程式檢查第 4 條規則（不用代號）。每一種風格都有這兩項檢查。檢查的地方：對話、gate、guide、TODO。來源是 ASD-STE100。

**示範 3　Plain Language（美國聯邦白話文）——用讀者的詞、對「你」說話**（128 字）

> 你把寫作風格設成 `plain` 時，AI 會照這頁的五條規則寫。其中兩條由程式自動檢查，而且不管你選哪種風格都會查：句子不能太長、不能用代號。檢查的地方有四個：AI 對你說的話、請你做決定時的提問、說明頁，以及待辦事項的完成紀錄。這套做法來自航空維修手冊的寫法。

**示範 4　Hemingway（海明威式短句）——刪副詞和修飾、用肯定句**（109 字）

> 五條規則。風格設成 `plain`，就照它們寫。程式盯其中兩條：句子要短，東西要叫本名。這兩條，換哪種風格都逃不掉。AI 對你說的話、提問、說明頁、待辦紀錄，全在範圍內。做法來自修飛機的手冊。句子短。一句一件事。用字不換。

**示範 5　BLUF（軍方的「結論放最前面」）——第一句就是結論**（144 字）

> 結論：句長和「不用代號」這兩條由程式強制檢查，選哪種風格都一樣。
> 背景：這頁共五條規則，是 `prose.style` 設成 `plain` 時的寫法，條文在 `lib/prose.js`。檢查範圍有四處：對使用者說的話、gate 提問、guide 頁面、TODO 完成紀錄。做法取自 ASD-STE100。

**示範 6　Minto 金字塔原理——一個主張，下面分組的論點**（149 字）

> 這頁的規則分兩種：選了才用的，和一律檢查的。
> 一、選了才用：五條全部，`prose.style` 設成 `plain` 時生效，條文在 `lib/prose.js`。
> 二、一律檢查：句長、不用代號兩條，程式查對話、gate 提問、guide 頁、TODO 紀錄四處。
> 三、依據：航空維修的受控英語 ASD-STE100。

**示範 7　倒金字塔（新聞寫法）——最重要的先，越後面越不重要**（150 字）

> 有兩條寫作規則由程式自動檢查，不論選哪種風格：句子不能超長、不能用代號。
> 檢查的地方是對使用者說的話、gate 的提問、guide 頁面和 TODO 完成紀錄。
> 這兩條出自一組五條規則，`prose.style` 設成 `plain` 時整組生效。
> 規則文字在 `lib/prose.js`，做法取自 ASD-STE100。

**示範 8　Smart Brevity（Axios 新聞快訊格式）——短標題、固定粗體小標**（138 字）

> **兩條規則，程式盯著**
> 句長和「不用代號」由程式檢查，換風格也一樣。
> **為什麼重要：** 你沒選 `plain`，這兩條也已經在管 AI 對你說的每句話。
> **數字：** 規則共 5 條，檢查 4 個地方。
> **深入看：** 條文在 `lib/prose.js`；做法來自航空的 ASD-STE100。

**示範 9　Feynman（費曼技巧）——用自己的話對新手講，最後濃縮成一句**（115 字）

> 用自己的話講：這頁在說 AI 寫字要守的五條規矩。平常要你選了「白話」模式，五條才全部生效。但其中兩條像門口的金屬探測器，誰進來都要過：句子太長會被擋，用代號也會被擋。規矩是從修飛機的手冊借來的。一句話總結：五條規矩，兩條由機器把關。

**示範 10　Diátaxis（文件四分法）——查資料的內容和講道理的內容分開放**（148 字）

> 【參考】規則數：5。生效條件：`prose.style` 為 `plain`。條文：`lib/prose.js`。程式檢查：第 2 條句長、第 4 條不用代號，所有風格。範圍：對話、gate、guide 頁、TODO 紀錄。
> 【解說】做法取自航空維修的受控英語 ASD-STE100，求句子短、一句一件事、用字固定。

**示範 11　SBAR（醫療交班）——現況、背景、判斷、建議**（146 字）

> 現況：這頁有五條寫作規則，其中兩條由程式檢查。
> 背景：五條是 `prose.style` 設成 `plain` 時的寫法，取自航空的 ASD-STE100。
> 判斷：句長和不用代號這兩條，選哪種風格都會被查，範圍是對話、gate、guide 頁、TODO 紀錄。
> 建議：想讓五條全部生效，把風格設成 `plain`。

（「建議」那一行原文沒有，是這個格式逼出來的。）

**示範 12　Checklist（航空與手術的檢查清單，做完再確認）——變成勾選項**（93 字）

> 寫完給人看的字，停下來逐項確認：
> □ 每句只講一件事
> □ 每句不超過 80 個中文字（程式會查）
> □ 先講結果，再講原因
> □ 沒有代號（程式會查）
> □ 每句看得出是誰做的
> 標「程式會查」的兩項，選哪種風格都要過。

（規則的出處和條文位置被丟掉了：清單只留要做的事。）

**示範 13　ICAO 標準術語（飛航無線電）——固定欄位、關鍵數字複誦**（109 字）

> 規則：五條。
> 生效：`prose.style` 設 `plain`。
> 強制檢查：第 2 條、第 4 條。
> 適用：全部風格。
> 範圍：對話、gate、guide、TODO。
> 來源：ASD-STE100。
> 請複誦：強制檢查第 2 條、第 4 條，全部風格。

**示範 14　Up-Goer Five（只准用最常見的一千個字）——所有術語都不准出現**（112 字）

> 這裡有五件寫字時要做到的事。你叫電腦「用最好懂的方法寫」的時候，它五件都會做。其中兩件，有另一個小東西一直在看：話不可以太長，也不可以用只有電腦才懂的名字。這兩件不管你叫它怎麼寫，都要做到。這個方法是從教人修飛機的書學來的。

**示範 15　Basic English（Ogden 的 850 字）——術語加引號、用基本字解釋**（106 字）

> 這頁有五條規則。設定是「plain」（意思是「簡單」）的時候，寫東西就照這五條做。有兩條由「程式」（電腦自己跑的一串指令）來做檢查：句子的長度，和不用代號。這兩條在每一種寫法都有用。這個做法是從修理飛機的書來的。

**示範 16　Easy Read（易讀，給閱讀有困難的人）——一行一句、難詞粗體解釋一次**（105 字）

> AI 寫字有 5 條規則。
> 有 2 條規則，電腦會自動檢查。
> 一條是：句子不可以太長。
> 另一條是：不可以用**代號**。
> **代號**是一串看不懂的英文和數字。
> 不管選哪一種寫法，電腦都會檢查這 2 條。
> 這些規則是跟修飛機的書學來的。

**示範 17　Google／Microsoft 開發者文件風格——條件先講、再給指令，用清單**（139 字）

> 如果你想讓 agent 用白話短句寫，把 `prose.style` 設成 `plain`。這會啟用五條規則，條文在 `lib/prose.js`。
> 不論你選哪種風格，程式都會檢查兩條：
> - 句長：一句最多 160 欄
> - 代號：不用代號
>
> 檢查範圍包含對話、gate 提問、guide 頁面和 TODO 完成紀錄。

**示範 18　Caveman／TL;DR（原始人式省字）——刪到只剩骨頭**（148 字，含文言版）

> `plain` = 五條規則。條文：`lib/prose.js` `STYLES.plain`。句長、不用代號：程式查，全風格適用。範圍：對話、gate、guide、TODO 紀錄。源自 ASD-STE100：短句、一句一事、用字固定。
> 文言版：五則繫於 `plain`。句長、禁代號二則，程式察之，諸體皆然。

**示範 19　Karpathy 的輸出階梯（文字 → 圖 → HTML → 影片）——第二階：不要寫，改畫圖**（88 字）

第一階就是示範 2 的文字。這裡示範第二階：

```
設成 plain ──► 五條規則全部生效
任何風格 ────► 程式只查兩條：句長、不用代號
                 └─ 查四處：對話／gate 提問／guide 頁／TODO 紀錄
來源：航空維修的 ASD-STE100
```

**示範 20　ADHD 友善格式——開頭一句摘要、短區塊、粗體只標重點**（125 字）

> **一句話：** 五條規則裡，有**兩條**由程式強制檢查。
>
> **哪兩條**
> 句長、不用代號。
>
> **什麼時候查**
> 選哪種風格都查。
>
> **另外三條**
> 風格設成 `plain` 才生效。
>
> （可略過）條文在 `lib/prose.js`；做法來自航空的 ASD-STE100。

### 三、比較表

「長度」欄有兩個數字來源：方向（較長／較短）是研究員的判斷，多半是推論；字數是我寫的示範的實際字數，原文是 208 字。除了 Caveman，沒有任何來源量過 token，也沒有任何來源量過中文。

| # | 規則 | 句長限制 | 術語怎麼處理 | 結構 | 先講結論 | 中文適用度 | 長度（原文 208 字） |
|---|---|---|---|---|---|---|---|
| 1 | ELI5 | 無 | 禁用，換成比喻 | 段落 | 否，比喻先 | 高（推論） | 較長；示範 131 |
| 2 | ASD-STE100 | 步驟 20 詞、描述 25 詞、段落 6 句 | 只准核准字典和技術名稱 | 編號步驟、短段 | 沒規定 | 中：句長和一句一事搬得動，字典和 -ing 規則搬不動 | 較長（推論）；示範 148 |
| 3 | Plain Language | 打開的頁面沒給數字 | 用讀者的詞 | 段落加標題 | 是，長文先摘要 | 高（推論） | 持平或略短；示範 128 |
| 4 | Hemingway | 官方沒數字；仿作版 14 詞以上算難 | 換成簡單字 | 短句段落 | 沒規定 | 中：刪副詞搬得動，年級公式搬不動 | 較短；示範 109 |
| 5 | BLUF | 無（「約 15 詞」沒驗證到） | 沒規定 | 一段結論加背景 | 是 | 高（推論） | 持平加一句開頭；示範 144 |
| 6 | Minto 金字塔 | 無；開場最多 4 句 | 沒規定 | 多層樹：1 個主張加 3–5 組論點 | 是 | 高，有繁中文章和 prompt | 較長；示範 149 |
| 7 | 倒金字塔 | 無 | 沒規定 | 段落，重要度遞減 | 是 | 高（推論） | 持平或略短；示範 150 |
| 8 | Smart Brevity | 標題 6 詞內、導言 1 句、「為什麼重要」1–2 句 | 沒規定 | 粗體小標加條列 | 是 | 高（推論） | 較短；示範 138 |
| 9 | Feynman | 無 | 禁用，對新手講 | 段落加一句總結 | 否，總結在最後 | 高，有繁中文章 | 持平到較長；示範 115 |
| 10 | Diátaxis | 無 | 沒規定 | 四種頁型，一頁一型 | 否，它管歸檔 | 高（推論） | 持平；示範 148 |
| 11 | SBAR | 無 | 沒規定 | 四個固定標籤 | 一半，建議在最後 | 高（推論） | 持平或略短；示範 146 |
| 12 | Checklist | 每個停頓點 5–9 項（書摘） | 用使用者的行話 | 勾選清單 | 否 | 高（推論） | 較短；示範 93 |
| 13 | ICAO 術語 | 一次通話一個指令（二手） | 固定片語、一詞一義 | 欄位式短語加複誦 | 否 | 低到中，原是口語規則 | 單句短、複誦加長；示範 109 |
| 14 | Up-Goer Five | 無 | 全禁，只准 1000 個常用字 | 段落 | 沒規定 | 低，字表是英文的 | 較長（推論）；示範 112 |
| 15 | Basic English | 無 | 加引號、用基本字解釋 | 段落 | 沒規定 | 低，850 字表是英文的 | 較長（推論）；示範 106 |
| 16 | Easy Read | 每句 12 詞、一句一意 | 難詞粗體、解釋一次 | 一行一句 | 是，最重要的先 | 中到高，詞數上限要換算成字數 | 較長；示範 105 |
| 17 | Google／Microsoft | 沒數字（「寫短句」、最多連兩個子句） | 定義縮寫、避開行話 | 編號步驟加條列 | Microsoft 是；Google 是條件先 | 中，時態和大小寫規則只適用英文 | 較短或持平；示範 139 |
| 18 | Caveman／TL;DR | 一句一意、最多 20 詞 | 保留，程式碼原樣 | 電報式片語 | 是，答案先 | 中，中文沒有冠詞可刪 | 較短，有實測（見第五節）；示範 148 |
| 19 | Karpathy 階梯 | 第一階同 STE | 同 STE | 文字 → 圖 → HTML → 影片 | 沒規定 | 高，圖不分語言（推論） | 圖較省字；示範 88 |
| 20 | ADHD 友善 | 沒數字 | 沒規定，粗體只標重要詞 | 有小標的短區塊 | 是，一句摘要 | 高（推論） | 較長（推論）；示範 125 |

fankeel 自己量過的數字可以當參考：同一題用 `plain` 寫要 24 句、平均 13.7 欄，用 `writer` 寫只要 8 句、平均 44.9 欄（`docs/90-agent/reports/2026-10-05-prose-styles.md` 第 20–22 行；一個中文字算兩欄）。短句的代價是句數變三倍。

### 四、把 20 種拆成動作

brief 要求把「規則」這個名詞換成動詞。拆開後只有六種手法：

1. **先放什麼。** 放結論：BLUF、倒金字塔、Minto、Smart Brevity、Microsoft、Caveman、Easy Read、ADHD。放比喻：ELI5、Feynman。放條件：Google。放現況：SBAR。
2. **刪什麼。** 客套、保留語氣、重述：Caveman。副詞、修飾詞、被動：Hemingway。藏在名詞裡的動詞：Plain Language。這一頁不該有的內容：Diátaxis。
3. **限制什麼。** 句長：STE（20／25 詞）、Easy Read（12 詞）、Caveman（20 詞）。清單項數：Checklist（5–9 項）。可用的字：Basic English（850）、Up-Goer Five（1000）、STE（約 900）。
4. **換成什麼。** 術語換成日常詞或比喻：Plain Language、ELI5、Feynman、Easy Read、Up-Goer Five。文字換成圖：Karpathy。段落換成固定欄位：SBAR、Smart Brevity、ICAO。段落換成清單：Checklist、Google。
5. **拆開什麼。** 「我認為」和「我要你做什麼」分開：SBAR。查資料和講道理分開：Diátaxis。
6. **補回什麼。** 結尾複誦關鍵數字：ICAO。寫完再逐項確認：Checklist 的 Do-Confirm。

從別的領域借的做法（借做法，不角色扮演）：醫療 SBAR 借「結尾一定有一句明講要對方做什麼，而且和判斷分開」；航空 checklist 借「每個階段最多 9 項、一項一個動作」；飛航無線電借「關鍵數字在結尾再講一次」；廣播（VOA Special English，沒算進 20 種）借「一句只放一個想法」；臺灣公文（行政院 2019 年函，沒算進 20 種）借「主旨就是全文精要」。

### 五、20 種的出處、規則、適合、缺點

每個網址都是研究員實際打開過的頁面；沒打開的原始來源另外標明。

**1　ELI5**
https://www.howtogeek.com/694298/what-does-eli5-mean-and-how-do-you-use-it
https://synaptiai.github.io/prompt-decorators/api/decorators/ELI5
https://www.storytellingwithdata.com/blog/dont-explain-it-like-im-five
- 規則：把術語換成白話（嚴格模式寫「Avoid any technical terms」）；先放比喻和具體例子；對象是外行人，不是真的五歲（「rarely used literally」）。
- 適合：第一次接觸一個概念。
- 缺點：被批評「encourages the wrong mindset」、讓讀者覺得被當小孩；長回覆裡 AI 會忘記，要再提醒；會變長。Reddit 版規本身沒打開，所有鏡像都失敗。

**2　ASD-STE100 Simplified Technical English**
https://en.wikipedia.org/wiki/Simplified_Technical_English
https://clickhelp.com/?p=1119
https://raw.githubusercontent.com/AminBlg/SimpleEnglish/master/prompts/system-prompt.md
https://www.s-anand.net/blog/simple-writing-hurts-thinking/
- 規則：句長上限，步驟 20 詞、描述 25 詞；段落一個主題、最多 6 句；一句一個指令，用祈使句；刪掉 -ing 形、被動、完成式；用字換成核准字典（約 900 字，一詞一義）。
- 適合：操作步驟、維修手冊、runbook。
- 缺點：讀起來平（「reads a little flat」），不適合帶保留的判斷。唯一打開的實測（6 題、1 個模型）在 prompt 後面加「Answer in ASD-STE100」，品質下降，查證的來源從 66 降到 44，作者建議推理完再簡化。官網 asd-ste100.org 回 403，規則全部來自二手頁。

**3　Plain Language（美國聯邦白話文，Plain Writing Act）**
https://digital.gov/guides/plain-language/writing
https://digital.gov/guides/plain-language/principles
- 規則：為讀者寫、用讀者的詞；長文先給摘要（「Summarize lengthy documents up-front」），段落先放主題句；用主動語態和現在式；刪掉藏起來的動詞（「conduct an analysis of」改成「analyze」）。
- 適合：公告、說明、任何寫給非專業讀者的文件。plainlanguage.gov 現在轉到 digital.gov。
- 缺點：打開的頁面沒有任何數字上限，守沒守到很難用程式檢查；沒找到有人把它當 AI prompt 的頁面；ISO 24495-1 的頁面回 403。

**4　Hemingway 式短句**
https://hemingwayapp.com/help/docs/highlighted-issues
https://hemingwayapp.com/help/docs/readability
https://en.wikipedia.org/wiki/The_Kansas_City_Star
https://skills.every.to/skills/hemingway
- 規則：把難讀的長句拆短；刪副詞和修飾詞；被動改主動；難字換簡單字；堪薩斯星報守則「Use short sentences... Be positive, not negative」。
- 適合：文章、宣傳、對外信件。
- 缺點：官方沒公布門檻數字（14 詞這個數字來自第三方仿作）；年級分數靠英文公式；整段都是短句會單調，fankeel 的 `sepia` 風格正好反對這一點（lib/prose.js:20）。

**5　BLUF（Bottom Line Up Front）**
https://en.wikipedia.org/wiki/BLUF_(communication)
https://www.thepromptindex.com/prompt/2545-bluf-email-reformatter
- 規則：主旨放第一句，背景放後面；維基引 AR 25-50 的「concise, organized, and to the point」；用主動語態；AI prompt 版是「2–3 句摘要」再接全文。
- 適合：狀態回報、電子郵件、交接。
- 缺點：打開的頁面都沒談缺點；AR 25-50 原文沒讀到（PDF 讀不出來或 403），「約 15 詞」這個數字沒驗證到。

**6　Minto 金字塔原理**
https://strategyu.co/pyramid-principle-part-2-communicate-top-down/
https://www.managertoday.com.tw/articles/view/1794
https://youmind.com/zh-TW/landing/x-viral-articles/mckinsey-pyramid-principle-ai-prompts
- 規則：先放一個主張（繁中 prompt 寫「第一行是單一句子的答案或建議」）；下面 3–5 組互不重疊的論點，照一個說得出的順序排；每組下面放證據；開場可以用「情境、衝突、問題、答案」，最多 4 句。
- 適合：提案、決策報告、要說服人的長文。
- 缺點：讀者還沒準備好或有敵意時，該先鋪陳；整齊的金字塔會讓薄弱的論點看起來很穩；會變長。

**7　倒金字塔（新聞寫法）**
https://www.nngroup.com/articles/inverted-pyramid/
- 規則：最重要的先放，細節照重要度遞減；每段第一句就是該段重點；短段落、條列、描述性的小標。
- 適合：新聞、網頁、狀態更新。
- 缺點：頁面沒給數字、沒談缺點；沒找到拿它當 AI prompt 的頁面。

**8　Smart Brevity（Axios）**
https://www.journalism.co.uk/how-axios-is-reinventing-text-journalism-with-smart-brevity/
https://mickmel.substack.com/p/notes-from-smart-brevity-from-jim
https://www.britopian.com/content/chatgpt-prompt-for-smart-brevity/
- 規則：標題 6 個詞以內；導言一句；固定粗體小標「Why it matters」（1–2 句）、「Go deeper」等；三點以上用條列，段落 2–3 句。
- 適合：快訊、週報、狀態更新。
- 缺點：數字多半來自讀書筆記和 AI skill 作者，Axios 官方頁回 403；沒找到批評的頁面；連續的因果說明會被切碎（我的推論）。

**9　Feynman 技巧**
https://subjectguides.york.ac.uk/study-revision/feynman-technique
https://www.bnext.com.tw/article/85397/richard-feynman-ai-learning
https://dev.to/blobxiaoyao/the-feynman-technique-prompt-how-to-make-ai-explain-anything-in-4-layers-of-depth-3076
- 規則：對新手講；用白話、禁用術語；用「為什麼」找出講不清的地方再簡化；用一個比喻；最後濃縮成一句。
- 適合：學新概念、檢查自己懂不懂。
- 缺點：它本來是讀書方法，不是輸出規則（研究員的推論）；不適合簡單或純記憶的內容；費時。

**10　Diátaxis**
https://diataxis.fr/
https://diataxis.fr/how-to-guides/
https://diataxis.fr/reference/
https://diataxis.fr/explanation/
https://ubuntu.com/server/docs/contributing/ai-tools-in-this-project/
- 規則：一頁只做一種事（教學、操作、參考、解說）；教學頁不放解釋（「not the place for explanation」）；操作頁「no digression, explanation, teaching」；參考頁只做中性描述；解說頁放背景和為什麼，不放步驟。
- 適合：整套文件的分類。Ubuntu 的文件專案照頁型自動載入不同的 AI 指示檔。
- 缺點：它管內容放哪一頁，不管句子怎麼寫；術語怎麼處理沒規定；對單一則回覆幫助有限（我的推論）。

**11　SBAR（醫療交班）**
https://ihi.org/fr/node/23161
https://pmc.ncbi.nlm.nih.gov/articles/PMC10855820/
- 規則：固定順序是現況、背景、判斷、建議；現況先放而且要短；背景只留「pertinent, brief」的；「我認為」和「我要你做什麼」分開寫。
- 借的做法：結尾一定有一句明講要對方做什麼。
- 適合：緊急回報、升級求助、交班。
- 缺點：2024 年的回顧說證據薄弱、效果看訓練；最重要的建議放在最後；原文沒有請求時，格式會逼出一條（示範 11 就是）。臺灣醫院的 ISBAR 只在搜尋摘要裡看到，沒打開頁面。

**12　Checklist（Read-Do 邊讀邊做／Do-Confirm 做完再確認）**
https://joelhooks.com/the-checklist-manifesto
https://www.shortform.com/blog/?p=5451
- 規則：先定停頓點（什麼時候拿出清單）；選邊讀邊做或做完再確認；每個停頓點 5–9 項，只列漏掉會出事的項目；用字「simple and exact」，用使用者自己的行話；一頁寫完，60–90 秒內走完。
- 借的做法：步驟每個階段最多 9 項，一項一個動作。
- 適合：操作步驟、收工檢查。
- 缺點：只讀到兩份書摘，Boorman 的原始 PDF 沒打開（403）；解釋性的內容會被丟掉；僵硬的清單可能取代判斷（研究員的推論）。另外，2026-10-22 判決已拒絕過「最多 5 項、其餘藏起來」這條（讀者回報它和 lib/stages.js:127 衝突）。

**13　ICAO 標準術語（飛航無線電）**
https://flightsafety.org/asw-article/putting-it-into-words/
https://en.wikipedia.org/wiki/Aviation_communication
https://en.wikipedia.org/wiki/Airspeak
- 規則（從二手頁整理）：一次通話只給一個指令；一個詞只有一個意思，不用俚語；關鍵數字要對方複誦；說話不超過每分鐘 100 個詞。頁面舉的例子是「cleared to seven thousand」被聽成「two-seven thousand」。
- 借的做法：關鍵數字在結尾再講一次。
- 適合：口頭指令、不能弄錯的數字。
- 缺點：ICAO 原文和 SKYbrary 都沒打開，這是 20 種裡證據最弱的一種；它原是口語規則，搬到書面是推論；沒找到拿它當 AI prompt 的頁面。

**14　Up-Goer Five／Thing Explainer**
https://xkcd.com/1133/
https://blog.xkcd.com/2015/09/22/a-thing-explainer-word-checker/
https://centerforplainlanguage.org/close-but-no-large-smoke-roll/
- 規則：只准用最常用的 1000 個字；不在表上的字一律換成描述；字形變化算同一個字；沒有句長或結構規則。
- 適合：玩笑、謎題、給小孩的短說明。
- 缺點：繞路的說法「vague, cryptic, or clumsy」，語氣幼稚（示範 14 的「另一個小東西」就是）；字表是英文的。

**15　Basic English（Ogden 850 字）**
https://en.wikipedia.org/wiki/Basic_English
https://static.hlt.bme.hu/semantics/external/pages/Ogden-lista/ogden.basic-english.org/wordmenu.html
- 規則：只用 850 個字；動詞換成少數幾個「操作詞」加名詞；術語加引號，再用基本字解釋；沒有句長或順序規則。
- 適合：教外國人英語、國際溝通。
- 缺點：Flesch 批評它「neither basic nor English」；冗長；不適合技術文字；字表是英文的。

**16　Easy Read（易讀）**
https://servicemanual.gov.scot/easy-read
https://en.wikipedia.org/wiki/Easy_read
https://arxiv.org/html/2509.11991
- 規則：每句最多 12 個詞，一句一個想法；最重要的想法先放；難詞用粗體，解釋一次；數字寫阿拉伯數字，避開精確數字；版面上字體 14 以上、每頁最多 4 張圖。
- 適合：寫給認知障礙者、長者、非母語者的公告。arXiv 那篇是用西班牙文 prompt 讓 AI 產出易讀文字。
- 缺點：2017 年的回顧沒發現理解度明顯提升；會變長；精確數字被拿掉。臺灣的《臺灣易讀參考指南》只打開了衛福部的介紹頁，指南內文的 PDF 全部讀不出來；Inclusion Europe 的 PDF 也一樣。

**17　Google／Microsoft 開發者文件風格**
https://developers.google.com/style/highlights
https://developers.google.com/style/clause-order
https://developers.google.com/style/procedures
https://learn.microsoft.com/en-us/style-guide/top-10-tips-style-voice
- 規則：條件或目的放在指令前面（Google）；一步一個動作，動詞開頭；用「你」、主動、現在式；最重要的先講、刪每個多餘的字（Microsoft 的「Lead with what's most important」「Prune every excess word」）；縮寫要定義，不用成語和幽默。
- 適合：開發者文件、操作步驟、介面文字。
- 缺點：沒有句長數字；時態、大小寫、縮寫這些規則只適用英文；Microsoft 這份沒找到被拿來當 AI prompt 的頁面。

**18　Caveman／TL;DR**
https://github.com/JuliusBrussee/caveman
https://raw.githubusercontent.com/JuliusBrussee/caveman/main/skills/caveman/SKILL.md
https://www.implicator.ai/caveman-claude-code-skill-cuts-output-20-your-bill-barely-notices-2/
https://github.com/DenisSergeevitch/chatgpt-custom-instructions
- 規則：答案先放；刪問候、保留語氣、重述、收尾和冠詞（但不刪 not／no／only）；一句一個想法、最多 20 詞；程式碼原樣保留；安全警告和使用者困惑時改回完整句子。有幾個強度等級，最高一級是文言文。TL;DR 版是第一行寫「TL;DR: …」，再接逐步說明。
- 適合：熟手之間的狀態回報、想省輸出字數的時候。
- 缺點：它主要讓文字變短，不是變好懂。README 標題說省 65%；它自己的十題測試是 6,983 降到 4,119 token，而只寫一句「Answer concisely.」就降到 4,334。獨立量測省 12–23%，只比「請簡潔」多省 4%，而輸出只占帳單的 0.6–2.5%。文言文等級沒有量測。

**19　Karpathy 的輸出階梯**
https://api.fxtwitter.com/karpathy/status/2105819303471976479
https://explainx.ai/blog/karpathy-understand-llm-outputs-ste100-diagrams-html-video-2026
https://atmarkit.itmedia.co.jp/ait/articles/2610/13/news017.html
- 規則：2026-10-02 的貼文；順序是 ASD-STE100 式的文字、圖、HTML 頁、客製解說影片；「Instead of writing, ask your LLM to create a diagram.」；文字那一階只求「80% of the way to ASD-STE100」。
- 適合：文字講不清的結構、流程、關係。
- 缺點：原貼文全文沒讀到，鏡像只回摘要，引文來自二手頁；fankeel 請你做決定的畫面不會畫圖或 HTML（2026-10-19 判決第 103 行）。這一階梯 2026-10-05 已經採用過，第一階就是現有的五條規則（同判決第 100–101 行）。

**20　ADHD 友善格式**
https://buttondown.com/access-ability/archive/adapting-chatgpt-to-meet-neurodivergent
- 規則：開頭或結尾放一句摘要；切成短小、有小標的區塊；粗體只標重要的詞（「sparingly」）；進下一步前先確認；步驟編號、一步一個動作（最後這條來自 2026-10-22 判決讀過的 i-have-adhd 本機副本，該判決已採用）。
- 適合：容易分心、想快速掃讀的讀者。
- 缺點：只打開一個二手頁，沒打開正式的無障礙指南；沒有數字；會變長（研究員的推論）。

**另外找到、沒算進 20 種的五個**

- VOA Special English（廣播）：約 1500 字核心，「short, simple sentences that contain only one idea」。
https://www.kith.org/words/2009/07/13/special-english/
- Simple English Wikipedia：一句最多一個附屬子句、不用成語、術語要定義或連結；它自己說通常會多 25–50% 的字。
https://simple.wikipedia.org/wiki/Wikipedia:How_to_write_Simple_English_pages
- 行政院公文規定（臺灣本地）：公文「簡淺明確」，主旨是「全文精要」。
https://www.rootlaw.com.tw/LetterContent.aspx?LCode=1&SOID=237226
- 刪 AI 腔的規則表：目標是不像 AI 寫的，不是好懂；維基頁自己說這些只是跡象，不是規則。
https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- 年級可讀性指標（Flesch-Kincaid 等）：公式數的是英文的詞和音節；論文摘要說 ChatGPT 很難命中指定的年級。
https://arxiv.org/abs/2309.05454

### 六、和 fankeel 現有 `prose.style` 的關係

現有三種內建寫法（lib/prose.js:18-20）加一個 `custom`（:22）：`writer` 是先結論、再原因、附一個例子、術語第一次出現要解釋；`plain` 是一句一件事、先結果、寫出誰做的、短句、步驟編號，註明取自 ASD-STE100；`sepia` 是長短句交錯、該下判斷就下、結尾不重述。這個專案目前沒設定，跑的是預設的 `writer`（lib/profile.js:811；2026-10-19 判決第 105 行）。

| 手法 | 外面誰在做 | fankeel 現況 | 結論 |
|---|---|---|---|
| 先放結論 | BLUF、倒金字塔、Minto、Smart Brevity、Microsoft | `writer` 和 `plain` 都有 | 已經有了 |
| 短句、一句一事、用字固定 | STE、Easy Read、Hemingway | `plain`；句長 160 欄由程式檢查 | 已經有了 |
| 步驟編號、一步一動作 | Checklist、Google、ADHD | `plain`；2026-10-22 判決加進 explain skill | 已經有了 |
| 術語第一次出現就解釋 | Easy Read、Basic English、Google | `writer` 有，`plain` 沒有 | 有一半 |
| 術語換成讀者的日常詞 | Plain Language、ELI5、Feynman | 三種都沒寫 | 用 `custom` 試，合用再升成新值 |
| 固定粗體小標分段 | Smart Brevity、SBAR、ADHD | 風格裡沒有；報告和提問已有固定模板 | 使用者選了才試 |
| 只准用字表 | Up-Goer Five、Basic English、STE 字典 | 沒有 | 不該加，字表是英文的 |
| 電報體、刪冠詞 | Caveman | 沒有 | 不該加，中文沒有冠詞，省的也不多 |
| 文字換成圖或 HTML | Karpathy | 2026-10-19 已判：有人要才做 | 不重判 |
| 一頁一種模式 | Diátaxis | 屬於文件分類 | 不是文風，不該加成 `prose.style` |
| 完整 STE | ASD-STE100 | 就是 `plain` | 不該加，2026-10-19 已拒絕 `ste` |

**怎麼不改程式就試**（我沒有動任何檔案，這是給後面階段的草稿）：

`prose.style` 設成 `custom` 時，fankeel 讀專案裡的 `.fankeel/prose.md`；檔案空白或超過 1200 字會退回 `writer`，建議 550 字以內（lib/prose.js:28-29、:47-51）。下面這段 145 字，是「白話文加第一句講結論」的規則文字：

> 先講結論：第一句就是結果或要讀者做的事，原因放後面。用讀者平常說的詞；檔名、設定名、指令這類正式名稱第一次出現時，用一句日常話說它是什麼。一句只講一件事，主詞寫出是誰做的。要讀者照做的步驟用編號，一步一個動作。比喻最多一個，後面要接原本的名稱，不拿比喻取代事實。不寫客套開頭，不在結尾重述。

切換的指令形式是 `task.js profile set prose.style custom`（取自 2026-10-19 判決第 105 行的 `profile set prose.style plain`；我沒有實跑）。

**它管得到哪裡**：風格文字只在兩個地方被放進 brief——非 build 階段的 stage agent，用在「your report and every gate string」（lib/render.js:734）；以及 fankeel-writer 寫的頁面（lib/render.js:992）。主 session 自己在聊天裡回你的話，我沒找到套用這個設定的地方。不過 plain-language.md 第 9 行說，句長和不用代號這兩條不論風格都由程式檢查，範圍包含主 session 對使用者說的話。

**加成內建值的成本**：三處程式（lib/prose.js:17 的 STYLES、:22 的 NAMES、lib/profile.js:811 的可用值與中文說明），加上測試；2026-10-19 判決第 102 行估過 `ste` 是「4 code sites + 2 tests」，而且每份非 build 階段的 brief 多約 450 字。

### 七、誰查到什麼、我抽查了什麼

**repo 讀者（三位，sonnet）**

- 讀者一回報五條規則在 plain-language.md:15-19、底稿在 :9 與 :11、STYLES 在 lib/prose.js:17-21、加新值要動三處。我打開 plain-language.md 第 9–19 行、lib/prose.js 第 17–22 行與第 23–62 行、lib/profile.js 第 811 行，內容與回報逐字相符。
- 讀者二回報 2026-10-19 判決選「不做新東西、不加 `ste`」，2026-10-22 判決選「以忽略為主，只借編號步驟一條」。我打開前者第 100–106 行、後者第 63–64 行，相符。讀者二另外指出一點：10-22 判決第 130 行說 10-19 判決「也拒絕了固定回覆形狀以外的風格層」，但 10-19 第 129 行拒絕的只是和 `plain` 重複的 `ste`，不是所有新風格。這兩行我沒有自己打開；如果讀者說得對，10-19 判決並不擋「加一個非 STE 的新值」。
- 讀者三回報句長量測表在報告第 18–25 行，量的是欄寬、一個中文字算兩欄；報告比的是三種現有風格各中英一版，沒有外部規則。我打開第 18–25 行，數字相符。

**網路研究員（六組，sonnet）**

我沒有上網工具，所以抽查的是「研究檔裡的列是否和交回的摘要一致」，不是網頁本身。六個檔各抽了數列，全部一致：digital.gov 三頁與蘇格蘭政府 Easy Read 頁（research-plain-language.md 第 9–14 行）、NN/g 與 BLUF 維基頁（research-conclusion-first.md 第 9、17 行）、IHI 的 SBAR 頁與 checklist 書摘（research-handoff-procedure.md 第 9、13 行）、Diátaxis 五頁與 Microsoft 頁（research-explain-devdocs.md 第 18–22、31 行）、Caveman repo 與 Karpathy 鏡像（research-ai-prompts.md 第 9–10、14 行）、STE 與字表類全部來源（research-controlled-vocab.md 第 9–26 行）。

**證據強弱（照來源等級排）**

- 有官方頁：Plain Language、Easy Read、Hemingway、倒金字塔、Diátaxis、Google、Microsoft、SBAR、Up-Goer Five、Caveman（repo 本身）。
- 只有二手頁：STE、BLUF、Minto、Smart Brevity、ELI5、Feynman、Basic English、Checklist、ICAO、Karpathy、ADHD。
- 最弱的三個：ICAO（沒有任何 ICAO 文字）、Checklist（只有書摘）、Karpathy（原貼文全文沒讀到）。

**沒查到或沒做的**

- 沒有任何一種有「一般讀者看了比較懂」的實測。唯一的實測是 STE 那一篇，量的是 AI 的作答品質，結果是變差。
- 沒有任何來源量過中文。表裡的「中文適用度」幾乎都是推論。
- 示範是我寫的，不是把規則丟給模型跑出來的；別的模型照同一規則寫，結果會不一樣。
- 表裡的長度方向多半是研究員的推論；token 沒有量。
- `task.js profile set prose.style custom` 沒有實跑；主 session 的聊天回覆是否受 `prose.style` 影響，我只查到兩個套用點，沒有查遍。
- 沒有畫 chartroom 圖板：我沒讀 `lib/chartroom/` 的行格式，不想交一個格式錯的。

已寫進 context.md 的六條事實：加新值的三處、`custom` 的機制與上限、10-19 判決已拒絕 `ste`、示範底稿的位置、研究檔的位置、風格文字的兩個套用點。

相關路徑：
- F:\ymlab\fankeel\.fankeel\build\ask\1-plain-output-rules-compare-brief.md
- F:\ymlab\fankeel\docs\90-agent\reference\plain-language.md
- F:\ymlab\fankeel\lib\prose.js
- F:\ymlab\fankeel\lib\profile.js
- F:\ymlab\fankeel\lib\render.js
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-10-19-explain-output-formats.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-10-22-i-have-adhd-explain.md
- F:\ymlab\fankeel\docs\90-agent\reports\2026-10-05-prose-styles.md
- F:\ymlab\fankeel\.fankeel\build\task-20261115T073720\scratch\（七個 research-*.md）
- F:\ymlab\fankeel\.fankeel\build\task-20261115T073720\context.md

## 人類的回答

answered: 2026-11-15T08:03:29.352Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 看完 Summary 裡的 20 個改寫示範，哪一種寫法你讀起來最輕鬆？ | 白話文，而且第一句先講結論（示範 3 和示範 5 合起來） | 先不選，保留現在的風格；記到 TODO，之後實際用一陣子再比較哪個好 | 分支外 |
| 選中的寫法，要先只在這個專案試用，還是直接做成每個專案都能選的內建選項？ | 先只在這個專案試用，把規則寫進自訂檔 | 先只在這個專案試用，把規則寫進自訂檔 | 照 pick: |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-15T08:04:04.585Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

## 並排比較的挑選

picked: 2026-11-19（task-20261118T155556 的 survey）
你選了 乙。
- 並排頁：`.fankeel/build/task-20261118T051205/prose-compare.html`，三欄不標寫法。甲是預設的 writer，乙是第六節的候選草稿「白話文加第一句講結論」，丙是 `.fankeel/prose.md` 原本的英文草稿；對照註記在那一頁第 155 行。
- 你的回答記在 `docs/90-agent/records/task-20261118T155556/survey-answer.md`。
- 做了什麼：第六節的 145 字草稿原文存進 `.fankeel/prose.md`（取代丙）。鍵 `prose.style=custom` 還沒設：交接後有 hook 擋 profile.json 的改動，要你自己跑 `node scripts/task.js profile set prose.style custom`；在那之前 `lib/prose.js` 仍用 writer 寫法。
- 之後：再跑兩個任務後問一次要不要留。不留就 `task.js profile set prose.style writer`。

## 試用後的去留

decided: 2026-11-21（task-20261121T050038 的 survey）
你選了 留著 custom。
- 試用：`prose.style` 改成 custom 之後跑完三個任務（task-20261119T031644、task-20261119T094337、task-20261120T223132），比條目要的兩個多一個。
- 你的回答記在 `docs/90-agent/records/task-20261121T050038/survey-answer.md`。
- 做了什麼：`.fankeel/profile.json` 裡 `"prose.style": "custom"` 這一行提交進 git；同一個檔在工作樹上還有 `stage.agents` 等別的改動，不屬於這次，沒有一起提交。`.fankeel/prose.md` 仍是第六節的 145 字草稿。
- 之後：想換回預設，跑 `node scripts/task.js profile set prose.style writer`。
