# Verify 第二輪報告 · gate 圖真實測試四問題

結論：上一輪退回的兩件事都修好了，但 render reviewer 判 412 寬的 gate 板子要修才能出貨，所以建議退回 build 一次。快速測試從 5 個失敗降到 4 個，剩下的都不是這條分支造成的。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 960fee83-c9aa-4f7f-882d-da21686deba5 --fast
suite: 8020 pass, 4 fail @ 37131d35 — still red: tests/enforcement-handover.test.js, tests/skill-size.test.js, tests/source.test.js, tests/tmp.test.js
```

```
$ node --test tests/source.test.js
actual: [ 'scripts/why.js — groupHits', 'scripts/why.js — citedBy' ]
```

- 上一輪 `design.md:5` 的 upstream 路徑造成的 `source` 失敗 — held，已消失，`source` 只剩舊的 `scripts/why.js`。
- 剩下 4 個紅測試不是這條分支造成 — held。對手用 `git diff main...HEAD`（37 個檔）核對過：分支沒碰 enforcement-handover 的頁面、tmp 的 `bench-foreign-runner`、`why.js`；`skill-size` 失敗的是 `fankeel-ask`（15482 位元組，上限 14400），分支只調了 `fankeel-plan` 的上限。
- `fixture-start` 的 `gate.board` 斷言 — held，對手實跑 2 pass；第一次跑曾因 port 被占用而紅，單獨重跑通過。
- render 1600 寬 — held：11 組都在、標題完整、svg 寬 723.12px、沒有重疊或溢出。
- render 412 寬 — did not hold：pane 開在 80%、靠左，只露出約 57% 的寬度，E1 標題被截，G、C、D、I、J 看不到，手機首屏只見約一半的組；「符合畫面」按鈕一按就能看全，但新使用者不會知道。render reviewer 回 `disposition: fix`、`quality: polish`，判為出貨前要修 → build。
- `lib/board.js:139` 的 `pele.lastError` 靜默退回 — did not hold（低）：pele 載入失敗只存進欄位，除了測試沒人讀，退回後沒有任何痕跡。設計允許退回，所以是低嚴重度；可選修 → build。
- security 與其他靜默 catch — 對手沒找到問題。
- docs: none。`docs-check` 只列舊的 bare-code 與 gone 項目，都不在這條分支。
- fixed here: 無。
- adversary: `lib/board.js:139` 靜默退回 → build（低、可選）；其餘擊破的只有 render reviewer 的 412 寬板子被裁 → build。我已自己開 `lib/board.js:139` 看過，沒另派確認者。

沒查到的事：render reviewer 沒讀 `design.md` 與 `users.md`，所以沒做 data-block 對照、流程走查與 mockup 比對，也沒拍 base，無法說 412 的問題是不是新造成的；它另提的 a11y（tap 間距 3 到 4px）只在載入畫面上跑過。板子是 fixture 檔複製，不是 `lib/gateboard.js` 產生的。上一輪留下的 `lib/stages.js:672` 的 `short` 說法仍未驗證。我這輪另外跑的第二次 suite 沒等結果，以第一次為準。

reads:
station-ui/src/components/Board.tsx — 412 寬時開在 80% 靠左，改成開啟時符合畫面
station-ui/src/components/GatePage.tsx — board-pane 的提示文字只有滑鼠說法
lib/board.js — 139 行 pele.lastError 靜默（可選）
.fankeel/build/task-20261126T160536/scratch/rr/m/render.png — render reviewer 拍的 412 寬樣子
.fankeel/render.json — f-gate-board-412 的 ready 選擇器要改成 `[data-block="board"] svg`

```json gate
{
  "plain": {
    "done": "我跑了快速測試（8020 過、4 失敗）、docs-check，並派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。",
    "result": "上一輪的兩件事修好了，剩下 4 個紅測試與分支無關；但 412 寬時板子右側被裁、首屏只見約一半的組，render reviewer 判為出貨前要修。",
    "decide": "你要決定退回 build 修 412 寬的板子開啟方式，還是接受現況進 audit。",
    "risk": "render reviewer 沒讀設計檔，沒做 mockup 比對也沒拍 base；pele 載入失敗仍然沒有痕跡；板子是 fixture 檔，不是產生路徑畫出來的。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : gate 圖真實測試四問題，412 寬板子被裁要修，退回 build 嗎？",
      "options": [
        {
          "label": "Back to Build",
          "description": "板子在 412 寬時改成開啟就符合畫面，並把提示文字改成觸控說法；順手可讓 pele 載入失敗留下痕跡，修完回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再補讀 design.md 做 mockup 比對並拍 base，確認 412 寬的問題是不是新造成的。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；手機首屏只看得到約一半的組，要使用者自己按「符合畫面」。"
        },
        {
          "label": "暫停 Verify (Recommended)",
          "description": "先停在這裡，等你決定：這輪 build 已退回過一次，再退回 build 要由你親自選。"
        }
      ]
    }
  ],
  "next": "verify 第二輪完成，412 寬板子被裁，決定退回 build 或進 audit"
}
```
