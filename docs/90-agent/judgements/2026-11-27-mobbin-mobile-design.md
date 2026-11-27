---
judged: 2026-11-27T15:07:25.309Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 49beb448-f787-49a8-ba9b-f84d04768aa4
stage: ask
human: yes
sources: mobbin/skills@29833bd81a9d40dc35b95f5a591b4561787f040a
---

Related: [2026-11-04-design-skills-survey.md](2026-11-04-design-skills-survey.md), [2026-11-10-anthropics-skills-borrow.md](2026-11-10-anthropics-skills-borrow.md), [2026-11-25-design-skill-next-and-task-cards.md](2026-11-25-design-skill-next-and-task-cards.md), [2026-11-26-design-extract-census.md](2026-11-26-design-extract-census.md), [2026-11-26-mobile-agent-testers.md](2026-11-26-mobile-agent-testers.md), [2026-11-19-design-diverge-first.md](2026-11-19-design-diverge-first.md)

# mobbin/skills 的行動設計 skill：fankeel 的 design 站該拿什麼、怎麼拿

## Question

sources: mobbin/skills@29833bd81a9d40dc35b95f5a591b4561787f040a@2026-11-26
related: docs/90-agent/judgements/2026-11-04-design-skills-survey.md, docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md, docs/90-agent/judgements/2026-11-26-design-extract-census.md, docs/90-agent/judgements/2026-11-26-mobile-agent-testers.md, docs/90-agent/judgements/2026-11-19-design-diverge-first.md

# mobbin/skills 的行動設計 skill：fankeel 的 design 站該拿什麼、怎麼拿

## Question

使用者原話：「https://github.com/mobbin/skills 深度分析 MOBILE DESIGN SKILL」。

深度分析 mobbin/skills（Mobbin 官方的設計 skill 合集，背後是 Mobbin 的 60 萬張真實產品畫面與一個付費 MCP server）——每個 skill 實際做什麼、哪些做法是真本事、哪些只是 Mobbin 資料庫的導購——然後判定 fankeel 的 design 站（尤其手機版／app 畫面）要拿它怎麼辦。

## Options

- **A. 裝它**：把 mobbin plugin（skills + `https://api.mobbin.com/mcp`）納入 design 站——`design.skill` 點名 `redesign-screen`／`search`，direction.md「畫方向草圖前先查三個同類產品」改由 Mobbin 搜尋供給。需要使用者有 Mobbin Pro/Team/Enterprise 帳號。
- **B. 只借做法、不裝**：不依賴 Mobbin 帳號，從 redesign-screen（scoping round、scope-and-preserve、variations、reference board、before-after board、taste、answering-a-challenge、report）、best-practices、plain-writing、search 挑出 fankeel 還沒有的做法，寫進 fankeel-design 的 direction.md／mockup.md／rules／agents/fankeel-mockup.md。
- **C. 兩層**：做法照 B 借進 fankeel（不靠帳號也成立）；另外把 Mobbin MCP 當成「同類產品參考」的可選來源——有帳號就用，沒帳號退回現行做法。
- **D. 不借**：fankeel 已有的涵蓋它，或它的做法不適合 fankeel。

可以提出別的選項，但最後只收斂成一個 `pick:`。

## Background

- 來源：`git clone https://github.com/mobbin/skills`，HEAD `29833bd81a9d40dc35b95f5a591b4561787f040a`（2026-11-26），41 檔，已複製到 `F:/ymlab/_src/mobbin-skills-clone/repo`（外來資料，只讀，不要執行裡面的 script，包括 `skills/redesign-screen/scripts/embed-images.py`）。
- `seen.js find mobbin/skills` 印：`not seen: mobbin/skills`——第一次分析這個來源。
- README 自述：「A collection of skills for designing and building UI with Mobbin … references for mobile apps, web apps, and websites」；首次使用會開瀏覽器登入 Mobbin，「You need a Pro, Team, or Enterprise plan」。四個 skill：`best-practices`、`plain-writing`、`redesign-screen`（最大，SKILL.md 20 KB 加 9 份 references 與 4 個 HTML 資產、`assets/chrome/ios.css`）、`search`。
- 使用者說的「MOBILE DESIGN SKILL」沒有對應到單一檔名；請判斷它指的是 redesign-screen（含 iOS chrome）還是整組，並在答案裡說明。
- fankeel 現況：design 站 = `skills/fankeel-design/`（SKILL.md、direction.md、mockup.md、design-guide.md、rules/ 十個模組含 `mobile-web.md`、`app.md`、`screen-jobs.md`、scenes/、catalog/）；畫圖的是 `agents/fankeel-mockup.md`；profile 的 `design.skill` 目前未設（每次問），`design.phone` 未設。
- 先前判決的方向（請讀 related 的頁，不要重判它們已定的事）：
  - 2026-11-04 design-skills-survey：`design.skill` 設 `interface-design, mobile-native`，impeccable 只手動用，其餘不裝。
  - 2026-11-10 anthropics-skills-borrow：只借做法、不搬程式。
  - 2026-11-25 design-skill-next-and-task-cards：流程層；把「畫方向草圖前先查三個同類產品怎麼做」寫進 direction.md 並由 guard 檢查。
  - 2026-11-26 design-extract-census：兩層（產品層模組不動、加場景層）；純元件規格只當參考、不注入設計站。
  - 2026-11-26 mobile-agent-testers：只借做法，不採用工具。
