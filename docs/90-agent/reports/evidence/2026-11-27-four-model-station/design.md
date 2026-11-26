# Design — 四模型各畫一版全新 Station

這次是 spike：同一份情境，交給 Fable、Opus、Sonnet、Haiku 各畫一張靜態草圖，比較它們的設計差在哪。不 build。

依據：docs/02-architecture/users.md 的 `## Roles`、`## Jobs`、`## Success`、`## Scale`（survey 報告 .fankeel/build/task-20261126T183809/survey.md）。

## Situation

who: guest — 本機唯一的使用者，同時開著很多個 session。
situation: 在兩件工作之間，花 30 秒瞄一眼 Station，確認有沒有 session 卡在關卡等自己，有的話就讀它的依據、回答它，然後回去做事。
Q1. 現在哪個 session 在等我？（任務、stage、等了多久）
Q2. 它問什麼？選項有哪些？依據的報告、計畫或 mockup 是什麼？
Q3. 怎麼一下就回答？答完有沒有確實送出？
Q4. 其他還在跑的 session 有沒有出事？（users.md ## Jobs 只有三件；這題是這次加的，users.md 允許「現在」放在跑的 session）
confirmed: 使用者：「對，就這樣畫」— guest 在兩件工作之間瞄一眼，依序是 Q1 到 Q4
volume: now 950 · year 4700 · payload 11,503,049 B — 數字取自 docs/02-architecture/users.md 的 ## Scale 表「現在」那一列
budget: 首屏只抓在等的和在跑的 session，50 KB 以內，2 秒內出現
mockup: sketches 4 detail · phone no — 使用者：「靜態草圖；每張畫桌面首屏，加一個主要操作畫面」；四張草圖改成同一份 prompt 給四個模型（Fable/Opus/Sonnet/Haiku），用來比較模型差異

## Loading

- 首屏抓 `GET /station/now.json`：只有等你和在跑的 session（現在約 5 到 30 列），每列帶任務、stage、等了多久和關卡問題。
- 其餘停著和已結束的 session（950 減去首屏那幾列）放在另一頁，用 `GET /station/sessions?cursor=&limit=50` 分頁抓，首屏不載。
- 關卡頁抓 `GET /station/s/<id>/gate`：問題、選項和報告的第一節；全文點開才載。
- 更新改成 SSE 推送有變的那幾列，不再每 3 秒重抓 11 MB。

## Baseline

baseline: fankeel 0.261.2（HEAD 79673a7ad，2026-11-27）— 這四張是使用者重製 design 流程之前，當前版本畫出來的效果，留著當重製後的對照組。
- sketch-F.html — fable
- sketch-O.html — opus
- sketch-S.html — sonnet
- sketch-H.html — haiku

## Result

| 模型 | 草圖 | 繞著什麼組織 | 第一眼最大 | 兩畫面排法 | tokens | 時間 |
|---|---|---|---|---|---|---|
| fable | sketch-F.html | 「回答」動作（答題台，鍵盤 1/2/3、J/K、答完跳下一個） | 等最久那關的深色答題卡 | 上下 | 95,548 | 370 s |
| opus | sketch-O.html | 「待答的問題」 | 等最久那題，三個大按鈕 | 上下 | 59,007 | 170 s |
| sonnet | sketch-S.html | 「等待時間」狀態 | 等最久的關卡（41 分鐘） | 上下 | 91,263 | 315 s |
| haiku | sketch-H.html | 「一次只答一關」動作 | 左欄前景關卡卡片 | 左右並排（兩個 1440 加 48 間距，2928 寬） | 89,869 | 188 s |

spec: in chat — 四張並排對照在 .fankeel/build/task-20261126T183809/compare.html
unverified: 四張都只拍過首屏或整頁一張；fable 拍完又改了寬度，沒重拍；沒有任何一張跑 reviewer。

## Design review

fankeel-reviewer 回 4 條，4 條都改了：Q4 不在 users.md 三件工作裡，已標成這次加的；Haiku 寬度 2960 改成 2928；「950 列」與首屏重疊，改成「其餘」；spec 和 compare 重複，已合併。tokens、秒數和首屏大小它沒驗。

- design-review: 4 items, 4 fixed

```json gate
{
  "plain": {
    "done": "我讓 Fable、Opus、Sonnet、Haiku 用同一份情境，各畫了一張全新 Station 草圖，並做了一頁四張並排的對照。",
    "result": "四張都把等最久的關卡放最大，差在組織方式：Fable 做成鍵盤答題台，Opus 繞著問題，Sonnet 繞著等待時間，Haiku 一次只答一關。",
    "decide": "你要決定這組基準版看完就收工，還是留在 design 再補畫或比較。",
    "risk": "四張都沒跑審查，Fable 改了寬度後沒重拍；Haiku 兩畫面左右並排，其他三張上下疊。"
  },
  "questions": [
    {
      "header": "Design→收工",
      "question": "Design -> 收工 | fankeel : 四模型基準草圖，看完就收工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Wrap up — 收工 (Recommended)",
          "description": "四張留作 fankeel 0.261.2 基準版，放在 task-20261126T183809/；重製後用同一份 prompt 再畫一次對照。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有待決的事；只有你想補畫（例如四張都跑完整 mockup 加審查）或改比較方式時才留下。"
        },
        {
          "label": "暫停",
          "description": "先停著，next 設成：看完 compare.html 後決定收工或補畫。"
        }
      ]
    }
  ],
  "next": "看完 compare.html 後決定收工或補畫"
}
```
