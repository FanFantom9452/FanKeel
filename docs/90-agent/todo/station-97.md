---
label: station
title: v2 補陳舊程式碼偵測
description: station-55 的 stale-code 重啟提示只對 / 與 /f/ 觸發，只開 /v2 的瀏覽器永遠不知道伺服器程式碼已換
state: done
link: scripts/station.js
group: station v2 後續
done:
  at: 2026-11-13
  sha: b0a78ee5e
  disposition: done
---

來源：station v2 build close 的整支分支審查（2026-11-13）。現況：scripts/station.js 的 stale-code 偵測只認 / 與 /f/ 兩種路徑，/v2 不在內。要做：把 /v2 納入同一偵測，並在 station-ui 顯示與舊頁同義的提示，讓只開 /v2 的人也知道要重新整理。
完成條件：測試以只開 /v2 的請求觸發重啟提示，移除該分支即轉紅。