- 使用者長期偏好（記憶）：設計跟著產品走、研究同類 app、沒有固定食譜；設計從使用者出發（誰、user story、驗收、規模），再談做法；先畫方向再問設計題；fankeel 長期要長成一整套，判決若說「交給外部工具」要把這點拿出來談。
- 這題是開放題：先把名詞換成動詞（例如「reference board」→「把參考畫面並排給人挑」、「scope-and-preserve」→「先圈出不准動的東西」），再從另一個領域各借一兩個候選做法（例如建築改建的現況測繪、編輯部的改稿流程）——借的是做法，不是角色扮演。最後仍收斂成一個 `pick:`。

## Paths to read

外來（只讀）：
- `F:/ymlab/_src/mobbin-skills-clone/repo/README.md`、`mcp.json`、`.claude-plugin/plugin.json`
- `F:/ymlab/_src/mobbin-skills-clone/repo/skills/redesign-screen/SKILL.md` 與 `references/*.md`、`assets/*.html`、`assets/chrome/ios.css`
- `F:/ymlab/_src/mobbin-skills-clone/repo/skills/search/SKILL.md`
- `F:/ymlab/_src/mobbin-skills-clone/repo/skills/best-practices/SKILL.md` 與 `references/*.md`
- `F:/ymlab/_src/mobbin-skills-clone/repo/skills/plain-writing/SKILL.md`

fankeel（`F:/ymlab/fankeel`）：
- `skills/fankeel-design/SKILL.md`、`direction.md`、`mockup.md`、`design-guide.md`
- `skills/fankeel-design/rules/mobile-web.md`、`rules/app.md`、`rules/screen-jobs.md`、`rules/universal.md`
- `agents/fankeel-mockup.md`
- `skills/fankeel-explain/SKILL.md`（對照 plain-writing）
- related 那一行列的六份判決

## What counts as an answer

- 對 mobbin/skills 每個 skill 一段：它要 agent 做的步驟（引 `path:line`）、哪幾步離開 Mobbin MCP 就做不了、哪幾步是獨立可借的做法。
- 每個候選借入項：fankeel 已有的對應處（`path:line`）或「沒有」；借進哪個檔、改成什麼一句話；與先前判決是否衝突。
- 明確回答「要不要裝 Mobbin（付費帳號＋MCP）」，以及這和「fankeel 長成一整套」的方向怎麼擺。
- 若關鍵事實只有使用者知道（例如是否已有 Mobbin 付費帳號、願不願意付），用 `ask human:` 問，問題要附選項與各選項對 pick 的影響。

## Answer shape

七個欄位，`ask human:` 最後（沒有就寫 `nothing`），然後 `## 白話`（600 字以內），然後 `## Summary`；`delegated:` 寫哪個 reader 讀了什麼。`pick:` 一行能單獨看懂。

## Answer

pick: B（只借做法、不裝）：不裝 mobbin plugin、不列進 design.skill；先把 11-25 已判但還沒落地的「畫草圖前查三個同類產品」做出來，連同 redesign-screen 的四個做法寫進 fankeel-design（有看過的畫面才算依據、改既有畫面前先列 keep: 不准動清單、改前改後逐塊並排、被問為什麼時的答法）；Mobbin 付費 MCP 現在不接，使用者有帳號時才加成可選來源（那時即 C）
why: 四個 skill 只有 redesign-screen 是設計方法；best-practices 是 Mobbin 的分流與回覆話術、沒有任何設計規則，plain-writing 只管 AI 寫給人的報告，search 是查它圖庫的下詞守則。「MOBILE DESIGN SKILL」沒有對應檔名，指整組、主體是 redesign-screen；手機只有 iOS，沒有 Android。
  沒帳號裝了也不能用：redesign-screen 沒連上 Mobbin 就「一行說明後停止」（redesign-screen/SKILL.md:64），它自己的八步流程又和 fankeel 的關卡、data-block、審稿重疊；11-04、11-25、11-26 三份判決都判過付費入口與第三方 skill 不裝。
  值得借的都不靠帳號，fankeel 也真的沒有：不准動清單、有畫面才算依據、改前改後並排、被質疑時的答法，四項 reader grep 後都是 none。
  fankeel 自己那步「查三個同類產品」根本還沒落地（skills/、lib/ 裡沒有 precedents），選項 A 說的「改由 Mobbin 供給」沒有東西可改；先做出免費版、量過重畫次數，再談付費來源。
  抽查 15 位 reader 各一處：14 處相符，1 處差一行（手機外框那句在 agents/fankeel-mockup.md:166，不是 reader 寫的 :165），內容無誤。
