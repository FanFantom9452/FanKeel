---
judged: 2026-11-19T07:53:20.707Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 69d3790a-cfb1-4b95-8dc6-948250145e5f
stage: ask
human: yes
---

# 3 — design 畫面關卡的定稿：題目、選項、草圖粗細

## Question

record: docs/90-agent/judgements/2026-11-19-design-entry-gate.md

# 3 — design 畫面關卡的定稿：題目、選項、草圖粗細

## Question

第二份判決（上面的 record）定了：每次前端工作在情境確認後固定問「畫面草圖」「手機版」兩題，AI 只決定哪一項標 `(Recommended)`；答案寫成 `mockup:` 一行由 guard 把關；render.json 的窄頁不再代答手機；`auto` 不再跳過；草圖只讀版面層規則。

使用者答了第二份的兩題：

- 草圖張數：選「四張，其中一張保留現在的樣子」（判決假設的是三張）。
- 草圖粗細（選項外，原文）：「基本上是夠 當然可以問使用者 有沒有足夠詳細 如果初始最草圖 是先確認排版 就OK 那這樣草圖就不用REVIEW 越快擬定方向後 之類的 除非使用者希望精細一些 你看看你會怎麼樣的設計 GATE 我看看 你會怎麼提問問題 然後使用者有哪些選擇 列給我看看」

要判的是：**這道關卡的定稿**——每一題的 header、question、每個選項的 label 與 description（含 token 數字），何時出現哪一題，草圖粗細怎麼讓使用者選（另開一題、併進題 1 的選項、或在挑方向那一關才問「要不要細一點」），以及草圖畫完後「挑方向」那一關的題目與選項。答案要能直接貼進 `skills/fankeel-design/direction.md`。

## Options

- A. 主控的草案（下面 Background）照用：關卡 A 三題（畫面草圖／手機版／草圖粗細），關卡 B 一題（挑方向）。
- B. 粗細不另開題：題 1 的發散選項拆成兩個（「先看四個方向（只排版）」「先看四個方向（含一個詳細頁）」），關卡 A 只兩題。
- C. 粗細延後：關卡 A 只兩題，草圖一律只排版；關卡 B 挑方向時多一個選項「方向還看不出來，挑兩張畫細一點」。
- D. 你看完認為更好的形狀。

## Background

### 主控給使用者看的草案（使用者要求「列給我看看」，這份已經給他看過）

關卡 A（情境確認後，一次 AskUserQuestion）
- 題 1 header `畫面草圖`：「這次會動到畫面（<哪個畫面、改什麼、AI 判定的改動級別>）。動工前要先畫圖嗎？」
  - 先看四個方向 — 約 31 萬 token；四張只排版的粗略草圖，一張保留現狀，不派 review；挑一張或混搭後再畫完整一張（另計）
  - 直接畫一張 — 約 18–29 萬 token；一張完整 mockup，方向錯要整張重畫
  - 這次不畫 — 不花畫圖 token；只用文字寫做法
- 題 2 header `手機版`：「這次的圖要不要加畫手機寬度？」
  - 只畫桌面 — build 仍會在 412 寬檢查跑版，那只是檢查，不代表要做手機版
  - 加畫手機版 — 完整圖多畫一個手機寬畫面；token 增加多少還沒量過
- 題 3 header `草圖粗細`（只在題 1 可能選發散時出）：
  - 只看排版 — 每張約 7–8 萬；只畫第一屏版面，最快定方向
  - 多一個主要操作畫面 — 每個方向畫入口加一個詳細頁，token 約加倍
- Recommended 規則：新畫面、搬動或增刪區塊、改導覽、或拿不準 → 先看四個方向；只改既有元件內部 → 直接畫一張；只改文字、顏色、數值 → 這次不畫；使用者明說要發散就照他。

關卡 B（草圖畫完）
- header `挑方向`：四個網址各一行印在題目上方；選項 A/B/C/D <名字>（各一句繞著什麼組織）、都不對（回情境，最多再一輪）；混搭寫在 Other。
- 答案寫成 `mockup:` 與 `direction:` 兩行；只有超出同意範圍才再問。

