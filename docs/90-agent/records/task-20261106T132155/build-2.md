# Build 第二輪：TODO 全表盤點 11-06

結論：verify 點名的四件事都做了，fast suite 從 24 條紅降到 2 條，那 2 條單獨跑都過，判斷是整套併跑時的負載造成的逾時。真機 iPhone QR 那一項依你之前的決定已移到 TODO，這次沒有再問。

- lib/taskcard.js +39/-14 — `cardFor` 不再在 `gather` 內同步跑 git：第一次被問時以 async `execFile` 暖身（同時最多 2 張），先回 null，暖好後同一個 process 內都拿到卡。`cardOf` 的同步路徑沒變，`scripts/record.js show` 照舊。
- tests/station-task-card.test.js — 測試改成已完成的 session（`active: false`），與 `cardFor` 的 active 規則一致；新增一條測試：第一次問不呼叫 `spawnSync`，暖好後才有卡。
- assets/station/station.js、assets/station/session-page.js — 預設時間軸分頁在 grid 上方畫任務卡（只在 timeline 分頁）。
- tests/station-session-redesign.test.js — 時間軸分頁畫卡、派工分頁不畫。
- assets/station/mobile.css、tests/station-mobile-polish.test.js (new) — 手機頁：toast 文字最多折兩行，使 5 秒與復原都看得到；送出鍵 `:disabled` 不再淡化（對比 7.96:1 深色、5.68:1 淺色，由 token 算出）；`.qsh-f` 改 `align-content:start`，選項卡下方不再留白。

done: 兩個修正 commit（3732b691e..95e1aeee9、95e1aeee9..bf508081f）都各有一位 reviewer。任務卡那段回 3 點，手機頁那段回 clean。
suite: 6831 pass、2 fail（`station-focus-page` 的 200 ms 斷言、`station-serve-docs-settings` 的 docs-health）；兩個檔單獨跑都全過（17 與 6 pass），後者單獨跑要 69 秒。我判斷是併跑負載，沒有修。`serve.test.js:80` 這次沒有出現在失敗清單。
docs-check: 沒有重跑；這輪只動 lib、assets、tests，沒有動 docs 頁。reviewer 指出未追蹤的 plan 檔 `docs/90-agent/plans/2026-11-06-patrol-e-station.md:709` 仍寫 `cardFor` 一個 process 只算一次、失敗回 null；它是 plan，沒有改。
render: 重拍 m-ask-sheet、m-undo、m-ask-empty，`disposition: ship`、`quality: ship`（`render-14.txt`）。沒查的：啟用狀態的送出鍵沒拍、對比是算的不是取像素、5 秒計時、stress、m-detail。

Ruling: reviewer 的第 1 點成立：hook 寫的靜態 station 檔是短命行程，暖身沒跑完就結束，所以靜態檔沒有任務卡，只有 serve 的 station 有。修法要有跨行程的快取，超出這次要求，已記為 TODO 條目 `station-78`，不在這輪做。
Ruling: 手機頁 reviewer 指出 `gateForm` 從不設 `disabled`，所以新加的 `:disabled` 規則在手機送出鍵上走不到；render 審查者看到的「淡」是否真由它造成，我沒能確認。渲染審查是 `quality: ship`，我照收，但這條規則目前是備用。
Ruling: 任務卡暖身每次 2 張，這個 repo 有 92 張符合的卡，約要兩分鐘才全部出現；是設計代價，沒有改。

hands: 無（真機 iPhone QR 已是 TODO `phone-qr-2`，不再問）。
仍在跑、我沒有停的：28888 的真站台、pid 41736（28889）、pid 28144（28891）；沒有擋住這一站。

reads:
lib/taskcard.js — 新的 `cardFor`／`warm` 與 `settled`（約第 98-135 行）
tests/station-task-card.test.js — 新的 async 測試與不呼叫 `spawnSync` 的測試
.fankeel/build/task-20261106T132155/render-14.txt — 手機頁重拍的 ship 判定
.fankeel/build/task-20261106T132155/suite2.out — 這輪 fast suite 的結果
docs/90-agent/todo/station-78.md — 靜態檔沒有任務卡的 TODO 條目

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點","options":[{"label":"Go to Verify (Recommended)","description":"進 verify：任務卡不再讓 gather 同步跑 git，卡也出現在預設時間軸分頁，手機頁重拍到 quality: ship。fast suite 6831 pass、2 fail，那 2 條單獨跑都過。要特別注意：靜態檔沒有任務卡，已記為 TODO 條目「靜態檔沒有任務卡」。"},{"label":"Stay in Build","description":"留在 build：先處理那 2 條只在整套併跑時紅的測試，或先做 TODO 條目「靜態檔沒有任務卡」讓靜態檔也有任務卡。代價是再一輪 build。"},{"label":"暫停","description":"停在這裡。兩個修正 commit、紀錄、TODO 條目與三個還在跑的 station 行程都保留，之後可從 verify 或 build 接著做。"}]}],"next":"verify：重跑 fast suite 看那 2 條是否只是負載，確認任務卡在 serve 的預設分頁出現，再逐任務驗證"}
```
