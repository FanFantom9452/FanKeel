# Verify 報告：Station v3

結論：這一輪驗證沒過，要退回 build。渲染審查判 `fix`，對抗審查又推翻了證據表的兩列，所以不能進 audit。

本階段派出：1 個渲染審查（render reviewer）、1 個對抗審查（adversary），兩個都在同一支 workflow 裡跑完。渲染審查沒有 Write 工具，結果由 controller 存到 `scratch/workflow-result-a8f3d7cf0e4e4b999.md`。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 20e8a5f8-8952-46ed-9fc3-d05ac8782b31 --fast
# tests 8206, pass 8196, fail 2   (suite.tap；suite.json 只列出其中一個)
```

```
$ node scripts/blocks.js --range 06de0dc61..HEAD   （adversary 重跑）
gone: card-trail card-files card-diff card-chat card-dispatch card-spend   （6 行，exit 1）
```

- 快速測試通過 — did not hold。suite.tap 是 2 個失敗，不是證據表寫的 1 個：`a held port rejects well inside 60s …`（第 1783 行）和 `no frontmatter key nothing reads carries a repository path`（第 5779 行）。第二個的起因是鄰座提交 359835b30，但它在這個範圍內仍是紅的。
- blocks.js --range 可跑 — did not hold。`station-ui/src/v3/task/Tabs.tsx:166` 用 `'card-' + tab` 在執行時才組出 `data-block`，掃描器讀不到，所以 `Tabs.test.tsx:1-6` 的六行 `covers:` 什麼都沒守住。另外 v3-spend 是 0 個有守、20 個沒守（`Spend.test.tsx:1-3` 把 covers 寫到 `v3-review#…`，頁名錯了）。分母：約 60 個頁面列出，只有 v3-home、v3-list、v3-task、v3-gate、v3-review 五個有守。
- 渲染 — did not hold，判 `fix`。11 格在 1440x900 都拍到了，版面沒有溢出，但有五處卡住：
  1. 有 `ask` 在等，卻沒有題目與選項；`/station/v3/s/<id>/gate` 回 null，「全文」打開是「沒有停在關卡」。這讓 F1（回答關卡）送不出去，Q3、Q4 也答不出。
  2. 經過頁（card-trail）每個階段的花費都是「—」，缺「改的檔」欄；card-spend 的階段列對已完成階段顯示「—/還沒到」，但模型總額約 $202。
  3. 回顧頁（review）KPI 顯示落地 0、花費 $0，與首頁「今日落地 6 件」互相矛盾；重點列上方空了約 230 px，也缺 mockup 的版本下拉和涵蓋範圍標籤。
  4. v3-list 點擊間距 6px，需要 8px；列內標題靠下、數字靠上。
  5. v3-task-files 把 scratch 暫存檔列進「改的檔」。
  沒做的：users.md、--act 逐步操作、v3 的 mockup-match、--stress、--states、Pane 頁（Q8 沒拍）。render.json 沒有 v3 的 `states`，空/載入/錯誤狀態都沒拍。
- 保留：首頁第一屏、花費表（含模型單價）渲染審查認為合格。
- docs：`docs/90-agent/plans/2026-11-27-station-v3-j-staged.md:177` 連到 mockup.md，`docs/90-agent/plans/2026-11-27-station-v3-j0a-design-text.md:19` 引 `SKILL.md:232` 但檔只有 218 行（J2 搬走內容所致）；這兩項是 docs-check 的 v3 相關輸出，未重跑，因為這輪不改 docs。
- fixed here：none（沒有派 fixer；缺陷都在程式與渲染，退回 build）。
- adversary：推翻上述測試與 blocks.js 兩列。另外指出 guard（`hooks/guard.js:370`、`:523`、`lib/situation.js:144`）只要 design.md 有任何一行 `fix: <page>#<block> · Q<n> — x`，就放行所有前端編輯，沒有對照正在編輯的檔；只管 Write 與 Edit；`hooks/guard.js:543`、`:546` 兩個 catch 吞掉錯誤，situation.js 壞了守衛就靜默失效。這是風險，不是缺陷。資安：0 件。它沒查 subagent 逐字稿，所以不能說審查與突變「確實跑過」。

我沒能確認的：subagent 逐字稿、v3 打包檔與資產、scripts/station.js 與其 54 個測試；渲染審查的 mockup 對照沒跑。

reads:
- .fankeel/build/task-20261127T011637/scratch/workflow-result-a8f3d7cf0e4e4b999.md — 渲染審查與對抗審查的完整原文
- station-ui/src/v3/task/Tabs.tsx — 第 166 行 `data-block` 在執行時組出，blocks.js 掃不到
- station-ui/src/v3/task/Tabs.test.tsx — 六行 `covers:` 要改成可被掃到的寫法
- station-ui/src/v3/Spend.test.tsx — covers 寫到錯的頁名
- .fankeel/build/task-20261127T011637/verify-2-evidence.md — 要訂正的兩列證據
- .fankeel/render.json — 補 v3 的 `states` 與 Pane 頁

```json gate
{
  "plain": {
    "done": "我派了一個渲染審查和一個對抗審查，兩個都做完了，並重新核對了證據表。",
    "result": "渲染審查判 fix，對抗審查推翻了測試結果與 blocks.js 兩列證據，所以這一輪驗證沒過。",
    "decide": "要退回 build 修五處渲染問題和守衛覆蓋，還是留在 verify 補拍沒做的檢查。",
    "risk": "Pane 頁、--states、--stress 與 mockup 對照沒拍；suite 仍有兩個失敗，其中一個來自鄰座提交；對抗審查沒查 subagent 逐字稿。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : Station v3，退回 build 修渲染與守衛覆蓋，還是留在 verify？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "修五處渲染問題和 blocks.js 守衛覆蓋，修完重拍渲染；細項見報告。"
        },
        {
          "label": "Stay in Verify",
          "description": "先補沒做的檢查（Pane 頁、--states、v3 mockup-match），再決定要不要退回；問題清單不會變少，只會多看到缺陷。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段；報告和渲染結果都留著，之後可從 verify 或 build 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Verify 沒過：渲染判 fix、對抗審查推翻兩列證據，建議退回 build。"
}
```
