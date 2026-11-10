# Build 收尾

- lib/askhuman.js +5/-2 — `answersOf` 把回答修剪並把空白、換行收成一個空格，印出的追問與 gate 要的追問同字
- scripts/why.js +12/-5 — 超過 512 KB 或讀不到的頁，列在 `沒掃的：` 一行，不再靜默略過
- skills/fankeel-ask/SKILL.md +2/-2 — `record: <path>` 改稱慣例，不是被檢查的欄位
- tests/judge-followup.test.js +14、tests/why.test.js +10、tests/why-skills.test.js -1 — 回答往返測試、過大頁測試、刪掉一行空轉斷言

done: 3 of 3 — ledger 三個任務都已完成，另記三輪 fix（含這一輪 7dffaca33）
docs-check: clean（沒有 gone、moved、orphan；58 筆「無引文」只是提示，非本次造成）

做了什麼：快速測試套件在修正前是 7441 通過，修正後 7443 通過、0 失敗。整個分支（23fca86f1..905a3289e）由一位 reviewer 審過，回報 4 項，全部由一位 sonnet implementer 修掉並提交（c501f8624..7dffaca33）。沒做到的：這一輪修正沒有再送 reviewer 複審；新測試只看過修正前紅燈，沒逐一做變異驗證。

reads:
docs/90-agent/plans/2026-11-10-why-and-followup.md — 計畫與 Coverage，驗證要對照
scripts/why.js — 新腳本，驗證其輸出與 windowsHide
lib/askhuman.js — 追問問題文字的建構，gate 比對處
scripts/judge.js — followup 與 answered 子命令
skills/fankeel-ask/SKILL.md — 三個 skill 改動之一，注意大小上限
tests/judge-followup.test.js — 追問流程的測試

```json gate
{
  "plain": {
    "done": "整個分支審過一輪、4 項發現都修掉，快速測試套件重跑，docs-check 也跑完。",
    "result": "測試 7443 通過、0 失敗；docs-check 沒有失效引用；三個任務與三輪修正都已記入 ledger。",
    "decide": "是否進入 verify，由 verify 的 adversary 再看一次這輪修正。",
    "risk": "最後一輪修正沒有 reviewer 複審，新測試只看過修正前紅燈，沒做逐項變異驗證。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 整理兩份 AI 輔助軟體工程 PDF 並與 fankeel 比較，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入驗證：套件全綠、docs-check 乾淨；最後一輪修正由 verify 的 adversary 補審。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build，再送 reviewer 複審最後一輪修正，之後才驗證。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，所有變更已提交，之後再繼續。"
        }
      ]
    }
  ],
  "next": "build 完成，套件 7443 通過；等你決定是否進入 verify。"
}
```
