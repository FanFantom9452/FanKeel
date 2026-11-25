---
label: judge
title: 判決 HTML 頁｜打開看不懂
description: 現在：`lib/judgepage.js` 把白話放最上，下面整份紀錄全展開（frontmatter、完整 brief、七欄、滿是 path:line 的 Summary）。缺什麼：使用者要決定或要知道的事（白話、結論、ask human）沒有單獨在最上面，紀錄沒有收起。不補會怎樣：使用者看不懂判決頁、無法快速理解（11-25 他親口說看不太懂）。
state: done
done:
  at: 2026-11-26
  sha: 6b2266817
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：design stage, task-20261125T080438, `lib/judgepage.js`:294-295；使用者 2026-11-25 開 `docs/90-agent/judgements/2026-11-25-diagram-design-reference.html` 後說看不太懂、無法快速理解，並選「開 TODO」
要做成：頁面開頭只放白話、白話講的結論、ask human；frontmatter、brief、七欄、Summary 收進一個預設關閉的標題；白話本身對照 `docs/90-agent/reference/plain-language.md` 檢查
完成條件：打開判決 HTML，摺線以上只有白話和結論，紀錄收著；`lib/judgepage.js` 的 pageOf 有測試斷言紀錄在關閉的 <details> 內

## 完成紀錄

判決 HTML 頁打開時，摺線以上只有白話和結論，判決紀錄收在關著的 details 裡，測試斷言了這一點。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 6b2266817