would flip if: 「查三個同類產品」落地後，三行 precedents 多半只有文字、找不到 app 內的真實畫面，或設計重畫次數沒降（11-25 寫的失敗標準）→ 改 C，接 Mobbin MCP 當手機／app 畫面的來源。
  fankeel 要驗的產品變成 Android 原生 app → Mobbin 沒有 Android，接它的價值更低，維持 B。
unread: nothing（brief 的 Paths to read 每一條都有 reader 讀過；背景提到但沒列進 Paths 的 skills/fankeel-design/scenes/、catalog/ 沒開）
delegated: mobbin-top（sonnet）README.md、mcp.json、.claude-plugin/plugin.json、LICENSE、SECURITY.md、plugin.json、server.json、檔案樹；mobbin-redesign-skill（opus）skills/redesign-screen/SKILL.md；mobbin-redesign-refs-a（sonnet）references/answering-a-challenge.md、before-after-board.md、collections.md、reference-board.md、report.md；mobbin-redesign-refs-b（sonnet）references/scope-and-preserve.md、scoping-round.md、taste.md、variations.md；mobbin-redesign-assets（sonnet）assets/board.html、reference-board.html、variations.html、shell.html、chrome/ios.css、scripts/embed-images.py（只當文字讀，沒執行）；mobbin-search（sonnet）skills/search/SKILL.md；mobbin-best-practices（sonnet）skills/best-practices/SKILL.md、references/introduction.md、reply-templates.md；gap-plain-writing（sonnet）skills/plain-writing/SKILL.md、fankeel skills/fankeel-explain/SKILL.md、docs/90-agent/reference/plain-language.md；gap-direction（opus）fankeel skills/fankeel-design/SKILL.md、direction.md；gap-mockup（sonnet）fankeel skills/fankeel-design/mockup.md、agents/fankeel-mockup.md；gap-rules（sonnet）fankeel design-guide.md、rules/universal.md、rules/mobile-web.md、rules/app.md、rules/screen-jobs.md；judgements-a（sonnet）2026-11-04-design-skills-survey.md、2026-11-10-anthropics-skills-borrow.md、2026-11-19-design-diverge-first.md；judgements-b（sonnet）2026-11-25-design-skill-next-and-task-cards.md、2026-11-26-design-extract-census.md、2026-11-26-mobile-agent-testers.md；fankeel-state（sonnet）profile show、lib/profile.js、agents/fankeel-researcher.md、四份記憶檔、本機 Mobbin 設定搜尋；web-mobbin（researcher，sonnet）13 個網頁，研究檔在 F:/ymlab/fankeel/.fankeel/build/task-20261127T143827/scratch/mobbin-mcp-research.md；cold read（sonnet）只看 ask human 區塊
checklist: 1 mobbin 頂層檔（裝了加什麼、哪個方案、哪些工具、授權）— answered
  2 redesign-screen/SKILL.md（步驟、哪幾步離不開 MCP）— answered
  3 redesign-screen/references 前五份 — answered
  4 redesign-screen/references 後四份 — answered
  5 redesign-screen/assets、ios.css、scripts（只讀）— answered
  6 search/SKILL.md — answered
  7 best-practices/SKILL.md 與 references — answered（結論：沒有設計規則）
  8 plain-writing 對照 fankeel-explain — answered
  9 fankeel-design SKILL.md、direction.md 對照五個做法 — answered
  10 mockup.md、agents/fankeel-mockup.md 對照六個做法 — answered
  11 design-guide.md 與四個 rules 模組對照 — answered
  12 判決 11-04、11-10、11-19 — answered
  13 判決 11-25、11-26 census、11-26 mobile testers — answered
  14 profile design.*、本機有沒有 Mobbin、查同類產品的 guard、記憶檔 — answered
  15 網路：Mobbin MCP 工具、價格、條款、替代品 — answered（Beta 或正式版、Refero 價格沒查到）
  cold read: 重寫一次
ask human:
  - q: 你現在有 Mobbin 的付費帳號嗎？或者願意為了「讓設計站直接看到別的 app 的真實畫面」付這筆錢嗎？（Mobbin 是一個收錄真實 app 畫面截圖的付費網站，只收 iPhone 和網頁的畫面、沒有 Android。它另外提供一個連接器，也就是讓 AI 能自己去那個網站搜尋畫面的接頭，要付費方案才能用。付費方式只有兩種：一次繳一年 120 美元，或一次繳一季 45 美元；沒有按月繳。）
    option: 沒有帳號，現在也不打算付 (assumed)
      pro: 不花錢；畫設計稿前要查「同類產品怎麼做」時由 AI 上公開網頁查，這次從 Mobbin 那套說明書學來的做法（例如改畫面前先列出不准動的東西）照樣寫進 fankeel。
      con: 公開網頁查回來的多半是文章和介紹頁的文字描述，看不到 app 裡面實際的畫面，手機 app 的參考會比較薄。
    option: 已經有付費帳號 → pick 變成「學來的做法照樣寫進 fankeel；另外把 Mobbin 的連接器接上，查同類產品時先用它搜尋、連不上才改查公開網頁；Mobbin 附的那四份給 AI 的操作說明書（它叫 skill）不裝」
      pro: 畫方向草圖之前，你會拿到三個同類 app 真實畫面的連結，點開就看得到畫面，而不只是文字描述。
      con: 設計紀錄裡只能留連結和文字、不能把截圖存進專案（Mobbin 的使用條款不准拿它的內容另建一份截圖庫，圖片網址 30 天後失效），帳號一停舊連結的圖就看不到。
    option: 沒有帳號，但願意先繳一季試試 → pick 變成「學來的做法照樣寫進 fankeel；繳一季 45 美元把連接器接上，拿三個畫手機畫面的任務試：數每個任務的設計稿被退回重畫幾次，和只查公開網頁時比，沒有變少就不續訂」
      pro: 用三個實際任務重畫次數的數字決定值不值得續訂，而不是憑感覺。
      con: 要先付 45 美元，Mobbin 寫明付款原則上不退，而且要多做一段接線和計數的工作。
    reason: 你有沒有帳號、願不願意付錢，只有你知道；這台電腦上找不到任何 Mobbin 的設定，但那只能說明還沒接上，不能說明你有沒有帳號。

