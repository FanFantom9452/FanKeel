---
label: docs
title: docs｜七條引用行號漂移
description: 現在：registry.md 等頁引用的 lib 行號已經對不上。 缺什麼：鄰居改了 lib 底下的檔，沒人更新引用。 不補會怎樣：讀頁面的人跟著行號找會找錯地方。
state: ready
---

來源：2026-11-18 TODO 全表盤點 verify 的 docs-check：docs/90-agent/reference/registry.md:36、:38（lib/guard.js:892、lib/registry.js:286、:931、lib/stages.js:709、lib/station.js:1436），另有 subagents.md:88、:602、todo/model-3.md:12、todo/pane-27.md:10。
要做成：把每條引用改到現在的行。
完成條件：node scripts/docs-check.js 不再印這幾頁的 moved 行。
