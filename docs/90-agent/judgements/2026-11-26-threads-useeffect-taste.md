---
judged: 2026-11-26T16:13:32.748Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 54f15467-49c4-4c50-8594-a28e3b6cb34b
stage: ask
human: yes
sources: threads.com/@pan93412/post/DgMGFxuk1Zw@2026-11-26
---

# Threads @pan93412：AI 濫用 useEffect、寫不需要寫的程式 — fankeel 用不用得到？

## Question

sources: https://www.threads.com/@pan93412/post/DgMGFxuk1Zw@2026-11-26

# Threads @pan93412：AI 濫用 useEffect、寫不需要寫的程式 — fankeel 用不用得到？

## Question

使用者貼了一則 Threads 貼文，問「分析，看看用不用得到這個」。fankeel 要不要因為這則貼文改什麼？若要，改在哪一處、改成什麼樣子？

## Options

- A. 不用改 — fankeel 現有規則（implementer 的 least code、design 階段先畫 mockup、reviewer 的 "what could be cut"）已經涵蓋，貼文只是印證。
- B. 在 design 階段加一條：動手前先問「換個產品設計能不能讓這段程式根本不必寫」，寫進 design 的 approach／trade-off 段落。
- C. 在 build 的 implementer 或 per-task reviewer 加前端反模式檢查（fetch 放 useEffect 沒有 abort、CSS 做得到卻用 JS、可由 render 推導的 state 用 effect 同步）。
- D. B 與 C 都做，或你從別的領域借來的其他做法（見下）。

## Background

貼文（作者 pan93412，約 2026-11-26，3.4K 次瀏覽，無附連結或工具）重點，引號內為原文：

- 「AI 到現在都還沒學會怎麼善用前端生態系，以及不要濫用 useEffect……」
- AI 產出在 useEffect 裡 fetch 卻不處理取消、CSS 能做的事改用 JS；「花一堆 token 解決一個只要換個產品設計思路就能避開的問題，頭就很大。」
- 作者自己調過的 harness 仍會為不必要的產品設計濫用 useEffect；壞設計越疊越多，叫 AI 修只會更糟，「這時候就得要有人類介入提出產品面的替代方案，才有機會終結這場噩夢。」
- 「寫出能運作的程式，跟知道什麼程式根本不需要寫，以及怎麼寫會更好是兩回事。」「我覺得 AI 暫時還取代不了程式設計的品味 XD」

fankeel 是 Claude Code plugin，把任務走 survey → design → plan → build → verify → audit → land，有 mockup、implementer、reviewer、render-reviewer 等 agent。使用者的記憶裡有：「Design starts from users — who、user stories + acceptance、scale before any approach」、「How the user wants apps designed — design follows the product, research comparable apps」。使用者長期方向是 fankeel 長成一整套 suite。

`seen.js find` 結果：not seen；近似來源有 threads.com/@kaicheng.chang/post/Df4zpAOI6mh（2026-11-26）、threads.com/@pbw2049/post/DfvGttzAQ1T（2026-11-25），皆「文章與網頁」類。
`why.js useEffect "least code" "product design"`：沒有命中。
`grep useEffect|least code` 於 skills/ agents/：只有 agents/fankeel-implementer.md 第 3 行（description 的 "least code that does the job correctly"）。

## Paths to read

- agents/fankeel-implementer.md — least code 規則的全文
- agents/fankeel-reviewer.md — per-task review 與 "what could be cut"
- skills/fankeel-design/SKILL.md — approach、trade-off、success criterion 怎麼寫
- skills/fankeel-build/SKILL.md — per-task review 與前端任務的處理
- docs/90-agent/reference/ui-guide.md 與 docs/03-decisions/2026-11-04-design-rule-modules.md — 現有設計規則模組，看有沒有前端 code 規則的落點
- agents/fankeel-render-reviewer.md — 前端任務驗證現況

## What counts as an answer

一個 pick（A／B／C／D 或你提的候選），說明 fankeel 現在哪一行已涵蓋、哪裡缺；若要改，給出要加的那一句（或幾句）規則原文和它落在哪個檔案的哪一段，以及這條規則怎麼會失敗（什麼情況下它會被跳過或誤判）。不要求這次就動手改。

## Open-ended

