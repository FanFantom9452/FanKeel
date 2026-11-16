# design — 交棒任務在 profile 下自己走完 land

approach: guard 的硬停判斷多收一個 `extra = {values, sessionId}`，由新的 `landAllows(kind, data, extra)` 在 `land.integration: merge` 且 stage land 時放行 `land.js merge`、`git merge main` 與本 session 自己的 `land.js clean`；land 鎖改到 `land.js release` 才放；`land.js clean` 交棒中先自證再刪；文字（deny、stuck、wrap-up、land SKILL.md）跟著說清楚；新 decision 頁記下「人當下的話 > profile > 交棒預答 > hook 預設」。

| file | change | dispatch |
|---|---|---|
| lib/guard.js | `NOTE_VERBS.task` 加 `stuck`；`PROFILE_KEY` 加 `land.integration`/`land.push`；新 `landAllows`，接在 :932 的 merge 與 delete allow；`preanswerHit`/`preanswerStop`/`stopReason` 收 `extra`；deny 文字說哪一層擋、什麼解除 | implementer, sonnet |
| hooks/guard.js | :186-190 留下 profile `values`，連同 `payload.session_id` 傳進去 | implementer, sonnet |
| scripts/land.js | 新 `release` 動詞放鎖；被鎖時印 `wait.js --for <id8>` 一行；`clean` 交棒中自證（merge done、branch 是 main 祖先、main 上 suite 綠、worktree 乾淨），否則排隊並回 `not cleaning while away — <項>`；成功印 `proved:`/`look back:` 行，clean 成功也放鎖 | implementer, sonnet |
| scripts/version.js | :229 不再放鎖 | implementer, sonnet |
| hooks/wrap-up.js, hooks/gate.js | `spokeAt` 晚於 `handoverAt` 時不說 "The user is away"，改說交棒中照 Recommended 走 | implementer, sonnet |
| scripts/task.js, lib/stages.js | 說明文字：land 的合併照 `land.integration` | implementer, sonnet |
| skills/fankeel-land/SKILL.md | 交棒段落；合併後測試改 `suite.js --session <id> --tree <main>`；merge→升版→`task.js land`→suite→`release`→clean 的順序 | implementer, sonnet |
| docs/03-decisions/2026-11-16-handover-profile-order.md（新）+ plan-handover.md:25 例外 | 記下順序與兩個例外 | implementer, sonnet |
| tests/guard-preanswer.test.js, tests/land.test.js, tests/guard-split.test.js | 三份判決 Summary 列的 14 條會失敗測試與對照組；`land.test.js:192` 的 "not waiting" 重釘 | 同各自實作的 implementer |

proves it done: profile-priority §5 的 8 條與 cleanup-lookback §4 的 6 條今天紅、改完綠；§6/§4 對照組保持綠；全套 suite 綠。

against the map: docs/03-decisions/2026-11-11-plan-handover.md（補例外，不推翻 :22）；docs/99-archive/2026-11-14-land-log-design.md:23（鎖蓋到升版之後，符合原理由）。

unverified: `suite.js --session <id> --tree <main>` 對有 worktree 的 session 是否寫出主線的 `tree` 與 `sha`——plan 第一個任務先寫定性測試；不過就改用 land-log 的 `test` 行由 `release` 寫。

spec: plan bucket（下一站寫）

合併三份判決時定下的四個寫法：
- 判決一 C 的 `stuck` 放行走 `NOTE_VERBS`，不比照 :563 的豁免。
- 判決二「clean 在交棒中仍 deny」由判決三 §4 的對照組取代。
- `preanswerHit`、`preanswerStop`、`stopReason` 共用一個 `extra = {values, sessionId}`。
- 判決三 (c) 先寫定性測試。
- 截圖（被忽略的 worktree 檔）不搬，跟 worktree 一起消失（使用者已答）。

```json gate
{
  "plain": {
    "done": "我把三份判決合成一個做法，列出要改的九組檔案和要寫的測試。",
    "result": "guard 照 profile 放行 land 的合併和自己的清理，land 鎖等到測完才放，清理前先證明成果已在主線上。",
    "decide": "你要決定是否接受這個做法，接受後下一站把它拆成 plan 任務。",
    "risk": "suite.js 加 --tree 指向主線時會不會寫出可查的紀錄，我還沒驗證，所以 plan 的第一個任務先寫一條測試確認，不行就改用 land-log 記錄。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 交棒任務在 profile 下自己走完 land，接受這個做法嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受這個做法：照 land.integration 放行合併和自己的清理，鎖到 land.js release 才放，clean 先自證，寫決策頁。"},
        {"label": "Stay in Design", "description": "沒有還開著的決定；三份判決的選擇和截圖不搬都已由你答過。選這個表示你想改做法的某一處。"},
        {"label": "暫停 design", "description": "先停在這裡，next 設成「回來從 plan 接手：照 design.md 拆任務」。"}
      ]
    }
  ],
  "next": "回來從 plan 接手：照 design.md 拆任務"
}
```
