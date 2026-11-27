# Design — 同類產品先例（bounded）

不是前端工作：這次只改 design 站的步驟文字與 guard 的檢查，不改任何使用者看得到的畫面，所以沒有 mockup、沒有 `## Situation` 確認。

做法一句話：關卡 A 答了 `mockup: sketches 4 …` 之後、派四張草圖之前，session 派一個 `fankeel:fankeel-researcher` 查三個同類產品，結果寫成 design.md 最後一個 `## Situation` 裡 `mockup:` 行之下的先例行；`mockup:` 是 sketches 時，`lib/situation.js` 的 `entryProblem` 對每一次 mockup 派送（四張草圖與關卡 B 之後的完整那張）都檢查先例行，不合格就拒派，寫法比照 `volume:`。

## 1. 先例行的格式

- 每行四段，guard 全部檢查：`precedent: <產品> — <https 網址> — 看得到：<畫面上看得到什麼> — 不同：<我們和它哪裡不同>`；`example:` 同格式。分隔是 ` — `（U+2014 前後空白）。
- `precedent:` 是兩個以上產品都這樣做的做法；只有一個產品這樣做的寫 `example:`。guard 不判斷這個區分，只要求：至少三行合格、至少一行 `precedent:`、產品名至少兩個不同。
- 行內出現「多數 app」「大多數」「研究顯示」「most apps」「research shows」（不分大小寫）就算不合格。
- 找不到時寫一行 `precedents: none — <查了什麼、為什麼找不到>`，理由至少 20 字；這是刻意留的出口，照樣可以派草圖。guard 只查形狀，查不出網址是否真的打開過、理由是否屬實。
- 位置：最後一個 `## Situation` 之內、`mockup:` 行之下（關卡 A 答完才查）。guard 只讀這一段，不檢查行序。

## 2. 什麼時候要求

- 只在 `mockup: sketches …` 時要求（新畫面、重排版面）。`mockup: one`（只改既有區塊內部）、`mockup: none` 都不要求——這是 11-25 說的 refine 例外。
- `entryProblem` 的順序：`mockup:` → `none` 返回 → `volume:` → 先例（kind 是 sketches，不管 prompt 是不是 `direction sketch:`、有沒有 `direction:`）→ 既有的 `direction:` 檢查 → phone 檢查。
- 拒絕訊息：`fankeel: design.md says \`mockup: sketches …\` and its last \`## Situation\` has no well-formed precedent lines, so nobody has looked at how comparable products solve this screen.` 後接 `PRECEDENT_RULE`（一句話說明 §1 的格式與 none 出口，並說先派 researcher）。

## 3. direction.md 的文字

- 新增 `## Precedents` 段，放在 `## Volume, budget and Loading` 之後、`## The lines the answers become` 之前：關卡 A 答 `先看四個方向` 之後，派一個 `fankeel:fankeel-researcher`，brief 寫下詞守則——一次只查一種畫面；條件最多三個，每個都來自需求；不放品牌字和形容詞；跨領域的產品標「只借結構」；只算真的打開過的頁；找不到就說找不到。結果寫成 §1 的行，附一個範例區塊。段末一句：`lib/situation.js` `entryProblem` refuses every mockup dispatch while `mockup:` is sketches and the lines are missing; the refusal states this rule.
- 四張草圖的四行格式（direction.md:114）尾端加一段 `；借：<產品>` 或 `；借：不借`。A、B、C 至少兩張借、至少一張不借；D（維持現狀／照既有畫面）不寫 `借：`。文字規則，guard 不查草圖 prompt。

## 4. 使用者指南

- docs/01-guide/design.md 的流程圖（:84-86）與步驟表（:107-108），在關卡 A 和四張草圖之間加一步「查三個同類產品」。