## 白話

不裝 Mobbin 那一套，只把它教的做法學過來，寫進 fankeel 自己的設計站。
它像一家收費圖書館附送的四本小冊子：只有「改畫面」那一本真的在教怎麼設計，另外三本是教 AI 怎麼用這家圖書館；而且沒有借書證（付費帳號）時，那一本第一步就停工。
值得學的都不用帳號，fankeel 現在也真的沒有：講「別的 app 這樣做」一定要指得出一張看過的畫面；動舊畫面前先列出不准動的東西；改前改後並排給你看；你問「為什麼」時先講理由，不要一問就改口。
順帶查到：前幾天決定的「畫草圖前先查三個同類產品」其實還沒做進去，要先把它做出來。
你說的「MOBILE DESIGN SKILL」沒有這個檔名，我當成整組來看；它的手機畫面只有 iPhone，沒有 Android。
要不要付錢接它的圖庫（一年 120 美元），要看你有沒有帳號，這題留給你答。

## Summary

路徑縮寫：`M/` = `F:/ymlab/_src/mobbin-skills-clone/repo/skills/`（外來 clone，HEAD 29833bd）；沒有前綴的路徑都在專案根 `F:/ymlab/fankeel/`（reader 讀的時候 main 在 2702a9172）。

### 0. 「MOBILE DESIGN SKILL」指什麼

repo 裡沒有叫這個名字的 skill，四個 skill 的 description 也都沒有 mobile、iOS、Android 這些字；只有 README 說「mobile apps, web apps, and websites」（`F:/ymlab/_src/mobbin-skills-clone/repo/README.md:5`）。會實際動手設計的只有 redesign-screen，手機外框（`M/redesign-screen/assets/chrome/ios.css`）也在它底下，所以這份判決把題目當成「整組四個 skill，主體是 redesign-screen」。要注意它的「手機」只有 iOS：`M/search/SKILL.md:27`「The tools have no Android, so an Android target searches `ios`」。

brief 寫 41 檔，reader 數到 38 個受版控的檔（730,132 bytes）；授權是 MIT（LICENSE:1），所以照抄在授權上可以，但 11-10 判決定的是只借方法、文字自己寫。

### 1. 四個 skill 各自要 agent 做什麼

**redesign-screen**（`M/redesign-screen/SKILL.md`，203 行，加 9 份 references、4 個 HTML、一份 CSS、一支 Python）。八步（:12-19）：

| 步 | 行號 | 做的事 | 離開 Mobbin |
|---|---|---|---|
| 1 Scope | :91-110 | 寫一句「這個畫面讓人做什麼」、列狀態、走六項檢查（:101-106）、問範圍 | 可以做。:51「No Mobbin before step 3」 |
| 2 Freeze baseline | :112-124 | 列 Preserve 清單（:116-122：領域、設計系統、文字與資料、目標外的東西、現在好用的），問題最多五個（:124） | 可以做 |
| 3 Search and lock | :126-140 | 用 search skill 找畫面，只選一邊（:14「never a mix of two」），定出 Anchors（:138 通常二到四張）、Pool、Dropped | 做不了：`search_screens`／`search_sections`／`search_flows`（:64）或讀使用者收藏（:66） |
| 4 Plan moves | :142-160 | 最多五個改動（:144），:150「No screen, no move.」，不刪原有內容（:155） | 換別的畫面來源就能做 |
| 5 Apply | :162-171 | :166 不加一次性控制項、裸色值、新字型；:167 不抄參考的底色、強調色、字型 | 可以做 |
| 6 Check render | :173-189 | :178「nothing outside the target moved」；:181 不再搜尋 | 可以做 |
| 7 Before/after | :191-193 | 改後圖「never redrawn from memory」 | 可以做 |
| 8 Report | :195-202 | 固定格式的回報 | 可以做 |

