---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# modal

置中彈窗與確認框：什麼時候用、按鈕放哪、確認框怎麼寫。點外面就關的浮層屬於 overlay 場景卡，不在這裡。

- 關閉 X 放右上，主要動作放右下；手機上主要動作改成底部滿寬。[ux-snacks]
- 評分、意見這類非必要的輕量互動，用內容底部的行內區塊，不要彈出 modal 擋住內容。[ux-snacks]
- 不可逆動作的確認框：標題寫出對象並說明無法復原、加警示圖示、危險按鈕用紅色、取消用框線按鈕；不要只寫「Are you sure?」配兩顆同色按鈕。[ux-snacks]
- 確認框的兩顆按鈕各自寫明動作（「是，刪除」「不，保留」），取消用灰色次要樣式，和確定一眼分得開。[ux-snacks]
- modal 只用在必須先完成或取消才能繼續的打斷流程，並附明確的取消與主按鈕；點外面就能關的資訊用 popover，兩者不混用。[ux-snacks]
- modal 只放需要保留背景脈絡的小任務；龐大的流程改用新頁面。[ux-snacks]
- 置中 modal 只給兩個選項以內的決定；三個以上的選項改用可以滑掉的底部 sheet。[ux-dose]
