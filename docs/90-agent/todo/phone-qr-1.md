---
label: phone-qr
title: iPhone 配對｜等真機驗證才關
description: 現在：iPhone 的 Safari 預設沒有 BarcodeDetector（瀏覽器內建的條碼辨識），原本只能手動輸入 8 碼配對；2026-11-06 已補上：沒有它時改用 jsQR（網頁用的 QR 解碼程式）讀相機畫面，單元測試過。 缺什麼：在真的 iPhone 上掃過一次，這件事由 phone-qr-2 追。 不補會怎樣：iPhone 相機掃不掃得出配對 QR 沒人確認，這條也一直關不掉。
state: done
group: iPhone 真機配對驗證
timing: after: 在真的 iPhone 上驗證配對 QR（另一條 Watch）做完
stamp: 2026-11-13
done:
  at: 2026-11-18
  sha: 0d5140fde
  disposition: abandoned
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源:修改 mobile 手機頁畫面設計這個任務的 design gate,使用者選擇「分開做」。調查見 .fankeel/build/task-20261103T191422/research-focus.md:iOS Safari 到 27.2 為止預設停用 BarcodeDetector,Firefox Android 也沒有,所以 assets/station/mobile.js:1392 把 camera 設為 false,iPhone 只剩 pairHtml(:1240)的手動輸入 8 碼。目標:當 BarcodeDetector 不存在時,改用 JS/WASM 的 QR 解碼器當後備,從同一個 getUserMedia 的 .vf 取景框讀取影格,並保留手動輸入。完成標準:有測試,在 BarcodeDetector 不存在但後備解碼器存在時,畫面仍顯示相機取景框,且能從解出的 #/pair/<code> 網址完成配對;並在真實 iPhone 上驗證過。

2026-11-06:程式碼已落地(158e47ef6、57f1da3cd，BarcodeDetector 不存在時改用 jsQR 後備解碼器)，單元測試過；真的 iPhone 驗證改由 phone-qr-2 追，phone-qr-2 做完前這條不關。

## 完成紀錄

survey 時使用者沒有勾保留，所以關掉，沒有寫程式。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 0d5140fde