這題是開放題：先把名詞換成動詞（例如「useEffect 濫用」→「用同步機制補一個本可由資料流推導的值」、「產品品味」→「在寫之前刪掉需求」），再從別的領域加一兩個候選，寫明借的是哪個實務（例如建築的 value engineering、製造業的 poka-yoke、編輯的刪稿），借的是做法而非角色扮演。最後仍收斂到單一 `pick:`。

## Answer shape

judge 的七欄位，`ask human:` 最後（沒有就 `nothing`），接 `## 白話`（≤600 字，繁體中文），再 `## Summary`。

## Answer

pick: B 的縮小版 — 只動 design 一句：把 skills/fankeel-design/SKILL.md:245-246「看出來才說」那句搬到第 2 步 :64 之後，改成每次交一行 `costliest:`（最費工的一塊、拿掉它使用者少什麼），由使用者在關卡回答；C 不寫成文字規則，build 不動。
why: 三條「少寫」規則都把需求當固定（design SKILL.md:72、lib/stages.js:266、implementer.md:58）；唯一質疑需求的 design SKILL.md:245-246 要模型自己看出來才說、沒有產出，同段規則在 enforcement.md:39-40 記為 prose only，而貼文說的正是模型看不出來。
design SKILL.md:64 已要求 trade-offs 卻沒說要寫什麼，:24 也寫「trade-offs on the one chosen are the design」；改寫原句並刪掉舊句，規則仍只有一份。
C 的通用版已在且每個任務都跑：implementer.md:63「The platform does it natively」、reviewer.md:121 `native:`、build SKILL.md:426-427「A cut is a finding」。
React 專屬寫法歸 lint：verify SKILL.md:74-82 一定跑專案宣告的 lint，reviewer.md:78-81 不回報 linter 抓得到的；研究找到現成 lint 規則，找不到「文字規則有效」的證據；fankeel 自己沒有 React（package.json 無 dependencies）。
抽查的片段都與讀者所述相符；只有 sweep 讀者三個行號各差一行（implementer.md:57/:68 實為 :58/:67，design SKILL.md:71 實為 :72），內容相符。
would flip if: fankeel 帶的專案裡有 React 且宣告了 lint 或 task 層（這次沒查）→ 另加一件事：把三條 lint 規則加進那個專案，仍不進 fankeel 核心。
判決 2026-10-19「實質已有就不抄第二份」若解讀為連改寫原句都不許 → 回到不改（該判決的行號只由讀者轉述，我沒開）。
unread: brief 點名的六組路徑都由讀者開過；其中 docs/90-agent/reference/ui-guide.md 讀者只讀標題並 grep，第 11–440 行沒有通讀。Threads 貼文本身沒有重開，引文取自 brief。
delegated: agents/fankeel-implementer.md、agents/fankeel-reviewer.md（sonnet）；skills/fankeel-design/SKILL.md、direction.md、lib/stages.js，design-guide.md 與 rules/ 只 grep（opus）；skills/fankeel-build/SKILL.md（sonnet）；docs/03-decisions/2026-11-04-design-rule-modules.md、docs/90-agent/reference/ui-guide.md、plain-language.md、agents/fankeel-render-reviewer.md、agents/fankeel-mockup.md（sonnet）；package.json 與 lib/ scripts/ hooks/ skills/ agents/ 的 grep（sonnet）；docs/90-agent/judgements/、docs/90-agent/todo/、why.js、seen.js（sonnet）；skills/fankeel-survey、-plan、-verify、-audit 的 SKILL.md 與 agents/fankeel-planner.md（sonnet）；網路研究，寫在 .fankeel/build/research/2026-11-27-react-useeffect-agent-checks.md（researcher，sonnet）；ask human 的冷讀（sonnet）。
checklist: 1 implementer 的 least code 全文 — answered；2 reviewer 的 what could be cut — answered；3 design 的 approach、trade-off、關卡 — answered；4 build 的 per-task review、前端任務、修正上限 — answered；5 ui-guide 與規則模組的落點 — answered（決策頁沒寫怎麼新增模組；ui-guide 只 grep）；6 render-reviewer 與 mockup — answered；7 全庫掃描 — answered（`design.skills` 怎麼傳到 implementer 沒確認）；8 先例 — 部分 answered（沒拿到「最近十件」的完整計數，只找到六件：兩件不改、四件有改）；9 其他階段 — answered；10 網路上的機械檢查 — answered（找不到實測證據；Cursor 規則集沒開）；cold read: 重寫一次；context.md 沒寫：design 讀者回報 context.js add 失敗（這個 session 沒有 task）。
ask human:
  - q: 你在 fankeel 的設計關卡（動工前請你點頭的那一步）按過「好」之後，有沒有事後覺得「這一塊其實可以不做，早知道它這麼費工就拿掉了」？
    option: 有過，而且設計當下如果有人告訴我哪一塊最費工，我會拿掉它 (assumed)
      pro: 之後每次設計關卡會多一行，寫出最費工的那一塊和拿掉它你會少看到什麼，你可以當場說不要。
      con: 每次關卡要多讀一行，小修改時這一行多半只寫「沒有可拿掉的」。
    option: 沒有，現在的關卡我看得出哪些可以不做 → 不因為這則說 AI 愛寫不必寫的程式的 Threads 貼文改 fankeel 任何地方
      pro: 關卡維持現在的長度，不多任何一行。
      con: 哪一塊最費工仍然要靠你自己從檔案清單看出來。
    option: 有過，但那一塊是做到一半才變得費工，設計當下誰也看不出來 → 設計那一步不改；改成寫程式途中同一個問題修到第三次時，記下「少做哪一點就不必再修」，等全部寫完請你點頭的那一步列給你選，不會自動採用
      pro: 修不好的地方不會一直修下去，全部寫完時你會看到一個可以改成少做的選項，由你決定要不要。
      con: 要等到已經白花兩輪修正之後你才看得到，設計關卡仍然沒有提示。
    reason: 這是你自己在關卡上的感受；fankeel 過去存下來的判斷紀錄和待辦清單裡，查不到任何一筆「事後覺得不該做」的記載，所以只能問你。

