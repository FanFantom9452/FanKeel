地圖：1337 份 markdown，5 份 planned, not built，0 份 retired，440 份 undeclared（`map.js` 輸出，HEAD f85af3690）。
掃描：`survey.js projectRootsFor recordsRel COMPLETIONS_PAGE archivePlan`，source: git，skipped: 103 unreadable、1 over the size cap、1535 無宣告樣式（全為 json、yml、授權檔等非程式檔，只回報數量）。

- scripts/record.js:143-147 — `recordsRel()` 找不到 bucket 就回寫死的 `docs/90-agent/records`，已開檔確認。
- scripts/judge.js:170 — 同理回 `docs/judgements`（brief 寫 :169 差一行）。
- lib/docs.js:286-309 — `projectRootsFor` 對 `/x`、含 `..` 的路徑靜默跳過；`F:/x/y` 取 `F:` 去 stat 失敗後 `add(null)`，已開檔確認。
- scripts/judge.js:153、scripts/task.js:840、1205-1208 — 呼叫者都以 `[0] || root` 退回 registry 根，沒有任何警告。
- lib/todo.js:168 — `COMPLETIONS_PAGE` 寫死。
- lib/profile.js:23 builtin `null`，與 docs/01-guide/profile.md:36「預設 true」、settings-steps.js:301-303 說法互相矛盾，讀者回報屬實。

複核結論：
- 工作區根 `.fankeel/build` 堆積（ProjectWorkspace 415 項、Trovara 34 項）不是同一個解析問題。`lib/handoff.js:44-48` 的 `dirFor` 一律以 registry 根為底，整個工作區的任務目錄本來就都放在該根，所以不寫入 land 報告為第 2 項成因。
- `CLAUDE_PROJECT_DIR` 造成兩邊 registry 分裂（lib/registry.js:69）是另一個問題，建議不納入本任務，只在 land 報告記一行。

planned, not built: 5 份，與本任務無關
not found: 無（四個詞皆有宣告）
unknown: 第三個值的名稱（暫稱 `cited`）；audience 以外的樹，fallback 要落在哪（見下方問題）
skipped: 非程式檔與設定檔，不影響本任務的程式路徑
users: none — 無前端
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「未宣告 bucket 時出聲且寫入位置與樹一致、絕對路徑可解析、三項樹形檢查、land 三類處置」，流程都已存在於本倉庫
route: unchanged（survey,design,build,verify,land）

reads:
scripts/record.js — 143-147、207、247、663-679 三種寫入與自動 commit
lib/docs.js — 98-104 preset 的 bucket、286-323 `projectRootsFor` 與 `detect()`
scripts/judge.js — 150-175 判決寫入
scripts/archive.js — 36-66 只會 git mv 的現況
lib/stages.js — 414-416 `land.archivePlan` 的分支
lib/onboard.js — 16-46 現有檢查，要加三項的位置
lib/refs.js — 30 `resolveRef`，可重用於數引用

```json gate
{
  "plain": {
    "done": "依使用者要求逐一列出 rootFor、launchRoot、findStateRoot、resolveRoot 的全部呼叫處並分組。",
    "result": "hooks 一律先看 CLAUDE_PROJECT_DIR，scripts 在子行程沒有該變數時只看 cwd，所以分裂可在 lib/registry.js 一處處理。",
    "decide": "是否進入 design，由 design 決定 rootFor 在兩個起點不一致時要警告、統一還是拒絕。",
    "risk": "沒有實際在 hook 環境重現環境變數的值，只靠 brief 與 ls 結果推斷；station.js 與 weekly.js 的用法未深入。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel-dist : 呼叫處已查完，是否進入 design？",
      "options": [
        {"label": "Go to Design (Recommended)", "description": "接受 bounded 分類；design 在 lib/registry.js 的 rootFor 處決定兩個起點不一致時如何出聲或統一，並列入檔案表。"},
        {"label": "Stay in Survey", "description": "改為在 hook 環境實際印出 CLAUDE_PROJECT_DIR 重現後再進 design，需要另開一次 session 測試。"},
        {"label": "暫停", "description": "先停在 survey，不進入 design。"}
      ]
    }
  ],
  "next": "呼叫處已分組，進入 design 決定 rootFor 起點不一致的處理"
}
```
