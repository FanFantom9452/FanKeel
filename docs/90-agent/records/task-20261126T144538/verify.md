# Verify：TODO 全表盤點

結論：I 的三次完整套件沒有跑成，因為機器上有 68 到 80 個 node.exe（要求少於 10 個），而且我不能殺行程。我改跑了 `--fast`，並把失敗分了類：220 個失敗裡，確認由本次造成的只有 2 個，其餘絕大多數是舊 station 頁面被刪後留下的過期測試。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session d6c0d3de-5efe-476e-b96c-26443c430ed2 --fast
suite: 7997 pass, 220 fail @ 455e94f9 — workers: 31 — halved for 4 other active sessions
```

上次 build 記錄是 219 個失敗；這次 220 個，其中 218 個相同，新增 2 個（design-skill-inject，見下）。

## 失敗分類（220 個）

| 類別 | 個數 | 證據 |
|---|---|---|
| 環境／舊資產：`assets/station/*` 不存在，測試仍要讀它 | 約 190（station-*、mobile-*、float、days、diagram 等） | TAP 裡 104 次 `ENOENT ... assets\station\index.html`、57 次 `Cannot find module '../assets/station/...'`；`a76361f4f`（2026-11-17）已刪那些頁面，早於本次起點 9e4da530d。`station-ui/dist` 也沒建，所以 v2 也讀不到 |
| 舊測試：呼叫已不存在的 `bandRow2Svg` / `bandRow1Svg` / `hooks.band` | 8（band-0108.test.js、pane-svg.test.js） | `TypeError: bandRow2Svg is not a function`；`5ce39390e` 刪掉 pane-band 早於起點，起點與 HEAD 的 pane-svg.ts 都沒有 `bandRow2Svg`。未追蹤的 `hooks/pane-band.ts` 是舊殘留檔，它自己的測試 32 個全過，不是失敗原因 |
| 鄰居的提交：`7f8dccb8d`／`da6fb22b0`（design 名出最貴部分）| 2（design-skill-inject，新增） | 斷言要 `design.skill` 出現在 profile-keys 引用的行，該行已被鄰居改走；這兩個提交不在本次提交名單 |
| 鄰居：`bench-foreign-runner.test.js` 用了 mkdtemp | 1（tmp.test.js:54） | 由 `41e0dfed2` 加入，不在本次範圍 |
| 鄰居／舊：board-mermaid design 的 mockup 路徑沒人讀 | 1（source.test.js:228） | 計畫檔 `16a89ade2` 早於本次 |
| 本次造成：`scripts/why.js` 匯出 `groupHits`、`citedBy` 但沒人 import | 1（source.test.js:144） | `module.exports` 在 scripts/why.js:391；起點的 why.js 沒有這兩個名字；來自 `cd0024890`、`fb46a3d4e`（A 組 why） |
| 本次造成：`fankeel-ask` 15482 bytes，上限 14400 | 1（skill-size.test.js:46） | 起點為 14399 bytes，`c5aadd9f5`（B 組 ask）加到 15482 |
| 未能確認來源 | 約 3（enforcement-handover.test.js:73 要 `last_verified: 2026-11-13`，現在是 2026-11-26；`notify-gone-settings` 讀已刪的 settings-page.js；其餘 station 邊緣項） | 我沒查是誰改了 enforcement.md 的日期；其中 notify-gone-settings 屬舊資產類 |

## 逐項

- 進 Verify 前先跑 I 的三次完整套件 — did not hold：開跑前 node.exe 為 80、後來 68，高於 10；另有一個鄰居的套件佔著鎖，我的 `--fast` 等了約 10 分鐘。計畫規定這種情況記錄後不算入三次。我沒有硬跑，因為每次最長 14 分鐘，而結果不能算。「整套太慢，等閒時重量」那筆 TODO 因此沒有證據，留在 blocked。
- 219 個失敗要分「本次／環境」— held（上表），但只確認了 2 個本次造成的，約 3 個沒查來源。
- E 組 render 判決 — 沒有拿到；28890／28891 舊 fixture 還在，我不能殺行程。
- docs: `docs-check.js` 我啟動後 120 秒內沒跑完，沒有拿到結果，所以沒有結論；build 的遺留 `docs/03-decisions/2026-11-10-why-and-followup.md:14` 沒提逗號別名與 `--files`，過時但不算錯。
- fixed here: none
- adversary: 沒有派。因為證據只有一次 `--fast` 與分類，且派 reviewer 要等同一把套件鎖和這台機器；這是一個我省掉的步驟，不是它回了 nothing。
- 沒查：`ban-check.js` 在 11 處 `renameSync(` 為紅（build 已記，不是本次改的）；verify 的每任務 verifier（build 沒逐任務寫 ledger complete）。

## 要送回 build 的

1. `scripts/why.js:391`：去掉沒人 import 的匯出（或讓測試認它們）。
2. `skills/fankeel-ask/SKILL.md`：縮回 14400 bytes 以內（現 15482），或由使用者決定調高上限。

reads:
- F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/suite.tap — 本次 --fast 的完整 TAP，失敗分類的證據
- F:/ymlab/fankeel/scripts/why.js — 第 391 行匯出了沒人用的名稱
- F:/ymlab/fankeel/skills/fankeel-ask/SKILL.md — 超過 14400 bytes 上限
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-26-todo-patrol-i-suite.md — I 的三次套件還沒做

```json gate
{
  "plain": {
    "done": "我跑了 --fast 套件（7997 過、220 敗），把失敗分了類；I 的三次完整套件因為 node.exe 太多沒跑",
    "result": "220 個失敗裡，本次確認造成的 2 個：why.js 多匯出兩個名稱、fankeel-ask 超過大小上限；約 190 個是舊 station 頁面被刪後留下的過期測試",
    "decide": "要不要把那 2 個本次造成的問題送回 Build 修，再收工；整套耗時的量測留到機器空閒時另做",
    "risk": "三次完整套件和 E 組 render 判決都沒做；docs-check 沒跑完；沒有派 adversary；約 3 個失敗沒查出來源"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，還有 2 個本次造成的失敗，要送回 Build 還是直接收工？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "送回 Build，修 why.js:391 多餘匯出、把 fankeel-ask 縮到 14400 bytes 以內，再回 Verify；本次造成的失敗歸零後才收工"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，等 node.exe 降到 10 個以下、鄰居的套件鎖釋放後，再補 I 的三次完整套件與 docs-check"
        },
        {
          "label": "Go to Land",
          "description": "帶著那 2 個失敗直接收工；「整套太慢，等閒時重量」那筆 TODO 不關閉並在收工清單記「三次完整套件未跑」，約 190 個舊 station 過期測試也留給別的任務"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已 commit 的內容不受影響"
        }
      ]
    }
  ],
  "next": "Verify 完成；2 個本次造成的失敗待決定要回 Build 修還是收工"
}
```
