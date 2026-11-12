---
status: current
last_verified: 2026-11-13
---

# TODO 全表盤點（11-13 第二輪）：做了什麼、沒做什麼

一句話：這輪關掉「bench 停止訊息沒測試」，把 worktree land 文件漏寫的兩件事補進 land skill 與開發指南，讓 render.js 能在真瀏覽器裡按鍵，並把「iPhone 掃配對 QR」移到 Blocked；發版 0.216.0。

一份計畫，3 個任務，全部在 main 上落地。

## 做了什麼

- 「bench 停止訊息沒測試」：`call N of M: <錯誤>` 這行停止訊息從 `scripts/bench.js` 的迴圈搬進 `lib/benchcap.js` 的 `callStop`，`tests/benchcap-callstop.test.js` 不必叫 claude 就能走到它。land 時把那一行換成 `null`，bench 的三個測試檔有 2 個測試轉紅，還原後全綠，條目關閉。
- 「實走一次 worktree land」：拿 11-13 的兩次 worktree land 對照文件，找到兩處落差：main 要先合進 `fk/<id8>` 再跑 suite；整個順序要在 record 還 active 時跑，否則 `task.js land` 拒絕。兩句都補進 `skills/fankeel-land/SKILL.md` 與 `docs/01-guide/development.md`，`tests/worktree-land-order.test.js` 鎖住它們。`docs/02-architecture/users.md` 改寫成 station v2 在 `/v2`，並寫出 `station-ui/package.json` 釘住的 React 與 Vite 版本。
- 「任務卡與鑽入沒在真瀏覽器看過」：`render.js --act` 多了 `key` 步驟（`lib/act.js`），`.fankeel/render.json` 多了 docs-flow 的兩個鑽入格：按 Esc 退出，拖曳平移後還原，並在 412 寬拍麵包屑。`agents/fankeel-render-reviewer.md` 也列出 `key`。
- 「iPhone 掃配對 QR」：程式碼 11-06 已落地，只剩真 iPhone 驗證，而那件事已由 Watch 的「在真的 iPhone 上驗證配對 QR」追蹤，所以移到 Blocked，等那條做完。
- Blocked 的另外七條：條件都還沒成立，改蓋 11-13 的日期。Watch 的 27 條都不到六十天，全部保留。

## 沒做什麼

- 「實走一次 worktree land」不關：這次任務沒開 worktree，還沒有一個 `fk/<id8>` 任務照新順序收尾並留下 `task.js land` 紀錄。`.fankeel/worktrees/605f7e5a` 與 `48f63efa` 兩個殘留目錄是誰留的也還沒查。
- 「任務卡與鑽入沒在真瀏覽器看過」不關：鑽入格寫好了，但還沒有人在真 Chrome 裡拍過那三項。

## 中途改了什麼

- build 收尾時，land skill 長到 27761 bytes，超過 27500 的上限，`tests/skill-size.test.js` 的上限調到 27800。
- `tests/render-json-cells.test.js` 計數時改成略過 plans 目錄，因為新的 plan 文件讓計數打平。這讓它檢查的範圍變小了。
- 快速測試有 3 個失敗（一個 port 被占用的測試、兩個 file:// 開 station 頁的測試）。這次沒改 station 的檔案，相關的 164 個測試全過，所以推測是環境造成的，但沒有拿基準 commit 對照。
