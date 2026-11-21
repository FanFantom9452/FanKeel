---
label: station-ui
title: `ui.landing`｜存了但沒人讀
description: 現在：`ui.landing` 由 `station-ui/src/lib/layout.ts:71` 的 machineUi/saveUi 存起來，`lib/profile.js:927` 的 PROFILE_TABLE 列寫它決定落地頁，但 App.tsx 與 Mobile.tsx 都沒讀，saveUi 也沒人呼叫。 缺什麼：新版 shell 沒照它選第一頁，或鍵與表列沒移除。 不補會怎樣：使用者設了沒效果，`docs/01-guide/profile.md` 只能寫「stored, not read」。
state: done
done:
  at: 2026-11-21
  sha: 3b15f0f2f
  disposition: done
---

來源：build, task-20261119T031644, station-ui/src/lib/layout.ts:71
要做成：二選一：新版 shell 首次載入時照 ui.landing 選頁，或移除該鍵與 profile.js:927 的表列，並讓 profile.md 對得上。
完成條件：App.tsx 或 Mobile.tsx 有讀 machineUi().landing 的測試；或鍵與表列已刪、profile.md 不再提它。

## 完成紀錄

ui.landing 這個鍵連同 profile.js 的表列一起刪了，profile.md 不再提它，不用再選要不要讀它。

- commit 3b15f0f2f
