---
status: decision
last_verified: 2026-11-11
---

# plan 關卡交棒（11-11）

一句話：plan 關卡（路線沒有 plan 時是 design 關卡）是交出方向盤的唯一一點；選了交棒，後面各站的關卡與單題的站內題都由 `hooks/gate.js` 帶 `(Recommended)` 那一項過，收不回來的動作不管人在不在都排進收工清單，換站順序由 `task.js stage` 擋。

這頁修訂三份決定：

- [2026-10-19 不讓常備答案代答 gate](2026-10-19-no-unattended-gate.md)：「宣告離開時 gate 仍問人」那半句不再成立；「不加 profile 常備答案」那半句仍成立。
- [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md)：預答的範圍變了。11-03 是 plan 關卡之後另問一題，由 `task.js preanswer` 記下使用者挑的幾站，只代答站關卡，站內題一律照問。現在選交棒就代答路線上每一站的關卡，單題的站內題也代答；`task.js preanswer` 仍在，只是不再為它另問一題。
- [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md)：排隊不再只限 `leavingAt`，收工清單也不再等使用者回來才寫。

來由是判決 [攔截盤點與 plan 後全部預答](../90-agent/judgements/2026-11-11-intercept-ledger-flow.md)，以及 TODO [預答與 gate 要程式強制](../90-agent/todo/gate-29.md)、[離開後自動工作流不被誤攔截](../90-agent/todo/away-9.md)。

## 決定

- plan 關卡的選項固定四個：`Go to Build — 交棒，之後全部走 Recommended (Recommended)`、`Go to Build — 每站照問`、`Stay in Plan`、`暫停 Plan`。路線沒有 plan 時，design 關卡用同一組，`Stay in` 與 `暫停` 後面換成 Design。`lib/stages.js` 的 `HANDOVER_ASK` 與 `lib/render.js` 的關卡規則照這組寫，不再另問 header 是 `預答` 的題。
- 答交棒：`hooks/resume.js` 一次寫入路線上每一站的預答（沿用 `registry.awayAnswers`）與新欄位 `handoverAt`。答「每站照問」兩者都不寫。
- `handoverAt` 不因使用者下一句話而清，這點和 `leavingAt` 不同；開新 task 或 `down` 時清。
- 交棒後的站內題：只有一題、不是多選、恰好一個選項以 `(Recommended)` 結尾時，`hooks/gate.js` 代答，並在攔截日誌記一行 `answered`。零個或多個 `(Recommended)` 照問，judgement 的題也照問。只宣告離開（`leavingAt`）而沒有交棒時，站內題照舊問人。
- hands 題多一個選項 `晚點做，記到收工清單 (Recommended)`，選了就記一條 TODO 並列進收工清單。
- 硬停：`handoverAt` 或 `leavingAt` 有值時，push、delete、merge、launch、rules 五類一律 `deny`，記進 `stopped` 並標 `queued: true`。交棒後 reason 是 `fankeel: queued after the plan-gate handover`，離開時是 `fankeel: queued while you are away`，兩者都以 `fankeel: queued` 開頭。兩者都有值時用離開的那句；兩者都沒有值時照舊 `ask`。
- 例外（11-16）：`land.integration: merge` 下 land 的合併，以及任務自己證明過的 worktree 清理，交棒中不排隊，見 [交棒中誰的話先算](2026-11-16-handover-profile-order.md)。其餘照上一條。
- 收工清單在 `task.js stage land` 進 land 站時寫成 `queued.sh`（沿用 `lib/queued.js`），land 的報告逐條列出。
- 換站順序：目前這站的關卡沒有作答紀錄時，`task.js stage <後面的站>` 拒絕，exit 非 0，stage 不變。作答紀錄是 `registry.gateClose` 寫的 `gateAnswered: {stage, at}`。往回（Back to）與 `down` 不受限。
- 一站結束到下一站開始的完整順序，寫在 [enforcement.md](../90-agent/reference/enforcement.md) 的「換站順序」一節。
- profile 常備答案仍不做：交棒只寫在這個 task 的紀錄上。

## 為什麼

- 現存紀錄裡，硬停問人 127 次全被核准，0 次拒絕。最久一次等了約 10 小時，那條指令只是含 `Start-Sleep` 的誤判。問人沒擋下任何事，只換來等待，所以交棒後不分在場一律排隊。
- 預答模式下，攔截發生時距離上一句人類輸入的中位數是 5,222 秒。「人在但沒盯著」才是常態，而 `leavingAt` 只認宣告離開，蓋不到這種情況。
- 預答之後仍有 55 題等人，合計約 6 小時，其中 build 關卡 14 題、verify 關卡 8 題、build 站內 16 題、land 站內 5 題，其餘 12 題另屬別的類型。
- 14 個預答的 session 有 4 個把預答題問在 plan 關卡之前。預答題併進 plan 關卡、換站順序由程式擋，這種錯就沒有地方發生。
- 和 10-19 不矛盾的理由沿用 11-03：答案是使用者在同一個 task 的 plan 關卡看過 plan 之後親口給的，不跨 task。關卡照樣被問，報告照寫，使用者回來時每一站的報告與答案都在。

## 放棄了什麼

- 只修誤判、流程不動：預答後仍等人的 55 題與錯序換站都還在。
- 預答題留在 plan 關卡之後另問一題：問錯時機的 4 個 session，就是因為那是另一題。
- 人在場時硬停照問：127 次詢問沒有一次被拒，照問只是等待。
- 交棒後站內題照問：build 與 land 的站內題是預答後最常卡住的地方，共 21 題。
- profile 常備答案：維持 10-19 的拒絕，跨 task 的代答仍不做。

## 還沒驗的

- host 是否接受「allow 加上 answers、不顯示問題」：沿用 11-03 的未驗項，站內題代答走的是同一條路。
- stage agent 收到 `fankeel: queued` 的 deny 之後，是否繼續做別的事而不是停掉整站：沿用 11-06 的未驗項，只有 reason 文字引導。