### 限制（來自 fankeel 與使用者偏好）
- AskUserQuestion 一次最多 4 題、每題 2–4 個選項；header ≤12 欄；description ≤100 字（`lib/handoff.js:303,312,316`）。
- `(Recommended)` 寫在 label 後，建議項排第一（`docs/90-agent/reference/gate-layout.md:25-27`）；不在 description 寫「建議」。
- 網址印在問題上方，不放在選項裡；網址單獨一行。
- 第二份判決的 token 數字（第一份判決 :213-215，來自 271dac13 一個 session，只核對過兩個）：草圖每張 71,605–84,614（四張 310,102）；完整圖 177,656–288,475；單塊修改 111,176–180,529。草圖分層讀規則後應更低，尚未量。
- 情境確認那一問若還沒送出，可和關卡 A 同一次 AskUserQuestion（第二份判決的建議）。
- 使用者希望「越快擬定方向」，草圖不 review。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-entry-gate.md`（第二份判決全文，第 2、6、7 節）
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-diverge-first.md`（草圖規格、挑方向那題、「都不對」規則）
- `F:/ymlab/fankeel/docs/90-agent/reference/gate-layout.md`、`F:/ymlab/fankeel/lib/handoff.js:295-320`
- `F:/ymlab/fankeel/.fankeel/build/2026-11-19-station-concepts/concept-A.html` 至 `concept-D.html`（上一輪的四張草圖，看實際粗細）

## What counts as an answer

- 關卡 A、關卡 B 每一題的定稿全文（header、question、每個選項 label + description），可直接貼進 direction.md；張數用四張。
- 草圖粗細怎麼給使用者選，選定 A／B／C／D 之一並說理由（例如題數、使用者「越快越好」與「想細一點可以選」）。
- 每題出現的條件與 `(Recommended)` 的判定表（沿用或修改第二份的）。
- 四張草圖的分工規則（一張保留現狀，另外三張怎麼拉開差異）。
- 寫進 design.md 的 `mockup:` 一行格式（含張數與粗細）。
- 若還有必須使用者拍板的，放 `ask human:`；第一、二份已答過的（頻率、張數、手機併入）不要再問。

## Answer shape

