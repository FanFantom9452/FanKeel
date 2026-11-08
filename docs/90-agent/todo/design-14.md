---
label: design
title: 手機頁 a11y 缺口 412寬
description: 手機 station 頁（mobile.js 產生）在 412x900 量到焦點、對比、間距、點擊目標四類 a11y 缺口，base c0c0977ca 前就存在
state: done
link: assets/station/mobile.css
done:
  at: 2026-11-08
  sha: 131af6f3b
  disposition: done
  session: a14cabe8-4598-4d7a-a2dd-b32479f93a46
---

來源：render reviewer 在 412x900 量測 /machine、/plan、/done、/gate 四頁（由 assets/station/mobile.js 產生），base c0c0977ca 已存在。與 design-13 的 gate 卡片是不同介面（mobile.css / mobile.js）。
1. 缺 focus-visible：button.host、a、button.qsh-x、a.cr-a、button.cr-a、button.mms-pair、button.cta、a.rs-row、a.bk、button.tku、button.ov-b、a.ov-link、a.sc-btn。
2. 對比不足（需 4.5）：span.mms-d 4.22:1、span.sep 2.82:1。
3. 點擊間距不足（需 8px）：a|a 0-4px、a.cr-a|a.cr-a 1px、button.ov-b|button.ov-b 1px、button.host|button.qk 4px。
4. 點擊目標小於 44x44：a.sc-btn 45x25；答題頁 radio input 13x13、textarea#gc-own0.own 244x24。
建議第一步（最便宜）：在 mobile.css 加一條全域 `:focus-visible { outline: 2px solid …; outline-offset: 2px }`，一次補齊第 1 項。
完成條件：重跑 render.js --a11y --layout 於 412 寬，四頁四項皆無發現。

## 完成紀錄

手機頁 412 寬的四類 a11y 缺口已在 mobile.css 補齊. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-a14cabe8)

- commit 131af6f3b
- commit ccf816830