## 白話

建議只改設計那一步的一句話，其他都不動。
就像裝潢前師傅先說「這面牆最費工，不做的話你少一個櫃子」，屋主才有辦法說不要。fankeel 現在只會說「你沒要的就不做」，不會告訴你哪一塊最費工。
改完之後，每次設計關卡會多一行：最費工的是哪一塊，拿掉它你會少看到什麼。要不要拿掉由你決定。
貼文抱怨的那幾種網頁寫法不寫進 fankeel。那類錯誤由專案自己的程式檢查工具來抓比較準，fankeel 驗收時本來就會跑那個工具。
這一行也可能沒用：模型可能每次都寫「沒有可拿掉的」，或者費工的地方是做到一半才冒出來。
以後 fankeel 若要長成一整套，可以再做「依專案用的技術載入禁用寫法表」，現在還沒有專案用得到。

## Summary

### 名詞換成動詞

- 「useEffect 濫用」：用一段同步程式去補一個本來可以從現有資料直接算出來的值。
- 「fetch 不處理取消」：發出一件會晚點才回來的事，卻沒寫怎麼收回它。
- 「CSS 能做的用 JS」：平台已經會做的事，自己再寫一遍。
- 「產品品味」：在寫之前把需求改小或刪掉。
- 「叫 AI 修只會更糟，要人介入」：同一個地方修到第三次時，停下來改題目而不是改答案。

換成動詞後，貼文其實是兩件事。前三項是「寫法」問題，最後兩項是「該不該寫」問題。兩件事在 fankeel 裡的落點不同。

### 現在哪一行已涵蓋

「平台會做就不要自己寫」已經有三處，而且是不分技術的說法：

- `agents/fankeel-implementer.md:58-65` 的六階梯，第 4 階「The platform does it natively.」（:63），第 1 階「It need not exist — the task does not ask for it.」（:58）。
- `skills/fankeel-design/SKILL.md:70-77` 同一把梯子，第 1 階「It need not exist — the ask does not require it.」（:72），:66-68「Cut ruthlessly」。
- `agents/fankeel-reviewer.md:109-138` 的 Cuts：`native:`「a dependency, or code, doing what the platform already does」（:121）、`delete:`、`stdlib:`、`yagni:`、`shrink:`。
- `skills/fankeel-build/SKILL.md:426-427`：每個任務的審查都有 Part 4 cuts，而且「A cut is a finding」。

