# Audit — TODO 三段驗收（task-20261128T145612）

結論：這次改動留下 6 處已經不成立的文字與一段死程式，5 處已修並 commit（34ba77fa7）；兩處有日期的決策紀錄照原樣留著。另記兩條 TODO。

```
node scripts/docs-check.js   （package.json 是 fankeel，跑 worktree 的 scripts）
3929 markdown files；moved/past-end 引用沒有一條指向這次改過的檔案，全是舊的位移
suite: 1 pass, 1 fail @ c9836bf2 — red at tests/sources-doc.test.js（基底就紅）
```

```
node scripts/residue.js
1 worktree already merged: .fankeel/worktrees/fa24b020 (fk/fa24b020)
10 spent agent branches worktree-agent-*，git branch -D 可清
.fankeel/build/ 245.2M；scratch roots 7 + 1；空目錄 .fankeel/build/2026-10-09-build-verify-ab
```

```
knip --dependencies · deptry
knip 沒裝（npx 拒絕下載 knip@6.49.0）；deptry 沒裝
```

```
node scripts/docs-audit.js
50 reference 落後程式、20 份計畫看似已落地（沒有一份是這次的）、1211 份不在 docs/README.md、155 對頁面描述同一段程式
```

- lib/todo.js:35-39 — `DONE_LINE`／`hasDoneLine` 已無正式呼叫者，註解說「條目用一行寫完成條件」不再成立 → 已刪，含 export；tests/pane-survey.test.js:235 改比對字面 regex
- scripts/todo.js:187-188 — `--body` 拒絕訊息沒講三段 → 已改成 `## 要做的`／`## 驗收`／`## 不算完成`
- scripts/todo.js:11 — 檔頭把 `done` 的 `--session` 寫成可選，和 USAGE（:148）不合 → 已照 USAGE 改
- docs/90-agent/reference/registry.md:873 — 要 implementer 寫「完成條件：」一行 → 已改成三段；tests/todo-reference-wording.test.js:39 同步改
- scripts/todo-check.js:323、lib/todo.js:25-27、hooks/pane-status.ts:753、hooks/pane-survey.ts:182 — 舊寫法的提示與註解 → 已改
- docs/03-decisions/2026-11-25-pane-todo-tab.md:16、docs/03-decisions/2026-11-13-todo-gap.md:19 — 有日期的決策，照原樣留

adversary: 一位 fankeel-reviewer（opus，唯讀）— 上面 6 處；沒有反駁 skills／agents／lib/stages.js 的現況
clean: skills/、agents/、docs/90-agent/reference/todo.md、lib/stages.js 注入規則；todo-check 76 條 0 問題；`todo.js lint --all` 76 條 0 failing

found:
- `todo.js done` 收偽造的 session 對話紀錄（lib/detail.js:783-806、lib/todo.js:896-905）— todo-12
- lint 讓「補一支擋繞過的測試」的 ready 條目寫不出：現有測試已綠被拒、新測試檔不存在也被拒，todo-12 因此被寫成 decision 並代填了一句你沒說過的 `user:` — todo-13

測試：相關測試檔 339 個、336 過，3 個失敗裡 1 個是這次 registry.md 修正造成、已改綠（tests/todo-reference-wording.test.js 4/4），另 2 個是 `template-first-design` 判決檔，基底就紅。整套快測試這輪沒重跑。

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit 與 todo-check，派一位審查者找不再成立的地方，修了 5 處並 commit，另記兩條 TODO。",
    "result": "這次改動沒有留下壞掉的引用；死掉的 DONE_LINE 刪了，舊寫法的訊息與文件都改成三段；相關測試只剩基底就紅的 2 個。",
    "decide": "是否進 land；兩條新 TODO（偽造對話、補測試條目寫不出）留給你之後選規則。",
    "risk": "整套快測試這輪沒重跑；knip 和 deptry 沒裝；todo-12 那句代填的 user: 還在，要等 todo-13 選完規則再改。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : TODO 三段驗收，5 處不成立已修、兩條 TODO 已記，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "接受這 6 處發現與處理方式；land 會跑整套測試、升 minor 版本、merge 進 main 並更新 plugin。"},
        {"label": "Stay in Audit", "description": "沒有待決的事；留下只能再派審查者多看一輪。"},
        {"label": "暫停", "description": "先停在 audit；next 記成 audit 完成、待進 land。"}
      ]
    }
  ],
  "next": "audit 完成，待進 land"
}
```
