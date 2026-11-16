# build close

- lib/render.js +1/-1 — judge brief 的 "Answer once" 句補上 `Workflow returned:` 例外
- docs/90-agent/reference/subagents.md +1 — judge 段落補 `fanout.js ask` 路徑（另有 docs-moved 的行號改寫）
- 另 5 個頁面（profile.md、collisions.md、registry.md、station.md、survey skill）— docs-moved 改行號

done: 3 of 3 — ledger
docs-check: 12 fixed and 2 left (`station.md:1304`、`subagents.md:602`、`todo/model-3.md:12` 的符號已不在原處，非本次改動造成；bare-code 為舊決策頁)
task-check: none
listed: none
deferred: `lib/stages.js:882` 的註解仍寫「stage agent 只能用 Agent 扇出」，編輯被另一個 session 的 claim 擋下，待 claim 釋放後改

未解：fast suite 8 項紅，其中 `skills/fankeel/SKILL.md` 超過 byte 上限（39399 > 38900）是本次 dispatch.workflow 段落造成的；要把 `tests/skill-size.test.js:18` 的上限調到 39500，但該檔被另一個 session（192385dd）claim，三次都被擋，我沒有強制清除。其餘 7 項（tiktok-sources.md 未追蹤檔造成的索引／事實檢查等）來自鄰居的未提交檔案，不是本次改動。

whole-branch review：reviewer 回報 5 點，已修 1（brief 例外句）、2（subagents.md）；3 被 claim 擋下；4 是 dist 尚未安裝新版，`task.js profile set dispatch.workflow true` 在原始碼可用、在 dist 要等 release 才認得；`ask` 作為 fanout.js 的 stage 字詞確認可用。

reads:
- lib/render.js — judge brief 兩行（約 1000-1005）
- tests/skill-size.test.js — 上限待調整的一行
- .fankeel/build/task-20261116T045731/build-2-g4-2026-11-16-dispatch-workflow-commit.md — 待提交的兩個區塊

```json gate
{
  "plain": {
    "done": "三個 task 都完成並審過，整支 branch 也審過，修了 judge brief 的矛盾句與 subagents.md。",
    "result": "dispatch.workflow 開關、fanout 腳本與 await 交棒都在，相關測試全過；fast suite 仍紅 8 項。",
    "decide": "要不要先進 verify？skill-size 測試的檔案被鄰居 claim，所以上限晚點才能調到 39500。",
    "risk": "skill-size 測試因本次新增段落而紅；lib/stages.js 的過時註解沒改；dist 版尚未含新 key，要等 release。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : dispatch.workflow，skill-size 上限被 claim 擋住，怎麼處理？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify；skill-size 上限調整記到收工清單，等 claim 釋放後由 land 前補上。fast suite 會帶著一項本次造成的紅進 verify。"},
        {"label": "Stay in Build", "description": "留在 build，等 tests/skill-size.test.js 的 claim 釋放後把上限調成 39500，再重跑 fast suite。"},
        {"label": "暫停", "description": "先停在這裡，什麼都不動。"}
      ]
    }
  ],
  "next": "等 skill-size.test.js claim 釋放後調上限並重跑 fast suite"
}
```
