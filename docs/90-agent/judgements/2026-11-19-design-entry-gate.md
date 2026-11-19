---
judged: 2026-11-19T07:28:48.705Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 69d3790a-cfb1-4b95-8dc6-948250145e5f
stage: ask
human: yes
---

# 2 — design 的「畫面入口關卡」：使用者要求每次前端工作都強制問

## Question

record: docs/90-agent/judgements/2026-11-19-design-diverge-first.md

# 2 — design 的「畫面入口關卡」：使用者要求每次前端工作都強制問

## Question

第一份判決（上面的 record）建議：情境確認後加一步「方向」，**由 session 判斷**方向沒定時才問「先看三張方向草圖還是直接畫一張」，小改不問；`auto` 時不問就畫草圖；草圖一個方向一個畫面。

使用者看完兩題，兩題都答在選項之外，原文：

- 第 1 題：「我會希望只要今天有牽扯到 需要改動 或是新增前端畫面 就是先強制 GATE 問使用者 要不要繪製 MOCKUP 擬定方向 要發散 還是單個就好 這種 理解嗎? 然後要不要繪製手機的版本等等 這樣設計」
- 第 2 題：「看前面的回答 就是有時候是簡單小改 只改某個元件可能還好 除非使用者明確要求要發散元件設計 如果牽扯到版面更動 優化 等等 就需要 或是都問使用者要不要發散 然後要提醒使用者 發散可能會增加 TOKEN 消耗 要做取捨」

使用者在同一輪也說（給主控的話，原文）：「我之前就是不斷覺得 單次注入所有規則 沒辦法涵蓋所有任務 又會因為 太多規則 讓 AGENT 表現不夠好 我寧願像是 直接繪製四個方案 或是一開始先發散 確定方向 再收縮之類的」，以及學長說「做系統設計的時候 會有個順序」，希望引入系統開發的流程知識。

要判的是：照使用者的意思，把 design 的前端入口改成**一道強制關卡**，它該長什麼樣——問哪幾題、選項與預設、何時可以只問一題或預設「一張」、token 提醒怎麼寫、手機題怎麼併進來、和第一份判決的 `direction:` 一行 / guard / 草圖規格怎麼接；以及「分階段只注入該階段規則」要不要在這次一起做、做到哪裡。

## Options

- A. 一道強制關卡、一次 AskUserQuestion 問三題：(1) mockup：不畫／畫一張／發散 N 張（發散選項的 description 寫出 token 估計，例如「三張約等於一張完整 mockup，約 23 萬 token」）；(2) 手機：要／不要／照專案設定；(3) 視情況的第三題。版面更動、新畫面時「發散」標 Recommended；只改單一元件時「一張」標 Recommended，除非使用者明說要發散。每次都問，AI 只決定 Recommended 標哪個。
- B. 同 A，但只改單一元件時關卡縮成一題（或只在 gate 一行說明），不強制三題。
- C. A 再加「分階段規則」：發散草圖的 agent 只帶發散規則（不帶 polish / module reviewer），收斂後的完整 mockup 才帶全部規則；寫進 mockup agent 與 design-guide 的分段。
- D. 你看完證據認為更好的形狀。

## Background

### 第一份判決的要點（全文在 record）
- pick：情境確認後、approach 之前加「方向」一步；`direction:` 一行寫在 `## Situation` 的 `confirmed:` 下一行；guard 擋沒有 `direction:` 的完整 mockup（prompt 以 `direction sketch:` 開頭的放行）；草圖三張、其中一張保留現狀、只畫入口第一屏、連專案 stylesheet、只跑 lint 與一張 render shot、不派 reviewer、不進 tune；`design.mockup` 是 `auto` 時不問就畫；不加 profile 鍵。
- 成本（271dac13 的 usage）：草圖每張 7.2–8.5 萬 token；完整 mockup 每次 17.8–28.8 萬；單塊修改 11–18 萬。
- 改檔：`skills/fankeel-design/SKILL.md`（21003/21100 bytes，`tests/skill-size.test.js:25`）、新檔 `skills/fankeel-design/direction.md`、`agents/fankeel-mockup.md:40-42`（無 `## Use` 不畫）、`lib/situation.js`（`situationLines` 只讀第一個 `## Situation`）、`hooks/guard.js:414-428`、`lib/stages.js` design 區塊約 2636/2640 放不下新規則列。
- 研究：`.fankeel/build/task-20261119T064206/scratch/research-diverge.md`（NN/g parallel design 3–5 個、合併優於挑一；GV sprint；建築 schematic；impeccable 的 direction contract）。

### 主控這輪查到的手機缺陷（Trovara，`F:/ymlab/SBIR/ProjectWorkspace/Trovara`）
使用者說 Trovara 從沒說要手機畫面，design 卻自己畫了。原因鏈：
1. `skills/fankeel-build/SKILL.md:402-406`：凡改到頁面，reviewer 要在「真實 412 寬」檢查標題沒被切、sticky 元件在 412x680 不擋控制項。
2. Trovara 的 build session 因此在 `.fankeel/render.json` 加了 `viewport: "412,900"` 的頁面（commit 70df2723，2026-11-14；之後 70c1d08b、aca0380a 又加），例如 `op-todo-412`、`op-cid-412`。
3. `skills/fankeel-design/SKILL.md:176-178` 手機判斷第一條：render.json 有 ≤480 寬的頁面（`lib/shots.js` `mobileDeclared`，`PHONE_MAX = 480`）就當專案宣告了手機，「nobody is asked」。Trovara 的 `mobileDeclared` 印 `true`；它的 profile `design.phone` 是 `(ask)`、從未被問。
4. 結論：一條窄螢幕品質檢查被當成「使用者要手機版」。使用者這次的回答要求手機也併入強制關卡。

