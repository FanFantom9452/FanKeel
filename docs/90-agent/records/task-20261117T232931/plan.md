# Plan：TODO 全表盤點

計畫索引：docs/90-agent/plans/2026-11-18-todo-patrol-index.md。共 10 組、26 個任務。計畫索引的 lint 通過；各分組計畫只剩別組負責的項目。

| 組 | 任務 | 主要檔案 | 派誰 |
|---|---|---|---|
| A task | 1 ask entry 可被接手、land 沒紀錄照放；2 換站擋下沒登記的 found:；3 新增 fankeel-todo-writer | scripts/task.js, scripts/record.js, agents/fankeel-todo-writer.md, .claude-plugin/plugin.json | sonnet ×3，依序 |
| B inject | 1 inject.js 把 ask 當沒任務；2 compact.ts 不為 ask 壓縮；3 design skill 說明 design.skill 怎麼讀 | hooks/inject.js, hooks/compact.ts, skills/fankeel-design/SKILL.md | sonnet ×3 |
| C guard | 1 遞迴搜尋四個漏洞；2 land.push 為 true 時交棒後放行，profile-keys 兩列改判一致 | lib/guard.js, hooks/guard.js, profile-keys.md, tests/hook-reads-profile.test.js | sonnet ×2，依序 |
| D stages | 1 交棒說法與 found: 規則句；2 有延後步驟不歸檔；3 閒置 5 分鐘改派新的 | lib/stages.js, skills/fankeel-land/SKILL.md, skills/registry.json, scripts/await.js | sonnet ×3 |
| E suite | 1 鎖的 EPERM 重試；2 baseline 不重跑；3 --task 核對 HEAD、乾淨的樹、tier | lib/suitelock.js, scripts/suite.js | sonnet ×3 |
| E2 ledger | 1 complete 比對 run 與起點；2 從起點讀 tier | scripts/ledger.js, tests/ledger-task-check.test.js | sonnet ×2，等 E |
| F docs | 1 兩條 TODO 改寫；2 引用行號、subagents 十八個；3 users.md Frame | docs/90-agent/todo/, reference/*.md, users.md | sonnet ×3，等其他組 |
| G prose | 1 並排頁；2、3 在 verify 由你挑一邊再寫回 | prose-compare.html, .fankeel/prose.md, 判決檔 | sonnet ×1 + 你 |
| H pane | 1 TODO 數用「條」、新字串；2 TODO 與花費圓環＋點選明細；3 底部兩列、方框、Agents 折疊、Workflow「共 $」 | hooks/pane*.ts, tests/pane*.test.js | sonnet ×1、opus ×2 |
| I spend | 1 帳號叫「週X HH:MM 重置的帳號」，重新打包 | station-ui/src/lib/spend.ts, assets/station-v2/app.js | sonnet ×1 |

不刪任何檔。審查：10 組各一個 reviewer，挑出的問題已修進 A、B、C、D、E、G、H。

```json gate
{
  "plain": {
    "done": "做了什麼：我把 20 條 TODO 和 Pane 圓環拆成 10 組、26 個任務，每組各派一個 reviewer 審過，挑出的問題都改進計畫了。",
    "result": "結果：計畫索引的 lint 通過，各組要改的檔互不重疊，也跟鄰居 session 沒有重疊；不刪任何檔。",
    "decide": "要你決定：照這份計畫進 build，以及要不要交棒讓之後的關卡都走 Recommended。",
    "risk": "還沒驗過或有風險：計畫裡的程式都還沒實際跑過；Desktop 的 Pane 能不能播動畫要到 verify 才知道；交棒的話，挑白話版那一步會記到收工清單，不會停下來等你。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照 10 組 26 個任務開工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 10 組 26 個任務，不刪任何檔；之後每個關卡都自動走 Recommended，push 和要你親手做的步驟記到收工清單。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份計畫，不刪任何檔；但 build、verify、land 每個關卡都停下來問你。" },
        { "label": "Stay in Plan", "description": "計畫還要改：直接說哪一組或哪個任務不對，改完再問一次。" },
        { "label": "暫停 Plan", "description": "計畫檔都留著，什麼都不做；next 設成「從 plan 的關卡接著問」。" }
      ]
    }
  ]
}
```
