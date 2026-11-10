# Verify — TODO 全表盤點 11-10

結論：測試與 docs-check 都過，兩個 C 組畫面任務的證據只拿到一半，所以我沒有把它們標完成。我先關掉舊的三個站台（28888、28889、28890 的程序），再用新程式重開（沒有跳權限提示），重拍後得到下面的結果。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a97c5c98-1aca-433b-88f0-7746f8783d8b --fast
suite: 7503 pass, 0 fail @ 8b5ccabe

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.   (另有 36 條沒列出、model-choice.md:55 等行沒有引文所以不檢查)

$ node scripts/render.js "http://127.0.0.1:28888/#/weekly" --a11y --viewport 305,900 (與 412)
findings: tap-target button.btn 132x32；tap-spacing button.themebtn|button.fkb 6px apart（沒有 .wk-rng）
```

- 快速測試 7503 通過、0 失敗 — held（跑在 HEAD 8b5ccabe；`FANKEEL_BROWSER` 沒設，渲染測試走 Edge/Chrome 備援，且 `@slow` 測試被略過）
- 手機 plain 只濾掉缺的段（station-91）— 半 held：`m-gate-plan` 四行都畫出來（render 判定 ship 級以上的內容有效），單元測試 `tests/station-mobile-gate-plain.test.js:42-55` 驗了缺段情形；但 `tests/fixtures/focus-station.js` 沒有缺段 plain 的 gate，所以缺段在真頁面上沒拍過。這個任務我沒標完成。
- 週報按鈕 44px（station-92）— 半 held：a11y 探針在 305、412 都沒有列出 `.wk-rng`（同一探針有抓到 20px 的連結，所以量得到連結），CSS 是 `min-height:44px`（weekly-page.css:39），但沒有量出像素值；探針仍列出 themebtn 間距 6px（要 8），依計畫這部分不標完成。沒標完成。
- 17 個任務中 14 個完成不變；C2、C3 與 E3（依你的指示跳過 2.1.316 重跑，不算失敗）仍開著。
- docs: none（docs-check 乾淨；沒有頁面被這批改動變錯）
- fixed here: none
- adversary: 「button.btn 132x32 是週報按鈕」沒成立，它是頁首的 Copy command 按鈕；`.wk-rng` 的 44px 只有 CSS 文字與未列出的探針為證，沒有像素量測 → 不退回 build，列為未驗證風險。其餘（套件缺 `FANKEEL_BROWSER`、docs-check 有 36 條沒列）已如實寫入上面。Security lens 無發現；lenses 印出 silent-failure 與 comment 兩項，adversary 只掃了 guard 與 render，沒逐項跑完。

render reviewer（sonnet）判定 `disposition: fix`、`quality: polish`：新舊不分（沒拍基準），列了 Copy command 按鈕 32px、themebtn 間距 6px、305 寬標題被工具列蓋住、手機 plain 標籤無粗細，這些是既有或小修，未退回 build，建議落成 TODO 條目。

reads:
docs/90-agent/plans/2026-11-10-patrol-c-station.md — 任務 2、3 仍開著，land 前要決定它們的去向
tests/fixtures/focus-station.js — 缺一個只有部分 plain 段的 gate
assets/station/weekly-page.css — `.wk-rng` 規則與 themebtn 間距
docs/90-agent/plans/2026-11-10-patrol-e-docs.md — 任務 3 是 Dispatch: user，尚未做

```json gate
{
  "plain": {
    "done": "快速測試與 docs-check 都過，我重開了三個站台並重拍週報頁與手機 gate 頁。",
    "result": "測試 7503 通過、0 失敗，但手機缺段 plain 沒有真頁面證據，週報按鈕的 44px 沒量出像素值，所以這兩個任務沒標完成。",
    "decide": "要不要帶著 「手機 plain 只濾掉缺的段」與「週報按鈕 44px」兩個條目仍開著進 land，或回 build 補一個缺段 fixture。",
    "risk": "缺段 plain 只有單元測試；週報 44px 只有 CSS 與探針未列出為證；themebtn 間距 6px 仍在；套件跑時沒設 FANKEEL_BROWSER。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，兩個畫面任務證據不全，要進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "測試全過、docs-check 乾淨；「手機 plain 只濾掉缺的段」與「週報按鈕 44px」兩個條目維持開著，不標完成，留待下一輪補缺段 fixture 與像素量測。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補一個只有部分 plain 段的 fixture 並量 .wk-rng 的實際高度，兩個任務才能標完成；多花一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡；三個站台已用新程式重開，兩個畫面任務與 E3 都維持未完成。"
        }
      ]
    }
  ],
  "next": "Verify 完成，測試全過，兩個畫面任務證據不全；等你選進 land、回 build 或暫停。"
}
```