### 其他
- Trovara 的 profile：`design.mockup auto`，`design.skill (ask)`，`design.phone (ask)`。fankeel 本身：`design.mockup opus`。
- `design.mockup: auto` 現在的語意是「前端工作不問就畫」（`lib/profile.js:851-856`）——使用者的強制關卡和它衝突，要說怎麼處理。
- 使用者偏好：選項的 `(Recommended)` 放在 label，不寫在 description；網址放在問題上方、不在選項裡；回覆繁體中文。
- fankeel 長期方向是長成一整套 suite。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-diverge-first.md`（第一份判決全文，含 Summary 第 3、4 節）
- `F:/ymlab/fankeel/skills/fankeel-design/SKILL.md`（step 1、`:150-200` mockup 與手機、`:109-111` scale）、`design-guide.md`
- `F:/ymlab/fankeel/agents/fankeel-mockup.md`（它載入哪些規則、reviewer 怎麼派——判「分階段注入」要改哪）
- `F:/ymlab/fankeel/skills/fankeel-design/rules/`、`catalog/`（目前一次注入多少規則）
- `F:/ymlab/fankeel/lib/shots.js:155-175`、`skills/fankeel-build/SKILL.md:400-406`
- `F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/render.json`、`git -C F:/ymlab/SBIR/ProjectWorkspace/Trovara log -S'"412' -- .fankeel/render.json`
- `F:/ymlab/fankeel/lib/profile.js`（`design.mockup`、`design.phone` 的定義）
- `F:/ymlab/fankeel/hooks/guard.js:340-430`、`lib/situation.js`
- `F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/scratch/research-diverge.md`

## Open-ended: widen before converging

這是開放題。先把名詞換成動詞（「強制關卡」→「在花錢畫圖之前讓人一次決定要花多少、畫幾張、畫哪些寬度」；「分階段注入」→「每一步只把那一步會用到的規則交給 agent」），再從別的領域借一到兩個實務並寫明借的是什麼（例如建築的 schematic → design development → construction documents 每階段交付物與審查不同；軟體的 stage-gate / 估價單先於施工；印刷的打樣單）。借實務，不角色扮演。最後收斂成一個 `pick:`。

## What counts as an answer

- 關卡的確切題目、header、選項與 description（含 token 提醒的字句與數字來源），以及 AI 何時把哪個選項標 `(Recommended)`。
- 單一元件小改的處理（使用者說「可能還好，除非明確要求發散」），寫成可判斷的條件。
- 手機題：與 `mobileDeclared` 自動判斷的關係；Trovara 這種「412 只是檢查寬度」的情況怎麼不再被誤判（改 `mobileDeclared`、改 build 的 412 檢查寫法、或一律問）。
- `design.mockup: auto` 與 `design.phone` profile 值和強制關卡的關係（還要不要、改成什麼語意）。
- 分階段注入：這次做不做；若做，草圖階段與完整 mockup 階段各帶哪些規則檔。
- 要改的檔、可以失敗的成功判準。
- 仍需使用者拍板的，放 `ask human:`（避免再問第一份已答過的頻率題）。

## Answer shape

七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`。

## Answer

