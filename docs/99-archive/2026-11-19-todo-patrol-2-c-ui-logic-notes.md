# C 組 notes

- Task 3 的 `Modify:` 有三個檔不在 C 的 owns：`assets/station-v2/app.js`、`assets/station-v2/app.css`（`npm --prefix station-ui run build` 的產出，commit 進 repo），與 `.fankeel/build/task-20261119T011018/render-mobile.txt`（重判紀錄）。沒有一列 own 它們；B 與 C 都改 station-ui，C 排在 B 之後，重建放在 C 最順。請在索引把這三個檔劃給 C（`ledger.js lint` 沒有報，但 owns 規則要它們在列裡）。不重建，render 拍到的 /m 與 `#/sessions` 都是舊 bundle，render-8 與 station-109 的完成條件都驗不到。
- station-109 的原因 plan 時已讀出：不是 `k.oldest` 為 null，而是 render 把 `Date` 凍在 `Date.UTC(2026, 0, 1, 12)`（`lib/stable.js:6`，`scripts/render.js:547` 注入），`now - updated` 為負，`since()`（`sessions.ts:210`）回 null。停了沒收卡的「—」其實畫在 `List.tsx:246`（不在任何一列 owns）；C 不改 List.tsx，改由 `Sessions.tsx` 把 `clockOf` 算出的 `now` 傳給 `StaleCard` 與 `useStale`。Task 1 第 1 步仍先對 live station 確認真時鐘下時長是正數。
- `Project.tsx:2` 與 `:64` 自己寫著英文 `Blocked`（「分 Ready、待決定、Blocked、Watch 列出」），不在任何一列 owns。Task 2 改 `SNAME.blocked` 後 `Project.tsx:73` 的分頁標籤會變「卡住」，那兩句就與標籤不一致。要一起改的話，請把 `station-ui/src/components/Project.tsx` 劃給 C，或開一條 TODO。
- Task 3 在 `Read:` 列了 B 組的 `station-ui/src/components/Mobile.css`，只是用來確認 `## 共用介面`「手機頁 CSS 改動已落地」；索引 lint 目前 clean。重判若回 `Mobile.css` 或 `Mobile.tsx`（無人 own）的 fix，C 不改，寫成 TODO 或駁回，交給持有 build 的 session。