七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`。

## Answer

pick: D — 粗細延後到看完草圖才問（選項 C 的時機），但不做成第五個選項：關卡 A 維持兩題（畫面草圖、手機版），關卡 B 一次送兩題（「挑方向」四選一，加「草圖夠嗎」三選一：夠了畫完整圖／不夠細先加畫／都不對重談）。
why: 使用者原話「可以問使用者有沒有足夠詳細」是看過圖才答得出來的事，又要越快定方向、草圖不 review（第二份判決 :379），所以粗細放在看完之後。
  選項 A 的第三題做不到「只在選發散時出現」：同一次提問的題目會一起出現、每題都要有答案才能送出（gate-layout.md:29），選「直接畫一張」也得答；和情境確認同一次送就滿四題上限。
  選項 C 照字面做不到：四張方向佔滿一題的四個選項上限（gate-layout.md:28），「都不對」和「畫細一點」放不進同一題，只能開第二題。
  上一輪四張其實比「只排版」細（concept-C、concept-D 帶 script，D 有三個抽屜分頁），使用者說的「夠」是對那種粗細說的；新規格更粗，所以看完之後一定要有「不夠細，先加畫」這個出口。
  選項 B 讓題 1 每次四個選項、沒看到圖就要決定粗細，四張都畫細估計約 62 萬 token（沒量過）。
would flip if: 量出只排版的草圖沒有比多一個操作畫面的便宜兩成以上 → 預設改成每張兩個畫面，「不夠細，先加畫」拿掉。
  實際用起來三次草圖有兩次答「不夠細，先加畫」→ 把細的草圖併進題 1 的選項（選項 B 的形狀）。
unread: nothing
delegated: docs/90-agent/judgements/2026-11-19-design-entry-gate.md（sonnet）；docs/90-agent/judgements/2026-11-19-design-diverge-first.md（sonnet）；docs/90-agent/reference/gate-layout.md、lib/handoff.js:285-335、docs/90-agent/reference/plain-language.md（sonnet）；.fankeel/build/2026-11-19-station-concepts/concept-A.html 至 concept-D.html 與目錄清單（sonnet）；skills/fankeel-design/ 清單與 SKILL.md、agents/fankeel-mockup.md、lib/situation.js（sonnet）；.fankeel/build/task-20261119T064206/scratch/research-diverge.md、research-entry-gate.md（sonnet）；ask human 冷讀（sonnet）
checklist: 1 第二份判決定了哪些字、建議表、`mockup:` 格式、guard 規則 — answered
  2 第一份判決的草圖規格、挑方向題、「都不對」規則、token 數字 — answered
  3 gate-layout.md 的版面規則 — answered（網址位置與自由答案用法不在這一頁，照使用者記憶裡的規則）
  4 lib/handoff.js 有沒有 label 上限、選項數、description 怎麼算中文 — answered（label 無上限；description 一個中文字算一字）
  5 plain-language.md 對提問與白話段的規則 — answered
  6 上一輪四張草圖實際多粗 — answered
  7 direction.md 在不在、SKILL.md 現有寫法、mockup agent 有沒有草圖分支、`mockup:` 有沒有人在讀 — answered（direction.md 不存在；兩行今天都沒有程式在讀）
  8 外部研究對「先問粗細還是看完再補」說了什麼 — answered（沒有直接來源，只有推論）
  cold read: 通過（三個選項都複述正確；讀者說「動工前那一關」「操作畫面」是用猜的，我在題幹補了說明，補完沒有再讀一次）
ask human:
  - q: 以後動到畫面，AI 會停下來問你兩次：動工前問要不要畫圖，四張方向草圖畫完後問往哪一張走。草圖預設只畫排版，也就是每張只畫一打開看到的第一個畫面。「想畫細一點」（每張多畫一個點進去做主要那件事的操作畫面）這個選擇，你要它在哪個時候出現？（token 是 AI 讀寫文字的計量單位，用得越多費用越高。）
    option: 畫之前另開一題問粗細 → 動工前那一次變成三題（畫面草圖、手機版、草圖粗細），看完草圖那一次只問挑哪一張
      pro: 你在草圖開畫前就能要求四張都多畫一個操作畫面，不必先看一輪粗的。
      con: 每次動到畫面你都要多答一題，連你選「直接畫一張」或「這次不畫」時這一題也會出現；四張都畫細估計約 62 萬 token，是只畫排版的兩倍，還沒量過。
    option: 畫之前併進第一題，多一個選項「先看四個方向，每張多畫一個操作畫面」 → 動工前那一次維持兩題但第一題變四個選項，看完草圖那一次只問挑哪一張
      pro: 題數不變，你一開始就能選細的草圖。
      con: 第一題每次都有四個選項要讀；你還沒看到任何草圖就得決定粗細，選細的估計約 62 萬 token，還沒量過。
    option: 看完四張草圖才問，挑方向那一次多一題「草圖夠你定方向了嗎」 (assumed)
      pro: 動工前你只答兩題，最快看到四張草圖；看不出來時只加畫你挑的那一張，每張約 7 到 8 萬 token。
      con: 你想看細的時候要多等一輪，先看粗的四張，再等加畫的那一張。
    reason: 這是你看圖做決定的習慣，沒有檔案記著；你上一次的回答「可以問使用者有沒有足夠詳細……除非使用者希望精細一些」兩種時機都說得通。

## 白話

粗細不在動工前問，改成四張草圖畫完、你看過之後才問。
這像裝潢先看四張平面配置圖：先決定格局，看不出來再請設計師補一張立面，不必一開始四張都畫到細。
因為你要越快定方向越好，而且夠不夠細要看到圖才知道；動工前多一題，你選「直接畫一張」時也得答。
動工前 AI 只問兩題：要不要畫圖、要不要加畫手機寬度。草圖畫完後 AI 一次問兩題：往哪一張走、草圖夠不夠。
第二題有三個答案：夠了就畫完整圖；不夠細就只替你挑的那張加畫一個畫面，約 7 到 8 萬 token（AI 的用量單位，越多越貴）；都不對就回頭重談，再畫一輪約 31 萬 token。
四張裡固定一張維持現狀。另外三張要真的不一樣：組織方式、進出方式、第一眼最大那一塊，三項至少兩項不同。

## Summary

### 1. 讀到什麼

**第二份判決**（`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-19-design-entry-gate.md`）
- 題一、題二原文在 :169-186；建議表 :194-199；`mockup:` 一行格式 :205；只問一題與再問的條件 :212-214；離開模式 :216。
- :188 寫明「是兩題不是 brief 選項 A 的三題」，也寫明沒查過這些上限是否檢查階段中途的提問。
- 草圖只讀版面層規則的對照表 :268-274；guard 五條 :297-303；字要放新檔 `skills/fankeel-design/direction.md` :276。
- 使用者的兩個回答 :378-379（四張；粗細那段原話），:387 決定重問。
- 這份判決沒有挑方向那一關的題目，只有「挑定後寫 `direction:`」（:207）。

**第一份判決**（`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-19-design-diverge-first.md`）
- 草圖規格 :181；誰畫、prompt 第一行 `direction sketch: <字母> <名字> — <繞著什麼組織>` :183。
- 挑方向題 :185-189：三張加「都不對」共四個選項，每個選項帶 preview，混搭寫在 Other。
- 「都不對」回情境、最多再一輪 :190；`direction:` 的寫法 :192-198。
- token 數字 :213-215（reader 回報，這三行我沒有自己開）；:209 自述只核對其中兩個。

**提問的規則**
- `F:\ymlab\fankeel\docs\90-agent\reference\gate-layout.md`：題幹一行 :25；說明先寫後果 :26；建議項永遠是選項一 :27；2 到 4 個選項、header 12 欄 :28；每題都有答案才能送出 :29。
- `lib/handoff.js`：label 沒有長度上限（:305-309）；description 上限 100，一個中文字算一字（:316、:411）。這兩點是 reader 回報。
- `F:\ymlab\fankeel\docs\90-agent\reference\plain-language.md`：一句最多 160 欄、不用代號，gate 的提問與選項由程式檢查（:9、:16、:18）。
- `F:\ymlab\fankeel\hooks\gate.js:716-728`：`This -> Next |` 那套格式只檢查階段 gate，中途提問不受它管。這一段是我自己開的。

**上一輪四張草圖**（`F:\ymlab\fankeel\.fankeel\build\2026-11-19-station-concepts\`）
- 大小 28 到 41 KB，135 到 311 行，全部連專案的 app.css、用像真的資料。
- A 只有主題切換的 script；B 沒有 script；C 有 script（預設組切換）；D 的 script 在 :284 起（分頁切換、收合），還畫了三個抽屜分頁。
- 沒有任何一張保留現狀，和第一份判決 :181「11-19 缺的就是這個」一致。
- reader 的推論：B 和 C 最像，兩張都是「使用者自己排的可移動面板」，面板內容也一樣。

**字要落在哪裡**
- `F:\ymlab\fankeel\skills\fankeel-design\direction.md` 目前不存在。
- `skills/fankeel-design/SKILL.md:170-190` 是現在的 `auto` 不問就畫與三步手機判定，第二份判決要換掉的就是這段。
- `agents/fankeel-mockup.md` 沒有草圖分支；`lib/`、`hooks/`、`scripts/` 今天沒有程式讀 `mockup:` 或 `direction:` 這兩行。

**外部研究**（scratch 的兩份）
- 沒有來源直接比較「畫之前問粗細」和「看完再補」。
- 相關的只有：NN/g 建議至少三個、最多約五個替代方案，粗略即可，合併優於只挑一個（research-diverge.md:12）；Stitch 的變體數 1 到 5、預設 3，另有 REFINE／EXPLORE／REIMAGINE 三段距離（:16）；低擬真讓人更敢批評（:13）。
- 「保留現狀當對照」沒有來源支持或反對。

### 2. 抽查

每位 reader 抽一處，全部和 reader 說的相符：第二份判決 :163-216、:268-303、:374-388；第一份判決 :173-200；gate-layout.md :8-34；plain-language.md :7-31；SKILL.md :168-190；research-diverge.md :8-17。

有一處 reader 說得不準：草圖的 reader 說四個檔 grep「現狀／baseline」沒有結果。實際上 concept-C、concept-D 各有一行。D 那行是 CSS 的 `align-items: baseline`；C 那行我沒有看到內容。「沒有一張保留現狀」這個結論我仍採用，依據是第一份判決 :181 的同一句話。

抽查多看到一件 reader 沒提的事：gate-layout.md:29「每題都有答案才可按」。這一條決定了關卡 B 的形狀（見下）。

### 3. 為什麼是這個形狀

1. **時機**：使用者說「夠」，又說可以問「有沒有足夠詳細」。夠不夠要看到圖才答得出來。所以粗細在看完之後問。
2. **選項 A 的問題**：一次提問裡的題目是一起出現的，沒辦法「題 1 選發散才出題 3」。每次動到畫面都會多一題，選「這次不畫」也要答。
3. **選項 C 的問題**：一題最多四個選項。四張草圖就佔滿了。第一份判決的「都不對」是在三張時代才放得進去。
4. **所以開第二題**：關卡 B 同一次送兩題。「挑方向」放四張；「草圖夠嗎」放三個答案。
5. **「都不對」放第二題而不是自由答案**：使用者要求過花費要先提醒（第一份判決 :268）。重畫一輪約 31 萬 token，這個數字要寫在看得到的選項上。代價是選「都不對」時上一題還是得隨便選一張，說明裡寫明「上一題的答案不採用」。
6. **加畫只畫挑中的那一張**：最快，約一次草圖派工的量。猶豫兩張時在自由答案寫兩張，最多兩張。
7. **張數上限四**：第二份判決 :188 說想要五張可以在自由答案寫數字。五張放不進一題，所以這裡改成最多四張。

### 4. 定稿（可貼進 `skills/fankeel-design/direction.md`）

所有說明都量過：最長 75 字（上限 100），最長一句 73 欄（上限 160），header 最寬 8 欄（上限 12）。

````markdown
# Direction: the mockup gate, the four sketches, the pick

Read this when design judges the task to be front-end work. The gate strings are
Traditional Chinese; speaking another language to the user, translate them and keep the
option order, the numbers and `(Recommended)`. `(Recommended)` goes after the label of
option one, and the option this page says goes first is option one.

## Gate A: before anything is drawn

When: once a task, in design, after `confirmed:` is written and before the approach. If the
Situation confirmation has not gone out yet, send it and these two questions in one
AskUserQuestion. A task that is itself a phone screen gets question 1 only.
`design.mockup: false` asks nothing and draws nothing.

Question 1
- header: `畫面草圖`
- question: `<專案> : <任務>，這次會動到畫面（<哪個畫面>，<改什麼>，屬於<哪一級改動>）。動工前要先畫圖嗎？`
- The level is one of 新畫面、重排版面、區塊內部修改、只改文字顏色數值.

| label | description |
|---|---|
| `先看四個方向` | 約 31 萬 token；畫四張只排版的草圖，每張只畫第一個畫面，一張保留現狀，不派 review。看完再挑一張或混搭，嫌太粗可以加畫；完整那張另計。 |
| `直接畫一張` | 約 18 到 29 萬 token；畫一張完整 mockup，畫完派 review。方向不對要整張重畫，重畫一次也是這個數字。 |
| `這次不畫` | 不花畫圖的 token；只用文字寫做法，之後檢查畫面時沒有圖可以對照。 |

Question 2
- header: `手機版`
- question: `這次的圖要不要加畫手機寬度？`

| label | description |
|---|---|
| `只畫桌面` | 只畫桌面寬度；之後 build 仍會在 412 寬檢查有沒有跑版，那是檢查，不代表要做手機版。 |
| `加畫手機版` | 完整那張多畫一個 <寬度> 寬的手機畫面，草圖不加畫；圖變大、token 會增加，增加多少還沒量過。 |

Which option goes first

| this change | question 1, option one |
|---|---|
| a screen that does not exist yet; blocks added, removed or moved; navigation changed; the largest block replaced; the user asked for several options; or you cannot tell this row from the next | `先看四個方向` |
| everything stays inside existing blocks, positions and navigation untouched, and the user did not ask for options | `直接畫一張` |
| only words, colours, sizes, or behaviour that leaves the screen as it is | `這次不畫` |

Question 2: `加畫手機版` first when `design.phone` is `true` or the user map has
`kind: phone-home`; otherwise `只畫桌面`. A narrow page in `.fankeel/render.json` answers
nothing. A user who already said which they want is still asked, with their choice first.

## The line the answers become

Under `confirmed:` in `## Situation`:

`mockup: <none|one|sketches <N> <layout|detail[ <letters>]>> · phone <no|width> — 使用者：「<the options picked, or their words>」`

- `N` is 4, or 3 when the user asks for three. One question holds four options, so never more.
- `layout`: each sketch draws the first screen only. `detail`: sketches carry one more
  screen, the main operation; the letters name which sketches got it, no letter means all.
- Away: follow option one and end the line with `離開中，照建議`.

```text
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面」
mockup: sketches 4 detail B · phone 390 — 使用者：「先看四個方向；加畫手機版」「不夠細，先加畫」
mockup: sketches 4 detail · phone no — 使用者：「四個方向，每張多畫一個操作畫面」
mockup: one · phone no — 使用者：「直接畫一張；只畫桌面」
mockup: none · phone no — 使用者：「這次不畫；只畫桌面」
direction: B IDE 工作台，加 A 的「現在」首頁 — 使用者：「…」（concept-B.html）
```

## The four sketches

Write four lines before dispatching, and print the same lines above gate B:
`<letter> <name> — 繞著<什麼>組織；進出：<怎麼切換>；第一眼最大：<哪一塊>`

1. The last letter keeps the current structure: same navigation, same blocks in the same
   places, with this task's change put in. Name it `維持現狀`. A screen that does not exist
   yet follows the skeleton of the project's nearest existing screen; name it `照既有畫面`.
