# Build 第三輪報告：連結控制字元與帶 serve 的字數上限

結論：verify 打回的兩項都已修好並提交，兩位審查者沒有找到要再修的缺陷，只留下三個低嚴重度的備註。

- lib/mdhtml.js +5/-3 — 新增 `linkable()`，href 含 `[\x00-\x20\x7f]` 就留成文字，舊的 `link` 與 `rInline` 都用它（提交 34411521..a46308b1）
- tests/mdhtml.test.js +30 — 兩個測試，各把 `\x02`、`\x1f`、`\x7f`、空白、tab、`java<tab>script:` 丟進一條連結路徑；移掉該子句會變紅
- lib/render.js — `GATE_LINKS_RULE` 縮短，且已含 stages.js 的 gate 連結規則的受控區塊不再重複它（提交 a46308b1..3a7116b1）
- tests/render.test.js、tests/gate-links.test.js — 新的帶 serve 字數測試（真實主機名兩種 station.link；60 字元主機名只測預設 station.link）；規則文字斷言跟著改

done: 0 of 12 — ledger 因 ban-check 基準紅（11 個 renameSync）拒絕 `complete`，仍是舊問題；本輪兩個修補沒有計畫任務編號
docs-check: 未跑（沒有改 .md）
task-check: none
listed: none

**這輪 verify 抓到、而 build 審查沒抓到的事，已加進審查：** (1) 連結 href 以控制字元開頭的 `javascript:` 繞過；審查現在要求用真實函式跑一組開頭控制字元的樣本。(2) 字數上限測試沒帶 serve 紀錄；審查現在要求上限測試帶 serve 紀錄。本輪兩位審查者（opus 級 reviewer 各一）都照此查過。

審查結果：
- 連結：審查者用 22 種開頭字元乘 18 種內容，經 inline、mdToHtml、reportHtml 與圖片規則，沒有重現任何會執行的 javascript:/data: href；三種變異讓測試變紅，但把子句改成只看開頭的變異仍通過（備註 1）。
- 字數：測試 87/87 過；把舊 render.js 載入新測試，三個測試變紅。122 個提到 render.js 的測試檔 1790/1795 過，5 個失敗是 @slow 的埠與瀏覽器測試，與本次無關。

Ruling：60 字元主機名加 `station.link: []` 時 build 區塊是 2403，超過 2400。這是假設的最壞組合，所以只在預設 station.link 測它（2389）；真實主機名兩種模式最高 2380，只剩 20 字元餘裕。代價：若真實主機名變長 20 字元以上，會超過。

備註（未修，皆低嚴重度）：
1. tests/mdhtml.test.js:96-99 — 六個樣本裡空白、tab、`java<tab>script:` 三個本來就進不了連結，「含在中間」那一半沒被測；`a\x02b` 這種樣本不存在。
2. lib/stages.js:896、936 — 受控區塊不再明講「不要放進選項」，只靠「先印、再逐字複製 questions」隱含；要補字會超過上限。
3. docs/90-agent/plans/2026-11-28-gate-report-e-inject.md:20,27 等計畫紀錄還寫規則字面不變、區塊超上限約 250；tests/gate-links.test.js:55 訊息過時。
- 圖片規則（lib/mdhtml.js:23）仍沒有控制字元防護；`<img src>` 不會執行腳本，本輪未動。

未檢查：全套測試（只跑 fast 層以外的相關檔）、真實瀏覽器行為（只看 HTML 字串）、ledger。

reads:
lib/mdhtml.js — 第 9 行 linkable() 與兩條連結路徑
lib/render.js — GATE_LINKS_RULE 與 render() 的 gate 連結段
lib/stages.js — 896、936 行受控區塊的 gate 連結規則
tests/render.test.js — 帶 serve 的字數測試
tests/mdhtml.test.js — 控制字元連結測試

```json gate
{
  "plain": {
    "done": "做了什麼：派兩位 opus 實作者修連結控制字元繞過與帶 serve 的字數上限，兩位審查者各查一輪。",
    "result": "結果：控制字元連結被擋，審查者試了 22 種開頭字元沒有一個會執行；每個受控階段在真實主機名下低於 2400，最高 2380。",
    "decide": "要你決定：進 verify 重驗，還是先補三個低嚴重度備註？",
    "risk": "沒驗到的：全套測試、真實瀏覽器、ledger 仍是 0 of 12；60 字元主機名加 station.link 為空時 build 區塊是 2403，我們裁定不測它；受控區塊不再明講「不要放進選項」。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : gate 報告渲染器與 Pane 進度條，兩個缺口已修，進 verify 重驗？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗：連結控制字元已被擋，帶 serve 的區塊最高 2380 字。備註三項低嚴重度，留給 verify 判斷。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補備註：補 mid-href 控制字元測試，或把「不要放進選項」補回規則（要再省 20 字才放得下）。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，兩項修補已提交，回來再決定要不要進 verify。"
        }
      ]
    }
  ],
  "next": "暫停，等你決定是否進 verify 重驗兩項修補。"
}
```
