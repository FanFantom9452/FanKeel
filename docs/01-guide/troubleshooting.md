---
status: current
last_verified: 2026-11-19
source_of_truth: lib/badge.js, hooks/guard.js, lib/guard.js, scripts/suite.js, docs/01-guide/development.md, tests/render-max.test.js, tests/fixture-start.test.js
---

# 疑難排解

## 打 `/fankeel` 沒反應

裝完或更新完要重開 Claude Code：它只在啟動時讀插件清單。還是沒有，跑 `claude plugin list` 確認 `fankeel@fankeel` 已啟用。

## 更新了卻還是舊版

先更新 marketplace，再更新插件，然後重開：

```
claude plugin marketplace update fankeel
claude plugin update fankeel@fankeel
```

只跑第二行時，它比對的是磁碟上舊的清單，找不到新版。Claude Desktop 跑的是安裝時的快照，一樣要跑過 `claude plugin update`。

## statusline 沒有 badge

badge 由 [TokenBar](https://github.com/FanFantom9452/ClaudeCodeCLI-TokenBar) 畫。fankeel 只把一個字寫到 `~/.claude/modes/<session_id>/fankeel`，沒裝 TokenBar 就沒人畫它。有 task 時 band 與 Pane 仍會顯示站名。

## 編輯被擋下或跳出確認

另一個 live session 動過同一個檔時，scope guard 預設先問你，badge 變成 `[FANKEEL:CLASH]`。不要換工具繞過去：決定誰先改，或請另一邊用 `/fankeel` → Stand down 收掉。prompt 一直落在你已經決定好的衝突上時，可以 `node <plugin>/scripts/task.js guard off --session <id>` 改成只警告。

## 一個 session 已經不在了，卻還列在其他 session 裡

`/fankeel` → **Clear out** 列出過期的記錄與年齡，你挑哪些要收。fankeel 不會自己收任何記錄。

## 移除後留下的東西

專案裡的 `.fankeel/` 屬於專案，要自己刪。`~/.claude/modes/<session_id>/fankeel` 的旗標裝著插件時 30 天後自動清，移除後自己刪。

## 測試套件莫名失敗

一次只跑一個 `npm test`：兩套同時跑會互搶 CPU，把計時的測試弄紅；在記憶體不夠的 Windows 上會出現 `VirtualAlloc failed` 或 `0xC000012D`，那是系統配置不到記憶體，不是測試錯。見 [development.md](development.md)。

## 整套跑時兩條計時測試會紅

整套跑的時候，下面兩條會紅，單獨重跑是綠的：

- `tests/render-max.test.js` 的「--max 1 stops a single-page screenshot」要在 3 秒內結束。這 3 秒包含啟動 node、開瀏覽器和收掉瀏覽器，機器忙時會超過，失敗訊息是 `took <毫秒> ms`。
- `tests/fixture-start.test.js` 的「a held port rejects well inside 60s」要在 20 秒內被拒絕。這段時間是啟動一個 node 子行程，機器忙時會拖長，失敗訊息是 `rejected after <毫秒>ms`。

2026-11-19 在整套負載下跑三次，兩條三次都紅；每次整套跑完都是 3 條失敗，第三條是 `this project's own TODO.md is an index`，那是 station-108.md 引用 Weekly.tsx:445 的舊引用，和計時無關。兩條計時測試的訊息是：render-max 是 `took 5000 ms`、`5215 ms`、`5121 ms`，fixture-start 是 `rejected after 33197ms`、`32772ms`、`30886ms`。同一台機器單獨跑，兩條都綠，整個測試花 2.3 秒與 1.5 秒。所以整套跑時常常紅，不只是偶爾。

看到這兩種訊息，先單獨重跑那一個檔，例如 `node --test tests/render-max.test.js`。單獨跑是綠的，就是負載造成，不是程式錯。訊息不是這兩種，才要當成真的錯來查：例如 render-max 的 exit code 不是 1、沒有 `stopped after 1 s (--max)`、測完還留著瀏覽器，或 fixture-start 的錯誤訊息裡沒有 `EADDRINUSE`。
