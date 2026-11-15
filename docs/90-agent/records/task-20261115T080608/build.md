# Build：交棒後卡住要大聲說（八組、19 個 task）

- lib/plantasks.js, lib/detail.js, scripts/ledger.js, scripts/task.js — 計畫可寫 `Delete:`，`deletesOf` 與各處「寫入的檔」都算進刪檔（A 組）
- lib/registry.js, scripts/task.js, lib/queued.js — `stuck` 紀錄、`task.js stuck`、收工清單的 stuck 段（B 組）
- lib/guard.js — 只放行交棒時清單上的路徑，排隊理由結尾多 stuck 出口（C 組）
- lib/stages.js, lib/stagegate.js, lib/handoff.js, hooks/gate.js, hooks/resume.js, hooks/gate-write.js — 交棒題列出刪檔清單、缺清單就拒絕、替人暫停時記一筆 stuck（D 組）
- scripts/commit.js — 交棒中沒有 git 程序時自己移除過期的空鎖並重試一次（E 組）
- lib/stop.js, hooks/stop.js, hooks/stop-failure.js, .claude-plugin/plugin.json — 交棒中 stop hook 擋三次後記 stuck 放行，新增 StopFailure hook（F 組）
- hooks/inject.js, hooks/pane*.ts, lib/station.js, lib/mobile.js, assets/station/mobile.js — 回來第一行說卡在哪，Pane 與手機交棒時也顯示離開中（G 組）
- docs/90-agent/reference/away-stops.md, registry.md, what-runs.md, layout.md 等頁與 tests/away-sim.test.js — 文件與整段模擬（H 組）

done: 八組共 19 個 task 中 17 個記為完成，f-stop 的第 3 個與 g-return 的第 3 個因為沒有 render 判定，ledger 拒絕記完成（見下）。
docs-check: 我只讀了自己動過的頁，沒有新增的 gone 或 moved；整個專案的舊 moved 清單不是這次造成的。
deferred: 以下四點我沒做，也還沒開 TODO 條目，請在收工清單處理：(1) guard 比對清單路徑時不看目前所在資料夾，先 `cd` 到別處（分開兩次指令）再 `rm src/old.js` 會刪到別處同名檔；(2) 計畫頁、focus 頁（lib/detail.js:501、assets/station/detail-html.js:389、assets/station/focus-page.js:167）不顯示 `Delete:`；(3) tests/away-sim.test.js 直接用 `deletesOf` 預設刪檔清單，沒有一次跑完真的 gate、resume、guard；(4) gate 對 judged 選項的刪檔清單檢查被跳過（很罕見）。

## 實際做了什麼

我派了約 45 位 implementer（全部 opus，各在自己的 worktree）、約 20 位 reviewer（high）和一位整支 branch 的 reviewer。每個 task 都經過 reviewer；有 finding 的先由一位 Verify reviewer 確認，之後在修補輪處理，包括 guard 的 `cd` 繞過、gate 的路徑去除會吃掉真的字、gate 只看第一個選項、stop hook 漏掉 judgement-reply、inject 把 stuck 文字原樣放進模型脈絡等。

## 沒做完或沒驗證的

- 快速 suite 在最後一個 commit（ce2a5d4ab）跑出 8680 過、6 敗，這 6 個都不是這次造成：頁數與 TikTok 文件三個、`branch-gap-design.md` 的 frontmatter 一個、TODO 索引一個，另一個是 land 的 scratch 測試（跑 suite 時別的程序命令列含 plugin 路徑，單獨跑會過，這個毛病早在 ffe1baf8a 就有）。
- 沒有 render 判定：手機的「交棒中卡住」卡片與 hooks 流程圖新增的 StopFailure 方塊，render reviewer 兩次都回 `recapture`，因為要先啟動 fixture 站台（28889）才能拍，我沒辦法啟動。我已加了 fixture 兩列與 `m-away`、`m-away-long` 兩個 render cell，但沒有看過實際畫面，也不知道 412 寬時長文字是否破版（資料已截到 120 字，CSS 沒改）。
- 手機頁只有 `awayFieldsOf` 資料層的截斷與 HTML 逸出測試；StopFailure 的真實 payload 欄位名稱（`error`、`hook_event_name`）只照計畫假設，沒對過真實事件。
- 我跳過了每組 implementer 的 prefix 全文貼上，改成只給 brief 檔路徑；footer 規則都在 brief 檔裡。
- 修補輪的 Verify reviewer 我只在第一批 finding 上跑了一次；後面各輪的 finding 我依 reviewer 描述的具體重現步驟直接修，沒有每輪再派第二位確認。
- 我沒有為這些項目建 TODO：commit 時留在 scratch 的備份檔（`*.bak`、`mut-*.js`）因為交棒中的 guard 擋住 `rm`，已列入 收工清單，land 會刪 scratch。

## 建議

進 verify：整批程式與測試已在 main，剩下的都是 verify 能一一查的清單。若不想帶著未拍的 render，也可以先留在 Build 補拍。

reads:
.fankeel/build/task-20261115T080608/build.md — 這份報告
docs/90-agent/plans/2026-11-16-away-stuck-design.md — spec 九節，verify 逐節對照
docs/90-agent/plans/2026-11-16-away-stuck-index.md — 共用介面表，跨組形狀
.fankeel/build/task-20261115T080608/suite.tap — 最後一次快速 suite 的失敗名單
docs/90-agent/reference/away-stops.md — 這次新增的處置說明
tests/away-sim.test.js — 整段模擬，只涵蓋預設清單那一步

```json gate
{
  "plain": {
    "done": "做了什麼：我派 implementer 在各自的 worktree 做完八組 19 個 task，每個都經過 reviewer，修補輪處理了 guard 的 cd 繞過、gate 只看第一個選項等問題；快速 suite 最後 8680 過 6 敗。",
    "result": "結果：17 個 task 記為完成並已進 main；那 6 個失敗都是旁邊 session 的 TikTok 文件、branch-gap 設計頁、TODO 索引與 land 的程序列表測試，不是這次造成的。",
    "decide": "要你決定：要不要在沒有 render 畫面的情況下進 verify，還是先停下來由你啟動 fixture 站台補拍手機卡片與 hooks 流程圖。",
    "risk": "還沒驗過或有風險：手機交棒卡片與 StopFailure 流程圖方塊都沒拍過畫面（f-stop 與 g-return 的第 3 個 task 因此沒記完成）；guard 不看所在資料夾的缺口、StopFailure 真實 payload 欄位都沒驗。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 交棒後卡住要大聲說，沒有 render 畫面也進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 逐節對 spec，快速 suite 剩的 6 個失敗屬於旁邊 session；手機卡片與流程圖方塊仍沒拍畫面，留在風險清單。"
        },
        {
          "label": "Stay in Build",
          "description": "停在 build，等你啟動 fixture 站台（28889）後補拍 m-away，拿到 ship 才把最後兩個 task 記為完成，多花一輪。"
        },
        {
          "label": "暫停",
          "description": "先暫停，不進 verify 也不補拍；之後再決定。任務保持在 build，沒有任何東西被丟掉。"
        }
      ]
    }
  ],
  "next": "Build 完成，等你決定是否在沒有 render 畫面下進 Verify，或先暫停補拍。"
}
```
