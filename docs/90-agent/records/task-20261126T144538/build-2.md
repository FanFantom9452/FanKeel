# Build 第二輪：只修 verify 退回的兩項

- scripts/why.js +1/-1 — `module.exports` 拿掉沒人 import 的 `groupHits`、`citedBy`（函式本身保留）
- skills/fankeel-ask/SKILL.md +77/-100 — 15482 縮到 14393 bytes（上限 14400 沒動），只改措辭；順手拿掉對 2026-11-23-ask-image-retention.md 的引用

已派 1 個 sonnet implementer，提交為 `f6c12f2bc..ec908e3a6`（controller 已提交）。
測試：`skill-size`、`why-skills`、`stage-registry` 我自己重跑，11 pass／0 fail；implementer 另跑 source、why、fanout-text、inflight-text、agents、guard，168 pass／1 fail，那一個是 `tests/source.test.js:228`（board-mermaid 計畫檔的 mockup 路徑），verify 已記為鄰居舊案，與這兩項無關。「every exported name is imported by something」已轉綠。

done: 沿用 build.md 的紀錄，本輪只加這兩項修正
docs-check: 本輪未跑（只動一個 skill 與一行匯出）
task-check: none
listed: none

沒有檢查到的：沒有重跑完整 `--fast` 套件（verify 說機器上 node.exe 過多，跑一次要等很久），所以其餘 220 個失敗的總數是否降到 218 還沒實測；留給 Verify 重跑。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/verify.md — 失敗分類表，Verify 要拿它對照新的 --fast 結果
F:/ymlab/fankeel/skills/fankeel-ask/SKILL.md — 縮減後的內容，確認語意沒掉
F:/ymlab/fankeel/scripts/why.js:391 — 新的匯出行

```json gate
{
  "plain": {
    "done": "我把 why.js 兩個沒人用的匯出拿掉，並把 fankeel-ask 的 SKILL.md 從 15482 縮到 14393 bytes。",
    "result": "原本由本次造成的兩個失敗（匯出檢查、skill 大小上限）相關測試現在都過；修正已由 controller 提交。",
    "decide": "要不要回 Verify 重跑 --fast 並收尾。",
    "risk": "完整 --fast 套件這輪沒重跑，其餘約 218 個舊失敗與鄰居造成的失敗都沒動，I 組的三次完整套件仍沒做。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，兩項修正已提交，要回 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 Verify 重跑 --fast，確認本次造成的失敗歸零；其餘舊失敗照 verify.md 的分類處理。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 Build，例如要我先自己跑完整 --fast 再回去（要等很久）。"
        },
        {
          "label": "暫停",
          "description": "到此停下，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "回 Verify 重跑 --fast，確認本次造成的失敗已歸零"
}
```
