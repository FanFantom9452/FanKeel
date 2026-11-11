---
status: current
last_verified: 2026-11-11
---

# TODO 全表盤點（11-11 第五輪）：做了什麼、沒做什麼

一句話：這輪關掉三條 TODO（英文封存設定頁溢出、build 是否平行到最快、sessions 等待報表），`sessions.js --waits` 能列出每種呼叫等了多久，knip 6.45.1 重量後仍關著，iPhone 真機驗證降為 Watch；開工前的上線整理讓 `onboard.js --full` 在本 repo 全部通過；判官盤點近 200 個 session 交給另一個 session。

一份計畫，5 個任務，4 個在 main 上落地，1 個交出；發版 0.209.0。

## 做了什麼

- 「英文設定封存頁橫向溢出」：CSS 先前已修好，這輪補上 390 寬的測試（每個 help tip 打開後都在視窗內），`.fankeel/render.json` 加三筆封存頁；land 時用 `render.js --layout` 拍英文介面 390 與 1280 兩種寬度，`overflow` 與 `clipped` 都是空的。
- 「build 階段以最快速度平行處理」：實測報告 [2026-11-11-build-parallelism.md](2026-11-11-build-parallelism.md) 回答「否」：每場 build 同時跑的數量都等於 plan 允許的最寬組，慢在預答期間 guard 停下來等人核准，共 156.3 分鐘；三個修正方向各開一條 TODO。
- 「〔sessions〕內文存算法」：`node scripts/sessions.js --waits` 依呼叫種類列出等待時間，讀不到的 transcript 另外計數並印在第一行。
- 「knip 認得 CJS namespace」：6.45.1 重量，`--trace-export clearBadge` 仍是 `(no imports found)`，unused exports 513 個，條目維持關著並重蓋日期。
- 「在真的 iPhone 上驗證配對 QR」：降為 Watch，事件是有 iPhone 可以掃。
- 上線整理（開工前）：根目錄 `NOTICE.md` 算 reference 不再算沒歸類；`tree-listing` 改讀完整的樹，樹超過 50 列也能過；18 條跑掉的行號參照修正；`layout.md` 列出根目錄五個檔，樹維持 49 列。

## 沒做什麼

- 「離開後自動工作流不被誤攔截」：判官盤點近 200 個 session，使用者決定交給另一個進行中的 session（離開後工作流強化），這裡沒動條目。
- 「實走一次 worktree land」「iPhone 掃配對 QR」「schema 視圖：ERD 切換與 diff」：等外部事件或有手機的人。

## 中途改了什麼

- 盤點時使用者把判官盤點與等待報表兩條從 Needs a decision 排進本輪。
- build 中另一個 session 開工處理預答與攔截，判官盤點因此交出，避免同一份分析跑兩次。
- 使用者要求預答與 gate 流程由程式強制，記成新條目「預答與 gate 要程式強制」。
- knip 的 `npx` 被權限擋下，改由主控在使用者核准下執行。

## 驗過什麼

- 快速套件 7625 過 1 敗，敗的是 sources-doc 少一列 Cited by，修正後該測試檔重跑通過；land 跑完整套件。
- 帳本 4 of 5，第五項交出；`docs-check` 清楚；`onboard.js --full` 全部通過。
- 英文封存設定頁 390 與 1280 實拍，`layout.json` 沒有溢出。

## 沒驗過什麼

- 三項變異驗證沒跑成（`css:267`、`css:93`、`waitsOf` 的 array content 分支），因為 mutator 的 worktree 基底停在舊的 commit；`css:267` 在 390 寬是否多餘、array 分支是否有測試擋，都只靠讀程式判斷。
- 平行度報告的樣本只有 11-01 之後的 6 個 session。
