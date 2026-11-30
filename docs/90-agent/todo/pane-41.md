---
label: pane
title: Pane 底列舊虛線提示｜沒人用
description: 現在：沒站台時底列改成啟動鈕，舊虛線提示分支與 3 個字串還留在程式裡。缺什麼：刪掉它們。不補會怎樣：之後改底列的人會誤以為它還在用。
state: ready
accept: 80dc20abbf8fad9161098c311d6924f37d030638946b8b29b632b5f103ba8de4
---

來源：task-20261130T051302（Pane 無站台啟動按鈕）land 時發現，紀錄 docs/90-agent/records/2026-11.md#r-2026-11-30-d4f709ef。hooks/pane-status.ts 沒站台時改出 `press: 'start'` 的 seg，不再出 `foot.noStation` 文字 seg，所以底列的虛線提示分支已經走不到。

## 要做的
- hooks/pane-svg.ts：刪掉走不到的虛線提示：885 行 `hintW`、896 行 `leftW` 裡的 `idle ? hintW(...)`、924 行 `} else if (idle) {` 整個分支、1280 行由 `foot.noStation` 推出 `idle` 的那行，footSvg 的 `idle` 一併拿掉；刪完 tests/pane*.test.js 要照樣全過。
- hooks/pane-lang.ts：刪掉 `foot.idleLong`、`foot.idleShort`（183-184、361-362 行）與 `foot.noStation`（188、366、390 行），刪前 grep 確認沒有別處用。

## 驗收
- user: hooks/ 下 grep foot.idleLong、foot.idleShort、foot.noStation、hintW 都沒結果、pane 測試全過後，說「舊虛線提示清掉了」

## 不算完成
- limit: 只刪字串、留下 hooks/pane-svg.ts 的 idle 分支
- skip: 底列其他狀態（監控站、開啟中、語言鈕）的改動
