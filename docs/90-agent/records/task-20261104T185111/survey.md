fankeel map — 1571 markdown files, 5 planned, not built, 436 retired, 205 undeclared

fankeel survey — 3467 files, terms: rankSources, forwardUpgrade, data-block, proxy; skipped: 1 over the size cap, 1525 with no pattern for their extension（與本題無關：多為 bench、assets、設定檔）

- lib/tune.js:198 — `rankSources` 先收 `data-block="<name>"` 的字面行，再收含元素 class 的行；class 只接受 `/^[A-Za-z_][\w-]*$/`，且逐字比對。
- lib/tune.js:104 — `sourcesOf` 只找整串 `data-block="name"`，拼接名稱（`row-42`）因此找不到，註解已明說這是現行規則。
- lib/tune.js:114 — `classHit` 只認 `class="…"`、單獨的引號字串、或 CSS 的 `.c` 選擇器；`styles.tlcaList` 與 `_tlcaList_1x2y3` 無一相符。
- assets/tune/overlay.js:566 — 圈選時送出 block、classList（去掉 `fk-live-`）、selector、text；雜湊 class 就在此原樣送出。
- scripts/tune.js:336 — 只有 live 模式才呼叫 `rankSources`；範圍都在 lib/tune.js 與 overlay 送出的資料，不需動 server。
- scripts/tune.js:313 — proxy 固定聽 127.0.0.1，印出 `http://127.0.0.1:<port>/`；upstream 主機名稱取自 `--proxy`（scripts/tune.js:559），兩者可能不同，這就是 cookie 不共用的原因。
- tests/tune.test.js:333 — rankSources 現有測試；新規則（去雜湊、剝 id 前綴）在此加。

planned, not built: none（5 頁 design-intent 與本題無關）
not found: 無；「hostname 提醒」目前沒有任何實作，是全新的。
unknown: ① Trovara 的 Vite 是否用預設 CSS Modules 雜湊格式；② Docker 內 dev server 的 Host 檢查是否影響 proxy 轉發的 Host 標頭。你選了 Stay in Survey 要確認這兩點，但 Trovara 不在本機（F:/ymlab 下找不到），我無法實測；設計會以 Vite 預設格式 `_name_hash` 與 styled-components `Name-sc-hash` 為假設，並把兩點列為設計的待驗項。
skipped: 1525 個無對應副檔名的檔案與 1 個超大檔，皆為資產或設定，與 tune 無關，只報告不派人讀。
users: none — 本專案為 CLI／station 工具，tune 的 overlay 不是 users.md 的對象。
class: bounded — 流程已在 repo 內（rankSources、overlay、serve），三件事都是在既有路徑上加規則與一行提醒，無介面被他處依賴。
route: unchanged

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : tune 雜湊 class、拼接 data-block、proxy 同主機提醒","options":[{"label":"Go to Design (Recommended)","description":"Trovara 不在本機無法確認，以 Vite 預設雜湊格式為假設進設計，Host 檢查與實際 class 格式列為待驗項，在 build 後由你用 Trovara 實測。"},{"label":"Stay in Survey","description":"你貼上 Trovara 一個實際的 class 名稱與 dev server 對 Host 的回應，我據此再核對一次。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"進設計：假設 Vite 預設雜湊格式，Trovara 實測留待 build 之後。"}
```

reads:
lib/tune.js:104 — sourcesOf、classHit、rankSources 三個要改的函式
scripts/tune.js:313 — proxy 的 listen 與啟動輸出，hostname 提醒要放這裡
scripts/tune.js:555 — serveArgs，upstream 主機名稱的來源
assets/tune/overlay.js:566 — 圈選送出的 classes 欄位
tests/tune.test.js:333 — rankSources 的現有測試

