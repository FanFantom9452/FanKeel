---
label: phone-shots
title: 手機頁三個狀態實頁截圖
description: 作答面板、5 秒復原提示、等你空狀態與重新配對路徑只有單元測試
state: ready
---

來源：修改 mobile 手機頁畫面設計這個任務的 build 與 verify。作答面板 m-ask-sheet、復原提示 m-undo、空的「等你」狀態和詳情頁 m-detail-* 沒有實頁截圖：render.js 沒有能點 open-gate 的步驟檔，詳情頁也不在 .fankeel/render.json 裡。另外保留期間遇到 401、走重新配對的那條路徑，目前沒有單獨的測試，只靠和離線共用同一個守衛（assets/station/mobile.js 的 answer() 一帶）。完成標準：補一份 --act 步驟檔，把這四個畫面在 412 寬度拍下來並與 mockup 對照；再補一個測試，在保留期間收到 401 時答案仍會送出。