「修不好就停下來」也有一處：

- `skills/fankeel-build/SKILL.md:531-538`：修正最多五輪；第三輪之前要寫下前兩輪共同的前提並先檢驗它。第五輪後還沒解的記為 ruling 並附成本（:548-550）。

「人在寫程式前介入」對有畫面的任務已經有好幾次：

- `skills/fankeel-design/SKILL.md:50-56`：`## Situation` 要使用者確認後才能畫 mockup，由 hooks/guard.js 擋。
- :89-101：`## Use` 與流程表。
- :110-112：「The design states its scale, and the user picks it at the gate」，三種規模由使用者選。
- 讀者回報 direction.md 的 gate A/B 會給四張方向草圖（其中一張保留現狀）。

「專案的 lint 會被跑」：

- `skills/fankeel-verify/SKILL.md:74-82`：verify 一定跑專案宣告的 build、test、lint；:84 起，若 `.fankeel/suite.json` 宣告了 task 層，就改跑那一層。
- `agents/fankeel-reviewer.md:78-81`：linter 抓得到的東西，reviewer 一律不回報。

### 哪裡缺

缺的只有一處，而且很具體。

所有「少寫」規則都把需求當成固定的：design :72 寫「the ask does not require it」，`lib/stages.js:266` 寫「Cut whatever the stated ask does not require」，implementer :58 寫「the task does not ask for it」。它們能刪掉「需求沒要的」，刪不掉「需求要了、但其實換個要法就不必寫的」。

唯一質疑需求本身的是 `skills/fankeel-design/SKILL.md:245-246`：「If a simpler approach exists, or the ask itself looks wrong, say so before building it.」這句有三個弱點：

1. 它是條件句，模型要先自己看出來才會說。貼文的論點正是模型看不出來。
2. 它沒有產出。`lib/stages.js:271` 規定的輸出是「一句話的做法、檔案表、一件未驗證的事、然後問題」，沒有任何一格是價錢。使用者在關卡上只看到檔案表，看不出哪一塊費工，也就沒辦法提出「那塊不要」。
3. 沒有東西檢查它。同段的 design.1、design.2 在 `docs/90-agent/reference/enforcement.md:39-40` 記為「none — prose only」。它還放在「### 4. The success criterion」的最後一行，位置像附註。

另一面，`skills/fankeel-design/SKILL.md:64` 已經寫「With trade-offs. Lead with it and say why.」，卻沒說 trade-off 要寫什麼。所以缺的不是一條新規則，是現有那句 trade-off 沒有規定內容。

對沒有畫面的任務，這個缺口最大：有畫面的任務還有規模三選一和方向草圖，沒有畫面的任務在關卡上完全沒有價錢資訊。

### 候選，含從別的領域借來的

- 不改。先例支持：判決 2026-10-26-karpathy-skills 用同一把梯子判「already covered」，判決 2026-11-26-threads-adr-restart 也判不動。但那兩件的對應規則要嘛有程式強制、要嘛談的是「需求沒要的」，這次的缺口是「需求本身」，只有一句條件句在撐。
- design 加一句問句（brief 的 B）。方向對，但若只是再加一句「先問能不能不寫」，仍然是模型問自己，貼文說的失敗原樣重演。
- 前端反模式檢查寫進 implementer 或 reviewer（brief 的 C）。不採用，理由見下一節。
- 借自建築的價值工程（value engineering）。借的做法是：動工前把「哪個功能花最多錢」攤給業主，由業主決定哪個不要。對應到 fankeel 就是設計時交出一行「最費工的一塊，和拿掉它使用者少什麼」。這是 pick 的形狀。
- 借自編輯的刪稿提問。借的做法是：編輯不替作者改稿，只在稿上標「這段可刪？」由作者決定。併入 pick：那一行是問使用者，不是模型自己決定。品味留給人，模型只負責把價錢攤開。
- 借自製造業的防呆（poka-yoke）。借的做法是：讓錯的零件裝不上去，而不是提醒工人小心。對應到 React 寫法就是 lint 規則，或判決 2026-11-25-slop-four-slogans（:111）已定在 task 層的「禁用寫法表」，不是 reviewer 的文字清單。這是「C 該長什麼樣」的答案，但落點在專案，不在 fankeel 核心。
- 借自豐田的拉繩停線（andon）。借的做法是：同一個缺陷再出現就停線回上游。build :537-538 已經有，只有在 ask human 第三個選項成立時才需要動。