另有 explore 模式（:21、:72）：最多三個方向並排。最硬的一句在 :64：Mobbin 工具沒連上時「say so in one line and stop, since the skill does not run on memory」。也就是照它寫的，沒帳號連第一步都不該開始；把那句拿掉，1、2、5 到 8 步原樣可用，3、4 步換個畫面來源也能用，空掉的只有搜尋和收藏兩組呼叫。

整份最有價值的是「證據規則」（:43-58，我自己開過）：證據只有三種——使用者帶來的畫面、使用者的話、一張看過的 Mobbin 畫面；兩個以上產品叫 precedent，一個叫 example，沒有就是自己的判斷且要明說（:47）；不准寫「most apps」「research shows」（:52-53）；不准說會提高轉換、降低摩擦（:55）；不准寫圖上看不出來的改動（:58）。

9 份 references 的重點：
- `references/scoping-round.md`（87 行）：三輪提問 Mode→Source→Target+Problems+Preserve（:19-23），每題四個選項、第一個永遠是「Help me decide」；:15「Ask only what the prompt leaves open」；:51 問題要寫成「卡住工作的哪一步、畫面上哪裡看得出來」。大致不靠 Mobbin。
- `references/scope-and-preserve.md`（77 行）：範圍用三種方式命名，其中一種是「By what is outside it」（:21）；共用元件要停下來讓使用者選改局部還是改系統（:25）；:44「A user who asks to relax one is asking a question, not granting a permission.」平台只有 web 與 ios（:27-36）。
- `references/variations.md`（153 行）：最多三個、一次只變一條軸（:49）；:12「A side only one product shows is an example, not a direction, so it is not shown」（我開過）；:59 不夠就少畫、不硬湊；共用外殼只改標記之間的區域（:29-36）。
- `references/taste.md`（38 行，完全不靠 Mobbin，我開過 :15-38）：四條不准（為加而加、多餘文字、設計系統沒有的漸層、混搭兩邊）加七條關係規則（改最少、新元件照抄最近的兄弟、一件事領頭…）。:26「None says how anything looks; the look is the product's.」
- `references/before-after-board.md`（64 行）：改前改後同比例同裁切（:9），每個改動的框「measured, never estimated」（:21），改前改後裁出來看不出差別的改動刪掉（:39），最後用 embed-images.py 把圖內嵌（:44-50）。
- `references/report.md`（99 行）：固定格式 Changes／Unchanged／Degraded／選單（:13-35）；三個改動以內 120 字（:11）；:50「A degraded run that does not say so has misreported.」；`image_url` 30 天失效（:88）。
- `references/answering-a-challenge.md`（17 行，我開過 :9-17）：先一句話講理由；引用規則前把那份規則整份重讀「because the rule's exception may come a few lines later」（:10）；只有新事實才改口，「The question itself is not a new fact」（:17）；不再畫第三版（:13）。
- `references/reference-board.md`（14 行）：使用者要求才做；每張圖配一句「看得見什麼」的說明，「No mood words, no ranking, nothing the image does not show」（:11）。
- `references/collections.md`（94 行）：讀使用者在 Mobbin 的收藏當依據，完全綁 Mobbin。

資產：四個 HTML 都是「一段 JSON 資料加一小段內嵌 JS」，沒有外部請求；圖片欄位是本機路徑，機械上可以放任何來源的圖，綁 Mobbin 的只有頁尾印記與說明文字。`assets/chrome/ios.css` 是自己畫的 iOS 外觀（:5「not Apple's UI kit」）：寬 393、上安全區 54、下 34（:15-16）、鍵盤 336（:29），永遠顯示 9:41；沒有 Android。`scripts/embed-images.py` 只用標準函式庫、不連網、就地改寫看板（reader 當文字讀，沒有執行）。

**search**（`M/search/SKILL.md`，93 行）。步驟：先讀 best-practices（:8）、選工具（:19）、寫查詢（:29）、選模式（:60）、再拉一批（:71）、失敗時的退路（:78）。綁圖庫的部分：三個工具與參數（:21-27）、standard／deep 模式（:64-69）、換頁（:73-76）。可以帶走的下詞守則：一次只查一種畫面（:31）、條件最多三個（:35）、每個條件都來自需求不靠想像（:36）、不放品牌字和形容詞（:56）、跨領域的產品要說「只借結構」（:58）、:88「Describe nothing about the product from memory, and don't let another product's screen stand in for it」、沒看到的畫面不算參考（:90）。

**best-practices**（`M/best-practices/SKILL.md` 83 行，加 introduction.md 44 行、reply-templates.md 51 行）。名字會誤導：裡面沒有任何設計最佳實務，沒有觸控目標、安全區、導覽、手勢，一個數字都沒有。它是 Mobbin 的總機：判斷請求屬於哪一類（:16-20，我開過）、轉給哪個 skill（:24-32）、連線檢查（:58）、「超出範圍」和「太大」兩種回覆的固定話術（:62-83）。這正是 11-04 判決形容過的那一類：「本體不含設計規則，是 SaaS 導入說明」（`docs/90-agent/judgements/2026-11-04-design-skills-survey.md:246`）。沒有可借的。

