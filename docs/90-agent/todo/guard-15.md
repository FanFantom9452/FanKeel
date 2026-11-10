---
label: guard
title: 預答改規則的比對可繞過
description: 預答期間擋改寫規則的字串比對，換個寫法就繞得過，訊息提到 profile.json 的 git commit 也會被誤擋
state: ready
---

來源：2026-11-10 TODO 全表盤點第二次 verify，對抗審查員攻擊預答期間擋改寫 preanswer.rules 的比對規則。11-10 的 patrol 已把 git diff、git log、git show、git status 加進 lib/guard.js 的 PROFILE_READERS（仍是字串比對），Edit 與 Write 工具改 profile 檔改由 guard-14 的硬停擋。剩下的是這道字串比對擋不住的寫法，11-10 以 preanswerHit 逐一實測都還回 null：鍵名中間插引號（preanswer.ru""les、"preanswer".rules）、從父鍵 preanswer 整個 set 或 unset、profile import 匯入、檔名用引號或萬用字元拼出（.fankeel/"profile".json、.fankeel/prof*.json）、PowerShell 或 python 把檔名拆成字串相加再寫檔。反方向還有一個誤擋：訊息裡提到 profile.json 的 git commit 會被硬停。原提議仍待取捨：在 task.js 寫 profile 的地方檢查預答狀態，不再靠比對指令字串。
完成條件：上述各類繞過各有一個測試會被擋，提到 profile.json 的 git commit 有測試確認放行，且移除檢查時測試會轉紅。
