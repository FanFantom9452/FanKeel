---
status: design-intent
task: task-20261119T094337
judgements:
  - docs/90-agent/judgements/2026-11-19-design-diverge-first.md
  - docs/90-agent/judgements/2026-11-19-design-entry-gate.md
  - docs/90-agent/judgements/2026-11-19-design-gate-wording.md
---

# design 畫面入口關卡

## Situation

誰：在任何專案叫 fankeel 做一件會動到畫面的工作的使用者。
什麼情況：需求常常只講目標（「全部重新設計」「取代 IDE」），AI 照文字收窄成一種排法，使用者看到畫面才發現方向不對（271dac13：十次 mockup 派工、約 207 萬 token 後被整張否定）；或 AI 自己決定要不要手機版（Trovara：412 檢查頁讓 `mobileDeclared` 為真，沒問就畫手機框）。
Q1. 畫圖之前，我能不能先決定要不要畫、畫幾張、多細、要不要手機？
Q2. 草圖畫好之後，我能不能挑一張（或說都不對、要混搭、要加畫）再畫完整圖？
confirmed: 對，照這樣 — 使用者 2026-11-19（design 站）；關卡 B 的「都不對／加畫／混搭」寫在 Other 自由答案。

## Approach

情境確認後、寫 approach 前，design 對每件前端工作固定送一次關卡 A（三題），答案寫成 `mockup:` 一行；選發散就派四張只排版、靜態、不 review 的草圖，再送關卡 B（一題挑方向），答案寫成 `direction:` 一行；guard 對這兩行把關。關卡的字放在新檔 `skills/fankeel-design/direction.md`，SKILL.md 只留一句指過去。render.json 的窄頁不再代答手機；`design.mockup: auto` 不再跳過關卡。

為什麼這樣：使用者否決了「AI 判斷才問」（第一份判決的 ask human），要每次問、自己選；粗細選在畫之前另開一題（第三份判決的 ask human）。

## 1. 關卡 A — 畫之前，一次 AskUserQuestion 三題

- 時機：每個任務的 design 站一次，`confirmed:` 寫下之後、approach 之前；情境確認那問還沒送時可同一次送（最多四題）。`design.mockup: false` 不問、不畫。任務本身是手機畫面時不問題 2。
- 題 1 header `畫面草圖`，question `<專案> : <任務>，這次會動到畫面（<哪個畫面>，<改什麼>，屬於<新畫面／重排版面／區塊內部修改／只改文字顏色數值>）。動工前要先畫圖嗎？`；選項 `先看四個方向`（約 31 萬 token；四張只排版草圖，一張保留現狀，不派 review；挑一張或混搭後再畫完整一張，另計）、`直接畫一張`（約 18 到 29 萬 token；畫完派 review，方向錯要整張重畫）、`這次不畫`（不花畫圖 token，只用文字寫做法）。
- 題 2 header `手機版`，question `這次的圖要不要加畫手機寬度？`；選項 `只畫桌面`（build 仍在 412 寬檢查跑版，那是檢查，不代表要做手機版）、`加畫手機版`（完整那張多畫一個 <寬度> 寬的手機畫面，草圖不加畫；token 增加多少還沒量過）。
- 題 3 header `草圖粗細`，question `如果選了先看四個方向，草圖要多細？`；選項 `只看排版`（每張約 7 到 8 萬 token；只畫第一個畫面，最快定方向）、`多一個主要操作畫面`（每張多畫點進去做主要那件事的畫面；四張估計約 62 萬 token，還沒量過）。題 1 沒選發散時這題的答案不採用，description 寫明。
- `(Recommended)` 判定：題 1 — 新畫面、增刪搬動區塊、改導覽、換最大那塊、使用者說要多方案、或分不清 → `先看四個方向`；只改既有區塊內部 → `直接畫一張`；只改文字顏色數值或不改畫面的行為 → `這次不畫`。題 2 — `design.phone: true` 或使用者地圖 `kind: phone-home` → `加畫手機版`，其餘 `只畫桌面`。題 3 — 一律 `只看排版`，除非使用者說要細。建議項永遠排第一。
- 離開模式照建議項走，`mockup:` 行尾寫 `離開中，照建議`。