| file | change | dispatch |
|---|---|---|
| lib/situation.js | 加 `PRECEDENT` regex、`PRECEDENT_RULE`、`precedentsProblem()`，在 `entryProblem` 的 volume 之後呼叫，並 export | implementer, sonnet |
| tests/situation-precedents.test.js | 新檔：sketches 缺先例被拒（草圖 prompt 與有 `direction:` 的完整 prompt 各一）；`mockup: one` 不被拒；禁用字被拒；三行全 `example:` 被拒；同一產品三行被拒；格式缺「不同：」被拒；三行合格通過；`precedents: none — <20 字以上>` 通過、少於 20 字被拒 | implementer, sonnet |
| tests/situation.test.js、tests/situation-volume.test.js、tests/guard-entry-lines.test.js | 含 `mockup: sketches` 的測資補上三行合格先例，讓舊測試照樣過 | implementer, sonnet |
| skills/fankeel-design/direction.md | 新增 `## Precedents` 段、四行格式加 `借：` | implementer, sonnet |
| docs/01-guide/design.md | 流程圖與步驟表加一步 | implementer, sonnet |

一個 implementer 做完全部：五列都在同一件事上，彼此相依。

costliest: guard 的檢查 — 沒有它，使用者只能靠 session 照文字做，跳過了也沒人擋（11-25 之前就是這樣：決定了沒落地）。

proves it done: tests/situation-precedents.test.js 的「`mockup: sketches 4 layout` 而沒有先例行 → `entryProblem` 回拒絕訊息」現在會失敗，做完通過；「`mockup: one` 沒有先例 → null」做完前後都通過；`npm test` 全綠。

against the map: skills/fankeel-design/direction.md（current）— 只增段落與四行格式的一段，不改 Volume、關卡 A、B 的規則；沒有 design-intent 頁牽涉。no conflict.

unverified: 11-25 的成效標準（設計重來次數中位數降一半）沒有基準可比，因為「重來次數上任務卡」還沒做；guard 也只查形狀，查不出網址是否真的打開過。

spec: .fankeel/build/task-20261127T143827/design-2.md

upstream: none

## Design review

- SKILL.md:86 只說 researcher 用於平台／函式庫問題 → kept: 那一行講的是 rung 4、5，沒有說只能用於此；派 researcher 查先例寫在 direction.md，SKILL.md 只剩 55 bytes 餘裕，不動
- 三行全 `example:` 也能過 → fixed: 至少一行 `precedent:`、產品名至少兩個不同
- `precedents: none` 是一行繞過 → fixed: 寫明刻意保留、理由至少 20 字，unverified 寫明 guard 只查形狀
- regex 要查哪些欄位不明 → fixed: 四段全查，分隔符寫明
- 行在 `confirmed:` 哪一邊沒說 → fixed: `mockup:` 行之下，不檢查行序
- 只擋草圖還是也擋關卡 B 之後的完整稿 → fixed: kind 是 sketches 時每次 mockup 派送都查
- D 與 `借：` 位置沒說 → fixed: D 不寫；`借：` 接在四行格式尾端
- 拒絕訊息沒給 → fixed: §2 寫出訊息，direction.md 段末加 refusal 指向
- design-direction.test.js 沒有 `mockup: sketches` → fixed: 從表中拿掉

- design-review: 9 items, 8 fixed

```json gate
{"plain":["做了什麼：定了先例行的格式、什麼時候要求，以及 direction.md 和使用者指南要加的段落；reviewer 挑出 9 項，改了 8 項。","結果：一個 sonnet implementer 改 lib/situation.js、direction.md、使用者指南，加一支測試、補三支舊測試的測資。","要你決定：照這個做法進 build，之後要不要交棒。","還沒驗過或有風險：guard 只查格式，查不出網址是否真的打開過；成效要等「重來次數上任務卡」做完才量得到。"],"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 同類產品先例，照這個做法進 build？","short":"照這個做法進 build","multiSelect":false,"options":[{"label":"Go to Build — 交棒，之後全部走 Recommended (Recommended)","description":"核可：草圖缺三行先例（附網址、看得到、不同）就拒派，只改區塊內部不要求。依據 judgements/2026-11-27-mobbin-mobile-design.md。不刪任何檔。"},{"label":"Go to Build — 每站照問","description":"同一個做法，之後 verify、land 每站照常問你。"},{"label":"Stay in Design","description":"還開著的決定：草圖 prompt 的「借：」要不要也由 guard 檢查；現在只寫成文字規則。"},{"label":"暫停 Design","description":"next 設為：從 design 關卡繼續，做法已寫在 design-2.md。"}]}]}
```