pick: D — 每次前端工作在情境確認後固定問兩題（「畫面草圖」「手機版」），AI 只決定哪一項排第一並標 (Recommended)；答案寫成 design.md 的 `mockup:` 一行由 guard 把關，render.json 的窄頁不再代答手機，`auto` 不再跳過這一問，分階段規則這次只分「草圖／完整圖」兩層。
why: 使用者兩個回答都要「每次問、自己選」。B 讓 AI 把小改縮成一題，等於把被否決的「由 session 判斷要不要問」放回來；A 的固定形狀只讓 AI 動建議項，小改靠建議項落在「直接畫一張」處理。
手機：Trovara 的五個 412 頁全是寬頁的檢查分身，它的 ADR-0023:89 寫「手機 390 先不做」；fankeel 自己的 412 頁卻是真手機頁（lib/shots.js:157-158）。同一個訊號兩種意思，skills/fankeel-design/SKILL.md:176 的「nobody is asked」只能改成問。
花費提醒有量過的數字（第一份判決 :213-215：草圖每張 71,605–84,614、完整圖 177,656–288,475），但只來自一個 session，所以文字一律寫「約」。
分階段：agents/fankeel-mockup.md:18-28 每次都先讀整份 guide 和所有被點名的模組，沒有草圖分支。草圖分支這次本來就要寫，順手定它只讀版面層；全面重切沒有量測依據（research-entry-gate.md:49）。
抽查每位 reader 一處，內容都相符，只有 lib/designtraits.js 的行號偏了 1 到 5 行；brief 說 research-diverge.md 有 impeccable 的 direction contract，檔案裡沒有。
would flip if: 接下來十次關卡裡，使用者手機題十次都選同一項，或嫌每次兩題太煩：手機改成專案答過就不再問，小改縮成一題（即 B）。
草圖分支量出來每張仍超過 10 萬 token，或挑定方向後完整圖仍被整張否決：發散不再標建議，預設回「直接畫一張」。
unread: brief 點名的路徑都交給 reader 讀了，以下是沒讀到底的部分。(1) skills/fankeel-design/rules/ 與 catalog/ 的內文：reader 只讀每檔標題與前 30 行，「版面層／細修層」的標記是推論。(2) Trovara 最早加入 412 頁的 commit：brief 寫的 `-S'"412'` 因命令列引號問題改跑 `-S412,`，只回三筆，最早一筆沒追到。(3) 研究表背後的網頁本身：我只開了表檔；Stage-Gate International 原頁沒連上。(4) hooks/gate.js 對「階段中途的提問」是否套用 gate 的字數檢查，以及離開模式拒答時的訊息原文：沒查。(5) 271dac13 的 jsonl 沒重開，成本數字沿用第一份判決，該判決自述只核對了其中兩個。
delegated: docs/90-agent/judgements/2026-11-19-design-diverge-first.md（sonnet）；skills/fankeel-design/SKILL.md（sonnet）；agents/fankeel-mockup.md 與 skills/fankeel-design/design-guide.md（sonnet）；skills/fankeel-design/rules/、catalog/ 各檔前 30 行與 lib/designtraits.js（sonnet）；lib/shots.js、tests/shots-mobile.test.js、skills/fankeel-build/SKILL.md:388-415、agents/fankeel-render-reviewer.md、scripts/render.js（sonnet）；Trovara 的 .fankeel/render.json、.fankeel/profile.json、git log、docs（sonnet）；lib/profile.js 與 design.mockup／design.phone 的讀取處（sonnet）；hooks/guard.js:320-440、lib/situation.js、tests/guard-situation.test.js、tests/situation.test.js、lib/stages.js 的 design 區塊、hooks/resume.js 被 grep 到的行（sonnet）；.fankeel/build/task-20261119T064206/scratch/research-diverge.md（sonnet）；lib/spendrange.js、lib/usage.js、lib/handoff.js、hooks/gate.js、docs/90-agent/reference/gate-layout.md、away-stops.md（sonnet）；網路研究寫成 .fankeel/build/task-20261119T064206/scratch/research-entry-gate.md（researcher，sonnet）；ask human 冷讀（reader，sonnet）。
checklist: 1 第一份判決定了什麼 — answered
2 design skill 現在在入口問什麼、手機規則原文 — answered
3 design-guide 怎麼分節 — answered（哪些節草圖用得到是 reader 的推論）
4 mockup agent 畫之前讀什麼、有沒有較輕的模式 — answered（沒有草圖模式）
5 rules/ 與 catalog/ 一次注入多少 — answered（大小是量的，分層標記是推論）
6 mobileDeclared 怎麼判、誰在用 — answered
7 build 的 412 檢查有沒有叫人加 render.json 頁 — answered（沒有）
8 Trovara 的窄頁是誰加的、為什麼 — answered（最早一筆 commit 沒追到）
9 design.mockup／design.phone 的定義與 (ask) 的意思 — answered
10 guard 現在擋什麼、關卡那一行要在哪裡讀 — answered
11 research-diverge.md 的結論 — answered（沒有 impeccable 那一段）
12 有沒有現成 script 能算每次 mockup 的平均 token — answered（沒有）
13 gate 文字的上限與檢查 — answered 一半（上限有；中途提問是否受檢沒查）
14 其他領域的分階段做法 — answered（Stage-Gate 的 Lite／Xpress 分級沒驗到，只有 Express 一句可靠）
cold read: 重寫一次
ask human:
  - q: 以後動到畫面前會先問你要不要「發散」，也就是先畫幾張不同排法的粗略草圖並排給你挑，挑定後才畫一張可以照著做的完整圖。選發散時，預設先畫幾張草圖？（token 是 AI 讀寫文字的計量單位，用得越多費用越高。）
    option: 四張，其中一張保留現在的樣子 → 問你的那一題第一個選項改成「先看四個方向」，花費提醒改成約 31 萬 token
      pro: 一次看到四種排法，和你上一輪看 station（fankeel 自己的控制頁）四張草圖時一樣多。
      con: 每次發散約 31 萬 token，比三張的 23 萬多花約 8 萬。
    option: 三張，其中一張保留現在的樣子 (assumed)
      pro: 三張合計約 23 萬 token，大約等於多畫一張完整圖的花費，而且有一張可以直接和現在的樣子比。
      con: 比你上一輪少看一種排法，可能剛好少掉你會想要的那一種。
    reason: 幾張才夠你挑是你自己看圖的習慣；找到的研究只說三到五張都合理，沒有任何檔案能替你決定。
  - q: 上一輪那四張草圖，每張只畫那種排法一打開看到的第一個畫面、沒有細節。這樣的粗細夠不夠你挑方向？
    option: 不夠，每種排法要再多畫一個主要操作的畫面 → 草圖規格改成每種排法畫兩個畫面，花費要重新量，估計接近加倍
      pro: 挑方向時就看得到實際操作的那一頁，比較不會挑了才發現不合用。
      con: 以三張草圖算，一次發散估計從約 23 萬變成超過 40 萬 token。
    option: 夠，草圖維持每種排法只畫第一個畫面 (assumed)
      pro: 每張草圖約 7 到 8 萬 token，三張合計約 23 萬。
      con: 主要操作的畫面要等完整圖畫出來才看得到，那時才發現不合用就得重畫完整圖。
    reason: 只有你親眼看過那四張圖、知道當時夠不夠下判斷；這是你螢幕上的感受，檔案裡查不到。

