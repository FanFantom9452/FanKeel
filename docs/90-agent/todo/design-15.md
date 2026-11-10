---
label: design
title: nature: 讀取的三個小缺口
description: designtraits 的 nature: 不分大小寫、註解補上 nature、--nature 後接旗標要報錯
state: done
done:
  at: 2026-11-10
  sha: 95b763c03
  disposition: done
---

來源：2026-11-10 依專案性質分流設計規則的 verify 站，對抗審查找到三個小缺口，都重現過，land 時沒修。現有用法都寫小寫、也不會在 --nature 後面接旗標，所以先記下不擋 land；但使用者照文件手寫 users.md 時很可能寫成 SaaS，目前會被靜默丟掉、退回 operate，mockup 就少載 saas 規則，沒有任何提示。

要做成：lib/designtraits.js 的 natures() 改成不分大小寫，nature: SaaS 也要認得；檔頭註解補上 nature:、--nature 與 --saas；scripts/design-traits.js 的 --nature 後面接的是另一個旗標時要報錯，不能把旗標當成值；skills/fankeel-design/rules/saas.md 與 app.md 第 9 行寫「在 operate 之後」，改成也說明 --nature landing --saas 這種不載 operate 的情形。

完成條件：tests/design-traits-nature.test.js 多三個情境（大寫 SaaS、--nature 後接 --saas、--nature landing --saas 的載入清單）並通過。
