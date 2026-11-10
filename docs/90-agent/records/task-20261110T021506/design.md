# design — why.js 與 ask 分支外追問（第二版）

approach: 新增 `scripts/why.js`，沿用 `lib/docsearch.js` 的頁面清單（角色改由呼叫端傳入），掃現行與歷史文件、ask 的 brief 與 `git log`，最新在前，每筆帶上下各一行與任務紀錄連結；分支外的回答改由 `judge.js answered` 印兩題追問，答案用 `judge.js followup` 寫回判決檔，`pendingFor` 認得「等追問」，gate 照原文檢查。

判決：docs/90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md（pick R，使用者答「叫 session 查就好」）；第一輪 docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md。第一版的 gate 使用者選 Stay in Design，要求：追問進原文檢查、why.js 四項全加、重問時先讓使用者補一句。

## 1. why.js

- 用法 `node scripts/why.js <詞或路徑>... [--limit 20] [--project <dir>]`，不派模型。
- 頁面：`docsearch.pagesOf(dir, ['reference','decision','archive','plan','report','todo'])`；station 呼叫不帶第二參數，仍只搜 reference 與 decision。另讀 `.fankeel/build/ask/*-brief.md`（未提交，種類 brief）。
- 命中：每個詞都出現在該頁的路徑或內文（不分大小寫）才算；多詞取交集。
- 命中行：內文第一個含第一個詞的行，`path:line` 加該行（截 120 字），下面縮排印上一行與下一行（各截 120 字，空行略過）；只有路徑命中、內文沒有時，顯示 `path:1` 與頁標題，不印前後文。
- 日期：檔名的 `YYYY-MM-DD` 或 `task-YYYYMMDD`，否則 frontmatter 的 `judged`／`date`，否則 `git log -1 --format=%cs -- <file>`（只對命中的頁跑），未追蹤的檔用 mtime。
- 種類：reference→現行、decision→決策、archive→封存、plan→計畫、todo→TODO、brief→brief；report 依所在目錄：judgements→判決、records→紀錄，其餘→報告。
- 任務紀錄連結：commit 訊息帶 `Fankeel-Task: <id>` 且 `docs/90-agent/records/task-<id>/` 存在時，該列尾加 `→ docs/90-agent/records/task-<id>/`；TODO 頁 frontmatter 有完成 commit 時，該列尾加 `→ <sha>`。
- git：詞是已追蹤的路徑時跑 `git log --follow --format='%cs %h %s%n%(trailers:key=Fankeel-Task,valueonly)' -- <路徑>`；其餘詞跑 `git log -i --all-match --grep=<詞>...`（每詞一個 `--grep`，同格式）。commit 一行一筆，種類 commit，無前後文。
- 排序：頁、brief 與 commit 混在一起，日期新到舊；同日頁在前。上限 `--limit`（預設 20），結尾印 `還有 N 筆沒列`（N>0 時）與 `沒掃的：聊天裡的決定`。
- 不做：監控站畫面（使用者選「叫 session 查就好」）。

## 2. ask 分支外的追問

- `lib/askhuman.js`：`OUTSIDE_DECISION` 改為 `分支外 — 照 questions: 追問`；新增 `followupOf(rows, file)`，回兩題：
  - 第一題 header `判官 追問`、問句 `你的回答「<答案>」不在判官給的選項裡，要怎麼辦？`，選項 `帶我的回答重問判官 (Recommended)`（主控寫第二份 brief，第一行 `record: <file>`，自己呼叫 fankeel-ask，再派一位判官）、`照原 pick 做`（把你的回答當成判官假設的選項）、`先不做`（判決留在檔裡，stage 不照它改）。
  - 第二題 header `判官 補充`、問句 `若重問，還要補充什麼給判官？`，選項 `沒有要補充 (Recommended)`（第二份 brief 只帶你剛才的回答）、`我要補充（寫在 Other）`（你寫的字原樣進第二份 brief 的 Question 段）。
