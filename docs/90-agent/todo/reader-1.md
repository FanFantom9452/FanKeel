---
label: reader
title: reader 引用｜逐字核對
description: 現在：reader 回報的 path:line 只靠 prompt 規則要求開檔核對，沒有腳本檢查。缺什麼：逐字比對引句與讀檔時的 short sha。不補會怎樣：像 11-09 那種引了真實行卻不含該值的回報會混過去。
state: ready
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md。這是判決的第一順位（pick），使用者 2026-11-13 選了它。

做法：一支薄腳本沿用 lib/refs.js 的 path:line＋引句比對，讀 reader 回報文字，印出幾條引用、幾條對上、哪幾條對不上，對不上 exit 1。agents/fankeel-reader.md 的 Return 加一句「每條引用附逐字引句與讀檔時的 short sha」。限制：抓不到「行存在但不支持結論」，那仍靠人讀。背景：11-09 haiku 引了真實行但該行沒有那個值（docs/90-agent/reference/model-choice.md:106）。

完成條件：植入測試——一份回報含三種錯（行號超過檔尾、引句不在該行、引的檔在所蓋 sha 之後被改過）加三條正確引用，腳本恰好點名那三條並 exit 1；全對的回報 exit 0；另取 20 份真實回報，誤報超過 2 條即失敗。
