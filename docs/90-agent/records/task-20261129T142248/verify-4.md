結論：第四輪有兩個測試弱點、一個畫面問題，fast suite 又有一個測試紅（tests/pm-gate-render-rows.test.js），建議退回 build；我沒查那個紅是不是這輪造成的。

```
$ cd station-ui && npx vitest run src/components/Work.test.tsx
Tests  38 passed (38)
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 75b346b5-... --fast
worktree 裡跑：suite: no active entry for 75b346b5-... under ...\worktrees\75b346b5
改在主 checkout 跑：suite: 8746 pass, 1 fail @ 9d06bff8 — still red: tests/pm-gate-render-rows.test.js
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
逾 3 分鐘轉背景（b8ryw3yfv），交棒前仍無輸出，沒有結果行可引用
```

- fast suite — did not hold：8746 過、1 紅（tests/pm-gate-render-rows.test.js）→ build，TAP 在 .fankeel/build/task-20261129T142248/suite.tap
- Work 測試 38 個全過 — held（我自己重跑）
- 兩個新測試各自紅綠 — 部分 did not hold：adversary 指出換分頁捲到頂的測試只改 `tab`，拿掉 `sel?.id` 依賴仍會綠（Work.test.tsx:484；依賴在 Work.tsx:516），也沒驗 ref 掛在 `.wk-pane`；tone title 測試確實會紅，held
- 還原乾淨 — did not hold：`proto.scrollTo = had` 在原本沒有 scrollTo 時留下值為 undefined 的自有屬性，而不是刪掉（Work.test.tsx:492）
- 只改了 build-4 列的 6 個檔、沒有 node_modules 進 git、bundle 與原始碼一致 — held（adversary 讀 diff；build 用 Bash 改檔的越界沒有留下額外改動）
- 透鏡 silent-failure、comment、security — 都是 0
- 畫面：render reviewer 全頁重審回 `disposition: fix`、`quality: polish`；populated、empty、error 三態 1600x1000 版面與 a11y 都空，walk F1、F2 ok，Tab 三下到得了分隔條。但分隔條焦點環蓋住約 3px 內容（x 約 297–300）→ build。loading、base、stress 沒拍。
- card-wait 被標為「新增」：交棒代答已定保留，只剩把它畫進 mockup；d-changes 在每個狀態都顯示 fixture 的 404，檔案清單未驗證；empty 狀態沒有 回答/展開 控制，tone title 只有副行是紅色，需確認是否本意。
- docs: 無法確認（docs-check 未跑完）；本輪只改 .tsx、.json、fixture，沒有 .md 頁
- fixed here: none
- adversary: 換分頁捲到頂的測試改 `sel?.id` 也不會紅；scrollTo 還原留殘屬性 → build；分隔條焦點環壓內容 → build

沒檢查到的：docs-check 的結果、那個紅是否由本輪造成；adversary 沒跑 vitest；base 圖、loading 狀態。

reads:
station-ui/src/components/Work.test.tsx — 484 行起的捲到頂測試與 492 行的還原
station-ui/src/components/Work.tsx — 516 行的捲到頂 effect
station-ui/src/components/Work.css — 分隔條焦點環
.fankeel/build/task-20261129T142248/render-ship-4.md — 上一輪 render 結論

```json gate
{
  "plain": {
    "done": "第四輪驗證：重跑 Work 測試 38 個全過，adversary 讀完整個 diff，render reviewer 全頁重審；fast suite 8746 過 1 紅，docs-check 沒結果。",
    "result": "adversary 找到兩個測試弱點，render reviewer 回 fix：分隔條焦點環壓住約 3px 內容；其餘版面與 walk F1、F2 都 ok。",
    "decide": "要退回 build 補這三點，還是接受現況進 audit。",
    "risk": "docs-check 沒有結果；loading 與 base 沒拍；d-changes 檔案清單在 fixture 是 404，未驗證。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 任務卡第四輪，兩個測試弱點與焦點環蓋 3px 內容，退回 build 補還是進 audit？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Audit", "description": "進 audit：帶著兩個測試弱點與焦點環壓內容的問題，fast suite 有一個測試紅、docs-check 沒有結果；風險是這些留到 audit 才被擋。" },
        { "label": "Back to Build", "description": "退回 build：捲到頂測試補 sel?.id 與 ref 位置的檢查、scrollTo 還原改成刪除、分隔條焦點環畫進欄距內；補完再驗。" },
        { "label": "Stay in Verify", "description": "留在 verify：等 docs-check 跑完並查那個紅是否由本輪造成，把結果補進報告再決定。" },
        { "label": "暫停 (Recommended)", "description": "先停在 verify：我建議之後退回 build 補兩個測試弱點、焦點環壓內容與 pm-gate-render-rows 測試紅，因為這些是已確認的缺口；這一輪不再自動退回。" }
      ]
    }
  ],
  "next": "暫停；建議之後退回 build：補捲到頂測試、scrollTo 還原、分隔條焦點環，並查 pm-gate-render-rows 紅。"
}
```