## 白話
建議：以後只要會動到畫面，動筆前固定問你兩題，「要不要先畫圖、畫幾張」和「要不要加畫手機」，AI 只負責把它建議的那一項排在最前面。
這像修車先開估價單：寫明要做什麼、大概花多少，你點頭才動工，超出說好的範圍才再問一次。每個選項都會寫出大概的花費，例如三張草圖約 23 萬 token（AI 讀寫文字的計量，越多越貴），一張完整的圖約 18 到 29 萬。
小改也照問，只是建議項會落在「直接畫一張」或「這次不畫」；你明說要多看幾種排法，才建議先畫三張。
Trovara 會自己畫手機，是因為系統把「用窄螢幕檢查有沒有跑版」的設定誤當成「你要手機版」。這個自動判斷拿掉，手機一律問你。
「不問就畫」的設定改成照問，只保留畫完自動開頁面。
規則分階段這次只做一道：草圖只拿排版規則，完整的圖照舊拿全部；要不要再細分，等量過數字再決定。

## Summary

以下路徑除另寫外都相對於 F:/ymlab/fankeel，行號對應 d9d3825a7。

### 1. 把名詞換成動詞，和借來的做法

- 「強制關卡」換成動詞：在花錢畫圖之前，讓人一次決定畫不畫、畫幾張、畫哪些寬度；決定寫下來，之後照它畫，超出才再問。
- 「分階段注入」換成動詞：每一步只把那一步會用到的規則交給畫圖的 agent。

借的做法（研究表在 .fankeel/build/task-20261119T064206/scratch/research-entry-gate.md，我開了表檔核對，沒開網頁）：

| 來源 | 它怎麼做 | 這裡借什麼 |
|---|---|---|
| 修車書面估價（表 :13，次級來源） | 先寫明修什麼、總價；超過 10% 要再取得同意 | 題幹寫明這次要畫什麼，選項寫花費；答案鎖住範圍，超出才再問 |
| Stage-Gate Express（表 :12，Cooper 訪談，次級來源） | 小案走兩階段兩關，「不代表整個流程跳過」 | 小改不跳過關卡，只是建議項落在便宜的那一項 |
| 建築的初步設計到細部設計（表 :9，AIA 官方） | 初步設計交平面、剖面、一張立面，細部留到下一階段 | 草圖只交第一個畫面的排法，細部規則留給完整圖 |
| Anthropic 的 progressive disclosure（表 :15-17，官方） | 規則按步驟載入；代價是較慢，必守的留在常駐核心 | 只分草圖／完整圖兩層，不做全面重切 |

可靠度：AIA 沒有明講初步設計「留下什麼不決定」，是從下一階段增加的內容推的（表 :46）。Stage-Gate 的 Lite／Xpress 分級各家說法不一，原廠頁沒連上，只有 Express 那一句可靠（表 :35）。沒有任何來源量過「幾條規則算太多」（表 :49）。

### 2. 關卡的確切內容

**何時問**：session 判定這次是前端工作時（skills/fankeel-design/SKILL.md:84-86 既有的判斷，判定要說出口），在 `## Situation` 的 `confirmed:` 寫下之後、寫 approach 之前問。每個任務的 design 階段問一次。這是第一份判決放「方向」一步的位置。情境確認那一問若還沒送出，兩題可以和它放在同一個 AskUserQuestion（上限四題，lib/handoff.js:312），少停一次；這一點是我的建議，沒有證據支持或反對。

**題一**

- header：`畫面草圖`（8 欄，上限 12，lib/handoff.js:303）
- question：`這次會動到畫面（<哪個畫面、改什麼、屬於哪一級改動>）。動工前要先畫圖嗎？`

| label | description |
|---|---|
| 先看三個方向 | 先多花約 23 萬 token 畫三張粗略草圖；各畫第一個畫面、一張保留現狀，挑定或合併後再畫完整一張，完整那張另計。 |
| 直接畫一張 | 約 18 到 29 萬 token 畫一張完整 mockup；方向不對要重畫，重畫一次也是這個數字。 |
| 這次不畫 | 不花畫圖的 token；只用文字寫做法，之後檢查畫面時沒有圖可以對照。 |

**題二**

- header：`手機版`（6 欄）
- question：`這次的圖要不要加畫手機寬度？`

| label | description |
|---|---|
| 只畫桌面 | 只畫桌面寬度；之後 build 仍會在 412 寬檢查有沒有跑版，那是檢查，不代表要做手機版。 |
| 加畫手機版 | 完整那張多畫一個 <寬度> 寬的手機畫面；圖變大、token 會增加，增加多少還沒量過。 |

格式依據：建議項永遠排第一、`(Recommended)` 接在 label 後（docs/90-agent/reference/gate-layout.md:27）；題幹一行（同檔 :25）；description 上限 100 字（lib/handoff.js:316），上面最長約 60 字。這些上限是否也檢查階段中途的提問，我沒查；文字本身都在上限內。要四張或五張，使用者在自由答案寫數字即可，不必多一題，所以是兩題不是 brief 選項 A 的三題。

