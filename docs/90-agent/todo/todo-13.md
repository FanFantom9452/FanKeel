---
label: todo
title: todo 驗收｜補測試條目寫不出
description: 現在：`lib/todolint.js:291` 拒絕不存在且沒標「（新檔）」的 todo 檔，`lib/todolint.js:336` 拒絕指向不存在檔的 run:，說「紅是因為壞掉，不是因為還沒做」；已存在且綠的測試也不算驗收。缺什麼：「補一個會拒絕 X 的回歸測試」這類 ready 條目沒有誠實寫法，只能先提交紅測試讓整套變紅，或改成 decision 並編一句 user:（todo-12 就是這樣）。不補會怎樣：每個補測試的條目都得繞路或造假 user: 行，lint 擋的反而是正當工作。
state: decision
accept: 17bc8358592e6dbb4ada815064130ac07acc720c2db574deb3bac974bae5954b
---

來源：audit, task-20261128T145612, lib/todolint.js:336；todo-12 的 user: 行引 agent-4.md 是編的
## 要做的
- lib/todolint.js：由使用者選一種規則，讓「新增回歸測試」能用 ready 寫出：A) run: 指向尚不存在的測試檔，且 要做的 把該檔標「（新檔）」時放行；B) 新測試放進不跑進整套的 todo 測試區，run: 指向它；C) 維持現狀。
- docs/90-agent/todo/todo-12.md：規則定了之後，拿掉編造的 user: 行，照規則重寫。
## 驗收
- user: docs/90-agent/todo/todo-13.md 「選 A」或「選 B」或「選 C 維持現狀」
- run: node --test tests/todolint.test.js
## 不算完成
- limit: tests/todolint.test.js 不得只放寬 run: 而不要求 要做的 標「（新檔）」
- skip: todo-12 仍保留引用 agent-4.md 的 user: 行