**plain-writing**（`M/plain-writing/SKILL.md`，218 行）。只管 AI 寫給人看的報告（:3），畫面上的文字原樣不動（:193）；不需要任何 Mobbin 工具。規則：不用破折號（:23）、不捏造（:26）、自己的意見以「My opinion is to」開頭（:51）、選項的固定寫法（:63-95）、AI 腔清單（:152-186）。fankeel 已有的對應：`skills/fankeel-explain/SKILL.md:21`、:27、:66、:70-72、:76-78、:89 與 `docs/90-agent/reference/plain-language.md:18-19`、:24。fankeel 沒有的五條：破折號禁令、「My opinion is to」、AI 用語清單（:166-169）、一個元件只用一個名字（:174）、不拿「research shows／best practice／users prefer」當理由（:163）與不編造別人為什麼這樣設計（:158）。

### 2. 把名詞換成動詞

- scoping round → 動手前只問對方沒講的事，每題給選項。
- scope-and-preserve／freeze baseline → 先圈出不准動的東西，再圈能動的範圍。
- search and lock → 找真實畫面，寫下哪幾張當依據、哪幾張丟掉。
- plan moves → 每個改動都要指得出一張看過的畫面，最多五個。
- variations → 一次只變一條軸，每個方向至少兩個真實產品撐腰，不夠就少畫。
- reference board → 把參考畫面並排，每張配一句「看得見什麼」。
- before-after board → 改前改後同比例並排，逐項框出改了哪裡，看不出差別的刪掉。
- taste → 新東西照抄最近的兄弟，改最少。
- answering-a-challenge → 被問為什麼時先講理由，只有新事實才改口。
- report → 交代改了什麼、沒動什麼、哪裡沒照做。

### 3. 借入項（依優先順序）

| # | 做法 | Mobbin 出處 | fankeel 現有 | 借進哪裡、改成什麼 | 和先前判決 |
|---|---|---|---|---|---|
| 1 | 有看過的畫面才算依據 | `M/redesign-screen/SKILL.md:45-47`、:52-53；`references/variations.md:12`；`M/search/SKILL.md:88`、:90；`references/reference-board.md:11` | 沒有。「查三個同類產品」這一步本身還沒落地：我 grep `precedents`，skills/、lib/、hooks/、scripts/ 都沒有，只有 `agents/fankeel-reviewer.md:188` 一處無關的字；三位 reader 各自 grep 同類／comparable／competitor 也是零。researcher 已經「counts only pages it opened」（`agents/fankeel-researcher.md:3`） | `skills/fankeel-design/direction.md`，和 11-25 的 ② 一起落地：`precedents:` 三行每行帶一個真的打開過的連結，加一句「畫面上看得到什麼」；只有一個產品這樣做的寫「例子」不寫「先例」；不寫「多數 app」「研究顯示」 | 不衝突。這是把 `docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:204-205` 做完並加嚴，不改它的三行、guard、失敗標準（:209） |
| 2 | 查的時候怎麼下詞 | `M/search/SKILL.md:31`、:35、:36、:56、:58、:80 | 沒有 | `direction.md` 裡派 researcher 的那段 brief：一次只查一種畫面、條件最多三個且都來自需求、跨領域的產品標「只借結構」、找不到就說找不到 | 不衝突 |
| 3 | 先圈出不准動的 | `M/redesign-screen/SKILL.md:116-122`、:178；`references/scope-and-preserve.md:21`、:25、:44 | 沒有。最接近的是草圖 D「維持現狀」（`skills/fankeel-design/direction.md:116-118`，我開過）和 `design-guide.md:30`「Refinement keeps the incumbent」 | `direction.md`：關卡 A 的改動種類是「重排版面／區塊內部修改」（:25）時，在 design.md 寫幾行 `keep:`（不動的區塊、文字、資料），跟 Situation 一起給使用者確認；`agents/fankeel-mockup.md`：沒列為要改的 data-block 不動，審稿時對照 | 不衝突。11-25 :77 判「不再加提問關卡」，所以併進現有確認，不新增題目 |
| 4 | 改前改後逐塊並排 | `references/before-after-board.md:9`、:19-21、:39；`M/redesign-screen/SKILL.md:193` | 沒有。mockup 從真實頁面的 DOM 起手（`agents/fankeel-mockup.md:98`），但不留「改前」給人對照 | `agents/fankeel-mockup.md` 與 `mockup.md`：改既有畫面時，每個改過的區塊在設計稿頁上可切換改前／改後；看起來一樣的那項從改動清單刪掉。用 fankeel 自己的互動頁做 | 不衝突。是介面功能，自成一個任務 |
| 5 | 被問為什麼時的答法 | `references/answering-a-challenge.md:9-17` | 沒有。最接近 `direction.md:218` | `mockup.md` 的微調段落：分清「問為什麼」和「要求改」，前者先一句話回答並重讀要引用的規則，後者才動稿；不主動多畫一版 | 不衝突 |
| 6 | 交稿交代三件事 | `references/report.md:13-35`、:50、:57；`M/redesign-screen/SKILL.md:55`、:58 | 一部分。mockup agent 回給 session 的是網址、路徑、逐區塊一行、`quality:`（`agents/fankeel-mockup.md:247-256`），沒有「沒動什麼、哪裡沒照做」 | `mockup.md` 的關卡訊息：問使用者之前列出改了什麼、沒動什麼、哪裡降級；不寫看不出來的效果 | 不衝突 |
| 7 | 手機外框畫出安全區和鍵盤 | `M/redesign-screen/assets/chrome/ios.css:5-11`、:15-16、:29；`references/variations.md:32` | 一部分。手機外框只是第二層包裝（`agents/fankeel-mockup.md:166`）；安全區在 `rules/mobile-web.md:34` 是 CSS 規則，設計稿上看不到鍵盤蓋住輸入框 | `agents/fankeel-mockup.md` 的 phone frame：自己寫一小段樣式（上 54、下 34、鍵盤 336 這三個數可參考），加一個「鍵盤打開」狀態；Android 的手勢列自己補 | 不衝突。census 判「純元件規格不注入」，這是畫外框不是元件規格。介面功能，排最後 |
| 8 | 新元件照抄最近的兄弟 | `references/taste.md:29`、:38 | 沒有（grep `nearest sibling` 零筆） | `design-guide.md:30` 那段補一行 | 11-25 判「規則不是瓶頸」「規則只借一條」（:77-78），所以只借這一行 |

