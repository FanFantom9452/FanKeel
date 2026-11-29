# Verify：TODO 全表盤點

結論：這一版不能進 Land，要回 Build。快速套件仍有紅燈，渲染審查沒做完（結論是 recapture，重拍），對抗審查又找到舊數字和一個空轉的測試。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session bcdd05f8-6660-4e15-9002-a6b3fb8e316d --fast
suite: 8584 pass, 14 fail @ 9cd20bfa   (suite-fast.out，在 HEAD 之前的提交上跑的)
suite.tap（較新）：8593 pass, 5 fail；其中 tests/resume.test.js:331 仍紅（2934 超過 2880 上限）
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
suite: 0 pass, 2 fail @ f43e2398 — red at .: tests/sources-doc.test.js
```

- 「11 項紅燈已修」 — did not hold：沒有在 HEAD 重跑；resume.test.js:331 仍紅，另有 mobile.json holdUntil 一項（單獨跑會過，是偶發）。
- 標頭 360 位元組上限 — did not hold：只在 23 字的範例任務名上成立；29 字中文任務名是 408，80 字英文名是 393（lib/render.js:874-888）。
- eval 縮減後不退步 — held：我們重跑 `eval.js compare` 得 12 案「同等或更好」；但 gate-shape 與 handoff 只是被排除，沒有真正修好。
- Escape 只關最上層 — did not hold：station-ui/src/v3/pm/escape-layers.test.tsx:49-61 第三個測試空轉（`[].every(Boolean)` 恆真），拿掉 Tasks.tsx:115 的檢查測試也不會紅。
- 渲染 — 未完成：render reviewer 判 recapture。整份 config 跑到 540 秒上限被截斷；只有 v3-task 一格在資料載入後拍成，那一格沒有缺陷。H1 的 PM 明細表、標頭、Escape、圖片 alt 都沒檢查，所以不算通過。
- docs（現在已經不真）：docs/02-architecture/pipeline.md:257,492（寫 2,640，現為 2990 位元組）、docs/01-guide/scanners.md:70（寫 2,400 字元，現為位元組）。另有 lib/stages.js:859,882、lib/render.js:418、tests/render.test.js:860,880 的舊註解與數字（程式與註解，回 build）。
- fixed here: 無（沒有派 fixer；docs-check 目前自己就紅在 sources-doc.test.js）。
- adversary：推翻了上列五項，另有 lib/station-v3-tasks.js:143,178 吞掉 git 錯誤後把進度算成 0/0，與健康的空任務無法區分；lib/detail.js:849-948 的偽造檢查可被清掉 CLAUDE_CODE_SESSION_ID 繞過（程式註解已自承）。安全面 0 項。沒檢查：子代理逐字稿，所以 build 各任務「有跑過」沒查證。

reads:
.fankeel/build/task-20261129T020731/scratch/workflow-result-a9a4472a1ff6a0d68.md — 對抗審查與渲染審查的完整結果
.fankeel/build/task-20261129T020731/suite.tap — 最新套件結果（5 項紅）
lib/render.js — 標頭上限與舊註解
station-ui/src/v3/pm/escape-layers.test.tsx — 空轉的第三個測試
.fankeel/render.json — 渲染設定，重拍時要有頁面過濾或更長的 --max

```json gate
{
  "plain": {
    "done": "我們跑了快速套件與 docs-check，並派了對抗審查和渲染審查各一位。",
    "result": "套件仍有紅燈，渲染審查結論是重拍，對抗審查推翻了標頭上限、Escape 測試、舊數字等多項。",
    "decide": "要回 Build 修這些項目，還是先停下。",
    "risk": "H1 的 PM 明細表、標頭、Escape、圖片 alt 完全沒有渲染驗證；build 各任務是否真的有跑也沒查子代理逐字稿。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，這版要怎麼處理？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 修紅燈、標頭上限、空轉測試與舊數字，再重拍渲染；現在進 Land 會帶著紅燈和未驗證的 UI。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，先用有 ready 選擇器的逐頁拍法補完 v3 渲染審查，再決定要不要回 Build。"
        },
        {
          "label": "暫停",
          "description": "先停下，之後再接；目前沒有任何檔案被改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "回 Build 修紅燈與舊數字，再重拍 v3 渲染。"
}
```
