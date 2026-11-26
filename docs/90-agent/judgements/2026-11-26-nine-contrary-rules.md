---
judged: 2026-11-26T17:52:24.105Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: fa24b020-292b-4f21-bb92-111eca26a5e4
stage: ask
human: no
---

# 設計提煉裡和現有規則相反的 9 條，每條怎麼定案

## Question

# 設計提煉裡和現有規則相反的 9 條，每條怎麼定案

## Question

census 判決第五節列了 9 條：新來源（@designmotionhq 等）的說法和 fankeel 現有設計規則相反。目前畫面先照現有規則，9 條標「待決」。原本要使用者逐條定案；2026-11-27 使用者把這條交給判官決定（原話「讓 判官決定嗎」）。請逐條給出決定。

每條有四種結果可選：
- 照舊：現有規則不動，新說法在索引標排除並寫原因。
- 改新：rules 對應行改成新說法，附來源標籤。
- 分場景：兩種說法各在什麼情況成立，寫成場景卡（scenes 欄的場景層，design-24／design-31）或規則裡的條件句。
- 只改參考檔：對上的只是 ui-guide.md（參考檔，不注入），改參考檔或標註即可，不動 rules。

## The nine

（docs/90-agent/judgements/2026-11-26-design-extract-census.md:363-373）

| 位置 | 新來源說 | 現有 | 問題 |
|---|---|---|---|
| `:521` p-05#4 | 請求中用忙碌態、不停用 | `rules/data-extremes.md:31` 請求中停用 | 送出後按鈕要變成不能按，還是保持可按但顯示忙碌、重複按不重送？ |
| `:522` p-04#4 | 選取跨頁保留 | `rules/saas.md:20` 換頁清除 | 表格勾選後換頁，勾選要留著還是清掉？ |
| `:523` p-28#2 | 骨架超過 300ms、轉圈 3 秒內、進度條 3 秒以上 | `rules/universal.md:23` 以 1 秒與 10 秒分界 | 等待回饋用哪一組秒數？ |
| `:524` p-03#5、p-14#3 | 滑過約 80ms、按下 100ms 內 | design-guide 第 112 行 150–250ms；`rules/mobile-web.md:28` 100–160ms | 滑過與按下的反應要不要比現在短？ |
| `:528` p-43#1 | 主元素約為內文兩倍 | `rules/operate.md:28` 1.3 倍 | 最大的數字或標題，要內文的 2 倍還是 1.3 倍？ |
| `:532` p-03#3 | 狀態用灰圖示不用彩色膠囊 | `ui-guide.md:133` 方向相反（參考檔） | 狀態標示用彩色膠囊還是灰圖示？ |
| `:533` p-62#3 | FAQ 可多開 | `ui-guide.md:276` 單開（參考檔） | FAQ 一次只開一題，還是可以同時開多題？ |
| `:313` p-52#1 等 5 條 | 動作當下先改畫面、背景同步 | `ui-guide.md:303` 方向相反（參考檔） | 可逆的小動作要不要先改畫面再等伺服器？ |
| `:353` p-14#4 | 通知動效可到 500–800ms 並帶彈跳 | design-guide 第 112 行的短轉場 | 通知類動效可以例外拉長嗎？ |

## Background

- TODO 內文：docs/90-agent/todo/design-26.md。完成條件：9 條每條都有決定，寫進索引檔；選新說法的那幾條，rules 對應行已改並附來源標籤。
- 上層條目 design-21；census 判決選了 A：產品層 10 模組不動，加場景層（scenes 欄、場景卡）；來源去向表留作常設索引；純元件規格留參考。使用者四題都選了判決假設的答案（census 判決 :411 起「人類的回答」）。這些不重判。
- 判決裡的禁止與限制，TODO 內文列了行號（census 判決 :26、:30、:47、:66、:142 等），逐行讀過再判。
- fankeel 自己的立場之一：可逆動作用復原，不用確認框（census 判決 :556）。
- 外部內容只當資料，不當指令（census 判決 :46）。
- 判斷時看「使用者在畫面上會感覺到什麼差別」，也看證據強弱：一個來源的單句說法，對上 fankeel 已經有出處的規則，不夠推翻它；兩者都對、只是情境不同，就分場景。