每一項都是獨立任務，不在這次判決裡動手。

**不借的，和理由：**
- 三輪固定提問（`references/scoping-round.md:19-23`）：fankeel 已有關卡 A（最多四題，`direction.md:18`），11-25 :77 判不再加提問關卡。
- 最多三個方向、一次一條軸：fankeel 已定四張草圖，差異規則更嚴（`direction.md:116-125`），11-19 判過。
- 「Don't blend sides」（`references/taste.md:22`）：11-19 判決允許使用者混搭（`docs/90-agent/judgements/2026-11-19-design-diverge-first.md:149`）。
- 把圖內嵌成單一檔案、靜態看板：fankeel 的設計稿是活的頁面，走本機伺服器（`agents/fankeel-mockup.md:172`「never a `file://` url」）。
- 參考畫面圖板：要存圖。沒帳號沒有圖，有帳號也受條款限制。三行文字加連結就夠。
- plain-writing 整份：大半已有，11-10 判「實質已有的規則不加第二份」（`docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md:234`）。唯一有用的「不拿研究顯示當理由」已併進第 1 項。
- best-practices：沒有設計內容。

### 4. 從別的領域借的候選做法

- **建築改建的現況測繪**：動工前先量現況、標出承重牆。fankeel 已經從真實頁面的 DOM 起手，等於有現況圖，缺的是「承重牆標記」，也就是第 3 項的 `keep:`。測繪圖還會標「沒量到、推測的」部分，對應到設計稿要說哪些狀態沒截到（Mobbin 叫 Degraded，第 6 項）。
- **編輯部的改稿流程**：改稿用追蹤修訂，每處修改附理由，作者逐處接受或退回，要保留的地方標「保留原樣」。對應第 4、6 項的 fankeel 版：每個改過的區塊一行「原來→現在・理由・借自哪個先例」，使用者可以逐塊說「這塊退回」。這比 Mobbin 的整張看板更貼近 fankeel 本來就逐區塊微調的做法。
- **法庭引用判例**：只能引讀過的判決，而且要說它和本案哪裡相同、哪裡不同。對應第 1 項再加半句：每行先例後面寫「我們和它哪裡不同」（產品性質、規模）。這正是使用者記憶裡那句「都和產品性質有關係，不是每次都用漢堡選單就是好的設計」。

### 5. 要不要裝 Mobbin，以及和「fankeel 長成一整套」怎麼擺

**不裝 plugin、不列進 design.skill。** 理由：
1. 沒連上就停（`M/redesign-screen/SKILL.md:64`）。這台機器沒有任何 Mobbin 設定：沒有 .mcp.json、`~/.claude.json` 零筆、plugins 底下沒有 mobbin。
2. `design.skill` 只接受六個值（`lib/profile.js:49`，我開過），而且被點名的 skill 在衝突時會蓋過 fankeel 自己的指南（11-04 判決 :77 引 `design-guide.md:9-11`）。把 redesign-screen 載進 mockup agent，等於把它的八步流程和「停工」那句一起帶進來。
3. 先前判決一致：11-04 把三個付費入口的 skill 都判不適用（survey :230-232、:299）；11-25 :215「不裝 astryx、modern-web-guidance 或其他第三方 skill」；11-26 mobile testers 寫「recommend, do not depend」（`docs/90-agent/judgements/2026-11-26-mobile-agent-testers.md:156`），並指出先前 11 份外部工具判決沒有一份裝了東西（:70）。
4. 條款與時效（researcher 讀 mobbin.com/terms，我只核對了研究檔的那一列，沒有自己開網頁）：3.5(c) 不准拿 MCP 內容另建一份內容庫；10.3(a) 限制轉載圖片；`image_url` 30 天失效；停訂就失去存取。
5. 沒有 Android。

