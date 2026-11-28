# Verify 報告：gate 報告渲染器與 Pane build 進度條

結論：快測全過，但對抗審查找到一個要回 build 修的安全洞（報告連結可帶控制字元繞過 javascript: 檢查），另有一個字數上限的缺口要你決定。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session dcd8776b-55b5-4194-9ffb-5c9a7a807f21 --fast --root F:/ymlab/fankeel
suite: 8331 pass, 0 fail @ 34411521 — workers: 31 — halved for 2 other active sessions
```

```
$ node -e "reportHtml('[x](\x02javascript:alert(1))')"   （在 worktree 的 lib/mdhtml.js）
"<p><a href=\"\u0002javascript:alert(1\">x</a>)</p>"
```

- 快測 8331 過 0 失敗 — held（只跑 fast 層；沒設 FANKEEL_BROWSER，suite 提醒渲染測試用預設瀏覽器）
- 12 個任務的程式都在 fk/dcd8776b — held 11 項；任務 11 的檔案清單列了 hooks/pane-status.ts，但沒有任何提交改它（群組計畫寫它是唯讀），屬計畫文字與實作差異，不是缺功能
- 渲染審查第四輪 ship、F1、F2 走完 — held（r4-* 截圖存在，我們沒重跑；紀錄自承「捲到第 4 行」沒看到）
- station.link 為空時 build 區塊低於 2400 — did not hold in full：測試沒帶 serve 紀錄，有 serve 時 lib/render.js:395-401 會多加 gate 連結行，審查者量到 2436（預設 station.link 為 2422）。程式註解說這是刻意的，但實際只要 station 在跑就超過上限
- 表格框有 aria-label — held（lib/mdhtml.js:198，內容是「表格：」加全部欄名，測試斷言它）
- 報告連結安全 — did not hold：lib/mdhtml.js:121 的 SCHEME 檢查讓開頭帶 \x02 之類控制字元的 javascript: 通過，瀏覽器會把它當 javascript:；station 沒有 CSP。我自己跑過，確認輸出如上。舊的 link 函式（lib/mdhtml.js:15，從 judgepage 原樣搬來）有同樣問題，所以不是本次新增，但現在報告頁會用到
- 上游規則：upstream.js 回 none，沒有上游表
- docs: docs-check 有大量提醒（build 報告說約 200 條，多為行號偏移），沒逐條對 BASE 比，不能說是本次造成；沒有指認出本次改動讓哪一頁變假
- fixed here: none（沒有 docs-only 修正，沒有 commit file）
- adversary: 一個 reviewer（sonnet）。擊破兩項 → build：(1) 控制字元繞過 javascript: 檢查（已自行重現，可信，未再派 opus 確認者）；(2) 帶 serve 時 build 區塊超過 2400 字
- 未檢查：ledger 仍 0 of 12（ban-check 基準紅，TODO suite-13）；assets 內 v2/v3 打包檔未逐行讀；adversary 沒讀 subagent 逐字稿；全套（非 fast）沒跑

reads:
lib/mdhtml.js — 第 15 與 117-122 行的連結檢查，要加掉開頭控制字元
lib/render.js — 395-401 行 gate 連結行與 2400 上限的關係
tests/render.test.js — 字數測試要帶 serve 紀錄
tests/mdhtml.test.js — 加控制字元連結的測試
.fankeel/build/task-20261127T211413/build-2.md — 上一輪報告

```json gate
{
  "plain": {
    "done": "做了什麼：跑了快測，重現並確認對抗審查指出的連結安全洞，核對 12 個任務與渲染紀錄。",
    "result": "結果：快測 8331 過；但報告連結開頭帶控制字元就能繞過 javascript: 檢查，build 區塊在 station 運作時也超過 2400 字。",
    "decide": "要你決定：先回 build 修這兩項，還是接受風險直接進 Audit？",
    "risk": "沒驗到的：全套測試、docs-check 的 200 條提醒、打包檔、ledger 仍是 0 of 12；安全洞舊碼就有，但報告頁現在會顯示不可信文字。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : gate 報告渲染器與 Pane 進度條，安全洞與字數缺口要先修嗎？",
      "options": [
        {
          "label": "Back to Build",
          "description": "回 build 修連結檢查（拒絕開頭控制字元，並加測試），再處理 build 區塊帶 serve 時超過 2400 字；修完再驗。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補跑全套測試或逐條查 docs-check 提醒後再決定。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；報告連結的 javascript: 繞過仍在，station 沒有 CSP，點開惡意報告連結會在 station 網域執行腳本。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在這裡：交棒後不能自動回 build，兩個缺口（連結控制字元繞過、帶 serve 時超過 2400 字）留給你回來決定。"
        }
      ]
    }
  ],
  "next": "暫停，等你決定是否回 build 修連結控制字元繞過與 2400 字缺口。"
}
```