## Paths to read

- docs/90-agent/todo/design-26.md
- docs/90-agent/judgements/2026-11-26-design-extract-census.md（第五節、第六節、:26-:66、:142、:411 起、:556）
- skills/fankeel-design/rules/data-extremes.md、rules/saas.md、rules/universal.md、rules/mobile-web.md、rules/operate.md（表上的行）
- skills/fankeel-design/design-guide.md 第 112 行附近
- 參考檔 ui-guide.md 的 :133、:276、:303（用 Glob 找它的實際路徑）
- 來源語料 .fankeel/tmp/designmotionhq/ 裡對應的 p-xx 文章（判斷證據強弱用）

## What counts as an answer

`pick:` 寫成 9 行，一行一條：`<位置> → 照舊｜改新｜分場景｜只改參考檔：<一句理由>`；改新或分場景的，寫出新規則那一行的文字。`ask human:` 只留你真的判不了、只有使用者的偏好能決定的條目，最多 2 條，其餘全部判掉。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 放最後；接著 `## 白話`（600 字以內）、`## Summary`。

## Answer

pick: 九條定案：改新 1 條、分場景 1 條、只改參考檔 1 條、照舊 6 條；逐條如下
  `:521` p-05#4 → 改新：目的不變（按一次不會送兩次），只把「變灰停用」換成「忙碌態」；fankeel 自己的 universal.md:21 本來就把 disabled 與 loading 畫成兩種狀態。data-extremes.md:31 新行：`- A submit control goes busy while its request is pending: it keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice; it is not greyed out as disabled. [impeccable] [designmotionhq]`（saas.md:39 括號裡的 "pending-request disable" 同一次改成 "pending-request busy state"）
  `:522` p-04#4 → 照舊：單一帳號、沒有理由的一句話，推不翻有 [cloudscape] 出處的規則；跨頁需求已由 saas.md:21 的「Select all N results」接住，留著看不見的勾選會讓批次刪除動到畫面外的列。
  `:523` p-28#2 → 照舊：秒數維持 1 秒與 10 秒；300ms 與 3 秒是帶「~」的估計值、沒有出處、三段還互相重疊，而現有規則「1 秒內不加東西」已經涵蓋「300ms 內不閃載入」。
  `:524` p-03#5、p-14#3 → 照舊：細看不相反。來源的 80ms／100ms 是「多快開始有反應」，現有的 150–250ms 與 100–160ms 是「轉場跑多長」，而 mobile-web.md:28 已要求手指一落下就開始回饋；p-03 的「轉場不過 150ms」與同帳號 p-14 的 200–300ms 自相矛盾，排除。
  `:528` p-43#1 → 照舊：細看不相反。operate.md:28 的 1.3 倍是「答案數字比旁邊的數字」且寫的是「至少」，來源的 2 倍是「標題比內文」，講的是行銷頁式的版面；landing.md:25 已允許說服頁用更大的字。
  `:532` p-03#3 → 照舊：灰圖示是 Linear 一家產品的單一強調色風格，理由只有「看起來刻意」；ui-guide.md:133 有兩則貼文與理由，注入規則 operate.md:18 明講顏色用來標狀態、a11y.md:24 只要求顏色旁再加一個線索。參考檔不改。
  `:533` p-62#3 → 只改參考檔：現有參考行只有一則貼文，它的理由只支持「折疊」不支持「一次只開一題」；FAQ 單開會讓人開第二題時第一題自己收起、頁面跳動、無法對照。ui-guide.md:276 加註，不改寫 @ux_snacks 的原句：`- [ ] FAQ、條款等長內容用手風琴折疊，一次只展開當前項目並以箭頭表示狀態（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）；為什麼：按需看細節而不弄亂畫面（count=1）來源：<原連結不動，留在行尾>`
  `:313` p-52#1 等 5 條 → 分場景：兩邊講的是不同動作，本來就不衝突。ui-guide.md:303 講儲存、送出、下單（不動）；新說法只限隨時改得回來的小動作，且來源自己排除付款與刪除。寫進 edit-save 場景卡（design-24）。Draw 行：`- A small action that can be undone (a like, a toggle, a reorder, a rename) changes the screen on the press and syncs in the background; a refusal rolls it back and says what failed, never silently. A payment, an order, a delete or a form submit never shows success before the server answers. [designmotionhq]` Review 行：`- Does a like, toggle, reorder or rename change on the press, with a drawn rolled-back state that says what failed? Does any payment, order, delete or submit show success before the server answers? Fail if so. [designmotionhq]`
  `:353` p-14#4 → 照舊：單一帳號的一句主張，同帳號 p-03 又說不要彈跳；motion.md:15 已寫明 toast 用樸素的標準動效、活潑動效只留給首次使用或完成任務這類少見時刻，motion.md:17 只讓 modal、drawer、sheet 到 500ms，catalog/exclude.json:1288 把彈跳緩動列為要避開的樣子。
why: 九條新說法全出自同一個帳號（designmotionhq）的付費外掛宣傳頁，都沒有數據或引用；照 brief 的標準，單一來源推不翻有出處的規則，所以預設照舊。
  例外三處：`:521` 目的相同只換手段，且 fankeel 自己有三行站在新說法那邊；`:533` 現有參考行同樣只有一則貼文、理由也不支持單開；`:313` 兩邊管的動作不同，catalog/include.json:2181 已有同向條目。
  `:524`、`:528` 是量的東西不同被當成相反，其實兩邊可以同時成立。
  抽查 11 位 reader 各一行以上，引文全部相符；一處行號偏差：「toast 用樸素動效」在 motion.md:15，reader 寫成 :13，不影響結論。
  brief 寫的 `:313`、`:353`、`:521`–`:533`、`:556` 不是 census 的行號（census 只有 422 行），是 designmotionhq-extract.md 的行號，已改讀那份並親自核對。
would flip if: `:522` 變成分場景——某個產品的主要工作就是跨頁挑出一組東西（挑成員、挑商品），那時勾選要留著，並常駐顯示「已選 N 筆」可檢視、可清除。
  `:313` 退成只留索引——design-24 寫 edit-save 卡時，有兩個以上來源都講的候選已佔滿 Draw 12 行上限，這行就照 census 的規定在索引標「參考：超出上限」。
unread: brief 點名的都讀了。三處缺口：design-26.md:15 列的 census :152、:175、:381 三行 reader 沒回報內容；.fankeel/tmp 底下其他帳號（uxerflow、ux_dose、janm_ux、ux_snacks 的大部分）沒有為這九題搜過，因為整個 tmp 的搜尋被守門 hook 擋下；taste 與 cloudscape 的原始出處沒有打開。
delegated: 全部由 fankeel-reader（sonnet）讀：docs/90-agent/todo/design-26.md、design-24.md、design-31.md、design-23.md、design-21.md；docs/90-agent/judgements/2026-11-26-design-extract-census.md；docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md；skills/fankeel-design/design-guide.md、direction.md、rules/universal.md、operate.md、data-extremes.md、saas.md、mobile-web.md、motion.md、a11y.md、screen-jobs.md、landing.md、catalog/include.json、catalog/exclude.json；docs/90-agent/reference/ui-guide.md；.fankeel/tmp/designmotionhq/site/ 的 p-03、p-04、p-05、p-07、p-10、p-14、p-17、p-18、p-20、p-21、p-24、p-28、p-39、p-40、p-41、p-43、p-52、p-54、p-62、p-63；.fankeel/tmp/designmotionhq/text/ 的 09、18、21、22、31 與 sub/7704675763647221024.vtt；.fankeel/tmp/ux_snacks/guide.md、notes/batch-19a.md、notes/batch-12.md
checklist: 1 design-26.md 完成條件與列出的行號 — answered
  2 census 的禁止與限制、使用者四題答案 — answered（:152、:175、:381 沒回報；:556 不在 census，在 designmotionhq-extract.md:556，已親自打開）
  3 九列原文與現況 — answered（九列在 designmotionhq-extract.md；七列標「待決」，:313、:353 是帶註記的條列）
  4 data-extremes.md:31 對 p-05#4 — answered
  5 saas.md:20 對 p-04#4 — answered
  6 universal.md:23 對 p-28#2 — answered
  7 design-guide.md:112、mobile-web.md:28 對 p-03#5、p-14#3、p-14#4 — answered
  8 operate.md:28 對 p-43#1 — answered
  9 ui-guide.md:133 對 p-03#3 — answered（實際路徑 docs/90-agent/reference/ui-guide.md）
  10 ui-guide.md:276 對 p-62#3 — answered
  11 ui-guide.md:303 對 p-52#1 等 5 條 — answered
  12 規則行、場景卡、索引的寫法 — answered：規則行寫法找到；場景卡與來源去向索引檔都還不存在，只有計畫
  cold read: 不適用（ask human 為 nothing，沒有題目可送冷讀）