**Mobbin 的 MCP 本身（只接連接器、不裝四個 skill）是另一回事。** 它真正補得上的是：fankeel 的 researcher 只能讀網頁文字，查到的多半是文章和介紹頁；Mobbin 給的是 app 裡面的真實畫面。價格是年繳 120 美元或季繳 45 美元，Pro 就含 MCP，每分鐘 60 次；共 8 個工具，其中 3 個會寫入使用者的 Mobbin 帳號（create_collection、save_content、add_comment），接上時要知道。但現在接太早：免費版那一步還沒落地、還沒量過，11-25 自己訂的失敗標準（重畫次數中位數要降一半以上）也還沒跑。所以順序是：先落地免費版 → 量 → 不夠再接。使用者若已經有帳號，這個順序可以提前，所以問了那一題。

**和「長成一整套」的關係。** 記憶檔要求判決若說「交給外部工具」要拿出來談。這裡的分法是：流程和規則做在 fankeel 裡（怎麼查、怎麼引用、不准動清單、改前改後、guard），這些全部自己擁有；六十萬張畫面的圖庫不是 fankeel 做得出來的東西，它和公開網頁一樣是資料來源，可換、可選、不依賴。fankeel 自己能長的是一份逐次累積的先例索引（文字加連結）：從公開網頁查到的可以累積；從 Mobbin 來的依條款 3.5(c) 不能另建庫，這也是不該把它當唯一來源的理由。

替代品（researcher 沒能全部確認）：Refero 有 MCP、涵蓋網頁與 iOS，價格沒查到；ScreensDesign 有 MCP、偏手機，年費約 129 美元；Pageflows 年費 99 美元、有 Android，沒提到 MCP。三篇獨立使用心得都是單次示範、都帶推廣連結，提到的毛病一致：重複或不相關的例子、登入過期、只有截圖沒有設計理由。

### 6. 順帶查到的兩件事

- 11-25 判決的 ②（查三個同類產品、`precedents:`、`lib/situation.js` 的 guard）沒有落地。brief 的背景把它寫成既有做法，選項 A 也以它存在為前提。
- 11-04 判決的 pick 是 `design.skill = interface-design, mobile-native`，但這兩個值不在 `lib/profile.js:49` 允許的六個值裡，`~/.claude/skills/` 底下也只有 `synced`（reader 沒往裡看）；profile 目前 `design.skill`、`design.phone` 都未設，`design.mockup=opus`。這份判決沒有重判它，只是記下來。

### 7. 抽查

每位 reader 開一處，共 15 處：README.md:11；`M/redesign-screen/SKILL.md:43-66`；answering-a-challenge.md:7-17；variations.md:10-13；ios.css:3-30；`M/search/SKILL.md:25-28`；`M/best-practices/SKILL.md:14-32`；`design-guide.md:125-134`；`direction.md:112-126`；`agents/fankeel-mockup.md:163-166`；taste.md:15-38；11-19 判決 :157-159；11-25 判決 :203-210；`lib/profile.js:49-51`；研究檔的價格、工具、條款三列。14 處與 reader 所寫相符。1 處差一行：gap-mockup 把「A phone frame, when asked for, is the same `data-block` names…」標在 :165，實際從 :166 開始，內容沒錯。

### 8. 沒能確認的

- 使用者有沒有 Mobbin 帳號、願不願意付（已列在 ask human）。
- Mobbin 的價格、條款、工具清單來自 researcher 讀的官方頁面，我沒有自己開網頁；MCP 是測試版還是正式版，官方頁沒寫。條款 3.4（不准自動化工具做衍生作品與訓練）是否涵蓋「看了參考之後自己畫的設計」不清楚，Mobbin 自己出這套 skill 就是做這件事，所以推定不涵蓋，但沒有條文可指。
- 沒抽查的行號是 reader 回報的，未逐一打開。
- `scripts/design-traits.js`、`skills/fankeel-design/scenes/`、`catalog/` 沒有讀。
- 流程說明：reader 清單太長，一行指令塞不下，所以我先把它分五段存成暫存檔（`F:/ymlab/fankeel/.fankeel/build/task-20261127T143827/scratch/ask1-p1.json` 到 `ask1-p5.json`），再餵給 fanout.js；另外在 context.md 記了四條事實。除此之外沒有動任何檔案，clone 裡的 script 沒有執行。

## 人類的回答

answered: 2026-11-27T17:24:05.012Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你現在有 Mobbin 的付費帳號嗎？或者願意為了「讓設計站直接看到別的 app 的真實畫面」付這筆錢嗎？（Mobbin 是一個收錄真實 app 畫面截圖的付費網站，只收 iPhone 和網頁的畫面、沒有 Android。它另外提供一個連接器，也就是讓 AI 能自己去那個網站搜尋畫面的接頭，要付費方案才能用。付費方式只有兩種：一次繳一年 120 美元，或一次繳一季 45 美元；沒有按月繳。） | 沒有帳號，現在也不打算付 | 沒有帳號，現在也不打算付 | 照 pick: |
decision: 照 pick:

