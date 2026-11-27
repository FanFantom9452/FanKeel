status: current
last_verified: 2026-11-28
source_of_truth: lib/plantasks.js
---

# 元件卡

設計站不讀，build 的 brief 產生器讀。plan 任務寫 `**Components:** modal, button`（至多 3 個詞，沒有就寫 `none`），`scripts/ledger.js` 的 `brief <n>` 就把每張點名卡的條列全文接在任務內文後，標題是 `## Component specs`。詞不在下表、或卡片檔不存在，`brief` 以非零結束。

| 詞 | 涵蓋 | 觸發字 |
|---|---|---|
| button | 按鈕的尺寸、內距、陰影、變體與圖示位置 | 按鈕, button, CTA |
| modal | 置中彈窗與確認框：何時用、按鈕位置、確認文字 | 彈窗, 對話框, 確認框, modal, dialog |
| text-field | 單一輸入欄位的外觀、格式輔助、鍵盤與錯誤顯示 | 輸入框, 輸入欄, text field, input field, textarea |
| switch | 開關：何時用、開與關的標示 | 開關, toggle switch |
| tab-bar | 手機底部分頁列：項目數、選中狀態、標籤與尺寸 | 分頁列, 底部導覽, tab bar, tabbar |

收錄規則（判決 docs/90-agent/judgements/2026-11-26-component-spec-home.md 的 Summary 第一節）：

- 一張卡一個元件、至多 12 條，每條以來源標籤結尾；湊滿 3 條的元件才開卡。
- 挑選順序：兩個以上來源都講的、可驗證的、設計站 10 個模組沒有的。禁止句保留否定。
- 超過 12 條的留在 `docs/90-agent/reference/ui-guide.md`，不搬。
- 元件詞不得與場景詞重複（`lib/designtraits.js` 的 `SCENES`）。
- 觸發字出現在任務文字、而任務沒點名那個詞時，`ledger.js lint` 印一行提醒。