收斂：價值工程加刪稿提問，落在 design 的一句話。

### 要加的原文與位置

檔案：`skills/fankeel-design/SKILL.md`，「### 2. One approach」，緊接 :64「With trade-offs. Lead with it and say why.」之後插入：

```text
One trade-off is always written in the user's terms: the part of this approach
that costs the most to build and to keep right, and the change to what the user
sees or is promised that would make it unnecessary —
`costliest: <part> — without it the user <sees or does what instead>`.
Put it beside the one unverified thing; the user answers it at the gate, you do
not answer it for them. `costliest: none — <why>` is a complete answer. A
simpler approach, or an ask that looks wrong, is said on this line too.
```

同時刪掉 :245-246 那句，規則只留一份。

可選的第二處：`skills/fankeel-design/SKILL.md:14-16` 的 Done when 清單加上「the costliest part」。不加的話，沒有任何一行說它必須出現在畫面上。

不建議動 `lib/stages.js:271` 的輸出清單：那一塊的註解（:262-263）寫著加了 35 字元後已量到 2601/2640 再加，離上限只剩幾個字元。

若 ask human 的第三個選項成立，改的是另一處：`skills/fankeel-build/SKILL.md:537-538` 之後加一句：

```text
Where that premise is something the design promised the user rather than
something in the code, the ruling also names the smaller promise that would
make the finding moot, so the gate can offer it.
```

### 這條規則怎麼會失敗

1. 沒人檢查。它只是文字，和 design.1、design.2 一樣是 prose only（enforcement.md:39-40）。session 沒重讀 skill、輸出清單又沒列它時，這一行會直接消失。
2. 敷衍。模型每次都寫 `costliest: none`，或挑一個「拿掉就等於不做」的部分。使用者看過幾次就不讀了。
3. 設計時看不出來。貼文說的是「壞設計越疊越多」，費工常常是 build 途中才長出來。這時 design 那一行必然漏掉，只剩 build :537-538 的第三輪前提檢查；而讀者回報 build :638 寫「A running plan does not wait on a person」，使用者要到關卡才看得到。
4. 被設計審查誤判。`skills/fankeel-design/SKILL.md:24` 寫明「只給一個做法、不列被否決的替代方案」不算缺陷。審查者可能把這一行當成第二個做法而要求刪掉。原文用 trade-off、不用 alternative，就是為了貼著 :24 自己的話「trade-offs on the one chosen are the design」。
5. 離開模式。關卡不問人時，這一行沒有人回答，等於沒寫。
6. 字數。`lib/stages.js:271` 要求輸出在 200 字內，這一行會擠掉別的內容。

### 為什麼不把 C 寫成文字規則

- fankeel 核心規則不分技術。全庫掃描在 skills/ 與 agents/ 找不到任何 React 或 useEffect 規則；`docs/03-decisions/2026-11-04-design-rule-modules.md:29` 還明寫「不偵測框架」。fankeel 自己的 package.json 沒有 dependencies，加了 React 規則也沒有地方驗它。
- 通用版已經在跑（implementer :63、reviewer :121、build :426-427）。
- reviewer 被告知不要回報 linter 抓得到的東西（reviewer.md:78-81）。把 useEffect 清單寫進 reviewer，會和這一行對撞。讀者另外指出 security lens 排除理論上的 race 與 leak（reviewer.md:200、:215，我沒開這兩行），「fetch 沒取消」可能被那邊丟掉。
- 機械檢查已經存在。研究檔第 3、4、5 列：
  - eslint-plugin-react-hooks 的 `set-state-in-effect`，在 recommended 內，只抓同步的 setState。
  - eslint-plugin-react-you-might-not-need-an-effect 的九條規則，含 `no-derived-state`，全是 warn，自稱不完整。
  - @eslint-react 的 `web-api-no-leaked-fetch`，檢查 cleanup 裡有沒有 abort，標為 experimental。
  - 都要專案自己在設定裡打開。
