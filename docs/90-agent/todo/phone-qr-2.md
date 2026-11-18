---
label: phone-qr
title: iPhone 配對｜真機還沒掃過 QR
description: 現在：iPhone 用 jsQR（網頁用的 QR 解碼程式）掃電腦上配對 QR 的程式碼已落地，單元測試都過，但沒有人在真的 iPhone 上掃過。 缺什麼：用 iPhone Safari 開手機頁對著配對 QR，確認取景框出現、掃得出配對網址並完成配對，手動輸入 8 碼也還能用。 不補會怎樣：iPhone 能不能用相機配對沒人確認，phone-qr-1 也一直不能關。
state: done
group: iPhone 真機配對
timing: if: 使用者手邊有 iPhone，可以掃電腦上的配對 QR
stamp: 2026-11-11
done:
  at: 2026-11-18
  sha: 0d5140fde
  disposition: abandoned
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源:phone-qr-1 的程式碼已在 158e47ef6 與 57f1da3cd 落地(BarcodeDetector 不存在時改用 jsQR)，單元測試都過，但沒有人在真的 iPhone 上掃過。要做:用 iPhone Safari 開手機頁，對著電腦上的配對 QR 取景，確認取景框出現、掃得出 #/pair/<code> 並完成配對，手動輸入 8 碼仍然可用。做完這一步才可以關掉 phone-qr-1。

2026-11-11：task-20261111T101035 的 survey gate 上，使用者決定把這條降為 Watch，事件是手邊有 iPhone 可以掃的時候；phone-qr-1 照舊等這條做完才關。

## 完成紀錄

survey 時使用者沒有勾保留，所以關掉，沒有寫程式。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 0d5140fde