2. The other three each organise the screen around a different kind of thing: a moment or
   step, an object (a record, a file, a session), a state (waiting, running, done), an
   action the user takes, or an arrangement the user makes. No two share a kind.
3. Any two of the four differ in at least two of: what the screen is organised around, how
   the user moves in and out, the largest block on the first screen. Check this on the four
   lines and replace a line that fails before anything is drawn.
4. Colour, typeface, radius, density alone and wording are not differences.
5. A name is the organising idea in two to six characters (`時刻四頁`, `對話為主`), never a
   quality word (`簡潔版`).

Every sketch: one `fankeel:fankeel-mockup` each, all dispatched in one response; prompt line
one `direction sketch: <letter> <name> — <繞著什麼組織>`, then the Situation's question rows,
no `## Use`. First screen only, static (no script), the project's width and stylesheet, the
same Situation data, no empty, loading or error state, no `data-block`, no phone frame
unless the task is a phone screen. Lint and one render shot; no reviewer, no tune.

## Gate B: after the sketches return

Print this above the question, every url on a line of its own:

```text
四張方向草圖畫好了，每張只畫第一個畫面，沒有 review。
A <名字> — 繞著<什麼>組織
<網址>
B <名字> — 繞著<什麼>組織
<網址>
C <名字> — 繞著<什麼>組織
<網址>
D 維持現狀 — 現在的版面加上這次的改動
<網址>
```

