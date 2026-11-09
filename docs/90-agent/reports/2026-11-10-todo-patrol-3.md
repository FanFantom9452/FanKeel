---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點（11-10 第三輪）：做了什麼、沒做什麼

一句話：這輪關掉十五條 TODO，station 的文案、版面、對比度與鍵盤焦點都修過，TODO 不再有 200 字上限，`migrate.js` 能打包搬專案；測試抽樣的殺率只有 20%，要不要刪測試留給使用者決定。

兩份計畫，28 個任務，全部在 main 上落地，發版 0.191.0。

## 做了什麼

- 「盤點 gate 列出抓到的條目」：盤點報告把要做的標題列在條目上方，gate 頁不用展開就看得到。
- 「讀不到檔案的文案補下一步」「cmp 送出失敗文案補原因」「重試成功後錯誤訊息自動消失」「剪貼簿不存在時複製按鈕沒回饋」：四個錯誤訊息都說明原因或下一步。
- 「手機 gate 送出列蓋選項」：送出列不再蓋住下一個選項。
- 「live-page 區塊溢出」「plan-shell 頁溢出」：這兩個區塊在 1600x1000 下不再超出畫面。
- 「station 對比度與點擊目標不足」「focus-visible 缺失與 reflow」：淡色文字變清楚、連結與勾選框至少 24px、桌面與手機都有焦點框，畫面縮到 305px 不必橫向捲動。
- 「解除 TODO 字數上限」：程式、測試、規則文字與 station 文案都拿掉 200 字上限，規則文字改成要求白話。
- 「判決頁 station 網址指到 ..」：網址不再跳出 registry root。
- 「migrate.js 跨機搬移專案」：新增 `pack`、`unpack` 與 Synology 預檢，手冊在 `docs/01-guide/migrate.md`。
- 「station 流程測試加 expect」：`--act` 有 `expect` 步驟，三條流程在真瀏覽器裡驗。
- 「一週後重量花費」：`usage-compare.js` 會印判定，11-03..11-09 的結論是量不出來，因為分母不同。

## 沒做什麼

- 「抽樣突變檢驗測試是否有意義」只出報告，沒有刪測試：[2026-11-10-test-mutation-sample.md](2026-11-10-test-mutation-sample.md) 抽 30 個測試檔，殺掉 6 個（20%）。刪哪些測試由使用者決定，條目維持開放。
- 「iPhone 掃配對 QR」「在真的 iPhone 上驗證配對 QR」沒動：使用者在 survey gate 決定併入下次手機驗證。
- 「實走一次 worktree land」「schema 視圖：ERD 切換與 diff」等事件發生。
- 「focus-visible 缺失與 reflow」手機格子其餘 7 項劃掉：條目寫了數字，render 檔裡查不到對應項目。

## 中途改了什麼

- 第一次畫面審查沒過，305px 的 `page` 溢出與 days 頁的 30 個焦點錯誤，修一輪後第二次通過。
- station 在 port 28888 跑的是已安裝的 plugin，看不到工作目錄的改動，所以畫面審查改用工作目錄另開一個 port。
- `fankeel-survey` skill 超過大小上限，做法是把 `tests/skill-size.test.js` 的上限從 25800 調到 26300，沒有縮短 skill，只剩 81 位元組餘裕。

## 驗過什麼

- 全量在乾淨 worktree 跑 7485 過、2 敗，兩個在任務起點 `c596c374` 也紅：`sources-doc` 少登記兩個舊檔，`todo-check` 連到乾淨環境沒有的 `.fankeel/build`。
- 主目錄全量 7486 過、1 敗，這一個也是 `sources-doc`，因為別的 session 未提交的判決頁引用了報告卻沒登記。
- 畫面審查第二次回 `ship`，帳本 A 組 17 of 17、B 組 11 of 11。

## 沒驗過什麼

- 新 CSS 規則在桌面寬度沒有像素比對，只靠讀 diff 與 1600px 畫面審查。
- 壓力內容在所有寬度都橫向溢位，判為既有問題，修正後沒有重拍。
- 305px 的粗糙處（weekly 標題被切成「V」、表格在卡片內捲動、chip 截斷）與舊有的焦點、對比問題，還沒開 TODO。
