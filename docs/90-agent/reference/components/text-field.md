---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# text-field

單一輸入欄位的外觀、格式輔助與錯誤顯示。標籤放在欄位上方、表單單欄排列，已經寫在設計站的模組裡，這裡不重抄。

- placeholder 只放範例值或格式（name@example.com、XXXX XXXX XXXX），顏色比已輸入的字淡；不要重複標籤，也不要只寫「Enter Email」。[ux-snacks]
- 選項很多的清單（例如國家）做成可以打字即時過濾、也能捲動的 combobox，已輸入的字母加粗。[ux-snacks]
- 日期、電話這類有格式的欄位加輸入遮罩與格式範本（DD/MM/YYYY），自動帶出分隔符。[ux-snacks]
- 日期、時間、Email 各用單一欄位（日期附日曆圖示）；不要拆成多個下拉，也不要在 @ 處拆成兩欄。[ux-snacks]
- 高度採固定級距（約 36–56px，手機至少 44、桌面 36），標籤、前後圖示、提示文字的間距用固定數值。[ux-snacks]
- 輸入欄用有邊框或底色的方框，不要只有一條底線。[ux-snacks]
- 依欄位類型叫出對應的鍵盤（電話用數字鍵盤、Email 用含 @ 的鍵盤），並開啟自動完成。[ux-snacks]
- 密碼欄的規則事先列在欄位下方、符合一條就打勾一條，右側放眼睛圖示切換明文；不要等送出後才拒絕。[ux-snacks]
- 用「顯示密碼」取代「再輸入一次密碼」欄。[ux-dose]
- 驗證失敗時標籤、外框、訊息一起變紅並加驚嘆號圖示，不只靠顏色。[ux-snacks]
- 聚焦態用 2px 品牌色框加游標，和預設的淺灰描邊明顯不同。[ux-snacks]
