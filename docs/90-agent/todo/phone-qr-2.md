---
label: phone-qr
title: 在真的 iPhone 上驗證配對 QR
description: iPhone 相機取景框用 jsQR 後備解碼器掃電腦上的配對 QR，要在真機上確認
state: watch
group: iPhone 真機配對
timing: if: 使用者手邊有 iPhone，可以掃電腦上的配對 QR
stamp: 2026-11-11
---

來源:phone-qr-1 的程式碼已在 158e47ef6 與 57f1da3cd 落地(BarcodeDetector 不存在時改用 jsQR)，單元測試都過，但沒有人在真的 iPhone 上掃過。要做:用 iPhone Safari 開手機頁，對著電腦上的配對 QR 取景，確認取景框出現、掃得出 #/pair/<code> 並完成配對，手動輸入 8 碼仍然可用。做完這一步才可以關掉 phone-qr-1。

2026-11-11：task-20261111T101035 的 survey gate 上，使用者決定把這條降為 Watch，事件是手邊有 iPhone 可以掃的時候；phone-qr-1 照舊等這條做完才關。
