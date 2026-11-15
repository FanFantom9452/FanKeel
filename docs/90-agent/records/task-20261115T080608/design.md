# Design — 交棒後卡住要大聲說

spec: docs/90-agent/plans/2026-11-16-away-stuck-design.md

交棒時用計畫的 `Delete:` 清單讓人預先核准刪檔、commit.js 在交棒中且沒有 git 程序時清掉過期鎖；沒路走時用 `task.js stuck` 記下卡點並顯示在 Pane 與手機；交棒中 stop hook 沒看到 stuck 就推、同站同 HEAD 第 3 次自動記 stuck 放行；StopFailure 只記成 stuck。

| file | change | dispatch |
|---|---|---|
| lib/plantasks.js, skills/fankeel-plan/SKILL.md | `Delete:` 項目與 `deletesOf` | implementer, opus |
| lib/stages.js, hooks/gate.js, hooks/resume.js, lib/registry.js | 交棒題列清單、gate 核對、存 `preanswer.deletes`、`stuck`／`spokeAt`／`nudge` 欄位 | implementer, opus |
| lib/guard.js | 清單路徑經 `allowCovers` 放行；拒絕文字加 stuck 出口 | implementer, opus |
| scripts/commit.js | 交棒中無 git 程序時刪過期鎖、`--unlock` | implementer, opus |
| scripts/task.js | `stuck` 動詞 | implementer, opus |
| lib/stop.js, hooks/stop.js | 交棒分支、3 次上限 | implementer, opus |
| hooks/stop-failure.js, .claude-plugin/plugin.json | StopFailure → stuck | implementer, opus |
| hooks/inject.js, hooks/pane.ts, hooks/pane-status.ts, lib/mobile.js, lib/station.js, assets/station/mobile.js | 回來先顯示 stuck；away 區塊認 `handoverAt` | implementer, opus |
| docs/90-agent/reference/away-stops.md | 盤點表四列 | implementer, opus |

不畫 mockup：Pane 與手機只在現有 away 區塊多一行文字、沿用 `sm-away` 樣式，沒有新畫面或版面改動；要畫的話在 gate 說。

proves it done: `tests/stop.test.js` 交棒中 `stop_hook_active: true` 且無 stuck 時回 `decision: block`（現在放行）；其餘八條見 spec 的「完成條件」。
against the map: 改動 `docs/90-agent/reference/away-stops.md`（current）的 delete 與 idle-stage 兩列，由第 9 節同步；推翻 commit 4e9d85d80「commit.js 永不刪鎖」的一半，spec 第 4 節寫明多加的程序檢查。其他 current 頁無衝突。
unverified: 「當下沒有 git 程序」是否足以保證刪鎖安全，編輯器 git 整合短暫拿鎖的情況沒量過。

```json gate
{
  "plain": {
    "done": "做了什麼：我讀了 stop、guard、registry、plantasks、commit.js 與 Pane／手機的接點，寫好 spec，把判決的四件事拆成九組改檔。",
    "result": "結果：計畫多一種 Delete 項目，交棒題列出要刪的檔讓你核准；沒路走時用 task.js stuck 記下並顯示在 Pane 與手機；交棒中 stop hook 最多推 3 次；StopFailure 只記錄。",
    "decide": "要你決定：同不同意這個做法進 plan，包括交棒中、沒有 git 程序時讓 commit.js 自己刪過期鎖。",
    "risk": "還沒驗過或有風險：編輯器的 git 會短暫拿鎖，所以「沒有 git 程序」是否夠安全沒量過；Pane 與手機只多一行字，所以我沒畫 mockup。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意這個做法進 plan 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照 spec 拆計畫：預先核准刪檔、交棒中清過期鎖、task.js stuck、stop hook 推 3 次、StopFailure 只記錄。"
        },
        {
          "label": "Stay in Design — 刪鎖的安全檢查",
          "description": "留在 design 改刪鎖的條件，例如只刪超過 30 分鐘的鎖、或改成只印指令不刪；其他部分不變。"
        },
        {
          "label": "Go to Plan — 刪鎖先不做",
          "description": "其餘照 spec 進 plan，commit.js 維持只印刪鎖指令；卡在鎖檔時改由 task.js stuck 記下要你打的那一行。"
        },
        {
          "label": "暫停 Design",
          "description": "停在這裡，spec 與這份報告都已存好；回來後從 design 的 gate 接著做。"
        }
      ]
    }
  ],
  "next": "進 plan：依 spec 九組改檔拆成計畫，標出可平行的組。"
}
```
