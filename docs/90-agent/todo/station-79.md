---
label: station
title: 手機送出鍵沒有停用狀態
description: gateForm 的送出鍵從不帶 disabled，mobile.css 的 :disabled 規則走不到，測試只比對 CSS 字串。
state: done
done:
  at: 2026-11-07
  sha: cb78efe7e
  disposition: done
---

來源：task-20261106T132155 verify-2 的 adversary 第 1 列。assets/station/mobile.js 的 gateForm 送出鍵從不設 disabled 屬性，所以 assets/station/mobile.css 的 :disabled 規則在畫面上走不到；build-2 為了 quality: ship 拿掉了淡化，結果停用與啟用看起來一樣，而原本淡化的真正原因沒有查清。tests/station-mobile-polish.test.js 只比對 CSS 字串，沒有可能失敗。要做成：找出送出鍵何時該停用（沒有選項、送出中），在 mobile.js 真的設 disabled，讓停用狀態看得出來但不像壞掉。完成的標準：一個在瀏覽器裡跑的測試，在停用時量到送出鍵的樣式與啟用時不同，且 render 審查 quality: ship。
