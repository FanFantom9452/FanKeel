---
judged: 2026-11-10T16:50:52.333Z
model: fable 5.2
agent: fankeel-judge
task: "判決：homelab-diagram 那種精緻度，我們的架構圖做得到嗎"
session: 88ac0ae9-5a4a-497d-bc80-98778fdc1ae6
stage: survey
human: yes
---

# record: docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md

## Question

record: docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md

# 79 — 品牌圖示：我們自己用 SVG 畫，可行嗎

html: yes

## Question

第二份判決（上面 `record:`）pick 了 12 個小任務，第 7 項是「品牌圖示子集入庫：Simple Icons（CC0）單色子集＋NOTICE」。判官問使用者兩題：

1. 「哪些牌子的 logo 可以放進 repo？」（保守／中間／最寬三檔）→ 使用者回答原文：**「你有辦法自己用 SVG 繪製嗎」**
2. 「品牌圖示要單色還是全彩？」→ **單色，跟著主題的墨色走**（判官假設的選項）

使用者沒有額外補充。

請回答使用者的提問，並只針對第 7 項重新給一個 `pick:`（其餘 11 項不重判，照第二份判決）：

- **能不能、該不該**由 fankeel 自己用 SVG 畫品牌／技術圖示（Node、Git、GitHub、Chrome、Claude、VS Code 這類）？分清三件事：
  1. 技術上：我們（agent 或程式）畫得出來嗎？畫得像到一眼認得的程度要花多少？品質怎麼驗（`lib/diagram/verify.js` 式的機器檢查？截圖比對？）。
  2. 著作權：自己重畫一個可辨識的 logo，算不算衍生作品；與直接引用 CC0 的 Simple Icons 相比，著作權面是更乾淨還是沒差別。
  3. 商標：自己畫得越像，商標面的風險跟引用原檔是否一樣；畫得不像，又失去「一眼認出產品」的用處。第二份判決已查到：GitHub 只許黑白不得改動、Chrome／npm／Anthropic 要先申請、Microsoft 沒有明示授權不得使用、Tabler 重畫線條版「等於改動商標」。
- 若「畫 logo 本身」不划算，有沒有**自己畫、但不是 logo** 的替代做法同樣達到「一眼認出是哪個產品」——例如以產品名字首做的統一字標徽章（monogram badge）、類別圖示＋產品名、依產品類型（瀏覽器、版控、執行環境、編輯器）畫通用符號。比較這些做法與 Simple Icons 子集在「辨識度、授權乾淨度、維護成本、零依賴、暗色適配」上的差別。
- 給一個 `pick:`，說第 7 項改成什麼、第一步改哪個檔。

## Open-ended: verbs, and one borrowed practice

把「品牌圖示」換成動詞：「讓讀者一眼認出是哪個產品」「讓圖不必擔心被要求撤下」「讓新產品加進來不用等人畫」。從別的領域借一兩個做法並寫出名稱（例如機場與公共場所的 ISO 7001 象形符號、地圖的通用符號系統、交通標誌的字標與符號並用、出版的 drop cap／monogram），收斂成單一 `pick:`。

## Background

- 第二份判決全文：`docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md`（12 項任務表、圖示集候選表、商標整理、`logo` 欄位放右上角 24×24 槽、`lib/brand-icons.js` 構想）。
- 授權研究檔：`.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md`（65 頁，含各家商標政策）。
- 第一份判決：`docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md`。
- 現有類別圖示：`lib/board-look.js:8-17`（其中 step、gate 與 Lucide 逐元素相同，第 1 項要補聲明）；24×24 圖示槽：`lib/chartroom/geometry/measure.js:6-15`；渲染：`lib/chartroom/geometry/shapes.js`、`svg.js:9`。
- 原則：零第三方依賴、離線可畫（`docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:57-59`）；長期方向是 fankeel 長成整套工具。
- 任務 context：`.fankeel/build/task-20261110T152911/context.md`。

## What counts as an answer

