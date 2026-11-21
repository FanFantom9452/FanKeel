---
label: station
title: station 註解｜講舊頁名
description: 現在：`lib/station.js:1182` 說 station-ui Projects.tsx rowsOf，`station-ui/src/lib/review.ts:84` 說舊 Sessions 比較，`station-ui/src/lib/phoneWhy.ts:23` 的訊息叫人到 Sessions 清掉，四頁外殼改版後這些頁已不在。 缺什麼：註解與訊息沒改成現在的頁名。 不補會怎樣：讀碼的人去找不存在的檔，使用者照訊息找不到 Sessions 頁。
state: done
done:
  at: 2026-11-21
  sha: 4ed74b4dd
  disposition: done
---

來源：plan, task-20261120T223132 (TODO patrol), `lib/station.js:1182`
要做成：`lib/station.js` 的 seriesOf 註解與 `station-ui/src/lib/phoneWhy.ts` 的停止訊息已在 c4a1bdaac 改好（TODO 全表盤點第二輪 N 組）；剩 `station-ui/src/lib/review.ts:84` 的「舊 Sessions 比較」，改成說它比的是哪一頁的並排，或拿掉「舊 Sessions」幾個字。
完成條件：grep 這幾個檔案找不到 Sessions.tsx、Projects.tsx 或「到 Sessions」字樣，且 phoneWhy 的測試仍過。
