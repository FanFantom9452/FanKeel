---
label: build
title: group-1 代理共用 commit 檔
description: 並行的 group-1 build 代理預設都寫 build-g1-commit.md，互相覆蓋
state: done
done:
  at: 2026-11-10
  sha: 323df38a0
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，整枝審查與各組報告留下的遺留項，尚未處理，也不阻擋這次交付。 這次多個並行的 group-1 階段代理預設都使用共用的 build-g1-commit.md，後寫的覆蓋先寫的，需要靠人工改名才避開。需要讓 commit 檔名帶 plan 或組別名。完成條件：兩個 plan 的 group 1 同時派工時各寫各的 commit 檔，有測試證明不互相覆蓋。
