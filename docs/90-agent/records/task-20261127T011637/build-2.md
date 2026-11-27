# Build 收尾：Station v3

- station-ui/src/v3、lib/station-v3*.js、assets/station-v3：渲染修正兩輪、bundle 重建、askable 閘門、header 花費、files 分頁對齊、rail 可捲 (new/modified)
- lib/situation.js、hooks/guard.js、tests/guard-frontend.test.js：前端編輯守衛（K1、K2 與兩輪測試補強）
- scripts/blocks.js、tests/blocks.test.js、skills/fankeel-verify/SKILL.md：blocks 表與 --affected/--range（L1、L2，含三個警告）
- skills/fankeel-design/{SKILL,mockup}.md、profile-keys.md、skill-size.test.js：設計步驟 3 搬到 mockup.md（J2；J3 評測 9/14 對 9/14，registry 無變動）
- docs（station.md、documents.md、sources.md、layout.md、pipeline.md 等）：補 v3 路由與守衛說明；seen.md 重新產生（待 commit）

done: 全部 18 個計畫任務已建；帳本 complete 的有 A、B、C、J0b、K（2/2）、L（2/2）、J（3/3）
docs-check: 本次相關的 gone/moved 已修；剩餘為早於本建置的歷史 gone（2026-11-16/17/21 計畫與決定頁），沒有動
task-check: pass（每個任務；ban-check 11 行為既有基線）
listed: 起點就紅：ban-check 11 行（既有，未增加）
suite --fast：最後一次 8194 過、2 紅（tests/fixture-start 的埠占用與 guard 的 claim 在單獨重跑通過；seen.test.js 因 seen.md 過期，已重新產生待 commit；source.test.js 單獨重跑通過）

## 未能完成與須使用者處理
- 渲染判決：最後一次 render reviewer 為 fix/rework，F1 卡在送出（唯一等待中的 session 是無問題的過期 ask，沒有按送出以免改動真實狀態）、F3 通過。此後兩輪修正（bundle、rail 捲動、花費、askable、分頁列）未重拍，所以 D、E1、E2、F、G、H、I 的 complete 仍被擋（需 `--render` 判決 `disposition: ship, quality: ship`）。
- E1、I、J0a 的 task-check 基線檔缺：需使用者刪 task-check.json 後重跑 `suite.js --task-baseline`。
- review 概覽在真實資料上不離開骨架（review.json 超過 120 秒、docs-health 68 秒）：伺服器端慢，未修；review overview 405 KB 無 cap。
- 清單：assets/station-v2/app.css 建置後的一行改動（未 commit）、scratch/ 目錄、spend-backup.js、worktree 內 .fankeel/scratch-h3 與 station-ui/.vitest、被保留的 worktree（agent-af3a3eda8723764cb 等）。
- 已知缺口：Shell 鈴鐺無 loaded 標記（TODO）、I 的 pane F6 flow 表缺、H2 缺 docs-health 進度與「上次讀到」、H3 缺 90 天分頁、C-card 計畫文字仍寫「Measured 11-27」、hooks/pane-svg.ts:1232 與 station-v3 的中文標籤未走字串表、v3-task/v3-gate 兩列固定本機 session id、設計 design.md 說「移動」而程式碼是「新增」、K1 的 `(?![A-Za-z0-9])` 為多餘但無害、mutation 多由 reviewer 以閱讀判斷。
- 平行 session 的 neighbour 提交（359835b、205cd33）已混入同一 main。

reads:
.fankeel/build/task-20261127T011637/build-2.md — 本報告
.fankeel/build/task-20261127T011637/build-2-progress.md — 逐批更新與裁決
.fankeel/build/task-20261127T011637/design-2.md — flow 表 F1-F6
.fankeel/build/task-20261127T011637/rr/ — 最近一次真實 station 的渲染截圖
.fankeel/render.json — v3 渲染列

```json gate
{
  "plain": {
    "done": "Station v3 的十八個計畫任務都已建並審過，兩輪渲染修正與收尾文件修正也已提交。",
    "result": "快速測試 8194 過；剩 seen.md 過期一項已重新產生，另有兩個埠與 claim 測試單獨重跑通過。",
    "decide": "要不要進 Verify，並由您處理基線檔與渲染判決這兩項我無法在無人下完成的事。",
    "risk": "最後兩輪修正沒有重新渲染重拍，七個頁面任務的 complete 仍缺渲染判決；F1 因真實 session 沒有可答的問題而沒走完；review 概覽在真實資料上很慢。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Station 前端重新設計，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，由 verify 重跑渲染與測試；渲染判決、基線檔與 review 概覽太慢列在清單裡，由使用者在 verify 或收工時處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 再重拍一輪渲染並重新審；成本是多一輪 render reviewer，且 F1 仍需要一個有問題的等待中 session 才能走完。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，由您刪 task-check.json 重跑基線，並備好一個可答的關卡後再繼續。"
        }
      ]
    }
  ],
  "next": "Build 完成，等您決定進 Verify；渲染判決與基線檔待處理"
}
```