One AskUserQuestion, two questions.

Question 1
- header: `挑方向`
- question: `<專案> : <任務>，四張草圖要往哪一張走？要混搭，就在 Other（自由答案）寫哪一張的哪一塊加哪一張的哪一塊。`
- Options: the four sketches, each with a preview. Option one is the direction whose first
  screen lets the person in `## Situation` do the first thing they came for in the fewest
  steps; `維持現狀` is option one only when no new direction beats it on that. The rest
  follow in letter order.

| label | description |
|---|---|
| `<letter> <name>` | 繞著<什麼>組織；一打開先看到<哪一塊>，<主要操作>要<幾>步。放棄了<什麼>。 |
| `<letter> 維持現狀` | 版面照現在的不動，只放進這次的改動；最省工，<現在版面的哪個問題>還在。 |

Question 2
- header: `草圖夠嗎`
- question: `草圖夠你定方向了嗎？`

| label | description |
|---|---|
| `夠了，畫完整圖 (Recommended)` | 約 18 到 29 萬 token；照上一題挑的方向畫一張完整 mockup，這一張才派 review。 |
| `不夠細，先加畫` | 每張約 7 到 8 萬 token；上一題挑的那張加畫「<主要操作畫面>」，仍不派 review。看完再挑一次，只加畫這一次。 |
| `都不對，重談` | 上一題的答案不採用；回到「誰在什麼情況下用這個畫面」重新確認。再畫一輪四張約 31 萬 token，最多再一輪。 |

