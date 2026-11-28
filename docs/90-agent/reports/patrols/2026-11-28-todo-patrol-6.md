---
status: decision
last_verified: 2026-11-28
---

# TODO 全表盤點第六輪（11-28）：Pane 回到上一版圖形、任務卡改成改動地圖、設計來源與規則落地

一句話：這輪把 survey 判成 do now 的條目，加上你在 survey 關卡要做的任務卡兩條，拆成 12 組 34 個任務；你在 plan gate 交棒，之後每個 gate 由交棒代答選 Recommended；34 個任務都已 commit（5c1ebf32b..da80d83d1，47 個 commit），完整 suite 綠，但帳本沒有任何一個任務登記完成，因為任務前就紅的 ban-check 擋住 `complete`。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-28-todo-patrol-6-index.md` 與同日的十二份分組計畫。新舊 Pane 對照圖在 `.fankeel/build/2026-11-28-pane-compare/full/compare3.png`（未 commit）。

## 做了什麼

- Pane 總覽：上方保留 v3 關卡區（倒數、題目、已等幾分），下方回到上一版的圖形：路線點、ctx／5h／7d 長條（auto-compact 灰線、5h 與 7d 配速刻度、7d 正負偏差、警戒變色）、代理與背景終端兩張卡、TODO 環與花費環並排；每個區塊之間一條 1px 分隔線。render reviewer 對照上一版截圖，四項都看到。
- 任務卡：worktree 任務的 Commit 與檔案欄有內容；卡片多一個 `blocks` 陣列，station v3 任務頁畫成可點的改動地圖，點一塊右側出現為什麼改、證據、還沒驗。
- station v3：重啟後的分頁會提示重載；bundle 重 build。
- 設計來源：`docs/90-agent/reference/design-sources.md` 一張表列出每個來源讀了沒、幾條、寫進哪裡；designmotionhq 27 條補內文；更精確的數值寫回規則。
- design 規則：相反的 9 條照判決落地；mockup.md 加「改既有畫面前先把現版與新版並排給使用者看」。
- 場景卡前 4 張（搜尋篩選、編輯儲存、等待回饋、刪除）；`lib/designtraits.js` 遇到不認得的 nature 詞會說出來。
- 元件卡：按鈕、對話框、文字欄、開關、分頁列五張卡，planner 的 brief 透過 Components 行讀到它們，ledger lint 會檢查。
- away：離開時的拒絕改成拒絕後繼續的 hook 與文件；build⇄verify 來回的盤點紀錄。
- suite：跳過不再算通過；一條沒跑的基準會說出來。
- start：`task.js start --todo` 認得 `--claude-dir` 下的 holder；拒絕測試補上對照組。
- await：卡住的 brain 有訊號（`agentUnsent`），Pane 那半還沒接。

## 沒做什麼

- 帳本：0 of 34 登記完成。`ban-check` 在任務前就對 11 行 `renameSync` 紅，task-check 每個 sha 都紅，`complete` 一律拒絕；記成 TODO「ban-check｜基線全紅」。
- Pane TODO 分頁：render 回 `fix`，reviewer 沒能驅動「開啟再按 Escape」，有 3 個 328x32 的點擊區。
- 要你親手或要開程式的：重啟 28888 station 並重拍（G3）、兩個 `claude -p` 實測（J2、away 第一個任務步驟 7/8）、Desktop 上 away-deny 實測（F3）、互動式 await 量測（J3）。
- 沒派對抗審查，也沒跑 mutation（K 組的有跑）。
- 兩個待決：規則 p-18#4（進畫面立刻畫骨架）與 `universal.md:23`（一秒內不要多餘東西）衝突；B2 的 `--no-renames` 測試為什麼沒算刪除的行。

## 過程中的事

- build 換了三個 brain：前兩個 context 滿了；其中一個把同一個 gate 重寫了一次。
- land 時完整 suite 紅三條，都修了：`docs/README.md` 頁數（這輪新增 design-sources.md）、兩篇 11-27 判決 frontmatter 的 `related:`（任務前就紅，來源是 `scripts/judge.js` 的標頭）、`sources.md` 一列少列一頁鄰居任務的 context。
- 新開 TODO：「Pane｜build 任務完成數與耗時」、設計來源篩選測試太弱、卡片 blocks 沒有 HTTP 層測試、blocks 快取在 fk/ 分支 commit 後過期。
