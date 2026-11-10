fankeel map — 2027 markdown files, 6 planned not built, 503 retired, 432 undeclared (HEAD 111fff12d)

fankeel survey — 3913 files, matching: why, askhuman, answered, askuserquestion; source: git
skipped: 1 over the size cap, 1561 with no pattern for their extension
excluded: 503 archive, 3 plan, 111 decision, 660 report files

- lib/askhuman.js:17-18 — 分支外 與 OUTSIDE_DECISION 兩個常數；`:127` decisionOf 只要有一列 outside 就回「第二次 /fankeel-ask 帶 --record」這句文字，沒有任何可執行的東西。
- scripts/judge.js:222-247 — answered 只印 `decision:` 與 `page:`，不印問題組，所以「分支外」之後主控得靠自己讀 skill。
- skills/fankeel-ask/SKILL.md:35-37、117-120 — 第 3b 步與 Not a defect 表寫著「只有自由文字或分支外的回答才換來第二次 /fankeel-ask」，要改的就是這幾句。
- tests/askhuman.test.js:177 與 tests/judge-page.test.js:244-247 — 兩處把現行分支外的字串釘死，改動時要跟著改。
- lib/docsearch.js:13-14 — 全文搜尋已有，但 `SEARCHED = ['reference','decision']` 是常數，why.js 要把角色清單改成呼叫端傳入（判決第 5 節）。
- docs/90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md:265-270 — 成功準則：四詞重放前 20 筆至少中 3、不派模型、5 秒內；`:207-262` 是輸出格式（多詞取交集、路徑加 git log --follow、其他詞加 git log -i --grep、最新在前、結尾兩行）。
- scripts/ 已有 54 支腳本，沒有 why.js；`survey.js why` 的宣告命中都是無關的 CSS／函式，沒有現成的歷史查詢。

planned, not built: 6 頁（map 所列）；其中與本任務有關的只有 docs/90-agent/plans/2026-11-10-agent-shell-residue.md，它屬另一件事（render 殘留程序），不在本任務範圍，本任務不碰 lib/reap.js、scripts/render.js、tune.js。
not found: why.js（不存在，要新增）；「分支外」的可執行分支（不存在）。
unknown: 分支外時「照原 pick 做」「先不做」要不要也記進判決檔；我建議只由主控自行處理、不再寫第二個 `## 人類的回答`（因為 answered 一份判決只能答一次，`scripts/judge.js:230`）。
skipped: 1561 個無宣告樣式的檔案與 .playwright-mcp 記錄檔：和本任務無關，沒有派 reader，只報數字。
users: none — 這兩件都是指令列與 skill 文字，沒有前端畫面（使用者已指定不改監控站畫面）。
considerations: stops=none; away=n; neighbours=none
class: bounded — 兩件都落在已存在的流程上（judge.js answered 與 docsearch 搜尋），沒有新子系統；why.js 是新指令但不改任何現有介面，answered 多印一組 questions 是加法。使用者的結果句：「分支外的回答不再要使用者手打指令」與「查歷史不再要花一次判官」。
route: unchanged

我沒有做的事：沒有跑 why.js 的重放（它還不存在）；沒有派 reader，因為範圍只有 4 個檔案加 1 個 skill，我都親自開過行號。兩件合併成一個任務，發版 minor（0.195.0 → 0.196.0）。

reads:
docs/90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md — 第 5 至 7 節是 why.js 的輸入、輸出、成功準則
lib/docsearch.js — 要抽出角色清單參數，station 預設不變
lib/askhuman.js — 分支外的 decision 與新增問題組的位置
scripts/judge.js — answered 要印 questions
skills/fankeel-ask/SKILL.md — 第 3b 步與 Not a defect 表
tests/askhuman.test.js — 現行分支外字串的測試

```json gate
{
  "plain": {
    "done": "我讀了第二輪判決、lib/docsearch.js、lib/askhuman.js、scripts/judge.js 與 fankeel-ask 的 skill，確認這兩件事各自要動哪幾個檔案。",
    "result": "判為 bounded：why.js 是新增的獨立指令，分支外改動只是讓 answered 多印一組問題；沒有現有介面被拿掉。",
    "decide": "是否同意以 bounded 路線進設計，並把兩件事放在同一個任務、版本升 minor。",
    "risk": "why.js 的命中行規則（頁名命中但內文沒有該詞時顯示哪一行）判決留給設計站；重放四詞前 20 筆至少中 3 的準則要到 build 才能真測。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 兩件合併為 bounded 任務，進設計嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 分類與兩件合併做、minor 版本；設計站會定 why.js 的命中行規則，以及分支外之後 answered 印出的問題組內容。"
        },
        {
          "label": "Stay in Survey",
          "description": "認為範圍或分類不對（例如要把 why.js 與分支外拆成兩個任務）；請說明要怎麼拆。"
        },
        {
          "label": "暫停",
          "description": "先到這裡，不進設計；任務與這份 survey 報告保留，之後可從設計接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "bounded 路線：新增 scripts/why.js，並讓分支外的回答由腳本印出問題組"
}
```
