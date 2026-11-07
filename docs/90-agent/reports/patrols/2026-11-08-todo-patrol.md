---
status: decision
last_verified: 2026-11-08
---

# TODO 全表盤點（11-08）：九組 34 個任務，桌面骨架屏、手機頁、gate 版面、board、CLI 花費落地，land 時加做 board 四方向

一句話：這輪把 14 條 Ready 排成九組計畫（桌面骨架屏、手機頁、gate 版面、board、CLI 花費、拆測試檔、station 測試、skill 瘦身設計、實測），34 個任務裡 27 個由代理做完；手動驗證全部延到發版後由使用者與 land 一起做。land 時實際渲染又找到兩個版面錯誤並修好，使用者看 board 後要求四個排版方向，也在 land 裡做完，發到 0.180.0。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-08-patrol-index.md` 與同日的九份分組計畫。

## 做了什麼

- 桌面站：讀數、對話、細節分頁在資料回來前先畫骨架；land 時渲染發現展開的階段列裡骨架只有 14px 寬，改成跨到長條欄（design-10）。
- 手機頁：間距全改成 4 的倍數（design-11）；每頁最多一顆實心主按鈕，花費旁標占比（design-12）；關卡分頁有 mockup 頁連結，經 station 轉發、只給已配對的手機看，手機上只檢視不能 tune（phone-html-2）。land 時經 tailnet 實際渲染，發現計畫分頁每列被事件分隔線的 `.ev` 規則擠成 167px 並畫出兩條線，規則改成只套 `p.ev`。
- gate 頁：依新寫的版面規則頁 `docs/90-agent/reference/gate-layout.md` 排版，題幹限一行（gate-25）。
- board：連線標籤自動挪離節點，接回前面步驟的連線畫成虛線回圈，編輯器有「回圈」開關（station-75）；land 時再加「排版方向」選單，可選由左往右、由右往左、由上往下、由下往上。引擎只認 LR 與 TB，另兩個方向是排完版後鏡像，存成 `dir` 加 `flip: true`。
- CLI 花費：沒有對話紀錄時，Stop hook 把用量記進登錄項（station-77）。實測 2.1.319 的 session 在 station 結束列顯示 $0.919，`/cost` 為 $0.98。
- 測試：bench-projects 拆成幾個檔；三個 station 測試改成 chdir 到自己的 fixture，verify 連跑三次全套都沒紅（test-20）。
- skill 瘦身：寫出詳細設計 `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`，搬移本身下輪做（skills-8）。
- 新開：gate 頁 a11y 缺口（design-13）、手機頁 a11y 缺口（design-14）、gate 路由文件與用量快照（station-81）。

## 沒做什麼

- station-77 的真正原因比條目寫的單純：當初「2.1.319 不寫對話紀錄」，是從 Claude 底下開的終端機繼承了 `CLAUDE_CODE_CHILD_SESSION`，Claude Code 因此把它當子 session 不存 transcript。清掉這個變數就正常寫出。hook 記用量的路徑只在真的沒有 transcript 時才用得到，這次實測沒有走到它。
- 花費差 6%：station 的 cache read 記 1.44M，`/cost` 是 1.7M，最後幾輪可能沒算進去，沒有追。
- 手機計畫分頁的各階段花費都是「—」，所以看不到占比；原因沒查。
- gate 的 mockup 按鈕沒有在真的 design gate 上點過，現在沒有停在 design 的 session。
- iPhone 掃 QR（phone-qr-1、phone-qr-2）這輪不做，使用者選擇延後。
- auto mode 硬停實測（away-5）、board 重畫後是否好用（station-75）、gate 版面是否接受（gate-25）要等使用者在 land gate 判斷。
- test-19 量了拆檔後的全套時間（359、526、502 秒），目標是 4 分鐘以內，所以不結案。
- board 節點右上角的類別圖示會壓到長標題的最後一兩個字，四個方向都一樣，這輪沒動。