- 先一句直接回答使用者：「自己畫」可以／不建議，為什麼。
- 一張比較表：做法（自畫 logo 仿真、自畫簡化 logo、字標徽章、類別圖示＋名稱、產品類型通用符號、Simple Icons 子集）× 辨識度 × 著作權 × 商標 × 維護成本 × 暗色 × 零依賴。每格有證據（URL 或 path:line）。
- 若能，附一兩個示意（例如一個字標徽章的 SVG 片段，用現有渲染跑過 `checkBoard`）。
- 一個 `pick:`。這不是法律意見，照實寫。

## Answer shape

The judge's seven fixed fields, `ask human:` last (`nothing` when none), then `## 白話` in 繁體中文 of at most 600 characters, then `## Summary` of any length containing the comparison table.

## Answer

pick: 畫得出來，但不建議自己畫商標圖；第 7 項改成「產品字母方塊」：新欄位 `mark` 寫 1–3 個字母，我們自己畫成統一的圓角小方框、用主題墨色、旁邊一定有產品全名；不引 Simple Icons、不建 `lib/brand-icons.js`、聲明檔不加品牌段，依賴少掉第 1 項。第一步改 `lib/chartroom/core/fields.js:57-58`（node 欄位表最後加 `mark`），接著在 `lib/board-look.js:91-94` 的 `glyphAt` 旁加畫方塊的函式。
why: (1) 著作權跟著圖走、不跟著筆走：看著原圖重畫不算獨立創作，重畫的圖繼承原 logo 的狀態，不比 Simple Icons 的 CC0 檔乾淨（`.fankeel/build/ask/79-self-drawn-brand-icons-research.md:13-15,18`）。
(2) 商標看的是像不像與怎麼用，不看檔案誰畫：法院容許的只有「指認所必需的那麼多」，純文字名稱最安全；簡化重畫正是各家禁止的「改動」（同檔 `:31-32,37`；`.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md:163`）。
(3) 技術上塞得進去但驗不了：圖示是原樣拼進 SVG 的字串（`lib/board-look.js:91-94`），而 `lib/diagram/verify.js` 六項檢查全是版面幾何，repo 沒有「跟參考圖比像不像」的工具；要驗就得拿原圖比，比過了就是照抄。
(4) 字母方塊零授權、零等待：reader 在記憶體裡把「圓角框＋No」放進現有渲染，`checkBoard` 回 `{"ok":true,"problems":[]}`；新產品只要寫兩個字母。做法借自化學元素符號與國際車籍代碼（研究檔 79 `:73-74`）。
(5) 代價：辨識度不如真 logo，也沒有來源量過；現行角落圖示只畫 16px（`lib/board-look.js:64`），兩個字母會縮到約 7px，方塊得用自己的 24px 框；成圖沒有人看過。
would flip if: 24px 方框裡兩個字母在站台縮圖尺寸下讀不清（成圖沒人看過）→ 方塊只畫在卡片節點（第 6 項）左側，一般節點只留名稱與類別圖示。
repo 與外掛其實不對外公開散布（第二份判決假設公開、沒查）→ 商標面顧慮大減，原第 7 項的 Simple Icons 保守那一檔可以恢復。
unread: `.fankeel/build/task-20261110T152911/context.md` 沒重開（內容已內嵌在派工訊息）。其餘 brief 點名的檔都有 reader 讀；我自己只抽查了下面 Summary 列的那幾行。網頁我一頁都沒自己開（沒有上網工具），全靠研究員。
delegated: `docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md`（sonnet）；`docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md`（sonnet）；`.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md`（sonnet）；`lib/board-look.js`、`lib/chartroom/geometry/measure.js`、`shapes.js`、`svg.js`、`lib/chartroom/core/validate.js`、`fields.js`、`lib/chartroom/README.md`（sonnet）；`lib/diagram/verify.js`、`lib/board.js`、`scripts/render.js`（只 grep）與記憶體內實驗（sonnet）；`docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:56-59`、`docs/90-agent/reference/plain-language.md`、`lib/judgepage.js`、`lib/askhuman.js`、`lib/plain.js`、`agents/fankeel-judge.md`、`scripts/context.js`（sonnet）；網路研究寫成 `.fankeel/build/ask/79-self-drawn-brand-icons-research.md`（researcher，opus）；`ask human:` 冷讀（sonnet）。
checklist: 1 第二份判決的第 7 項原文與依賴 — answered。2 第一份判決對圖示的約束 — answered。3 研究檔 78 的各家商標政策 — answered（該檔沒談著作權門檻與指認性使用，由第 7 行補）。4 圖示資料形狀、槽位、顏色、欄位 — answered。5 機器檢查與字母方塊實驗 — answered（成圖沒人看；「字母改用筆畫」沒試）。6 零依賴原文、白話規則、record 檢查 — answered（「離線可畫」四字不在 `:57-59`，那三行只有「零依賴是硬規矩」；我自己跑 `askhuman.problem` 對故意寫壞的版本也回 null，等於沒驗到，只確認 `parse` 讀出 1 題 3 個選項）。7 網路：重畫的著作權、商標、撤除前例、別人怎麼做、借用做法 — answered，有缺口（美國著作權局手冊沒讀成；ISO 7001／9186 頁沒開成；沒有字母方塊辨識率的量測）。cold read: 重寫一次。
ask human:
  - q: 各家的商標圖我們不能照著描：畫得像，就等於用了人家的招牌。我們自己畫得出來的是「字母方塊」。那是把產品名稱的一兩個字母放進統一的小方框，像元素週期表的 Fe。例如 GitHub 變成「Gh」，Node 變成「No」。這樣的話，圖上還要不要放真的商標圖？
    option: 不放真的商標圖，全部用自己畫的字母方塊，旁邊寫產品全名 (assumed)
      pro: 沒有哪一家能要求我們把圖拿掉；新產品打兩個字母就有方塊。
      con: 讀者看到的是字母方塊，不是熟悉的章魚貓或六角形。
    option: 字母方塊照做，另外只替 Git 和 GitHub 放真的商標圖 → 原本排第七的「放商標圖」這一步分兩段：先做字母方塊；再從一個免費開放的圖示庫（Simple Icons）抄這兩個圖進專案，並註明圖的出處、商標屬於哪家公司
      pro: 最常畫到的兩個產品一眼就認得。
      con: 同一張圖會有兩種風格。GitHub 的圖只能用黑色或白色，形狀不能動。對方改了規定，我們也得跟著換圖。
    option: 兩種都不要，維持現在的類別小圖示加產品名稱 → 原本排第七的「放商標圖」這一步取消，整件事少做一步
      pro: 不必多寫任何程式。
      con: 圖上沒有任何記號標出「這是哪個產品」，離你看到的那張參考圖最遠。
    reason: 字母方塊看起來夠不夠、值不值得為了熟悉感多擔一點被要求拿掉圖的風險，是你看圖的感受與取捨，檔案裡查不到。

