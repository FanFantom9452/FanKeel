---
label: guard
title: launch 放行名單加寬需要釘住
description: launch 的 .exe 例外名單含 make、java、docker 等可啟動任意程式的工具
state: done
done:
  at: 2026-11-10
  sha: 9b758d486
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾。 lib/guard.js 約第 430 至 435 行的 launch 例外名單新增 docker、make、java、deno、bun、go、cargo、kubectl、terraform、winget，這些工具能啟動任意程式，等於放寬 launch 硬停，且沒有測試釘住哪些名字不能進名單。完成條件：決定名單後，每個不得進名單的名字有一條測試。