**花費數字的來源**：第一份判決 :213-215，取自 session 271dac13 每次派工的 `<usage>`。草圖四張為 71,605／77,460／84,614／76,423，平均 77,525，三張約 23 萬。完整圖 177,656 到 288,475。這些數字只來自一個 session、一個專案，而且第一份判決自述只核對了其中兩個（:209），所以文字一律寫「約」。手機框多花多少沒有量過的數字，description 照實寫「還沒量過」。現在沒有 script 能算「最近 N 次 mockup 的平均」：lib/spendrange.js:62 只按日期區間依 agent 類型加總。這次把數字連同來源、日期寫進 direction.md；自動更新留成一筆 TODO。

**AI 何時把哪一項排第一**

| 這次的改動 | 排第一並標 (Recommended) |
|---|---|
| 新增一個還不存在的畫面；或在既有畫面增加、刪除、搬動區塊，改導覽，換掉最大的那一塊（SKILL.md:109-111 的 restructure screens 或 replace shell）；或使用者的要求裡明說要多個方案 | 先看三個方向 |
| 改動全部落在既有畫面的既有區塊內部（元件的長相、欄位、狀態），區塊位置和導覽不動（refine），且使用者沒說要多個方案 | 直接畫一張 |
| 只改文字、顏色或尺寸的數值，或畫面不變的行為 | 這次不畫 |
| 拿不準屬於第一列還是第二列 | 先看三個方向 |

拿不準時偏向發散的理由：畫錯方向的代價遠大於多畫三張草圖。271dac13 在方向被否定前的十次派工共用了 2,065,511 token（第一份判決 :216），三張草圖約 23 萬。題幹括號裡要寫出 AI 把這次改動歸在哪一級，使用者不同意就選別的選項。

**答完之後**：在 `## Situation` 的 `confirmed:` 下一行寫

`mockup: <none|one|sketches N> · phone <no|寬度> — 使用者：「<選的選項或原話>」`

- `sketches N`：走第一份判決的草圖規格（一張保留現狀、各畫第一個畫面、連專案 stylesheet、只跑 lint 與一張 render shot、不派 reviewer、不進 tune），prompt 以 `direction sketch:` 開頭。挑定後寫 `direction:` 一行，再畫完整圖。
- `one`：直接畫完整圖，不需要 `direction:`。這取代第一份判決的 `direction: one — refine <screen>`。
- `none`：不派 mockup，approach 用文字寫，design 的 gate 說明「使用者選了這次不畫」。
- 手機框只進完整圖；草圖不畫手機框，除非這次任務本身就是手機畫面。寬度取 render.json 裡最窄且不超過 480 的那個，沒有就用 390（SKILL.md:186-187 現有規則）。

**何時只問一題**：(a) 任務本身就是手機畫面時，只問題一。(b) 再問時只問有變動的那一題。其餘一律兩題。使用者在要求裡已經說了要幾張，也照問，只是把他說的那一項排第一；這樣沒有「AI 判斷使用者已經答過」的漏洞。

**何時再問**：只在工作會超出已同意的範圍時。包括草圖全被否定要再畫一輪、要加當初沒同意的手機框、選了不畫後又想畫、完整圖被否定要整張重畫。tune 迴圈裡的單塊修改不算超出。

**使用者不在時**：hooks/gate.js:398-409 會拒絕離開模式下答不了的提問。依 reader 的說法，session 會照建議項走並記一筆留到收工清單；這段訊息原文我沒核對。所以關卡不需要另寫離開模式的規則，`mockup:` 那一行註明「離開中，照建議」即可。

### 3. 單一元件小改

使用者說「可能還好，除非明確要求發散」。寫成條件：改動全部落在既有區塊內部、沒有增刪搬動區塊、導覽不變，就排「直接畫一張」第一。使用者明說要多個方案時排「先看三個方向」第一，草圖畫的是那個元件所在的區塊，不是整個畫面。關卡照問，兩題不縮。

不採 B 的理由：B 讓 AI 的分級決定「發散」這個選項出不出現。使用者否決第一份判決的原因正是不要 AI 替他決定問不問（第一份判決 :267-268）。兩題在同一個畫面上，建議項已排第一，小改時使用者點兩下就過。

### 4. 手機

**Trovara 為什麼被誤判**（Trovara @653d93b6）：

- 它的 render.json 有 40 頁，5 頁是 `412,900`，每一頁都是某個寬頁的分身（op-todo-412 :207 對 op-todo :14，其餘四頁同）。
- commit 70df2723 的說明是讓 412 寬的截圖改用獨立名稱，免得蓋掉桌面那張。這是檢查用途。
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/docs/decisions/ADR-0023-frontend-fluid-content-width.md:89 寫「手機 390 先不做……這一輪不實作、不驗收」。我開檔核對過。
- 它的 profile 只有 `design.mockup: auto`，`design.phone` 沒設。
- fankeel 這邊，lib/shots.js:160-172 只要 render.json 有任何不超過 480 寬的頁就回 true。SKILL.md:176-179 把它當成「專案宣告了手機，nobody is asked」。lib/designtraits.js:63 同時載入 mobile-web 規則模組。

