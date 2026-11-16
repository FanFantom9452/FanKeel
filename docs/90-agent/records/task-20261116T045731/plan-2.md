docs/90-agent/plans/2026-11-16-dispatch-workflow.md — 3 tasks

1. profile 鍵與用到它的 brief — lib/profile.js, docs/01-guide/profile.md, lib/render.js, tests/render-fanout.test.js
2. script 產生器、CLI 與 await 只交一次 — lib/workflow-fanout.js, scripts/fanout.js, scripts/await.js, tests/workflow-fanout.test.js, tests/await-fanout.test.js
3. 判官、/fankeel-ask 與 fankeel skill 的文字 — agents/fankeel-judge.md, skills/fankeel-ask/SKILL.md, skills/fankeel/SKILL.md, tests/fanout-text.test.js

constraints: 10 lines, from map.md、CONTRIBUTING.md、package.json
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed（spec 寫的 `lib/fanout.js` 已經是 `lib/tracked.js:166` 用的 git-walk worker，新模組改名 `lib/workflow-fanout.js`）
intends: none（沒有鄰居撞檔）
commit: 182031326..becd01e2d（plan 與 design spec 一起進）

和 spec 不同的三處，都寫在 plan 的 Coverage 表：

- 我發現 spec 的「交接不新增機制」不完全成立。`scripts/await.js:101` 只對 build 的 group mark 取 mark 時間當 `since`，所以 survey 在 gate 回答過之後再跑時，主控 SendMessage 結果回去後會把同一支 script 再交一次。script 產生器那個 task 改一行，並用一個今天會紅的測試證明它。
- 判官的 `inflight:` 行其實寫在 `lib/render.js:989`，所以 `workflow: on` 放在那裡，`hooks/brief.js` 不用改。
- `scripts/fanout.js` 多一個 `--inflight` 參數，由 brief 填入 profile 的值，所以這支 script 不必讀 profile。

三個 task 的 Dispatch 都是 `implementer, opus, high`。原因是 architectural 類的最低線就是 opus、high（`dispatchFor`，`lib/profile.js:498`）。三個 task 的檔案互不重疊，`ledger.js groups` 把它們排成同一組、一次派出。

reads:
docs/90-agent/plans/2026-11-16-dispatch-workflow.md — 要執行的 plan，三個 task 的程式碼都寫在裡面
docs/90-agent/plans/2026-11-16-dispatch-workflow-design.md — plan 依據的 spec
.fankeel/build/task-20261116T045731/context.md — 已查證的事實，包括 lib/fanout.js 撞名與 await 的 since

```json gate
{
  "plain": {
    "done": "我把 spec 拆成三個 task，每個都附完整程式碼與測試；lint 乾淨，一位 reviewer 審過，plan 已經 commit。",
    "result": "reviewer 抓到 spec 的 lib/fanout.js 已經被別的功能佔用，所以我把新模組改名為 lib/workflow-fanout.js；我也發現 await 在重跑時會把同一支 script 交兩次，所以在 scripts/await.js 補了一行修正。",
    "decide": "要不要照這份 plan 進 build，以及交棒後是否全程照 Recommended 走。",
    "risk": "宿主會不會因為 profile 打開就開 Workflow，要到 verify 實跑才知道；Workflow 裡除了 agent 之外的全域函式沒驗過，所以 script 只用 Promise.all。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : dispatch.workflow，照這份三個 task 的 plan 進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 plan 並開始 build，之後每一站都自動選 Recommended，不再停下來問；三個 task 會一次派出，都用 opus、high。" },
        { "label": "Go to Build — 每站照問", "description": "核准 plan 並開始 build，但之後每一站的 gate 還是照常停下來問你。" },
        { "label": "Stay in Plan", "description": "plan 要改時選這個，例如不想動 scripts/await.js，或要拿掉判官那段，只做三個站。" },
        { "label": "暫停 Plan", "description": "停在 plan。plan 已經 commit，回來後從 build 接著做。" }
      ]
    }
  ],
  "next": "回來後從 build 開始：照 docs/90-agent/plans/2026-11-16-dispatch-workflow.md 一次派三個 task。"
}
```