## 2. `mockup:` 與 `direction:` 兩行

- 寫在 `## Situation` 的 `confirmed:` 下一行：`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|寬度> — 使用者：「<選的選項或原話>」`。
- 選發散、挑完方向後再一行：`direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`。
- 寬度取 render.json 裡最窄且不超過 480 的頁，沒有就 390。
- 讀的是 design.md 最後一個 `## Situation`（現在 `situationLines` 讀第一個）。

## 3. 四張草圖

- 派草圖前先寫四行 `<字母> <名字> — 繞著<什麼>組織；進出：<怎麼切換>；第一眼最大：<哪一塊>`，關卡 B 題目上方照印。
- 最後一張 `維持現狀`（新畫面則 `照既有畫面`）：現在的導覽與區塊位置，放進這次的改動。
- 另外三張各繞不同一類東西組織（時刻／物件／狀態／動作／使用者自排），兩兩在「組織方式、進出方式、第一眼最大那塊」三項至少兩項不同；只換配色、字體、圓角、密度、文字不算不同。名字是兩到六字的組織概念，不是形容詞。
- 每張一個 `fankeel:fankeel-mockup`，一次回應全部派出；prompt 第一行 `direction sketch: <字母> <名字> — <繞著什麼組織>`，帶 Situation 的 Q 列，不帶 `## Use`。
- 草圖：靜態（不寫 script）、專案寬度與 stylesheet、同一份情境資料、不畫 empty/loading/error、不要 `data-block`、不畫手機框（除非任務是手機畫面）；`layout` 只畫第一個畫面，`detail` 多一個主要操作畫面。只跑 lint 與一張 render shot；不派 reviewer、不進 tune。
- 草圖只讀版面層：design-guide.md 的 Direction、Operate（有使用者地圖時）、Space and layout；模組只讀 designtraits 點到的 operate、landing、screen-jobs、app（mobile-web 只在任務是手機畫面時）的 `## Draw`。哪些模組算版面層，plan 階段讀過每個模組的 `## Draw` 再定。

## 4. 關卡 B — 草圖回來後，一題

- 題目上方印「四張方向草圖畫好了，每張只畫<第一個畫面｜第一個畫面加主要操作畫面>，沒有 review。」，再每張一行名字與一句組織方式、網址各占一行。
- header `挑方向`，question `<專案> : <任務>，四張草圖要往哪一張走？都不對、要混搭、或想再加畫，寫在 Other。`；四個選項是四張草圖（label `<字母> <名字>`，description `繞著<什麼>組織；一打開先看到<哪一塊>，<主要操作>要<幾>步。放棄了<什麼>。`，維持現狀那張寫 `版面照現在的不動，只放進這次的改動；最省工，<現在版面的哪個問題>還在。`），各帶 preview。建議項：讓情境裡的人最少步做完第一件事的那張；維持現狀只在沒有新方向贏過它時排第一。
- Other 的三種答案：混搭 → 寫進 `direction:` 照畫；加畫 → 只替點名的一到兩張加畫一個主要操作畫面，仍不 review，先說約 7 到 8 萬 token／張，再問一次關卡 B；都不對 → 回情境重新確認，並一起重送關卡 A 題 1（題 2 不重問），先說再畫一輪約 31 萬 token；第二次都不對就不再畫草圖，題 1 只剩 `直接畫一張`、`這次不畫`。
- 挑定後：寫 `direction:`，照它與草圖路徑畫一張完整 mockup；review 與 tune 照舊。
- 只有工作會超出同意的範圍才再問，只問變動那題。

## 5. guard 把關（hooks/guard.js `mockupSituationReason` 與 lib/situation.js）

- 情境已確認、沒有 `mockup:` 一行：拒絕任何 `fankeel:fankeel-mockup`，訊息寫出關卡 A 三題與要寫的那一行。
- `mockup: none`：拒絕任何 mockup 派工。
- `mockup: sketches …`、prompt 不以 `direction sketch:` 開頭、又沒有 `direction:`：拒絕。
- `phone no`、prompt 寫了 `also draw a phone frame`：拒絕。
- 兩行都從最後一個 `## Situation` 讀。

## 6. 手機不再被代答