**為什麼不能靠改判斷修好**：lib/shots.js:157-158 的註解說 fankeel 自己的手機頁也列 412,900，那是真手機頁。同樣的窄頁在 fankeel 代表「有手機版」，在 Trovara 代表「檢查寬度」，render.json 分不出來。

**三條路的取捨**：

| 路 | 判斷 |
|---|---|
| 一律問（採用） | 兩種專案都對；使用者也明說手機要併進關卡 |
| 改 build 的 412 檢查寫法 | 不用改。skills/fankeel-build/SKILL.md:401-406 只說要在 412 寬檢查，沒提 render.json；頁是 session 自己加的，加得合理 |
| 在 render.json 的頁上加標記 | 做得到（頁的未知鍵不會被拒絕，這是 reader 讀程式的推論，沒跑測試），但要每個專案回頭標舊頁，不如直接問 |

**改法**：render.json 的窄頁不再回答任何事，只在使用者答「加畫」之後提供手機框的寬度。`mobileDeclared` 失去兩個使用處（lib/designtraits.js:63 與 SKILL.md:178）。mobile-web 模組改成這次任務的關卡答了「加畫」才載入，由 session 告訴 design-traits.js，做法比照它現有的 `--saas`、`--motion` 旗標（lib/designtraits.js:68）。

ADR-0023 用的字是「這一輪」，說明手機要不要畫在實務上是每一輪的決定，不是專案的固定事實。這支持每次問。

### 5. `design.mockup: auto` 與 `design.phone`

| 鍵 | 現在 | 改成 |
|---|---|---|
| `design.mockup: false` | 專案沒有前端這一步 | 不變，也沒有關卡 |
| `design.mockup: <模型名>` | 用該模型畫 | 關卡照問，畫圖用該模型 |
| `design.mockup: auto` | 「不問就畫、畫完開頁面」（lib/profile.js:44、:849-855；SKILL.md:170-171） | 關卡照問；只保留「答完不再多問、畫完自動開頁面」 |
| `design.phone` | 未設時問一次並寫回，之後不再問（SKILL.md:181-183） | 不再讓手機題消失；只決定手機題哪一項排第一。true 排「加畫手機版」，false 或未設排「只畫桌面」。未設時第一次的答案照舊寫回 |

- 使用者地圖有 `kind: phone-home` 時也排「加畫手機版」第一，但照問。
- `auto` 的子句要拿掉 `unasked, `（lib/profile.js:855）。這會讓 design 的規則區塊變短，不會撞到 2640 的上限（lib/stages.js:261，區塊約 2636）。
- 不加新的 profile 鍵。想要完全不被問的人用離開模式，它本來就照建議項走。
- 第一份判決寫的「`auto` 時不問就畫草圖」撤回。

### 6. 分階段只注入該階段規則：這次做一道，不做全面重切

**現況**：畫圖的 agent 每次都讀整份 design-guide.md（12,959 bytes，agents/fankeel-mockup.md:18），再讀每個被點名模組的 `## Draw`（:20-22），再載入被點名的設計 skill（:23-24），再按種類查 catalogue（:30-33）。lib/designtraits.js:11 固定點名 universal、a11y、data-extremes，其餘依專案加。rules/ 共 73,815 bytes、十個模組。模組本身已經分 `## Draw` 和 `## Review` 兩段，各給畫的人和審的人，這是現成的「按角色給規則」先例。guide 沒有按階段分節，agent 也沒有草圖模式。

**這次做**：草圖分支只讀版面層。

| | 草圖（prompt 以 `direction sketch:` 開頭） | 完整圖 |
|---|---|---|
| design-guide.md | 只讀 Direction（:26）、Operate（:38，專案有使用者地圖時）、Space and layout（:88）裡的格線與窄版規則 | 整份，不變 |
| 規則模組 | 只讀 design-traits 點到的版面層模組：operate、landing、screen-jobs、app；mobile-web 只在任務本身是手機畫面時 | 所有被點名模組的 `## Draw`，不變 |
| 不讀 | universal、a11y、data-extremes、motion、saas；guide 的 Type、Colour、Motion、Never；`design.skill` 點名的設計 skill | — |
| catalogue | 只在專案沒有自己的 stylesheet 時查 `direction` 項 | 按種類查，不變 |
| 審查 | 不派 reviewer；照跑 lint 與一張 render shot（第一份判決的規格），禁用樣式由 lint 機械檢查 | render reviewer 加每模組一位 reviewer，不變 |

寫在兩處：agents/fankeel-mockup.md 的「Before drawing」加草圖分支，連同 :40-42 的 `## Use` 例外與 :168-201 審查段的略過；新檔 skills/fankeel-design/direction.md 放清單。guide 不必加標記，草圖分支直接按節名挑，規則不會有兩份。

兩個已知缺口：(a) 哪些節、哪些模組屬於版面層，是 reader 從標題與前 30 行推的，plan 階段要把每個模組的 `## Draw` 讀過再定。(b) saas.md 的導覽規則（五項上限、分組側欄）是版面層，但埋在 23,442 bytes 的混合檔裡。草圖先不讀，由完整圖把關。

