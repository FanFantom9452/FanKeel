---
label: render
title: render.js 拒絕 --session
description: render.js does not accept --session，渲染審查無法帶 session 記錄
state: done
done:
  at: 2026-11-10
  sha: b66432503
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，整枝審查與各組報告留下的遺留項，尚未處理，也不阻擋這次交付。 scripts/render.js 收到 --session 參數時直接拒絕，而其他腳本都接受這個參數，渲染審查因此無法記錄所屬 session，派工時要特別拿掉參數。完成條件：render.js 接受 --session 並使用或忽略它，有測試證明帶這個參數不再被拒絕。