- `lib/designtraits.js` 不再因 render.json 的窄頁或 `design.phone` 自動載入 mobile-web；`scripts/design-traits.js` 加 `--phone` 旗標，關卡 A 答 `加畫手機版` 時由 session 傳入。
- `lib/shots.js` 的 `mobileDeclared` 改成只回寬度（最窄 ≤480 的頁，沒有則 null），不再當成「要手機」的布林。
- SKILL.md 的手機三步（render.json 優先、未設才問一次）換成一句：手機由關卡 A 題 2 決定，`design.phone` 只決定建議項。
- `skills/fankeel-design/rules/screen-jobs.md:22` 的「render.json 宣告手機就載入 mobile-web」改掉。

## 7. profile 鍵的語意

- `design.mockup: auto`：關卡照問；只保留「答完不再多問、畫完自動開頁面」。`lib/profile.js` `mockupClause` 的 auto 子句拿掉 `unasked`；`:44` 說明改寫。
- `design.phone`：不再讓手機題消失，只決定題 2 哪一項排第一；`:46` 說明改寫。
- 不加新的 profile 鍵。

## 8. mockup agent 的草圖分支（agents/fankeel-mockup.md）

- prompt 以 `direction sketch:` 開頭時：只讀第 3 節的版面層清單；沒有 `## Use` 也畫；靜態；不派 render reviewer 與模組 reviewer；只跑 lint 與一張 render shot；回傳網址。
- 加畫（`detail`）的 prompt 形狀：同一張草圖多一個主要操作畫面。
- 完整圖的流程不變。

## 9. 文件與決策紀錄

- 新檔 `skills/fankeel-design/direction.md`：第 1–4 節的字句與規則，加 Figures 表（數字來自 271dac13，2026-11-19，一律寫「約」，第一次照跑後重量）。
- `skills/fankeel-design/SKILL.md`：`:24` Not-a-defect 表補「草圖是問題，不是第二個 approach」；`:56` 後一句指向 direction.md；`:170-190` 換成短句。守住 21,100 bytes。
- `docs/03-decisions/2026-11-19-design-entry-gate.md`：記下三份判決與使用者的三個選擇。
- 跟著改：`docs/01-guide/design.md:85,:101`、`docs/01-guide/profile.md:45,:47`、`docs/02-architecture/pipeline.md:726-760`。
- 三份判決（現在只在主 checkout、未 commit）一起 commit 進來。

## 10. 不做

- 不改 `skills/fankeel-build/SKILL.md:401-406` 的 412 檢查。
- 不改 `lib/stages.js` 的規則列（區塊約 2636/2640）。
- 不改 Trovara 的 render.json 或 profile（使用者的專案）。
- 不替 guide 與十個模組的每條規則標階段；只分草圖／完整圖兩層。
- guard 不驗「真的問過」（`mockup:` 由 AI 寫）；留給成功判準 4 決定要不要改由 hook 記錄。

## Success criteria

1. 測試（今天會失敗）：情境已確認、沒有 `mockup:` 的 design.md，派 `fankeel:fankeel-mockup` 被拒；`mockup: one · phone no` 放行；`mockup: none` 被拒；`mockup: sketches 4 layout` 加一般 prompt、沒有 `direction:` 被拒，`direction sketch:` prompt 放行；`phone no` 加 `also draw a phone frame` 被拒；design.md 有兩個 `## Situation` 時讀最後一個。
2. 測試（今天會失敗，`lib/designtraits.js:63`）：Trovara 形狀的 render.json（一個寬頁加一個 412 分身）、`design.phone` 未設、沒傳 `--phone` → design-traits 不列 mobile-web；傳 `--phone` → 列。
3. 測試：`design.mockup: auto` 的規則子句沒有 `unasked`；design 規則區塊不超過 2640。
4. 測試：`skills/fankeel-design/direction.md` 存在，含三個 header `畫面草圖`、`手機版`、`草圖粗細` 與 `挑方向`，每個 description ≤100 字、header ≤12 欄；SKILL.md ≤21,100 bytes。
5. 全套 suite 綠，原本綁舊手機規則的測試改成釘新規則。
6. 實地（land 之後觀察，不擋這次 land）：接下來十件前端任務的 design.md 都有 `mockup:` 一行；草圖每張低於 10 萬 token。
