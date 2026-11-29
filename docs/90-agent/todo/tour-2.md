---
label: tour
title: station 導覽｜已移除待重做
description: 現在：2026-11-02 station 的導覽頁（介紹 station 的那一頁）連同宣傳影片、錄影腳本和測試整組刪掉了，只留下當初的決定紀錄和封存頁；使用者決定先觀察不做。 缺什麼：一頁更小的新導覽：station 左側列有入口、從 serve（在本機開 station 網頁的指令）開得出來、有測試守著、兩份 station 說明文件寫著它做什麼。 不補會怎樣：使用者要對外展示 station 或錄講解影片時，沒有導覽頁可用，只能到那時才從頭重做。
state: watch
link: docs/90-agent/reference/station.md
group: 要對外展示 station
timing: if: 使用者提出要對外展示 station、或要錄導覽／講解影片
stamp: 2026-11-12
accept: a5dddbdfa3842f3a35dd298af71eeb819cea1927aa94f90702c4eb78abd83f07
---

2026-11-02 task-20261102T091626 把 station 的導覽整組移除：assets/station 的 tour 檔、scripts 的錄影腳本、各處的測試與文件描述全刪，只留 docs/03-decisions/2026-09-29-promo30.md 的決定紀錄與 docs/99-archive 的封存頁。這一筆記著它是被拿掉、不是被放棄，之後要做回來。重做時從 promo30 那份決定紀錄出發，先定這一頁要回答什麼，再決定要不要影片。做完的標準：station 左側列有導覽入口、頁面從 serve 開得出來而且寫出的檔案有說明、有測試守著、docs/01-guide/station.md 與 docs/90-agent/reference/station.md 寫著它做什麼；舊的五支影片和錄影腳本不整組搬回來。

2026-11-02 盤點（task-20261102T121659）：導覽當天才整組移除，使用者在 survey gate 選「改成 Watch」，事件是使用者提出要對外展示或錄導覽；在那之前不再當成 do now。

2026-11-12 design（task-20261111T232250）：使用者決定維持 Watch，事件仍是「要對外展示 station 或錄導覽」，本任務不做。

## 要做的
- station-ui/src/App.tsx — 從 docs/03-decisions/2026-09-29-promo30.md 出發，先定這一頁要回答什麼，再加導覽頁的路由與入口，頁面從 serve 開得出來。
- tests/station-v3-routes.test.js — 加一條測試守著導覽頁的路由。
- docs/01-guide/station.md — 寫導覽頁做什麼、從哪裡進。
- docs/90-agent/reference/station.md — 把「The station has no 導覽 page」那段改成導覽頁做什麼、寫出哪些檔。

## 驗收
- run: node --test tests/station-v3-routes.test.js
- measure: count-matches tour station-ui/src/App.tsx >= 1
- measure: count-matches "The station has no 導覽 page" docs/90-agent/reference/station.md == 0

## 不算完成
- touch: docs/03-decisions/2026-09-29-promo30.md
- skip: tests/station-v3-routes.test.js

驗收改過：2026-11-29 改成三段驗收
