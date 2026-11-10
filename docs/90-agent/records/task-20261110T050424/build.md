# Build — TODO 全表盤點 11-10

五份組計畫（a-guard、b-render、c-station、d-scripts、e-docs）依索引一起跑，共 17 個任務。

- lib/guard.js、hooks/guard.js、tests/guard-*.test.js — launch 放行名單縮小並逐名測試、git 讀取放行、Edit/Write 改 profile 預答硬停、guard-15 條目改寫（A 組 3 個任務完成）
- scripts/render.js、tests/render-session.test.js、tests/render-max.test.js — 接受 `--session`、`--max` 管整次截圖（B 組 2 個完成）
- assets/station/gate-tab.js、assets/station/i18n.js — gate 頁標籤進字串表（C 組任務 1 完成，render 驗證 ship）
- lib/mobile.js、assets/station/weekly-page.css — 手機 plain 只濾缺段、週報按鈕 44px（C 組任務 2、3 程式已進 main，但 render 判定還是 recapture，ledger 未標完成）
- scripts/await.js、lib/handoff.js、lib/render.js、lib/designtraits.js、scripts/design-traits.js、scripts/task.js、scripts/why.js、兩份 design rules — D 組 6 個任務完成
- skills/fankeel-explain/SKILL.md — E 組任務 1 完成；因為 skill 有 4700 位元組上限，只寫進 plain 區塊的兩項檢查，沒有 stock-opener 與 decision-shape 兩句
- docs/90-agent/todo/ — 結案 11 筆（guard-13、guard-14、render-5、render-6、station-90、await-24、build-18、design-15、task-4、why-1、altitude-1）
- docs/README.md、reference/collisions.md、station.md、subagents.md — 修引用行號、補 Roles 表 `tests/fixtures` 一列（原本就讓整套測試紅）

done: 14 of 17 — A 3/3、B 2/2、C 1/3、D 6/6、E 2/3；快速測試 7503 通過、0 失敗
docs-check: clean（docs-moved 修 3 條，其餘 2 條交 fixer 修完）
hands: e-docs 任務 3（stage-agents-10 用 2.1.316 重跑）依你的指示沒有跑，留在 e-docs ledger 未完成，等控制端與你做完再進 gate
deferred: 手機 plain 與週報按鈕兩個任務待 render 驗證 — 沒有另開 TODO，條目 station-91、station-92 仍開著

## 判斷與沒查到的

- ruling：reviewer 都沒有 `--returned` 檔，所以 review-check 表 (b) 全顯示「no returned file」，多數 reviewer 也因唯讀 hook 無法在暫存檔上重跑突變，只靠讀程式判斷。
- ruling：A 組 ledger 原本留著同名舊計畫的完成紀錄（舊 range），用新 range 重新 init 才換掉。
- 審查發現（B1 註解、C3 舊測試、D1 標題與三頁文件、D4 app.md 句子、D6 少一個測試）我自己打開引用行確認屬實，直接進一輪 fixer，沒有再派第二位 verify 審查員；修正由我跑測試確認通過，但沒有再派 reviewer 重審那六個小修正的範圍。
- 沒查到：station-91 手機頁與 station-92 週報按鈕沒有有效的 render。三個 fixture station（28888、28889、28890）都在這些 commit 之前啟動，還在送舊程式；fixture 也沒有「只有部分 plain 段」的 gate；`tests/render-gate-plain.test.js` 需要瀏覽器，我沒跑。重新啟動站台屬於「啟動程式」，預答中會停在權限提示，所以我沒做。
- 沒查到：gate 頁 build 階段的標籤只讀了程式，沒有 render（fixture 沒有該階段的 gate）。

reads:
docs/90-agent/plans/2026-11-10-patrol-c-station.md — 任務 2、3 還沒有 render 驗證，驗證階段要補
.fankeel/render.json — m-gate-plan 與 weekly 兩個 cell 指向的 station 是舊程式
tests/fixtures/focus-station.js — 沒有缺段 plain 的 gate，要補才測得到 station-91
docs/90-agent/plans/2026-11-10-patrol-e-docs.md — 任務 3 是 Dispatch: user，尚未做
.fankeel/build/task-20261110T050424/build-g1-commit.md — 本階段最後一次 commit 區塊

```json gate
{
  "plain": {
    "done": "五組計畫共 17 個任務已做完 14 個，結案了 11 筆 TODO，快速測試 7503 通過、0 失敗。",
    "result": "guard、render、await、設計規則與 task.js 的改動都進了 main，審查找到的小問題已修。",
    "decide": "手機 plain 與週報按鈕兩個任務沒有有效的畫面驗證，要不要現在進 verify。",
    "risk": "三個 fixture 站台還在跑舊程式，所以手機 plain 與週報按鈕沒看過新畫面；用 2.1.316 重跑的那個條目留給你和控制端。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，手機 plain 與週報按鈕還沒有畫面驗證，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "14 個任務已完成並通過測試；手機 plain 只濾掉缺的段與週報按鈕 44px 兩個條目的程式已在 main，但條目仍開著，verify 階段重啟站台後補拍畫面，這兩個任務到那時才算完成。"
        },
        {
          "label": "Stay in Build",
          "description": "先重啟 28888、28889、28890 三個站台、補一個缺段 plain 的 fixture，再重拍；啟動程式要你放行，之後 build 才能把這兩個任務標完成。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，什麼都不再動；用 2.1.316 重跑的條目與兩個畫面驗證都還沒做。"
        }
      ]
    }
  ],
  "next": "Build 完成 14 of 17，等你選：進 verify、先補畫面驗證，或暫停。"
}
```