- `scripts/judge.js answered`：分支外時在 `decision:` 後多印 `questions: <JSON>`；其餘情況輸出不變。
- 新 verb `judge.js followup --session <id> --record <judgement.md> --answers <path|->`：只收分支外且還沒有 `## 追問` 的判決；把兩題的回答寫成 `## 追問` 段（`followup: <ISO>`、選擇、補充）並印 `decision: 重問 — 寫第二份 brief｜照 pick:｜先不做`。其他情況 exit 1 不寫檔。
- `askhuman.pendingFor`：除了尚未回答的判決，也回「`## 人類的回答` 的 decision 是分支外、還沒有 `## 追問`」的判決，questions 是 `followupOf` 的兩題；`hooks/gate.js:417` 不用改，原文檢查自動涵蓋追問。
- `skills/fankeel-ask/SKILL.md`：第 3b 步改為「分支外時原文問 answered 印的 questions，答案交給 `judge.js followup`；decision 是重問，就自己帶 `--record` 與補充寫第二份 brief、呼叫本 skill」；Not a defect 表那列改為「由使用者打的 `/fankeel-ask`，或使用者在追問裡選的重問」；寫 brief 前先跑 `why.js` 加一句。
- `skills/fankeel-survey/SKILL.md:330-339` history lens：reader 多跑 `why.js`。兩處都不是每輪注入。

## 3. 測試

- `tests/why.test.js`：暫存 git repo 夾具，驗交集、只路徑命中顯示標題、前後文各一行、日期排序、`--limit` 與「還有 N 筆」、`git log --grep` 的 commit 列與 `Fankeel-Task` 連結、brief 列、reference 標「現行」、station 預設角色不變。
- `tests/askhuman.test.js:177`、`tests/judge-page.test.js:244-247` 跟著新字串改；新增：answered 分支外印 `questions:`、非分支外不印；followup 寫 `## 追問` 並印 decision、第二次 followup exit 1；`pendingFor` 對分支外未追問的判決回兩題、追問後回 null。
- 驗收（verify 站實跑）：在本 repo 跑 `why.js pane-12`、`update_plan`、`pstack`、`karpathy`，答案頁或 commit（判決第 6 節）四中至少三在前 20 筆，每次 5 秒內。

| file | change | dispatch |
|---|---|---|
| scripts/why.js、tests/why.test.js | 新增 | implementer, sonnet |
| lib/docsearch.js | `pagesOf(dir, roles)` 匯出，預設 SEARCHED | implementer, sonnet（同 why.js） |
| lib/askhuman.js | 新字串、`followupOf`、`pendingFor` 認追問 | implementer, sonnet |
| scripts/judge.js | answered 印 questions、新 verb followup | implementer, sonnet（同 askhuman） |
| tests/askhuman.test.js、tests/judge-page.test.js、tests/judge-followup.test.js | 改字串、加測試 | implementer, sonnet（同 askhuman） |
| skills/fankeel-ask/SKILL.md、skills/fankeel-survey/SKILL.md | 3b、Not a defect、brief 前跑 why、history lens | implementer, sonnet |

proves it done: why、followup、pendingFor 的新測試現在失敗，做完通過；本 repo 四詞重放四中至少三。
against the map: `docs/90-agent/reference/station.md:1456` 說站內搜尋只開 reference 與 decision——預設不變，不衝突；沒有其他現行頁描述分支外流程。
unverified: 現行文件加進來後，`guard.js` 這類常見詞會不會讓前 20 筆被現行頁佔滿，要到 verify 實跑才知道。
spec: .fankeel/build/task-20261110T021506/design.md

```json gate
{
  "plain": {
    "done": "我依你選的三項改了 design：why.js 加任務紀錄連結、現行文件、ask 的 brief 與前後文；追問改兩題並寫回判決檔。",
    "result": "追問的答案由新的 judge.js followup 寫回，pendingFor 因此認得等追問的判決，gate 的原文檢查不必改 hooks/gate.js 就涵蓋它。",
    "decide": "是否同意這個第二版進 plan。",
    "risk": "現行文件加進來後，常見詞可能讓前 20 筆被現行頁佔滿；四詞重放要到 verify 才實測。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : why.js 與分支外追問照第二版做法，進 plan 嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "plan 照 design.md 第二版拆三組 task：why.js、追問與 followup、兩個 skill。"
        },
        {
          "label": "Stay in Design",
          "description": "why.js 預設不掃現行文件、改成加旗標才掃，避免常見詞被現行頁佔滿；或其他要改的地方。"
        },
        {
          "label": "暫停",
          "description": "先停在 design；design.md 保留，之後從 plan 接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