## 白話

畫得出來，但我們該自己畫的是「字母方塊」，不是各家的商標圖。
好比路邊攤自己手繪一個很像麥當勞的 M：畫得越像，越是在用人家的招牌；畫得不像，客人又認不出來。管招牌的規矩看的是「像不像」，不看是誰畫的，所以自己重畫並沒有比較安全。
所以原本排第七的「放商標圖」改成這樣：把產品名稱的一兩個字母放進統一的小方框，像元素週期表的 Fe，旁邊照常寫產品全名。GitHub 是「Gh」，Node 是「No」。
這樣沒有人能要求我們把圖拿掉，新產品打兩個字母就有，也不用抄任何外面的檔案。
代價是讀者看到的是字母，不是熟悉的章魚貓；而且縮得很小時讀不讀得清，還沒有人實際看過成圖。
要不要另外替少數幾家放真的商標圖，由你決定。

## Summary

這不是法律意見。網頁來源全部由研究員開，我只讀了他寫的研究檔。

### 直接回答使用者

可以畫，但不該畫 logo。技術上 agent 寫得出 SVG 路徑，現有渲染也收得下；問題在畫完之後。畫得像，著作權與商標的處境跟直接引用原檔一樣，還少了一份可以指的授權檔。畫得不像或畫成自己的風格，就是各家明文禁止的「改動標誌」，而且讀者認不出來。該自己畫的是不屬於任何人的東西：一個統一的小方框加產品名稱的字母。

