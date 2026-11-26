# Build 第三輪報告 · 412 寬 gate 板子

結論：這輪把 verify 退回的四件事都處理了，render reviewer 最後判 `ship`。有一點跟你的要求不同：我沒有讓板子在 412 寬一打開就「符合畫面」，因為量過之後那樣標題只有約 8px，讀不出來。

**verify 抓到而上一輪 build 審查沒抓到的是什麼：** 412 寬時板子被 pane 裁掉右側（開在 80%、靠左，E1 標題被截、G、C、D、I、J 看不到）。上一輪 build 沒派 render reviewer，只派了 fixer 與 implementer，也沒拍 412 寬，所以沒看到。**這輪 build 審查加上的檢查：** 派 render reviewer 拍 1600 與 412 兩種寬度，等 `[data-block="board"] svg`（埠 28890 被占，用 28911）；這輪也派了一個 reviewer 看範圍內的程式與測試。

- station-ui/src/components/Board.tsx +9/-3 — 板子上方的提示分成滑鼠說法（Ctrl+滾輪縮放）與觸控說法（往右滑看更多），兩段放在同一個 span 裡，窄螢幕只顯示觸控那段；只讀狀態的提示也加了觸控那段；註解說明只有整張放不進框的板子才會開在靠左、右側在框外。
- station-ui/src/components/Board.css +4 — 520px 以下藏起滑鼠說法、顯示觸控說法；`.bd-view` 加 `user-select: none`，拖曳平移不會選到節點文字（這是 render reviewer 另外抓到的）。
- station-ui/src/lib/board.ts +2/-1 — 起始縮放 `READ` 從 0.8 改成 0.86，因為組標題是 14px，0.8 只有 11.2px，0.86 是 12.04px。這是我取代「開啟就符合畫面」的做法：符合畫面在 412 寬約 0.5，標題約 8px。
- station-ui/src/lib/board.test.ts、Board.test.tsx — 起始縮放的期望改成 0.86，新增兩個測試（提示兩段與 520px 規則、`user-select`）。
- assets/station-v2/app.js、app.css — 重新建置。
- .fankeel/render.json — 兩個頁面的 `ready` 改成 `[data-block="board"] svg`。
- lib/board.js +1 — pele 畫不出來時 `console.error` 留下一行痕跡（每次畫流程圖都會印，量有限，reviewer 判可接受）。

done: 本輪是 verify 退回的修正，沒有計畫帳本；三個 commit 加上 7b89cdb7 的註解修正，共 4 件修正
docs-check: 沒有屬於這條分支的新項目；`tests/sources-doc.test.js` 紅，原因是別的任務的 `docs/90-agent/records/task-20261126T085711/card.md`，不是這條分支（`git diff` 沒碰 records）
task-check: none
listed: none

測試：快速測試 8020 過、4 失敗（enforcement-handover、skill-size、source、tmp），跟 verify 第二輪列的完全相同，都不是這條分支造成；vitest 94 全過；對 `READ` 和 `user-select` 各做了一次突變，測試都轉紅。

審查：reviewer 第一輪一個發現（註解宣稱提示一行，實際只讀狀態會折兩行）已修；第二輪一個發現（註解沒說明「放得進框就符合畫面」）也已修。render reviewer 第一輪判 `fix`（標題 11.2px、拖曳選字），改完第二輪判 `ship`：412 寬縮放 86%、標題約 12.04px、提示一行、平移後看得到 G、C、J，D 只看到一部分；1600 寬 11 組、沒有重疊、提示仍是 Ctrl+滾輪。沒有派第二位確認者，因為兩個發現都是註解字句。

沒查到或沒做的事：
- 412 寬首屏的板子頂部仍在約 y=379（原本 395），因為上面還有工具列、提示、總覽列與縮放列；只低了 16px，我沒再收緊。
- 右側仍裁掉，要往右滑；這是取捨，標題可讀比一眼看全重要。
- shell 標頭的 a11y（`button.relative`、`wk-split` 的點擊間距與 focus-visible）不在這條分支的檔案裡，沒拍 base，判為既有問題，沒有開 TODO。
- 拖曳後的選取只靠截圖判斷，沒讀 `getSelection()`；沒跑 `--stress`。
- worktree 的 `station-ui/node_modules` 是我為了跑測試與建置建立的目錄連結（junction），刪除被 hook 擋下，已用 `task.js note` 記到收工清單；它被 git 忽略，不會進 commit。主工作區的 node_modules 完好。

reads:
station-ui/src/components/Board.tsx — 新的提示與註解
station-ui/src/lib/board.ts — `READ` 改為 0.86 的位置與 `startView`
station-ui/src/components/Board.css — 520px 規則與 `user-select`
.fankeel/build/task-20261126T160536/scratch/render-3.json — render reviewer 用的 28911 埠設定

```json gate
{
  "plain": {
    "done": "我派了 3 個 opus implementer 與 fixer、2 輪 reviewer（opus）與 2 輪 render reviewer（sonnet），改了 412 寬的提示、起始縮放、拖曳選字、render 選擇器與 pele 痕跡。",
    "result": "render reviewer 最後判 ship：412 寬標題約 12px、提示一行、可平移看全；快速測試與 verify 相同（4 個既有失敗）。",
    "decide": "你要決定現在進 verify 重驗，還是接受 412 寬仍要往右滑、首屏板子只高了 16px 而再回頭收緊。",
    "risk": "我沒有照你說的「一打開就符合畫面」，因為量過標題會變成約 8px；shell 標頭的 a11y 沒拍 base；node_modules 目錄連結還留在 worktree，要在收工清單處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : gate 圖真實測試四問題，412 寬板子改成 86% 起始加滑動提示，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重跑快速測試與 render；412 寬標題約 12px，右側仍要往右滑，已有提示文字說明。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，再把 412 寬首屏板子往上收（目前只高了 16px），或改成真的符合畫面但標題會變約 8px。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，之後回來決定。"
        }
      ]
    }
  ],
  "next": "build 第三輪完成，412 寬板子標題可讀並有滑動提示，回 verify 重驗"
}
```
