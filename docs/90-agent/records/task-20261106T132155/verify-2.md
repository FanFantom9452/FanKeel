# Verify 第二輪：TODO 全表盤點 11-06

結論：第一次 verify 點名的四件事都落地了，HEAD 上的 fast suite 全綠（6833 pass、0 fail），build 報告裡那 2 條紅確實只是整套併跑的負載。但 adversary 打倒兩列：手機送出鍵的 `:disabled` 規則在畫面上走不到，以及任務卡暖身遇到 git 失敗會永久快取成錯的卡。兩者都不影響這輪的可見結果，我建議帶著它們進 land，並記為 TODO；若要現在補，選 Back to Build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 00d40354-f7b3-434a-bc0c-f9983af9ce01 --fast
suite: 6833 pass, 0 fail @ 7e201105
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/judge-6.md:18 / notify-2.md:18（兩條 todo 內的雜湊，與這輪無關）
```

- 24 條紅歸零、2 條只是負載 — held。在 7e201105 上重跑得 0 fail；build-2 的 suite2.out 蓋的是 `3732b691`（修正前），所以我不採它，改採這次的新跑。
- 任務卡不在 gather 內同步跑 git — held（有限定）。`lib/taskcard.js:108-134` 改為 async `execFile` 暖身、同時最多 2 張；新測試攔 `spawnSync` 為 0 次。限定：該測試只覆蓋 `cardFor`，沒走 `gather`，`lib/station.js:692` 沒改。
- 任務卡出現在 serve 預設時間軸分頁 — held。`assets/station/station.js:970` 傳 `card`，`session-page.js:586` 只在 timeline 分頁畫；`tests/station-session-redesign.test.js` 涵蓋時間軸有、派工無。靜態檔沒有卡，已是 TODO `station-78`。
- 手機送出鍵 disabled 與啟用看起來一樣 — did not hold 的部分：`assets/station/mobile.js:717-718` 的 `gateForm` 送出鍵從不帶 `disabled`，所以 `mobile.css:771` 的規則走不到，`tests/station-mobile-polish.test.js:19` 只比對 CSS 字串。render-14 的 `ship` 是由 token 算對比，沒有取到真正 disabled 的按鈕。可見結果（畫面無淡化）渲染審查認可，但原本看到的「淡」的真因沒找到。
- docs: none（只動 lib、assets、tests；`docs/90-agent/plans/2026-11-06-patrol-e-station.md:709` 的 `cardFor` 描述已過時，但那是未追蹤的 plan）。
- fixed here: none，沒有 commit 檔。
- adversary（1 次 opus 以外的 reviewer，sonnet；未再派 confirmer，因為我自己開了 `mobile.js:717` 與 `taskcard.js` 驗證兩列都成立）：
  - 手機送出鍵 `:disabled` 規則是死規則，測試沒有可能失敗 → build。
  - `lib/taskcard.js:114-121`：git 逾時或失敗時 `gitAsync` 回 null，`warm` 把「無 merge、無分支」快取成永久結果，沒有重試或記錄 → build（silent-failure）。
  - 「無同步 git」測試只蓋 `cardFor`，非 `gather` 整體（只是限定，不推翻）。
  - suite2.out 蓋的是修正前 commit → 已用新跑取代。
  - 安全 lens：none。

還在跑、我沒有停的：28888 的真站台、pid 41736（28889）、pid 28144（28891）；沒有擋住這一站。

reads:
lib/taskcard.js — `warm` 的失敗快取（約第 114-121 行）
assets/station/mobile.js — `gateForm` 送出鍵（第 717-718 行）與 `.send` 的 disabled 賦值（1640、2199）
assets/station/mobile.css — 第 248、771 行的 `:disabled` 規則
.fankeel/build/task-20261106T132155/render-13.txt — 原本看到「淡」的那張圖，找真因

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點","options":[{"label":"Go to Land (Recommended)","description":"進 land：HEAD 上 fast suite 6833 pass、0 fail，任務卡在 serve 預設分頁出現，手機頁渲染 ship。adversary 打倒的兩列（送出鍵 :disabled 規則是死規則、任務卡暖身遇 git 失敗會永久快取成錯卡）不影響這輪可見結果，land 時一併記為 TODO。"},{"label":"Back to Build","description":"回 build 處理那兩列：讓送出鍵真的有 disabled 狀態並找出原本淡化的真因，並讓暖身失敗時不快取或可重試。代價是再一輪 build 與重新驗證。"},{"label":"Stay in Verify","description":"留在 verify：先在真機或 serve 上取得 disabled 送出鍵的實拍，再決定要不要補。代價是多一輪取證。"},{"label":"暫停","description":"停在這裡。HEAD 的 suite 結果、adversary 的兩列與 TODO 條目都保留，之後可從 land 或 build 接著做。"}]}],"next":"land：合併這輪修正，並把兩個 adversary 發現記為 TODO 條目"}
```