### 三件事分開看

**技術。**
- 圖示在 `lib/board-look.js` 是一段原樣拼進 `<g>` 的 SVG 字串（`:91-94`，我抽查過），所以任何路徑、甚至 `<text>` 都放得進去。
- 品質驗不了。`lib/diagram/verify.js:12` 的六項檢查是節點重疊、出框、線穿節點、標籤重疊、文字溢出、出界，沒有一項看圖示本身；repo 裡 grep 不到 `pixelmatch`，`scripts/render.js` 只截圖不比對（reader 讀的，我沒抽查這兩處）。
- 要驗「像不像」只能拿原圖當參考；研究員找到的 SVG 評測也都是對著參考圖算相似度（研究檔 79 `:83`）。「驗過很像的自畫 logo 等於照抄」是研究員與我的推論，沒有來源這樣寫。
- 畫一顆要花多少，沒有人實測。我自己的估計：幾何型的（Git 菱形、Node 六角）幾輪就能認得，有機輪廓的（章魚貓、Claude 的星芒）不穩；這是估計，不是量出來的。

**著作權。**
- 獨立創作指的是沒看過原作；看著 logo 重畫不算（Feist，研究檔 79 `:15`）。若原 logo 受保護，重畫就是重製或「改作」（17 U.S.C. §101、§106，`:13-14`）。
- Wikimedia Commons 的說法：把 logo 做「瑣碎簡化」不產生新著作權（`:18`）。
- 所以自畫的圖繼承原 logo 的狀態：Git 仍是 Jason Long 的 CC BY 3.0，要署名（`:20`）。Simple Icons 的 CC0 也只放棄描圖者自己的權利，免責聲明寫明不代表每顆都是 CC0（`:30`）。兩邊在著作權上沒有差別，自畫並不更乾淨。
- Commons 把 Chrome、VS Code、npm 標成「太簡單、不受著作權保護」（`:22-23,26`），但那是次級來源；美國著作權局手冊的原文沒讀成。

**商標。**
- 指認性使用的三要件之一是「只用指認所必需的那麼多」；法院舉例不得用獨特字體、配色、徽章（New Kids，`:31`），Toyota v. Tabari 認定用了 Lexus 的圖形標誌就是「超過必要」（`:32`）。純文字名稱最安全，logo 不論抄來或自畫都是曝險。
- 擁有者禁止改動：GitHub 不得改色改形（研究檔 78 `:60`）、Anthropic 不得改動（78 `:65`）、Python 不准改形狀且改色要許可（79 `:37`）、Azure 不得改變圖示形狀（79 `:62`）。
- brief 寫「Tabler 重畫線條版等於改動商標」。reader 指出這句是研究檔 78 自己的推論（`:163`，我抽查過原文是 "Tabler's outline redraws are themselves altered marks"），不是 Tabler 或任何擁有者的話。

### 比較表

R79 是 `.fankeel/build/ask/79-self-drawn-brand-icons-research.md`，R78 是 `.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md`。

