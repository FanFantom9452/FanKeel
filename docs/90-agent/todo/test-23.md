---
label: test
title: station 流程測試加 expect
description: act 缺決定性 expect 步驟，station 缺真瀏覽器使用者流程測試
state: ready
link: lib/act.js
---

來源 docs/90-agent/judgements/2026-11-08-tester-army-e2e.md 與 docs/90-agent/judgements/2026-11-09-fewer-dev-tools.md（兩份判決：tester-army/e2e 不裝，因 Windows 必須走 WSL，使用者要 Windows 原生且開發工具少）。為什麼開：lib/act.js 只有 click/drag/type/wait/shot，scripts/render.js:426 選擇器命中就算過、沒有斷言；掃描 tests/ 沒看到開著 station 照使用者路徑走完再檢查結果的測試（關鍵字掃描，非逐檔）。判決原本說沒有漏判案例前只值一條 TODO，本條兌現它；使用者看過後要記下。做完的樣子：act 多一種決定性的 expect 步驟，失敗時 exit 非 0；至少 2–3 條 station 重要流程（例如回答 gate）有真瀏覽器流程測試並檢查終點狀態；零依賴、Windows 原生可跑；不裝新工具。相關：entry-4（station 圖真瀏覽器驗證，mermaid 標記流程，無斷言）。
