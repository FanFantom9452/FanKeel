# Verify 第三輪：連結控制字元與帶 serve 的字數上限

結論：兩個被打回的缺口都已補好，可以進 audit；這輪沒有派 adversary，也沒有跑真實瀏覽器，這兩項要你知道。

```
$ npm run test:fast   (在 worktree 內，suite.js 找不到註冊項目，改直接跑它包的指令)
ℹ tests 8346 / ℹ pass 8336 / ℹ fail 1
✖ a held port rejects well inside 60s and names EADDRINUSE (31042ms)

$ node --test tests/render.test.js tests/mdhtml.test.js tests/gate-links.test.js
ℹ tests 101 / ℹ pass 101 / ℹ fail 0

$ node scripts/docs-check.js
（輸出只讀到結尾說明文字，沒有列出壞掉的引用）

$ node -e "mdToHtml / reportHtml 丟 12 種 href"
\x02javascript:x、\x1fjavascript:x、\x7fjavascript:x、空白開頭、java<tab>script:、java\x01script:x、data:  -> 全部留成文字
/a\x02b（中間控制字元）-> 留成文字；https://ok.example/a、/ok.md -> 正常成連結
```

- 控制字元開頭的 `javascript:` 不再變成連結 — held（mdToHtml 與 reportHtml 兩條路都實跑過）
- 中間含控制字元的 href（備註 1 的缺口）— held：`/a\x02b` 留成文字，是行為正確；只是 tests/mdhtml.test.js:96-99 的樣本沒涵蓋這一半，測試不夠強但程式對
- 受控區塊帶 serve 時低於 2400 — held：render.test.js 等三個檔案 101/101 過；build-3 報最高 2380，我沒有自己重算數字，採它的報告
- 60 字元主機名加 `station.link: []` 為 2403 — 未重驗，沿用 build 的裁定（假設最壞組合）；代價是主機名再長 20 字元就會超
- 「不要放進選項」字樣被拿掉 — 屬實：規則現在只靠「先印、再逐字複製 questions」隱含，我認為是低風險的措辭損失
- 全套 fast 層 — 8336 of 8346 過，1 個紅（EADDRINUSE 的連接埠測試，另 9 個被 @slow 跳過）。它與本次改動無關，疑與仍在跑的 28905/28906 fixture 伺服器有關，但我沒有把它關掉重跑來證實
- ledger — 0 of 12，原因是既有的 ban-check 基準紅（11 個 renameSync）；我沒有用 ledger 驗，改看 git：main..HEAD 共 26 個提交，a46308b 與 3a7116b 的 diff 都讀過
- docs: none（本輪只動 lib 與 tests；計畫紀錄 docs/90-agent/plans/2026-11-28-gate-report-e-inject.md:20,27 還寫舊的規則字面與超上限約 250，tests/gate-links.test.js:55 訊息過時，屬低嚴重度，歸 build 或 audit）
- fixed here: none
- adversary: 沒派。原因是本輪只重驗兩個已被 adversary 抓到、已有重現樣本的修補，我直接實跑樣本；因此「測試能否變紅」只有 build 審查者的變異報告（三種變異變紅、「只看開頭」的變異仍過）當證據，我沒有自己再跑

沒檢查到：真實瀏覽器；ledger；那個紅的連接埠測試的根因；圖片規則（lib/mdhtml.js:23）仍沒有控制字元防護，`<img src>` 不會執行腳本，未動。

reads:
lib/mdhtml.js — 第 9 行 linkable() 與兩條連結路徑
tests/mdhtml.test.js — 96-99 行樣本沒涵蓋「中間含控制字元」
lib/stages.js — 896、936 行受控區塊的 gate 連結規則
.fankeel/build/task-20261127T211413/scratch/fast.txt — fast 層完整輸出，紅的在第 2237 行

```json gate
{
  "plain": {
    "done": "我重驗了兩個被打回的缺口：實跑 12 種連結樣本，並跑完 fast 層測試與三個相關測試檔。",
    "result": "結果：控制字元連結都留成文字，相關測試 101 of 101 過，fast 層 8336 of 8346 過，唯一紅的是連接埠測試。",
    "decide": "要你決定：進 audit，還是先補測試樣本與計畫紀錄的過時文字？",
    "risk": "沒驗到的：真實瀏覽器、ledger、沒派 adversary、那個紅的連接埠測試的根因，以及 60 字元主機名加空 station.link 的 2403 字案例。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 兩個缺口已重驗，進 audit？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：兩個修補都實跑驗過；已知殘留是低嚴重度，包括測試樣本沒涵蓋中間控制字元，與一個疑似無關的連接埠測試紅。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：派 adversary 與真實瀏覽器再驗一輪，或先關掉 28905/28906 伺服器重跑紅的測試。"
        },
        {
          "label": "Back to Build",
          "description": "回 build：補 tests/mdhtml.test.js 的中間控制字元樣本、更新計畫紀錄的過時文字。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，證據都寫在這輪驗證報告裡，回來再決定。"
        }
      ]
    }
  ],
  "next": "暫停，等你決定是否進 audit。"
}
```