| 做法 | 辨識度 | 著作權 | 商標 | 維護成本 | 暗色／單色 | 零依賴 |
|---|---|---|---|---|---|---|
| 自畫 logo 仿真 | 高，等同原 logo（R79:66） | 跟原圖一樣：受保護就是重製或改作；Git 仍要署名（R79:13-15,20） | 跟引用原檔一樣；用圖形標誌已超過指認所需（R79:32） | 高：一個產品一張，對方改版要重畫；像不像沒有工具可驗（`lib/diagram/verify.js:12`） | 差：許多標誌在 24×24 單色下不好認（R79:52） | 合（字串入庫，`lib/board-look.js:91-94`） |
| 自畫簡化 logo | 中到高，越簡化越不像 | 認得出來就仍是改作；簡化不生新著作權（R79:13,18） | 最差：就是被禁止的改動（R78:60,65,163；R79:37,62） | 高，另多一套風格要顧 | 好，線條自己定 | 合 |
| 字母方塊 | 中：像元素符號，要配全名才成立（R79:74,66）；沒有量測 | 乾淨：只有字母與框（R79:18；手冊原文沒讀成） | 低，前提是不用對方的字體、顏色、徽章（R79:31）；「縮寫」風險只見於沒開的摘要（R79:86） | 近零：寫字母就有（實驗過 `checkBoard`） | 最好：文字直接上墨色；但板子現在只有亮色、圖示用類別固定色（`lib/board-look.js:93`），要等第 4 項 | 合；字用系統字型（`lib/board-look.js:27`） |
| 類別圖示＋產品名 | 讀名稱最準，類別一眼可見（R79:54,62）；這就是現況（第一份判決 `:159`） | 乾淨，前提是圖示真的自己畫；step、gate 與 Lucide 相同，要補聲明（第二份判決 `:119`） | 最低：純文字名稱是指認用法的安全港（R79:31,37） | 零 | 好 | 合 |
| 產品類型通用符號 | 低：看得出是瀏覽器，看不出哪一個；沒標籤的圖示會被誤讀（R79:66） | 乾淨（美國運輸部象形符號屬公有、Maki 是 CC0，R79:68-69） | 無 | 低，但每種類型要有人畫，且與現有七類別重疊（`lib/board-look.js:10-18`） | 好 | 合 |
| Simple Icons 子集 | 高，但缺 Microsoft 全系含 VS Code（R78:15） | CC0 檔，個別另標，Git 是 CC BY 3.0（R78:11,14；R79:30） | 曝險不變：Chrome、npm、Anthropic 要先申請，Microsoft 要明示授權（R78:61-65）；它自己已陸續撤掉 Microsoft、Adobe、OpenAI（R78:15-16；R79:42,46） | 中：釘版本、跟著撤、新產品要等 | 好：單一路徑 24×24（R78:13） | 入庫才合（R78:165） |

表中引用的網址（研究員開過）：

https://www.law.cornell.edu/uscode/text/17/101
https://www.law.cornell.edu/uscode/text/17/106
https://www.law.cornell.edu/supremecourt/text/499/340
https://commons.wikimedia.org/wiki/Commons:Threshold_of_originality
https://law.resource.org/pub/us/case/reporter/F2/971/971.F2d.302.90-56258.90-56219.html
https://hallapproved.com/us/cases/ca9/2010/150282
https://www.python.org/psf/trademarks/
https://learn.microsoft.com/en-us/azure/architecture/icons/
https://raw.githubusercontent.com/simple-icons/simple-icons/develop/DISCLAIMER.md
https://github.com/simple-icons/simple-icons/pull/10018
https://github.com/simple-icons/simple-icons/pull/13944
https://github.com/lucide-icons/lucide/issues/670
https://pictogrammers.com/docs/library/mdi/guides/brand-icons/
https://c4model.com/diagrams/notation
https://mermaid.js.org/syntax/architecture.html
https://www.nngroup.com/articles/icon-usability/
https://en.wikipedia.org/wiki/Chemical_symbol
https://en.wikipedia.org/wiki/International_vehicle_registration_code
https://mutcd.fhwa.dot.gov/htm/2009/part2/part2a.htm
https://en.wikipedia.org/wiki/DOT_pictograms
https://github.com/mapbox/maki
https://arxiv.org/abs/2312.11556

### 換成動詞，與借來的做法

- 「讓讀者一眼認出是哪個產品」：靠產品全名。C4 記法要求每個容器明寫技術名稱，不提 logo（R79:54）；Azure 也建議圖示旁寫產品名（R79:62）。字母方塊是掃視時的定位點，不是名稱的替代品。
- 「讓圖不必擔心被要求撤下」：不放任何商標圖。圖示庫自己都在撤：Lucide 寫「不能合法地改動並散布」（R79:49），Material Design Icons 以法律理由棄用全部品牌圖示（R79:52-53）。
- 「讓新產品加進來不用等人畫」：字母由畫圖的人在欄位裡寫。
- 借用一，化學元素符號：一個大寫字母加至多一個小寫，放在統一的格子裡（R79:74）。
- 借用二，國際車籍代碼：1–3 個字母放進統一的白底橢圓（R79:73）。
- 借用三，美國道路標誌手冊 2A.12：大眾還不熟的符號要配文字牌（R79:75）。所以方塊永遠與產品全名同時出現。
- brief 提的 ISO 7001 沒開成，66% 的理解率門檻只見於沒開的摘要；我沒有拿它當依據。

