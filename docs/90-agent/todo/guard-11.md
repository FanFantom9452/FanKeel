---
label: guard
title: 預答規則可被代理自行改寫
description: 預答時代理可用 profile set 或改 profile.json 解除硬停
state: done
done:
  at: 2026-11-10
  sha: 2e1ca391a
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：2026-11-10 TODO 全表盤點的 build 收尾。 整枝審查指出：lib/guard.js 的 preanswer.rules 讀自專案 profile，allow 規則可放行整類硬停，而 guard 沒有擋 task.js profile set preanswer.rules 或改 .fankeel/profile.json，使用者不在時代理可先改規則再執行 push／刪除。需要決定：預答期間把改這兩處視為自己的硬停，或規則只讀機器層 profile。完成條件：預答中改 preanswer.rules 會被硬停，並有測試證明。
