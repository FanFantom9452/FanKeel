---
label: away
title: drive 答交棒不交棒
description: headless 的 drive 遇到 plan 關卡答交棒選項時只 gateClose 與 stage，不呼叫 registry.handover，之後每道關卡仍會問人
state: ready
link: scripts/drive.js:199
---

來源：2026-11-11 plan-handover build 的整枝審查（scripts/drive.js:199-206）。目標：station 答案是交棒標籤時 drive 也呼叫 registry.handover 並寫預答。
完成條件：drive 測試答交棒後 registry 有 handoverAt 與 preanswer。