### 第 7 項改成什麼

原文（第二份判決 `:125`，我抽查過）：「品牌圖示子集入庫：新欄位 `logo`，路徑資料釘版本，聲明檔加一段」，成本 M，依賴 1、4、6，檔案 `lib/brand-icons.js` → `fields.js` → `lib/board.js:103`。

新的第 7 項：

- 標題：產品字母方塊。新欄位 `mark`，值是 1–3 個字元；我們畫統一的圓角方框加字母，旁邊一定有產品全名。
- 依賴：4、6。第 1 項不再是依賴，因為沒有第三方素材要聲明。第 1 項本身照做，step 與 gate 的 Lucide 聲明仍然要補。
- 成本：估計由 M 降為 S，沒有實作過。
- 檔案順序：`lib/chartroom/core/fields.js:57-58` 加欄位 → `lib/board-look.js:72-94,141-144`（`prepare`、新函式、`decorate`）→ `lib/chartroom/geometry/measure.js:14-15,50` 留位。
- 為什麼先改 `fields.js`：不在欄位表裡的鍵，`checkBoard` 會給 `unknown-key` 警告（`lib/board.js:196-200`，我抽查過）。
- 照舊的三個設計（第二份判決 `:181-183`，我抽查過）：另開欄位不占 `icon`；一般節點放右上角、卡片節點放左側；用主題墨色、不套類別色。
- 拿掉的：`lib/brand-icons.js`、釘 Simple Icons 16.37.0、`NOTICE.md` 的品牌段與商標聲明。第二份判決 `would flip if` 裡「Simple Icons 撤圖就改取 Devicon」那句也不再需要。
- 字母規則：照元素符號寫法，首字大寫、次字小寫，統一框、統一字型，不用對方的顏色、字體、徽章形狀。例如 npm 寫「Np」；小寫 npm 放進方框就是 npm 標誌的樣子（這句是我自己的認識，沒有查證）。
- 欄位不叫 `logo`，因為它不是 logo；不叫 `badge`，因為 `measure.js:12-13` 的 badge 已經是鑽入標記。
- 這個方向與「fankeel 長成整套工具」一致：產品記號自己產生，不靠外面的圖示集。

### 兩個會影響實作的發現

- brief 與第二份判決都說「正合既有的 24×24 圖示槽」。reader 讀到的是：`measure.js:6-8` 的 24×24 是 Chartroom 自帶的「上方置中」槽，fankeel 沒在用；實際畫出來的類別圖示是角落的 16px（`lib/board-look.js:64` `GLYPH = 16`，`:93` 以 16/24 縮放，我抽查過）。原第 7 項若照計畫放右上角，logo 也只有 16px。
- 所以字母方塊不能沿用 `glyphAt` 的縮放：實驗裡 11px 的字會剩約 7px。方塊要用自己的 24px 框，`GLYPH_ROOM` 要由 28 加寬。

### 示意

reader 在記憶體裡暫時改寫 `service` 類別的圖示再還原，沒有動檔案。`checkBoard` 回 `{"ok":true,"problems":[]}`。`checkBoard` 不看圖示內容，這個結果只證明現有管線收得下。輸出的片段：

```svg
<g data-glyph-for="n"><g transform="translate(441.52 8) scale(0.6666666666666666)" fill="none" stroke="#14938d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="22" height="22" rx="5"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="bold" fill="#14938d" stroke="none">No</text></g></g>
```

這裡的顏色是類別色、尺寸是 16px，都是現況；新的第 7 項要改成墨色與 24px。

下面這張板子我自己用 `checkBoard` 跑過，回 `{"ok":true,"problems":[]}`：

