# P spend — notes for the index holder

1. `quota[].out5`（H2）：讀成 `data.quota.accounts[i].out5`，因為 `serialize()` 交給頁面的額度是 `quota: { accounts }`（`lib/station.js:1188`），`spend.ts` 的 `qAccounts` 也從那裡讀。若 H2 把 `out5` 放在別處，請 H2 的計畫寫明位置；P 的 Task 1 照實際位置改讀。
2. ~~`ToolCard` 的 `more?: string`（K）：P 當它是「看全部」的 href（mockup 的 `card-more` 是連結）。若 K 把它做成文字，P 的 `QuotaCard`／`RowsCard` 改把連結放進 children。~~ 已解：`## 共用介面` 寫明 `ToolCard.more` 是 href。
3. 「看全部」的明細用 query（`#/spend?tab=detail&at=<quota|top|types|kinds|chart>`），不加路徑段，所以 K 的 `parseRoute` 只需保留 query（`docs` 的 `query.tab = 'weekly'` 已要求）與現有的 `spend/quota7`、`spend/quota5h` 兩段。K 若拿掉這兩段，舊網址只會落到總覽，不會壞。
4. ~~P 只用 `hrefOf('spend')`、`hrefOf('sessions')`、`hrefOf('session', id, 'talk')`；K 的 `hrefOf` 對這三個鍵的輸出需維持 `#/spend`、`#/sessions`、`#/s/<id>/talk`（P 的測試斷言它們）。~~ 已解：`## 共用介面` 的 `hrefOf` 列寫明這三個輸出。
5. ~~`Spend` 維持具名 export，K 的 `App.tsx` 照舊 `import { Spend }`。~~ 已解：K 的 `App.tsx` 照舊具名 import。
6. 沒有用 H2 的 `series`：花費頁的 KPI 走勢線要跟著頁上選的區間與帳號，從同一份 `sessions[].days` facts 算（`dailyOf`），與 KPI 合計同源。
7. 手機分頁用 K 的 `SegTabs`（`block="spend-tabs"`）；藏卡由 P 自己用 `matchMedia('(max-width: 640px)')` 決定（卡外層 `.sp-pane` 帶 `hidden`），不靠 `SegTabs` 回報寬度。若 K 的 `SegTabs` 也提供窄螢幕判斷，P 改用它。