**這次不做**：替 guide 和十個模組的每條規則標階段、拆 saas.md、把完整圖再拆成「先版面後細修」兩趟。理由是沒有量測依據，而且官方文件自己說按需載入比較慢、必守的規則要留在常駐核心（研究表 :36）。等第 9 節第 5 條的數字出來再決定。

這回應了使用者說的「單次注入所有規則……讓 agent 表現不夠好」：先在這次新增的那道邊界上分，量得出效果再往下分。

### 7. 和第一份判決怎麼接

| 第一份判決 | 現在 |
|---|---|
| 由 session 判斷方向沒定才問 | 改成每次問；AI 只動建議項 |
| `direction:` 寫在 `confirmed:` 下一行 | 保留，只在 `sketches N` 這條路上需要；前面多一行 `mockup:` |
| `direction: one — refine <screen>` | 由 `mockup: one` 取代 |
| guard 擋沒有 `direction:` 的完整 mockup | 保留，並加四條（見下） |
| 草圖三張、一張保留現狀、只畫第一個畫面 | 保留；張數與粗細是 ask human 的兩題 |
| `auto` 時不問就畫草圖 | 撤回 |
| 不加 profile 鍵 | 保留 |
| 「十次 `direction: one` 有兩次被整張否定就改成每次問」 | 已經每次問，這條作廢 |

guard 的規則（hooks/guard.js:414-428 現在只查 `confirmed:`，並且只認 agent 類型、不判斷是不是前端，:342-346）：

1. 沒有 `mockup:` 一行：拒絕，訊息裡寫出要問哪兩題、要寫哪一行。lib/stages.js 的規則區塊放不下新規則列，所以規則放在拒絕訊息裡。
2. `mockup: none`：拒絕任何 fankeel-mockup 派工。
3. `mockup: sketches N`、prompt 不是 `direction sketch:` 開頭、又沒有 `direction:`：拒絕（第一份判決原有）。
4. `phone no` 而 prompt 寫了 "also draw a phone frame"：拒絕。這一條會直接擋下 Trovara 那種情況。
5. `mockup:` 與 `direction:` 從同一個 `## Situation` 讀（第一份判決 :225 定為最後一個）。

已知弱點：和 `confirmed:` 一樣，這一行是 AI 寫的，guard 沒辦法確認真的問過。hooks/resume.js 已經在 AskUserQuestion 之後讀使用者的答案；真要鎖死可以改由它記錄，但離開模式沒有答案可記，要另外處理。這次先不做，由第 9 節第 4 條決定要不要做。另一個弱點是「這次算不算前端工作」仍是 session 的判斷，guard 只看得到有沒有派 mockup。

### 8. 要改的檔

| 檔 | 改什麼 |
|---|---|
| skills/fankeel-design/SKILL.md | 情境確認後指向 direction.md；:170-171（auto）與 :173-190（手機三步）換成短句。手機三步拿掉後會變短，守得住 21,100 bytes 的上限（現在 21,003） |
| skills/fankeel-design/direction.md（新檔） | 兩題原文、建議項的表、花費數字連同來源與日期、再問的條件、草圖規格與草圖的讀取清單 |
| agents/fankeel-mockup.md | :16-33 加草圖分支的讀取清單；:40-42 的 `## Use` 例外；:168-201 草圖不派審查 |
| lib/situation.js、hooks/guard.js:414-428 | 讀 `mockup:` 與 `direction:`，依第 7 節的規則拒絕 |
| lib/designtraits.js:8、:62-67，scripts/design-traits.js | 拿掉 `mobileDeclared` 與讀 `design.phone` 的分支，改吃手機旗標；能只列版面層模組 |
| lib/shots.js:156-172 | `mobileDeclared` 刪除，或縮成只回寬度 |
| lib/profile.js:44、:46、:849-855 | 兩個鍵的說明文字；auto 子句拿掉 `unasked, ` |
| tests/ | guard-situation、situation、skill-size、shots-mobile、design-traits-phone（:47）、design-widths（:16，這兩處只檢查文字裡有 mobileDeclared）、profile 與規則區塊長度的測試 |
| 文件 | 一筆決策紀錄；pipeline.md（第一份判決指的 :726、:756） |
| 不動 | skills/fankeel-build/SKILL.md:401-406；lib/stages.js 的規則列；Trovara 的 render.json |

Trovara 那邊可以順手跑一次 `profile set design.phone false`，把 ADR-0023 的裁決記進去。那是使用者的專案，由使用者決定。

### 9. 可以失敗的成功判準

1. 測試：情境已確認但沒有 `mockup:` 一行，派 fankeel-mockup 被拒；`mockup: one · phone no` 放行；`mockup: none` 被拒；`sketches 3` 加一般 prompt 且沒有 `direction:` 被拒；`phone no` 下 prompt 寫 "also draw a phone frame" 被拒。
2. 測試：給一份 Trovara 形狀的 render.json（一個寬頁加一個 412 分身）、`design.phone` 未設，design-traits 不列 mobile-web，也沒有任何一步把手機答成「要」。這條今天會失敗（lib/designtraits.js:63）。
3. 測試：`design.mockup: auto` 時規則子句裡沒有 "unasked"，design 規則區塊不超過 2640。
4. 實地：接下來十個 diff 動到前端檔的任務，十份 design.md 都有引用使用者選擇（或離開註記）的 `mockup:` 一行。少一份，就代表關卡沒有真的強制，要改由 hook 記錄答案。
5. 實地：草圖每次派工低於 10 萬 token，而且低於分層前量到的 71,605 到 84,614。沒有變低，就代表分層沒有省到，撤掉。
6. 實地：接下來十次關卡，使用者有四次以上沒選建議項，就代表建議項的表寫錯，要重寫。手機題十次都選同一項，就改成專案答過不再問。
7. skills/fankeel-design/SKILL.md 不超過 21,100 bytes。

