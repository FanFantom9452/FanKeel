---
label: build
title: build 審查範本｜缺三項檢查
description: 現在：reviewer 範本 Part 3 沒檢查打包檔是否比原始碼舊、title 是否與所在文字不同、頁面走查點到空狀態；加 700 位元組段落被 skill-size 擋下（上限 48400，現 48377）。缺什麼：要嘛調高上限，要嘛搬走一段，再插入並更新引用行號。不補會怎樣：這三類問題只能等 verify-2 抓，build 的審查放過。
state: decision
accept: 41e961fae433537ad6b0d8f74d192260906050cc46125feaf9eed9955162fded
---

來源：verify-2, task-20261129T142248, skills/fankeel-build/SKILL.md:412

## 要做的
- skills/fankeel-build/SKILL.md 在 Part 3 加一段：(a) 已提交的 assets/station-v2/app.css|app.js 比 station-ui/src 舊或少了 diff 新增的字串；(b) title 屬性與所在文字不同（用空來源值測）；(c) 頁面走查點到的目標因 fixture 沒資料落在空狀態（Gate 分頁連結需要一個開著的 gate）
- tests/skill-size.test.js 調高 fankeel-build 上限，或把檔內別段搬出
- tests/todo-gap-wording-b.test.js、tests/todo-skill-wording-a.test.js、tests/commit-req.test.js 更新引用的行號（約 681 附近）

## 驗收
- user: skills/fankeel-build/SKILL.md 「選一種：調高上限，或搬走一段；我選哪個」

## 不算完成
- touch: tests/skill-size.test.js
