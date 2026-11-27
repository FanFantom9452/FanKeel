# Design — 四模型 Station 草圖重測（fankeel 0.263.0）

這次是重測：用 0.261.2 基準那份同一份情境、同一份草圖 prompt，交給 Fable、Opus、Sonnet、Haiku 各畫一張靜態草圖，和基準並排，看 design skill 改版後每個模型的變化。這輪 TODO 全表盤點的其餘 26 條在 plan 排。

依據：docs/02-architecture/users.md 的 `## Roles`、`## Jobs`、`## Success`、`## Scale`；基準 docs/90-agent/reports/evidence/2026-11-27-four-model-station/design.md。

## Situation

who: guest — 本機唯一的使用者，同時開著很多個 session。
situation: 在兩件工作之間，花 30 秒瞄一眼 Station，確認有沒有 session 卡在關卡等自己，有的話就讀它的依據、回答它，然後回去做事。
Q1. 現在哪個 session 在等我？（任務、stage、等了多久）
Q2. 它問什麼？選項有哪些？依據的報告、計畫或 mockup 是什麼？
Q3. 怎麼一下就回答？答完有沒有確實送出？
Q4. 其他還在跑的 session 有沒有出事？（users.md ## Jobs 只有三件；這題是基準那次加的）
volume: now 950 · year 4700 · payload 11,503,049 B — 數字取自 docs/02-architecture/users.md 的 ## Scale 表「現在」那一列
budget: 首屏只抓在等的和在跑的 session，50 KB 以內，2 秒內出現
mockup: sketches 4 detail · phone no — 四張草圖用同一份 prompt 給四個模型（Fable/Opus/Sonnet/Haiku），和 0.261.2 基準對照
confirmed: 使用者 11-27：「前端 STATION 重新設計MOCKUP 測試新的 DESIGN SKILL 成效呢? 一樣拿 FABLE OPUS SONNET HAIKU 這四個來測試」，並在關卡選「現在就跑」「加 design」— 情境沿用基準那份已確認的「guest 在兩件工作之間瞄一眼，依序是 Q1 到 Q4」

## Loading

- 首屏抓 `GET /station/now.json`：只有等你和在跑的 session（現在約 5 到 30 列），每列帶任務、stage、等了多久和關卡問題。
- 其餘停著和已結束的 session（950 減去首屏那幾列）放在另一頁，用 `GET /station/sessions?cursor=&limit=50` 分頁抓，首屏不載。
- 關卡頁抓 `GET /station/s/<id>/gate`：問題、選項和報告的第一節；全文點開才載。
- 更新改成 SSE 推送有變的那幾列，不再每 3 秒重抓 11 MB。

## Baseline

baseline: fankeel 0.261.2（21040a9f8）— docs/90-agent/reports/evidence/2026-11-27-four-model-station/sketch-F/O/S/H.html
retest: fankeel 0.263.0（HEAD 5c6783bad）— 寫到 docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/

## Result

組織方式與最大區塊：各 agent 自述，reviewer 打開四個 HTML 逐張核對過，沒有實際渲染。tokens 與秒數：每個模型各跑一次（n=1），±10–30% 的差在雜訊內，不作結論。

| 模型 | 繞著什麼組織（0.261.2 → 0.263.0） | 第一眼最大（0.263.0） | tokens 舊 → 新 | 秒 舊 → 新 |
|---|---|---|---|---|
| fable | 答題台 → 不變，仍是答題檯：等最久那題攤開，按下即送，加了收據、4 秒復原、下一題 | 首屏中央攤開的那題（76px 的「47 分」、問題、依據、四個選項） | 95,548 → 84,188 | 370 → 285 |
| opus | 待答的問題 → 不變：左欄 Q1 等你的佇列、中間 Q2/Q3 打開的關卡、右欄 Q4 在跑 | 中間打開的關卡（四選項帶 1–4 鍵號、推薦預選、送出鈕） | 59,007 → 68,921 | 170 → 191 |
| sonnet | 等待時間 → 等待時間退成左欄列上的數字（等最久的在最上），主區改成選中的關卡；在跑的照「有狀況」排 | 右側關卡區（問題、三個選項、依據第一節） | 91,263 → 83,817 | 315 → 215 |
| haiku | 一次只答一關、兩畫面左右並排 2928 寬 → 等你的關卡，在跑的縮成右欄；兩畫面改上下疊 | 左側三張關卡卡片（問題加一排選項） | 89,869 → 86,233 | 188 → 175 |

變化：fable、opus 的組織方式不變；sonnet、haiku 往「等你的關卡放最大」靠，四張因此比基準更像彼此。Q3「答完有沒有確實送出」：grep 回條/收據/復原/undo/已送出的出現次數，基準 fable 有、opus/sonnet/haiku 都是 0；新版四張都有（F 6、O 4、S 5、H 1 次）。

這不是對照實驗：基準的 prompt 原文沒存，這次照 design-37 的做法重組；Situation 的 Q4 備註和 confirmed 行也改寫過；四張用的假關卡主題不同。所以只能看方向，不能把差異全歸給 design skill。

impeccable hook 在新版標出：sketch-O 米色底、標題跳級；sketch-S 側邊色條、內距太擠等 6 條；sketch-F 內距太擠等 11 條；sketch-H 沒有標。草圖是量測對象，沒有改。

## Design review

fankeel-reviewer 回 5 條，5 條都改了：Q3 次數單位混用 → fixed（改成 grep -o 出現次數）；opus「三欄對應 Q1–Q4」不準 → fixed；sonnet「不再以等待時間為主軸」過頭、「有狀況」掛錯清單 → fixed；「四張都收斂」過頭 → fixed（fable/opus 不變）；n=1 雜訊與非對照實驗沒標 → fixed。

- design-review: 5 items, 5 fixed

spec: in chat — 並排對照 http://127.0.0.1:7820/2026-11-27-four-model-station-0263/compare.html（docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/compare.html）
unverified: 四張都沒有實際渲染比對，haiku 和 sonnet 的畫面二沒截圖；prompt 非原文。

costliest: none — 這輪 design 只是重測量測，不改程式；其餘 26 條的成本在 plan 估。

```json gate
{
  "plain": {
    "done": "我讓 Fable、Opus、Sonnet、Haiku 照基準那份情境各畫了一張新 Station 草圖，做了一頁新舊八張並排的對照，並派一位 reviewer 核對結果表，5 條都改了。",
    "result": "Fable、Opus 的組織方式不變；Sonnet、Haiku 往「等你的關卡放最大」靠，四張都畫出了送出後的回條；tokens 和秒數每個只跑一次，差在雜訊內。",
    "decide": "你要決定這次重測結果收下、把其餘 26 條送進 plan，還是等場景卡做完再重測一次。",
    "risk": "基準 prompt 原文沒存，這次是重組的，所以不是嚴格對照；四張都沒實際渲染比對。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，收下四模型重測結果並進 plan？",
      "short": "收下重測進 plan",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "收下 0.263.0 四張草圖與 compare.html 當重測紀錄，關掉「四模型草圖｜沒重測」；其餘 26 條照盤點分組進 plan。" },
        { "label": "Stay in Design", "description": "待決的是要不要再開一條：場景卡和相反 9 條落地後，用同一份 prompt 再測第三次。" },
        { "label": "暫停", "description": "先停在 design，next 設為「看完 compare.html 再決定進 plan」。" }
      ]
    }
  ],
  "next": "看完 compare.html 再決定進 plan"
}
```
