---
label: guard
title: 預答時 Edit 改設定不硬停
description: 預答期間代理用 Edit 或 Write 工具改專案設定檔，預答硬停不會擋
state: done
done:
  at: 2026-11-10
  sha: fbe58cf4c
  disposition: done
---

來源：2026-11-10 TODO 全表盤點 build 第二輪審查。 hooks/guard.js 的預答硬停只在 shell 分支（第 170 至 213 行），Edit 與 Write 工具改 .fankeel/profile.json 的 preanswer.rules 不經過它。需要在 Edit/Write 分支預答中對 profile.json 加同樣的硬停。完成條件：預答中以 Edit 改 profile.json 被擋，並有測試在移除時轉紅。
