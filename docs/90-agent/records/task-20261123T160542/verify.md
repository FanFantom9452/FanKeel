# 驗證報告：handoff-upstream（TODO handoff-5）

結論：有兩項沒過，要回 build。第一，規格 §8 要求的冷讀重跑沒有抓到 MISSING（跑了兩次都是 0）；第二，design 的冷讀檢查只看回覆檔存不存在，沒有看內容。快速 suite 7511 過、0 敗，腳本比對（`negations`）則確實抓到 23 筆 MISSING。

```
$ node scripts/suite.js --session 3afce359-... --fast --root F:/ymlab/fankeel
suite: 7511 pass, 0 fail @ eff4ebee
```

```
$ node scripts/upstream.js negations --upstream <判決107> --upstream <判決108> --product tests/fixtures/upstream/ask-4-draft.md | grep -c MISSING
23     （含 rejudge.md:138 「一題多選」）
$ 同一指令，product 換成現行 docs/90-agent/todo/ask-4.md
13     （rejudge.md:138 不再出現）
```

```
$ upstream.js brief ... 後派 fankeel-reader（sonnet），回覆存檔，upstream.js tally <reply> --upstream ...
第 1 次：cold read: 0 MISSING, 1 CHANGED, 0 bad cite
第 2 次：0 MISSING, 3 CHANGED（reply 原文，未再存檔 tally；rejudge.md:138 沒出現）
```

並列對照：原冷讀 21 MISSING／7 CHANGED（handoff-5 記 16／7）；本次重跑 0／1 與 0／3。

- 完成條件：判決→TODO、TODO→survey、design、verify 的檢查都有程式或 skill — held（檔案存在，測試過）。
- 「重跑證明新檢查至少抓到一類漏寫」— did not hold 於冷讀：reader 兩次都沒回 MISSING，spec §8 要求 MISSING 大於 0 未達成。只有機械比對 `negations` 抓到（23 筆）。reader 回 0 的原因我沒查：可能是 brief 比原冷讀簡短，也可能 reader 把「一張圖一題單選」當成已涵蓋。
- design 檢查的力道 — did not hold：task.js:1109-1112 只驗 `upstream: cold read: N MISSING, N CHANGED — <path>` 格式與回覆檔存在，不讀檔、不重跑 tally、不要求 0 MISSING；`cold read: 0 MISSING, 0 CHANGED — 任一存在的檔` 就放行，tests/task-upstream.test.js 也抓不到（沒做 mutation）。
- 留給 verify 的第 1 點：docs/02-architecture/layout.md:137 的 scripts 列沒有 `upstream.js`，lib 列沒有 `lib/upstream.js` — 頁面不完整，屬 layout，依 skill 回 build。
- 留給 verify 的第 2 點：skills/fankeel-design/SKILL.md:303 說印出 `words` 就要冷讀，task.js:1090 `if (!up.judgements.length) return null` 只在有判決時才擋 — 兩邊不一致，確認屬實，回 build 擇一統一。
- todo.js `new --from` 可能誤擋（adversary 提示 23 筆 MISSING 多為零碎關鍵字如「靠」）：未實跑，列為風險。
- 沒做 mutation、沒做拿掉分支看變紅的檢查。
- docs: docs/02-architecture/layout.md:137（缺新腳本）；docs-check 輸出的舊頁問題與本任務無關，沒有指向本任務檔案的行。
- fixed here: none（沒有 commit 檔）
- adversary: reviewer 1 位；兩列擊破 → build：(1) 冷讀沒抓到已知漏寫；(2) task.js:1111 只驗檔存在。另一點關於 todo.js:155-162 誤擋風險，未實跑。Security：0 findings。

reads:
scripts/task.js — 第 1055-1115 行 upstreamRefusal，要補讀回覆內容或重跑 tally
docs/90-agent/plans/2026-11-24-handoff-upstream-design.md — §3、§8 冷讀要求與重跑標準
.fankeel/build/task-20261123T160542/scratch/reply.txt — 第一次冷讀回覆
tests/task-upstream.test.js — 缺少壞回覆檔的案例
skills/fankeel-design/SKILL.md — 第 303 行 words-only 規則
docs/02-architecture/layout.md — 第 137 行補新腳本

```json gate
{
  "plain": {
    "done": "我跑了快速 suite（7511 過、0 敗）、腳本比對（23 筆 MISSING）、兩次 reader 冷讀重跑，也派了一位 adversary。",
    "result": "冷讀重跑兩次都是 0 MISSING，沒達到規格要求；design 的檢查只看回覆檔存不存在。",
    "decide": "是否回 build 補冷讀檢查的力道、統一 words-only 規則、補 layout.md，再重跑冷讀。",
    "risk": "沒做 mutation；reader 為何回 0 沒查明；todo.js new --from 可能誤擋，未實跑。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 換手｜細節一層層流失，冷讀重跑沒抓到 MISSING，回 build 修嗎？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build：讓 design 檢查讀回覆內容並重跑 tally、統一 words-only 規則、補 layout.md，並調整冷讀 brief 後重跑；完成條件目前沒達成。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，我再重跑冷讀幾次、查 reader 為何回 0，再決定要不要回 build。"
        },
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；冷讀重跑未過、design 檢查可被空回覆繞過會帶進去。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 verify 報告接手。"
        }
      ]
    }
  ],
  "next": "冷讀重跑 0 MISSING 未達規格，等你決定回 build、留在 verify 或暫停"
}
```