After the answers
- `夠了，畫完整圖`: write `direction:` under `mockup:` (the letter, the name, any mix, the
  user's words, the sketch file), then draw the one full mockup from that line and the
  sketch's path. Reviewers and the tune loop are the full mockup's, unchanged.
- `不夠細，先加畫`: redraw the sketch question 1 named, or the two the user named in Other,
  never more than two, each with one more screen: the one the user reaches by doing the
  Situation's first job. Still no reviewer. Change `layout` to `detail <letters>` in the
  `mockup:` line. Ask gate B once more with question 2 down to two options,
  `夠了，畫完整圖 (Recommended)` and `都不對，重談`.
- `都不對，重談`: go back to the Situation. Send its confirmation and question 1 of gate A
  in one call; question 2 of gate A is not asked again. After a second `都不對，重談` no
  third round is drawn: question 1 of gate A keeps only `直接畫一張` and `這次不畫`, and in
  that second round the description of `都不對，重談` reads
  `上一題的答案不採用；回到情境重新確認。草圖已經畫過兩輪，之後只能直接畫一張或這次不畫。`
- The user wrote at gate A that all four should be finer: say in one sentence that it is
  about 62 萬 token by estimate, draw them, and write `sketches 4 detail`. Gate B then goes
  out without `不夠細，先加畫`.
- Ask again only when the work would go past what was agreed; ask only the question that changed.

## Figures

From session 271dac13, 2026-11-19, one project; always written with 約. Measure again after
the first run under this page and replace them.

| what | tokens |
|---|---|
| one sketch | 71,605 to 84,614; four came to 310,102. Measured on sketches that carried scripts; a static layout-only sketch is unmeasured and should be lower |
| one full mockup dispatch | 177,656 to 288,475 |
| one single-block tune | 111,176 to 180,529 |
| one screen added to a sketch | unmeasured; the gate says 約 7 到 8 萬 on the guess that it costs one sketch dispatch |
| four sketches of two screens | unmeasured; the session says 估計約 62 萬 |
````

### 5. 這份定稿改了前兩份判決的哪些地方

| 原本 | 現在 | 原因 |
|---|---|---|
| 第二份 :174「先看三個方向」約 23 萬 | 「先看四個方向」約 31 萬，加上「不派 review」「嫌太粗可以加畫」 | 使用者選四張；他要知道草圖不 review、之後還能要細的 |
| 第二份 :186 手機版說明 | 多一句「草圖不加畫」 | 第二份 :210 的規則，寫給使用者看 |
| 第二份 :205 `mockup: … sketches N …` | 多一個粗細字 `layout` 或 `detail` | brief 要求這一行含張數與粗細 |
| 第二份 :188 想要五張就在自由答案寫 | 最多四張 | 五張放不進一題的四個選項 |
| 第一份 :189「都不對」是挑方向的第四個選項 | 移到第二題 | 四張草圖佔滿四個選項 |
| 草圖有沒有互動沒規定 | 草圖是靜態的，不寫 script | 這條是我加的：上一輪 C、D 帶 script，和「只排版、越快越好」不合。plan 階段可以推翻 |
| 題幹沒有統一前綴 | 每次提問的第一題以 `<專案> : <任務>，` 開頭 | 沿用第一份 :188 的寫法；階段 gate 的 `This -> Next |` 前綴不適用（hooks/gate.js:716） |

### 6. plan 階段要接的事

- guard 第 3 條的比對要認得 `sketches <3|4> <layout|detail …>`；粗細字只是紀錄，guard 看不到畫了幾個畫面，不為它加新規則。
- `agents/fankeel-mockup.md` 的草圖分支要加「靜態、不寫 script」和「加畫一個畫面」這兩種 prompt。
- 第一次照這頁跑完後量三個數字：只排版的草圖一張、加畫一個畫面、四張兩畫面。量到之後改「Figures」表和關卡裡的數字。
- `SKILL.md` 只放一句指到這個檔（上限 21,100 bytes，現在 21,003）。

### 7. 我沒有查的

- 選項 label 用 `A <名字>` 這種字母開頭，程式的「不用代號」檢查會不會擋，沒有查。被擋的話拿掉字母、只用名字，題目上方的清單照樣列字母。
- 中途提問是否也受 header 12 欄、說明 100 字的檢查，沒有查；上面的字都在上限內。
- 每個選項帶 preview 的寫法出自第一份判決 :189 引的 `skills/fankeel/SKILL.md:238`，那一行我沒開。
- 「加畫一個畫面約 7 到 8 萬」「四張都畫細約 62 萬」是推算，沒有量過。
- 研究檔引用的網址沒有重開，只讀了兩份研究檔本身。
- 冷讀之後我在 `ask human:` 的題幹補了兩句說明，補完沒有再冷讀一次。

### 8. 記進 context.md 的三條

- `hooks/gate.js:716`：gate-19 格式只檢查階段 gate。
- `docs/90-agent/reference/gate-layout.md:28`：一題 2 到 4 個選項、每題都要答，所以四張草圖佔滿挑方向那題。
- `.fankeel/build/2026-11-19-station-concepts/concept-D.html:284`：上一輪草圖帶 script，量到的每張 7 到 8 萬不是「只排版」的數字。

## 人類的回答

answered: 2026-11-19T09:41:51.282Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 以後動到畫面，AI 會停下來問你兩次：動工前問要不要畫圖，四張方向草圖畫完後問往哪一張走。草圖預設只畫排版，也就是每張只畫一打開看到的第一個畫面。「想畫細一點」（每張多畫一個點進去做主要那件事的操作畫面）這個選擇，你要它在哪個時候出現？（token 是 AI 讀寫文字的計量單位，用得越多費用越高。） | 看完四張草圖才問，挑方向那一次多一題「草圖夠你定方向了嗎」 | 畫之前另開一題問粗細 | 動工前那一次變成三題（畫面草圖、手機版、草圖粗細），看完草圖那一次只問挑哪一張 |
decision: 照 畫之前另開一題問粗細 → 動工前那一次變成三題（畫面草圖、手機版、草圖粗細），看完草圖那一次只問挑哪一張

