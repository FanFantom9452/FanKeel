---
label: todo
title: 解除 TODO 字數上限
description: 拿掉 200 字上限，TODO 寫成使用者看得懂的白話
state: ready
link: lib/todo.js
---

來源是使用者在 2026-11-10 看到 todo-check 因為一條 TODO 寫了 204 字（上限 200）而擋住 land 之後提出的要求。使用者的原話是：寧願像論文那個 skill 一樣說人話，讓使用者知道這是什麼問題，也不要為了省 token 寫出看不懂的文字。問題在 lib/todo.js 的 MAX_ENTRY_CHARS = 200，以及 scripts/todo-check.js 依它回報 too long；這條規則逼 agent 把內容壓縮到讀不懂，還會讓一條寫得稍長的 TODO 擋住整個 land。要做成：拿掉這個字數上限，改成要求 TODO 用白話寫清楚是什麼問題、為什麼重要；plain-language.md 與 lib/prose.js 已有白話規則可以沿用。做完的樣子：一條超過 200 字的 TODO 不再讓 todo-check 失敗，相關測試與寫 TODO 的規則文字都同步更新，token 用量不是縮短內容的理由。
