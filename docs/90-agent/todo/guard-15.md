---
label: guard
title: 預答改規則的比對可繞過
description: 預答期間擋改寫規則的字串比對，換個寫法就繞得過，也會誤擋唯讀的 git 指令
state: ready
---

來源：2026-11-10 TODO 全表盤點第二次 verify，對抗審查員攻擊預答期間擋改寫 preanswer.rules 的比對規則。這道防線是字串比對：鍵名中間插引號、從父鍵 preanswer 整個改、profile import 匯入、檔名用引號或萬用字元拼出、PowerShell 或 python 寫檔，都能繞過去。反過來，git diff、git log -p、git show、git status 這些只讀 profile.json 的指令，以及訊息裡提到 profile.json 的 git commit，卻會被硬停擋住。應該改成：在 task.js 寫 profile 的地方檢查預答狀態，不再靠比對指令字串；唯讀的 git 指令要放行。
完成條件：上述六類繞過各有一個測試會被擋，唯讀的 git 指令有測試確認放行，且移除檢查時測試會轉紅。