### 10. 各 reader 找到什麼，以及抽查

十位 reader 與一位 researcher 都是 sonnet，全數回報。我在每位引用的行裡開一處核對。

| reader | 決定性的發現 | 抽查 |
|---|---|---|
| first-judgement | 第一份判決的 pick、`direction:` 格式、guard 規則、草圖規格、成本表；使用者兩題都答在選項外 | :209-218 成本表相符 |
| design-skill | 入口各個提問點；auto 在 :170-171；手機三步在 :173-190；改動級別在 :109-111 | :107-112、:168-191 相符 |
| mockup-agent-guide | agent 沒有草圖模式，guide 沒有按階段分；guide 各節的行號 | agents/fankeel-mockup.md:16-33 相符 |
| rules-catalog | rules/ 73,815 bytes、catalog/ 209,499 bytes；模組由 lib/designtraits.js 挑 | 內容相符；行號偏了，ALWAYS 在 :11 不是 :10，模組挑選在 :57-69 不是 :52-67 |
| mobile-412 | `mobileDeclared` 的定義與唯一的程式使用處；build 的 412 檢查沒提 render.json；render.js 有一次性的 `--viewport` | lib/shots.js:155-173、skills/fankeel-build/SKILL.md:399-407、lib/designtraits.js:63 相符 |
| trovara | 5 個 412 頁全是分身；三筆 commit；ADR 與設計紀錄寫手機先不做 | ADR-0023:89 相符 |
| profile-keys | 三個 design 鍵的定義；`(ask)` 只是未設時的顯示；沒有「每次都問」的值 | lib/profile.js:844-857 相符 |
| guard-situation | guard 只認 agent 類型，只查 `confirmed:`；hooks/resume.js 會讀提問的答案但不寫 design.md | hooks/guard.js:412-429 相符 |
| research-diverge | 三張是下限、五張是上限；合併優於挑一；小改可跳過發散這一條只有次級來源 | :44-48 相符。檔案裡沒有 impeccable 的 direction contract，和 brief 的背景說法不符 |
| usage-gate-rules | 沒有現成 script 能算最近 N 次 mockup 的平均；gate 的上限；離開模式的拒答 | lib/handoff.js:300-317、:638-698，hooks/gate.js:392-411，gate-layout.md:18-31 相符 |
| research-phase-gates | 上面第 1 節的四個做法與它們的缺口 | 開了表檔 :1-51，回報的結論與表相符；網頁本身沒開 |

沒查到、可能影響結論的地方列在 `unread:`。其中最要緊的兩項：花費數字只來自一個 session；版面層模組的清單是推論。

已寫進這個任務 context.md 的五項事實：lib/designtraits.js:63、skills/fankeel-build/SKILL.md:404、lib/handoff.js:316、lib/profile.js:855、agents/fankeel-mockup.md:18。

相關檔案：
- F:/ymlab/fankeel/.fankeel/build/ask/2-design-entry-gate-brief.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-diverge-first.md
- F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/scratch/research-entry-gate.md
- F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/scratch/research-diverge.md
- F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/workflow-ask-2.js
- F:/ymlab/fankeel/.fankeel/build/task-20261119T064206/context.md
- F:/ymlab/fankeel/skills/fankeel-design/SKILL.md
- F:/ymlab/fankeel/agents/fankeel-mockup.md
- F:/ymlab/fankeel/lib/designtraits.js
- F:/ymlab/fankeel/lib/shots.js
- F:/ymlab/fankeel/lib/profile.js
- F:/ymlab/fankeel/lib/situation.js
- F:/ymlab/fankeel/hooks/guard.js
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/docs/decisions/ADR-0023-frontend-fluid-content-width.md

## 人類的回答

answered: 2026-11-19T07:33:32.767Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 以後動到畫面前會先問你要不要「發散」，也就是先畫幾張不同排法的粗略草圖並排給你挑，挑定後才畫一張可以照著做的完整圖。選發散時，預設先畫幾張草圖？（token 是 AI 讀寫文字的計量單位，用得越多費用越高。） | 三張，其中一張保留現在的樣子 | 四張，其中一張保留現在的樣子 | 問你的那一題第一個選項改成「先看四個方向」，花費提醒改成約 31 萬 token |
| 上一輪那四張草圖，每張只畫那種排法一打開看到的第一個畫面、沒有細節。這樣的粗細夠不夠你挑方向？ | 夠，草圖維持每種排法只畫第一個畫面 | 基本上是夠 當然可以問使用者 有沒有足夠詳細 如果初始最草圖 是先確認排版 就OK 那這樣草圖就不用REVIEW 越快擬定方向後 之類的 除非使用者希望精細一些 你看看你會怎麼樣的設計 GATE 我看看 你會怎麼提問問題 然後使用者有哪些選擇 列給我看看 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-19T07:36:31.817Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