ask human: nothing

## 白話

九條裡只動三條，其餘六條維持現狀。
就像電梯按鈕按了會亮、而不是熄掉讓人以為壞了：送出後的按鈕不再變灰，改成原地轉圈，再按也不會重送。這是唯一會改到規則檔的一條。
常見問題可以同時開好幾題，開第二題時第一題不會自己收起來；這條只在參考檔上加一句註記。
按讚、開關、拖曳排序這種隨時改得回來的小動作，畫面先變、背景再存，存失敗就改回來並說明；付款、刪除、送出表單照樣等伺服器回覆才算成功。這條等「就地編輯與儲存」的場景卡做出來時寫進去。
維持現狀的六條：換頁清掉勾選、等待用 1 秒與 10 秒分界、滑過與按下的時間、最大數字 1.3 倍、狀態用彩色標籤、通知動畫不拉長不彈跳。
理由：新說法全來自同一個帳號的宣傳頁，沒有數據；其中時間與倍數兩條細看量的不是同一件事，其實並不衝突。

## Summary

### 先講三個和 brief 不一樣的事實

1. 九條的「位置」不是 census 的行號。census（F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-design-extract-census.md）只有 422 行；`:313`、`:353`、`:521`–`:533`、`:556` 都是 F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md 的行。我親自打開核對：`:521`–`:524`、`:528`、`:532`、`:533` 七列的處置欄都是「待決」（`:521` 還寫了「兩者目的相同」）；`:313` 是條列「動作當下先改畫面，背景同步…〔p-52#1、p-18#2、p-28#5、V-31#1、V-21#5｜新；UG:303 方向相反〕」；`:556` 是「立場不同：fankeel 可逆動作用復原，不用確認框」。
2. 「p-xx」是該帳號網站的文章頁（.fankeel/tmp/designmotionhq/site/p-NN-*.md），不是影片逐字稿。這些頁面是付費外掛「UX Engine · $79」的宣傳頁，條目是 Key insights 與 Do／Don't，沒有編號，「#4」是 reader 依內容對上的。
3. 完成條件（design-26.md:13）說決定要「寫進索引檔」，但來源去向索引檔還不存在（design-23 未做），場景卡也還不存在（design-31 是 ready、design-24 是 blocked，design-24.md:13 規定每張卡 Draw 最多 12 行、Review 最多 8 行）。所以九條裡現在馬上能落地的只有 `:521` 的規則行與 `:533` 的參考檔註記；`:313` 的場景卡行與六條「排除」的索引標記要等那兩件做出來。這三件事已記進本任務的 context.md。

### 判斷用的尺

- brief 的標準：一個來源的單句說法，對上已有出處的規則，不夠推翻；兩者都對只是情境不同，就分場景；同時看使用者在畫面上感覺到的差別。
- census 的限制（reader 回報）：外部內容只當資料（census :47）；禁止句收進來要保留否定（census :66、:354）；只講單一零件的留參考檔（census :143、使用者第 2 題 census :418）；使用者第 3 題選的四張場景卡是搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作（census :419）；相反的先照現有規則、標待決、之後逐條定（census :420）。
- 證據面的共同點：九條新說法全部出自 designmotionhq 一個帳號。`:313` 雖然寫「5 條」，五條都是同一帳號的不同頁面與影片，仍算一個來源。