- 「JS 做 CSS 能做的事」沒有通用的機械檢查，只能靠審查者判斷，也就是現有的 `native:`。
- 找不到任何「文字規則能減少 agent 誤用 useEffect」的實測。Vercel 的 react-best-practices 是純文字，沒有 lint 步驟，也沒有評測。
- 兩邊都抓不到的，研究檔 Gaps 段列了：非同步之後才 setState 的衍生值、本該交給查詢函式庫管的資料、拆進自訂 hook 的 effect 邏輯。這些正是「該不該寫」的問題，回到 design 那一行。

所以對 React 專案，可用的動作是在那個專案的 lint 設定加上面三組規則；fankeel 的 verify 和 task 層會照跑。

### 關於「長成一整套」

這次把 React 寫法交給專案的 linter，也就是外部工具，所以照慣例提一下方向。對應的形狀是：判決 115 已定的「禁用寫法表」，加上依專案技術載入的規則包，像 `scripts/design-traits.js` 依專案特徵載入設計模組那樣。現在不做，因為 fankeel 自己沒有 React，而判決 115 當時記的是沒有任何專案宣告 task 層、零次真實觸發。

### 讀者找到什麼、抽查結果

- impl-review（sonnet）：implementer 的梯子與 reviewer 的 Cuts。我開了 implementer.md:52-85 與 reviewer.md:76-139，行號與原文都相符。statuses 在 scripts/ledger.js:170，沒有「這個任務不該照計畫做」的狀態；這一點我沒開。
- design（opus）：步驟順序、:24、:64、:72、:245、:110、stages.js:266/:271。我開了 SKILL.md:12-41、:43-82、:84-117、:224-249 與 lib/stages.js:260-273，全部相符。direction.md 與 design-guide.md 的引文我沒開。
- build（sonnet）：Part 4 cuts、五輪上限、第三輪前提。我開了 :386-433 與 :529-556，相符。:638、:457、:472-473 我沒開。
- ui-rules（sonnet）：決策頁 :8、:14、:29、:30 我開了，相符。render-reviewer 只看截圖不讀程式（:190、:209）與 mockup 的方向草圖（:18-21、:241-243）我沒開。
- sweep（sonnet）：三個行號各差一行，內容相符，如 why 所述。「`design.skills` 怎麼傳給 implementer」它沒確認。
- precedent（sonnet）：我開了 2026-11-25-slop-four-slogans.md:109-116，相符。其餘判決的 pick 行、以及「實質已有就不抄第二份」的出處（2026-10-19 :102/:104），都只是讀者轉述。待辦裡沒有開著的同類項目；design-19 已是 done。
- stages（sonnet）：我開了 verify SKILL.md:72-85，相符。survey、plan、planner 沒有「要不要做」的檢查，是它 grep 的結論，我沒另查。
- web（researcher，sonnet）：我開了研究檔第 1-45 行，表格與它的結論一致。它開了十個來源，兩個沒開。
- enforcement.md:39-40 是我自己 grep 的。

### 沒查到或沒查的

- 使用者其他專案是不是 React、有沒有宣告 lint 或 task 層：沒查。
- fankeel 紀錄裡沒有任何一筆「設計時多做了、事後反悔」的事件。這個改動的理由是結構上的，不是事故上的，所以才有 ask human 那一題。
- 貼文只有 3.4K 次瀏覽，沒有工具也沒有方法，本身不構成證據；它只是剛好指到那一句條件句。
- 研究檔寫在
  F:/ymlab/fankeel/.fankeel/build/research/2026-11-27-react-useeffect-agent-checks.md
- 送讀者的腳本在
  F:/ymlab/fankeel/.fankeel/build/task-20261126T155401/workflow-ask-1.js

## 人類的回答

answered: 2026-11-26T16:15:12.771Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你在 fankeel 的設計關卡（動工前請你點頭的那一步）按過「好」之後，有沒有事後覺得「這一塊其實可以不做，早知道它這麼費工就拿掉了」？ | 有過，而且設計當下如果有人告訴我哪一塊最費工，我會拿掉它 | 有過，而且設計當下如果有人告訴我哪一塊最費工，我會拿掉它 | 照 pick: |
decision: 照 pick:

