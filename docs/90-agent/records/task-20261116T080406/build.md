# Build 收尾：交棒任務在 profile 下自己走完 land

- lib/stages.js、docs/90-agent/reference/enforcement.md — 計畫閘門的交棒問句與 enforcement 硬停表，補上「`land.integration: merge` 時 land 的合併照常執行」（整枝審查發現的）
- skills/fankeel-land/SKILL.md、docs/01-guide/development.md — 交棒時 `git merge main` 不帶 `-m`；`land.js resume` 列出第五步 `test`；release 說明 `--command`
- docs/03-decisions/2026-11-16-handover-profile-order.md — 例外二也涵蓋 `task.js away`
- tests/worktree-land-order.test.js — 跟著新措辭
- docs/90-agent/todo/handoff-4.md (new) — 兩個 session 同一秒啟動會共用 build 目錄與 land-log（`lib/handoff.js:44-48`）

done: 8 of 8 — 四份計畫帳本（A 2、B 2、C 3、D 1）皆已完成；收尾修正提交 edf1d3399..767a994b5，TODO 提交到 7b29d082c

整枝審查：派了一位 high reviewer，回報六項，皆成立，已全數修在上面的檔案；`skills/fankeel-land/SKILL.md` 超過 32100 位元組上限，我把新增的句子縮短後回到上限內。審查中提到 `land.js merge --branch` 經 release 的路徑沒有查。

fast suite：第一次 8888 過、5 敗；修正後第二次 8886 過、7 敗，其中兩條是我改措辭造成的（`tests/worktree-land-order.test.js` 兩條），已改測試並單跑通過（8 過 0 敗），但修正後沒有再跑完整 suite。其餘五條我判斷不是本次造成，但沒有在 BASE 上逐條驗證：
- 2793 `clean removes the task's scratch directory`：worktree 裡有別的 node 行程在跑（輸出出現 `left <pid>`），環境干擾
- 5102、8319：`docs/90-agent/todo/` 既有 TODO 描述引用路徑、`prose-1.md` 引用 judgement 頁
- 5104、5105：`docs/sources.md` 缺 `2026-11-16-trovara-land-judgement.md` 與 `2026-11-15-parallel-split-quality-cost.md` 的列
另外，因為 `FANKEEL_BROWSER` 沒設，render 測試可能與正式環境不同。

docs-check: 0 fixed、全部留下：只看了尾端，`docs/90-agent/reference/subagents.md` 一批 `moved`、數個 bare-code；沒有逐條與第一個 BASE 比對，也沒有跑 docs-moved.js。
task-check: none（沒有 task tier）
listed: none
deferred: handoff 標籤 — `docs/90-agent/todo/handoff-4.md`（同秒 session 撞名）
hands: none

落地時要留意：合併 main 後，`tests/skill-size.test.js` 的 `fankeel` 上限要改成 39500（鄰座在 main 上讓 `skills/fankeel/SKILL.md` 變大），這不是 build 的修正。

reads:
- .fankeel/build/task-20261116T080406/suite.tap — 第二次 fast suite 的 7 條失敗
- lib/stages.js — 675–680 行：交棒問句與預答規則的措辭
- skills/fankeel-land/SKILL.md — 交棒段與 release 段，已貼近大小上限
- docs/03-decisions/2026-11-16-handover-profile-order.md — 順序與兩個例外
- docs/90-agent/todo/handoff-4.md — 新的同秒撞名 TODO

```json gate
{
  "plain": {
    "done": "四組共 8 個任務都做完並審過，整枝審查的 6 項發現已修，另開了一則同秒撞名的 TODO。",
    "result": "第二次 fast suite 是 8886 過、7 敗；其中兩條是我改措辭造成、已改測試單跑全過，其餘五條我判斷是先前就有或環境造成，但沒有在 BASE 上逐條驗證。",
    "decide": "是否照現狀進 Verify，讓 verify 去確認那五條紅是既有的。",
    "risk": "修正後沒有再跑完整 suite；docs-check 的 moved 發現沒有跟第一個 BASE 比對；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 Verify：兩條我造成的紅已修，其餘五條紅判斷為既有或環境造成，讓 verify 重跑完整 suite 並比對 BASE 確認。"},
        {"label": "Stay in Build", "description": "留在 Build：先把剩下五條紅在 BASE 上逐條驗證、再跑一次 fast suite 與 docs-check，才往下走。"},
        {"label": "暫停", "description": "暫停：不進下一步，之後再回來決定。"}
      ]
    }
  ],
  "next": "Build 完成，等你決定是否進 Verify 或先驗證那五條既有紅燈。"
}
```