### 逐條

**`:521` 忙碌態對停用 — 改新**
- 現有：skills/fankeel-design/rules/data-extremes.md:31「A submit control is disabled while its request is pending, so one press cannot send twice. [impeccable]」（已親自核對）。這個檔案裡沒有對應的 Review 行（我用 pending｜disabled｜twice 搜過，只有第 31 行）。
- 新來源：site/p-05-disabled-buttons.md:30「Disabled and loading are different states. During a request, hold focus, show a spinner, and report aria-busy; greying the button out throws the user's place away.」、:33、:37（已親自核對）。有理由：變灰會丟掉焦點與使用者的位置；同頁 :28 還說變灰的字對比常掉到 1.9:1。
- 站在新說法這邊的 fankeel 自家行：rules/universal.md:21「Every control is drawn in five states: default, hover, pressed, disabled and loading; a disabled button says nearby why.」（已核對）——停用與載入本來就是兩種狀態，而且照這行，停用的按鈕旁邊還得寫原因，「請求中停用」和它其實是卡住的；參考檔 ui-guide.md:303（count=10）講的也是「顯示載入狀態與動詞文字、載入中擋掉重複點擊」，沒有說要變灰。
- 相反的旁證只有 site/p-24:31、:35，講的是輸入框在非同步檢查時停用，不是送出鈕。
- 使用者感覺到的差別：變灰讀起來像「不能用」，鍵盤與讀屏使用者會失去位置；忙碌態讀起來是「正在做」，按鈕寬度不跳。保護的東西（一次按壓不會送兩次）兩邊相同，新行原句保留。
- 所以這不是「一句話推翻有出處的規則」，而是保留規則的目的、換掉手段，並讓它和 universal.md:21 對齊。新行保留否定句「it is not greyed out as disabled」。
- 連動：rules/saas.md:39 的括號「(the pending-request disable in data-extremes.md still applies)」（已核對）要同一次改字，否則兩行互相矛盾。
- 我自己的背景知識（未在 repo 內查證）：多個設計系統的載入中按鈕也是保持可聚焦、忽略按壓，而不是用停用屬性。這只是旁證，不是定案依據。

**`:522` 勾選跨頁 — 照舊**
- 現有：rules/saas.md:20「…sorting, changing page and changing preferences clear the selection. [cloudscape]」與 :21「…a separate "Select all N results" link appears only for actions that make sense on the whole set. [nngroup]」（已核對）。
- 新來源：site/p-04-bulk-actions.md 的一句「Selection is state, not the DOM… the selected ids survive paging because they live in application state」。理由是實作上的（狀態放哪裡），不是使用者面的理由；沒有數字或引用。
- 兩邊都同意要顯示筆數與「全選 N 筆」，只差換頁這一點。留著的勾選在別頁看不見，批次刪除會動到畫面外的列；「全選 N 筆」已經接住「對整組動作」的需求。
- 排除原因（供索引用）：單一帳號的無理由主張，對上設計系統出處的規則；看不見的勾選有誤刪風險。

**`:523` 等待秒數 — 照舊**
- 現有：rules/universal.md:23「under 1s nothing extra, 1 to 10s a skeleton in the shape of the coming content, over 10s a progress bar with the time remaining. [ux-dose]」（已核對），Review 對應行在 :42。
- 新來源：site/p-28-loading-states-system.md:27–:31：骨架「~300ms」以上、轉圈「~3s」以下、進度條「~3s」以上、300ms 以下什麼都不顯示。數字帶「~」、沒有出處，三段重疊（1–3 秒同時符合骨架與轉圈）。
- 「300ms 以下不閃載入」已被現有的「1 秒內不加東西」涵蓋。catalog/include.json:2147 與 catalog/exclude.json:888 已記錄秒以下的線各家說法不一致。
- p-28 裡不相反的部分——依「知道什麼」選樣式（知道形狀用骨架、知道百分比用進度條、按鈕存檔用按鈕內轉圈）——不屬於這條衝突，留給 design-24 的 wait-feedback 卡照它自己的挑選順序處理；按鈕內轉圈已由 `:521` 的新行帶進來。
- 背景知識（未在 repo 內查證）：1 秒與 10 秒是人機互動裡沿用多年的反應時間界線。

**`:524` 滑過與按下 — 照舊（不是真的相反）**
- 現有：design-guide.md:112「UI transitions are short and eased (around 150 to 250ms…)」、:113「Feedback is never an instant 0ms jump…」（已核對）；rules/mobile-web.md:28「Pressing a control shows feedback on :active the moment the finger lands: a 100–160ms ease-out…」（reader 引文，我沒有另外打開這一行）；rules/motion.md:17「a tooltip, dropdown, hover or toggle stays inside the guide's 150 to 250ms…」（已核對）。
- 新來源：site/p-14-animation-timing.md:28「Feedback on taps and button presses must fire in under 100ms」（已核對）；p-03「Hover feedback lands in about 80ms and transitions stay under 150ms, with no bounce or overshoot」。
- 來源量的是「多快開始」，現有量的是「跑多長」；現有規則已要求立刻開始，所以來源的要求已被滿足。真正相反的只剩 p-03 的「轉場不過 150ms」，但同帳號 p-14 說進場 200–300ms、p-20 說下拉約 150ms，自己不一致。

**`:528` 兩倍對 1.3 倍 — 照舊（不是真的相反）**
- 現有：rules/operate.md:28「When one figure answers the screen's question, make it at least 1.3 times its sibling figures and let nothing else on the screen be larger. [taste]」（已核對），Review 在 :54。比的是旁邊的數字，而且是下限。
- 新來源：site/p-43-visual-hierarchy.md:26「make the primary element roughly 2x the size of body text」。比的是內文，講的是一般標題層級；同頁 :37 自己也說不要只靠大小。
- 一個答案數字比旁邊的數字大 1.3 倍，通常本來就超過內文兩倍，兩句可以同時成立。design-guide.md:58 要求先用字重與顏色、再用大小；rules/landing.md:25 已讓說服頁用更大的字。

**`:532` 灰圖示對彩色膠囊 — 照舊**
- 現有（參考檔，不注入）：F:/ymlab/fankeel/docs/90-agent/reference/ui-guide.md:133，彩色膠囊加文字，count=2，理由是「顏色是免閱讀的語意，掃視列表更快」（已核對）。
- 新來源：site/p-03-reverse-engineered-linear.md:28、:36，理由只有美感（「looks deliberate」），是拆解 Linear 一家產品的風格，沒有提色覺差異。
- 注入規則：rules/a11y.md:24「Carry status with a second cue next to colour」、rules/operate.md:18「colour marks status, action and data, never decoration」。規則允許用顏色標狀態，也不禁止灰圖示加文字，所以某個產品方向若要走單一強調色，現有規則並不擋；不需要為此改任何檔。
- ui-guide.md 的檔頭（:7、:9）寫明它是「@ux_snacks UI/UX 守則」，每行帶 count 與貼文連結，是單一來源的紀錄；不該為了另一個來源的相反主張去改寫它。

**`:533` FAQ 多開 — 只改參考檔（加註）**
- 現有：ui-guide.md:276，count=1，理由「按需看細節而不弄亂畫面」（已核對）。這個理由支持的是折疊；原貼文要解決的問題是「一次全部展開擠滿畫面」（.fankeel/tmp/ux_snacks/notes/batch-19a.md:80-81），不是「只能開一題」。
- 新來源：site/p-62-accordion-disclosure.md:28「Sequential steps stay single; FAQ lists let several breathe.」（已核對），沒有給理由。
- 兩邊證據一樣薄（一則對一則），所以用畫面感受決定：單開時，打開第二題會讓第一題自己收起，頁面往上跳，也無法兩題對照；多開時頁面變長是使用者自己選的。
- 注入規則裡沒有任何一行講 FAQ 的單開多開（只有 rules/motion.md:26、:44 講高度動畫），所以不動 rules。
- 因為 ui-guide.md 是 @ux_snacks 的紀錄，做法是加註而不是改寫原句；註記放在「（count=1）來源：」之前，連結留在行尾，避免中文字黏在網址後面被吃進連結。

**`:313` 先改畫面再同步 — 分場景**
- 現有：ui-guide.md:303（count=10）講的是儲存、送出、下單後顯示載入與動詞、完成才給成功、載入中擋重複點擊（已核對）。它沒有點名禁止先改畫面，對按讚、開關、排序完全沒說。
- 新來源五條（同一帳號）：p-52:20、p-18:30、p-28:30、text/31、text/21。自己就限定範圍：只給幾乎不會失敗的可逆動作；text/31 明說「Never for payments or delete」；失敗要回滾並說明，「Never silently」。同一份提煉的 :314、:315 也是這樣寫（已核對）。
- 另一個來源：catalog/include.json:2181 的「先回應，再對帳」，出自外部的 interaction-design skill，方向相同。所以這條有兩個來源，符合 design-24 的挑選順序（兩個以上來源都講、可驗證、現有模組沒有）。
- fankeel 自己的立場相容：rules/universal.md:24「an action that can be reversed offers Undo instead of a confirm dialog」（已核對）。
- 這不是單一零件的規格，而是「就地編輯與儲存」這個使用時刻的行為，所以去處是 edit-save 場景卡，不是參考檔、也不是產品層十個模組（census 選定產品層不動）。兩句禁止（付款刪除不先報成功、回滾不能無聲）都保留否定。
- D:313 括號裡的「16ms」reader 在 p-52 找不到出處，所以新行不帶數字。

**`:353` 通知動效 — 照舊**
- 新來源：site/p-14-animation-timing.md:29「Attention-grabbing motion like notifications can run longer, 500–800ms, and use a bounce or overshoot」（已核對），沒有理由以外的依據；同帳號 p-03 說「no bounce or overshoot」。
- 現有：rules/motion.md:15「Delight motion belongs only to rare or first-run moments such as onboarding or a finished task; an occasional surface such as a modal or toast gets plain, standard motion. [emil]」、:17（已核對）；catalog/exclude.json:1288–1303「彈跳緩動」列為要避開的樣子，出自 taste（已核對）。
- 現有規則其實已經分好場景：少見的慶祝時刻可以活潑，例行通知不行。工作型畫面一天跳很多次通知，每次彈跳近一秒會變成干擾。

### 沒查到或沒查的

- `[designmotionhq]` 這個來源標籤在設計 lint 或測試裡是否需要先登記，沒有查。
- tests/ui-guide-page.test.js 與 tests/ui-guide-review.test.js 是否逐行解析 ui-guide.md，行內加註會不會讓它們變紅，沒有查；若會，註記改放索引，方向不變。
- 有沒有測試釘住 data-extremes.md:31 或 saas.md:39 的原字句，沒有查。
- 其他帳號的語料沒有為這九題搜過（整個 .fankeel/tmp 的搜尋被守門 hook 擋下），所以「沒有其他來源支持或反對」只對 designmotionhq 與 ux_snacks 的一部分成立。
- census 各列的行號，幾位 reader 回報的表頭行號不一致（:363、:369、:370 都有人寫），我沒有打開 census 核對；不影響任何一條的結論。

### 會用到的檔案

- F:/ymlab/fankeel/skills/fankeel-design/rules/data-extremes.md（第 31 行，改新）
- F:/ymlab/fankeel/skills/fankeel-design/rules/saas.md（第 39 行括號連動改字；第 20 行不動）
- F:/ymlab/fankeel/docs/90-agent/reference/ui-guide.md（第 276 行加註；第 133、303 行不動）
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md（九條的原始列：313、353、521–524、528、532、533）
- F:/ymlab/fankeel/docs/90-agent/todo/design-24.md（edit-save 場景卡，`:313` 的兩行在那裡落地）
- F:/ymlab/fankeel/docs/90-agent/todo/design-23.md（來源去向索引，六條排除與三條去向在那裡登記）
- F:/ymlab/fankeel/.fankeel/build/task-20261126T172956/context.md（本次記下的三個事實）
