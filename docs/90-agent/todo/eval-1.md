---
label: eval
title: eval 暫存目錄 Windows EPERM
description: 跑 eval 案例結束時刪暫存目錄會在 Windows 噴 EPERM，清理失敗蓋過案例結果
state: ready
link: scripts/eval.js
---

來源：skill 瘦身 build 第 2 組跑 before 基準時發現。scripts/eval.js 第 182 行的 fs.rmSync(dir, { recursive: true, force: true }) 在 Windows 回 EPERM，原因是案例的子行程還握著暫存目錄。要變成：清理失敗不改變案例的通過與否，並加上重試或延後清理。完成條件：Windows 上跑任一個 eval case 不再印 EPERM，且有測試覆蓋清理失敗時結果不變。