```chartroom
{"chartroom":1,"title":"第 7 項怎麼改","root":"main"}
{"view":"main","title":"第 7 項怎麼改","dir":"LR"}
{"node":"q","in":"main","label":"使用者問\n能不能自己畫","icon":"fk:gate"}
{"node":"a","in":"main","label":"自己畫商標圖\n越像越是用人家的招牌","icon":"fk:step"}
{"node":"c","in":"main","label":"字母方塊加產品全名\n自己畫，寫兩個字母就有","icon":"fk:step"}
{"node":"f","in":"main","label":"Simple Icons 子集\n檔案可抄，商標另算","icon":"fk:external"}
{"node":"t","in":"main","label":"第 7 項（新）\n新欄位 mark，不引第三方","icon":"fk:service"}
{"edge":"e1","in":"main","from":"q","to":"a","label":"不建議"}
{"edge":"e2","in":"main","from":"q","to":"c","label":"採用"}
{"edge":"e3","in":"main","from":"q","to":"f","label":"留給使用者決定","dash":true}
{"edge":"e4","in":"main","from":"c","to":"t"}
```

### 抽查

每個 reader 我各開一處，內容都與回報相符：

- 第二份判決 `:125`、`:181-183`
- 第一份判決 `:92-99`（第一次問品牌圖示時，預設是「不要，維持七個類別圖示」）
- 研究檔 78 `:160-163`
- `lib/board-look.js:62-94`
- `lib/board.js:196-204`
- `lib/chartroom/core/fields.js:48-58`
- `lib/plain.js:40-73`（選項代號的四條規則）
- 研究檔 79 的結尾分析、六乘六表，以及表中引用的 26 列來源

兩處與 brief 的說法不同：

- brief 說零依賴、離線可畫的原則在 `2026-10-25-mermaid-renderers-vs-chartroom.md:57-59`。reader 讀到那三行只有「零依賴是硬規矩」（`:58`）；「離線可畫」是第一份判決提問裡的用語（`:97,99`）。
- 「Tabler 等於改動商標」是研究檔的推論，見上。

### 沒做到的

- 沒有人看過任何成圖；字母方塊在 24px 與縮圖尺寸下讀不讀得清沒有驗。
- 沒有實際畫任何一顆 logo 來量成本。
- 美國著作權局手冊、ISO 7001／9186、Material 與 Salesforce 的頭像頁都沒開成；Commons 的標示是次級來源，Claude 符號那一頁的 CC0 標示來自非擁有者，不可靠。
- 沒有來源比較過字母方塊、圖示加文字與 logo 對軟體產品的辨識率。
- `ask human:` 冷讀後重寫了一次，重寫版沒有再冷讀。`askhuman.problem` 我的呼叫方式對故意寫壞的版本也回 null，所以格式只靠 `parse` 的結果與我讀 `lib/plain.js:65-70` 的規則確認。
- repo 是否公開沒查。

### 留給後續階段的

我往 `F:/ymlab/fankeel/.fankeel/build/task-20261110T152911/context.md` 加了三條事實（現在 10/40）：圖示是原樣拼入、以 16/24 縮放、用類別固定色；不在欄位表的鍵只給警告；自己重畫不比 Simple Icons 乾淨。

相關檔案：

- F:/ymlab/fankeel/.fankeel/build/ask/79-self-drawn-brand-icons-research.md（新的研究檔，六乘六表在 `:125-136`）
- F:/ymlab/fankeel/.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md
- F:/ymlab/fankeel/lib/chartroom/core/fields.js
- F:/ymlab/fankeel/lib/board-look.js
- F:/ymlab/fankeel/lib/chartroom/geometry/measure.js
- F:/ymlab/fankeel/lib/board.js

## 人類的回答

answered: 2026-11-10T16:51:55.085Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 各家的商標圖我們不能照著描：畫得像，就等於用了人家的招牌。我們自己畫得出來的是「字母方塊」。那是把產品名稱的一兩個字母放進統一的小方框，像元素週期表的 Fe。例如 GitHub 變成「Gh」，Node 變成「No」。這樣的話，圖上還要不要放真的商標圖？ | 不放真的商標圖，全部用自己畫的字母方塊，旁邊寫產品全名 | 不放真的商標圖，全部用自己畫的字母方塊，旁邊寫產品全名 | 照 pick: |
decision: 照 pick:

