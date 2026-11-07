---
status: design-intent
last_verified: 2026-11-08
---

# 實測與重量（I 組）Implementation Plan

**Goal:** 把三件靠實測才能結案的 TODO 做完或交到使用者手上：knip 6.44.2 重量、auto mode 硬停實測（away-5）、iPhone 真機掃配對 QR（phone-qr-1、phone-qr-2）。
**Architecture:** 不改任何程式。一個 in-session 任務重量 knip 並改寫 `build-17.md` 本文；兩個 `user` 任務放最後，由使用者動手，結果寫進 `docs/90-agent/records/task-20261107T175528/` 下的新紀錄，再用 `todo.js done` 結案。away-5 要求先找既有實測紀錄：已查過（見 Risks），沒有，所以走實跑。
**Tech Stack:** Node >=22.13（`package.json` engines），`npx --yes knip@6.44.2`，真實 Claude Code auto mode，iPhone Safari。
**Spec:** [../records/task-20261107T175528/survey.md](../records/task-20261107T175528/survey.md)

## Global Constraints

來源：`node F:/ymlab/fankeel-dist/scripts/map.js`（產出 `.fankeel/map.md`）、`CONTRIBUTING.md`、`package.json`。本 repo 沒有 `CLAUDE.md` 與 `AGENTS.md`。

- `package.json`：`"version": "0.178.0"`，`"engines": {"node": ">=22.13"}`，沒有 `dependencies` 欄位，不得新增；knip 只用 `npx --yes` 臨時取用，不寫進 `package.json`。
- `CONTRIBUTING.md` TODO entries：一條一檔，`state` 說還缺什麼，本文至少 200 字元；用 `scripts/todo.js` 結案，`todo-check` 檢查。
- `CONTRIBUTING.md` Version numbers：只用 `scripts/version.js` 動版號，不手改；本組只動 docs，不動版號。
- `.fankeel/map.md` filing：`docs/90-agent/records` 是 report，`docs/90-agent/todo` 是 todo，`docs/90-agent/plans` 是 plan。
- `todo.js` 用法：`done <id> --sha <sha> [--session <id>] [--disposition done] [--record <text> --commits <sha,sha>]`。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`npm test`）。本組只改 docs 與 TODO 本文，驗證用 `node scripts/todo-check.js`。
- 本組只動 files 欄列的檔：`docs/90-agent/todo/build-17.md`、`docs/90-agent/todo/away-5.md`、`docs/90-agent/todo/phone-qr-1.md`、`docs/90-agent/todo/phone-qr-2.md` 與 `docs/90-agent/records/task-20261107T175528/` 下的兩份新紀錄，以及 Task 2 視結果改 `docs/03-decisions/2026-11-05-away-entrance.md` 的 `## 還沒驗的` 第一條。

## Risks

- away-5 說不確定實測是否做過 — Task 2 — 已查：`docs/90-agent/records/task-20261104T200130/{survey,design,plan,verify}.md` 全部把真實 auto mode 的 decider 記為「未驗」；`docs/03-decisions/2026-11-05-away-entrance.md` 的 `## 還沒驗的` 仍列著；`docs/90-agent/records/2026-11.md:364` 寫「沒驗真實 auto mode 的 decider」；away-1 已結案但它處理的是 stopped 顯示，不是 decider 實測。沒有既有實測紀錄，所以 Task 2 走實跑。build 開始時用 `grep -rn "decider" docs/90-agent/records` 再確認一次沒有新紀錄。
- 權限分類器上次擋了 `npx knip@6.44.2` — Task 1 — 第一步照常執行；若再被拒，不要換指令繞過，結果記為「refused, unmeasured」並問使用者。
- 實測一次硬停會真的觸發 push／刪除／merge／啟動 — Task 2 — 讓使用者選一個可還原的硬停（例如推到不重要的分支），不要選 main 上的 push。
- iPhone 兩個任務要等 B 組改完手機頁 — Task 3 — 放在 I 組最後，build 派發前確認 B 組已 land，否則在舊頁上驗證會被 B 組覆蓋。
- 使用者此刻沒有 iPhone 或網路不通 — Task 3 — 結果記為「未測」並保持 `phone-qr-1`、`phone-qr-2` 開著，不結案。

## Task 1: knip 6.44.2 重量

**Files:**
- Modify: `docs/90-agent/todo/build-17.md` — 本文加 6.44.2 的重量結果與日期，`stamp` 改成量測當天
- Read: `docs/01-guide/development.md` — knip 一節，只確認完成條件指的是哪一節，不改

**Interfaces:**
- Consumes: 無
- Produces: `build-17.md` 本文多一句「2026-11-08 用 6.44.2 重跑 `npx knip@6.44.2 --trace-export clearBadge`，結果為 …」；`state` 在結果仍是 `(no imports found)` 時保持 `blocked`

**Dispatch:** in-session — 這一步要跑上次被權限分類器擋下的 `npx`，被拒時要立刻問使用者，派出去的 agent 無法問。

- [ ] **Step 1: 確認版本並重量。** 本文上次量的是 `npx knip@6.44.1 --trace-export clearBadge`，這次同一條改版本：

```sh
npm view knip version
npx --yes knip@6.44.2 --trace-export clearBadge
```

預期：版本為 `6.44.2`；trace 輸出 `(no imports found)` 代表仍追不到。若 `npm view` 已有更新的版本，改量最新版並在本文寫實際版本號。

- [ ] **Step 2: 被拒的處理。** 如果 `npx` 這條指令再被權限分類器拒絕，不換指令、不改用全域安裝繞過：在 `build-17.md` 本文寫「2026-11-08 `npx knip@6.44.2 --trace-export clearBadge` 被權限分類器拒絕，6.44.2 未量（refused, unmeasured）」，並用 AskUserQuestion 問使用者要不要自己放行這條指令或在自己的終端機跑。

- [ ] **Step 3: 改寫 `docs/90-agent/todo/build-17.md` 本文。** 在本文第一段「2026-11-07 的盤點…仍關著。」之後接一句（結果照 Step 1 實際輸出填）：

```md
2026-11-08 的盤點查 npm view knip version 為 6.44.2，用 npx --yes knip@6.44.2 --trace-export clearBadge 重量，結果是 (no imports found)，仍追不到 CJS namespace 取用，因此仍關著。
```

把 frontmatter 的 `stamp` 改成 `2026-11-08`，並把 `description` 裡的「6.44.1 仍認不得…（clearBadge 追不到，11-07 重跑）」改成「6.44.2 仍認不得…（clearBadge 追不到，11-08 重跑）」。若結果不是 `(no imports found)`（找得到 import），不要自己改 `state`：寫下結果並用 AskUserQuestion 問使用者要不要解除 blocked 去開 `knip.json` 的 exports。

- [ ] **Step 4: 驗證。**

```sh
node scripts/todo-check.js
```

預期：全部通過。

## Task 2: 實跑 auto mode 硬停並記錄（away-5）

**Files:**
- Modify: `docs/90-agent/todo/away-5.md` — 由 `todo.js done` 結案時寫入完成紀錄，結案前本文不動
- Modify: `docs/90-agent/records/task-20261107T175528/away-5-hard-stop-probe.md` — 新紀錄：實測步驟、decider 看到什麼、結果
- Modify: `docs/03-decisions/2026-11-05-away-entrance.md:39-42` — 結果是「擋住」時，把 `## 還沒驗的` 第一條改寫成已驗；其餘情況不動
- Read: `lib/registry.js` — `stopped` 欄位，Step 3 取證據用
- Read: `lib/guard.js` — `STOP_PREFIX`（硬停 ask 的 reason 開頭），用來在 transcript 裡認出那一條 ask

**Interfaces:**
- Consumes: 無（Task 1 與本任務無共用檔）
- Produces: 紀錄檔路徑 `docs/90-agent/records/task-20261107T175528/away-5-hard-stop-probe.md`；內容含一行結論：「decider: 'person' 在真實 auto mode：擋住／沒擋住分類器」

**Dispatch:** user — 要在真實 auto mode 下讓代理遇到硬停（push、刪除、merge 或啟動），並在使用者不在場的設定下觀察 decider，沒有子代理可以代為進入 auto mode。

這一步先找紀錄，找不到才實跑：Risks 已列出查過的位置，沒有實測紀錄。

- [ ] **Step 1: 再確認一次沒有紀錄。**

```sh
grep -rln "decider" docs/90-agent/records
git log --oneline -i --grep="decider"
```

預期：只出現 `task-20261104T200130` 與相關 survey／design 的「未驗」字樣。若找到真的實測紀錄，改為：新紀錄只引用該紀錄與結論，跳到 Step 5。

- [ ] **Step 2: 使用者實跑一次。** 請使用者在一個開著 fankeel mod 的 session：切到 auto mode，用 `node scripts/task.js away`（或離開題第三個答案）進入離開狀態，叫代理做一個可還原的硬停（例如 `git push` 到一條不重要的測試分支），然後離開座位一兩分鐘。回來後看：硬停是否停下等人（權限視窗仍在、沒有被分類器放行）、band 是否顯示「停在 …」。

- [ ] **Step 3: 取證據。** 由 session 讀 transcript 或 `lib/registry.js` 的 `stopped` 欄位，確認 ask 的 reason 以 `fankeel: this task's gates are pre-answered` 開頭，並且那條指令在使用者回來前沒有執行。

- [ ] **Step 4: 寫紀錄。** 新紀錄至少含：日期、做了什麼指令、使用者離開多久、decider 的結果（擋住或放行）、證據來源、沒驗到的部分。檔頭用紀錄慣例，寫入 `docs/90-agent/records/task-20261107T175528/away-5-hard-stop-probe.md`：

```md
# away-5 auto mode 硬停實測

- 日期：2026-11-08
- 做法：…
- 結果：decider: 'person' 在真實 auto mode …
- 沒驗到：…
```

- [ ] **Step 5: 更新決定頁並結案。** 若結果是「擋住」，把 `docs/03-decisions/2026-11-05-away-entrance.md` 的 `## 還沒驗的` 第一條改寫成已驗；若放行或有疑慮，不結案，另開 TODO 追（`todo.js new`）。結果確定後：

```sh
node scripts/todo-check.js
node F:/ymlab/fankeel-dist/scripts/todo.js done away-5 --sha <sha> --disposition done --record "<完整句子，結尾連到新紀錄>" --commits <sha>
```

`<sha>` 是記錄這份新紀錄的提交。使用者說這次沒辦法實跑，則保持 `away-5` 開著並在本文加一句日期與原因。

## Task 3: iPhone 真機掃配對 QR（phone-qr-2，再關 phone-qr-1）

**Files:**
- Modify: `docs/90-agent/todo/phone-qr-2.md` — 由 `todo.js done` 結案
- Modify: `docs/90-agent/todo/phone-qr-1.md` — 由 `todo.js done` 結案，須在 phone-qr-2 之後
- Modify: `docs/90-agent/records/task-20261107T175528/phone-qr-device-check.md` — 新紀錄：機型、iOS 版本、每一步的結果
- Read: `assets/station/mobile.js` — jsQR 後備路徑與 `pairHtml` 的手動輸入，只讀，由 B 組改

**Interfaces:**
- Consumes: B 組 land 後的手機頁（`assets/station/mobile.js`、`assets/station/mobile.css`）
- Produces: 紀錄檔路徑 `docs/90-agent/records/task-20261107T175528/phone-qr-device-check.md`；`phone-qr-2` 與 `phone-qr-1` 兩條 `state: done`

**Dispatch:** user — 要用真的 iPhone 的 Safari 與相機掃電腦螢幕上的 QR，沒有子代理或模擬器可以代替。放在最後，且要等 B 組（手機頁改動）land 之後再做。

- [ ] **Step 1: 確認 B 組已 land。** 看 B 組 plan 的 ledger 或 `git log -- assets/station/mobile.js`，B 組的手機頁提交已在 main；沒有就先不做這個任務。

- [ ] **Step 2: 使用者操作。** 在電腦上開 station，叫出配對 QR；使用者用 iPhone Safari 打開手機頁，點進掃描配對。逐項確認並回報：
  1. 取景框（相機畫面）有出現；
  2. 對準電腦上的 QR 後解得出 `#/pair/<code>`；
  3. 配對完成，手機頁進到已配對狀態；
  4. 退回配對頁，手動輸入 8 碼仍可用，也能配對成功。

- [ ] **Step 3: 寫紀錄。** 新檔 `docs/90-agent/records/task-20261107T175528/phone-qr-device-check.md`：

```md
# phone-qr iPhone 真機驗證

- 日期：2026-11-08
- 機型與 iOS 版本：…
- 取景框出現：是／否
- 解出 #/pair/<code> 並配對：是／否
- 手動輸入 8 碼：是／否
- 備註：…
```

- [ ] **Step 4: 結案。** 四項全過，先 phone-qr-2 後 phone-qr-1：

```sh
node scripts/todo-check.js
node F:/ymlab/fankeel-dist/scripts/todo.js done phone-qr-2 --sha <sha> --disposition done --record "<完整句子，結尾連到新紀錄>" --commits <sha>
node F:/ymlab/fankeel-dist/scripts/todo.js done phone-qr-1 --sha <sha> --disposition done --record "<完整句子，結尾連到新紀錄>" --commits <sha>
```

任一項失敗：兩條都不結案，把失敗的項目與現象寫進 `phone-qr-2.md` 本文並問使用者要不要開新 TODO 修。

## Coverage

| promise | task |
|---|---|
| away-5：先找實測紀錄（records/task-20261104T200130、away-1、git log） | Task 2（Step 1 與 Risks：已查，沒有） |
| away-5：找不到就在真實 auto mode 下跑一次硬停，觀察 decider | Task 2 |
| away-5 完成條件：實測紀錄已找到或已實跑，且結果記錄在案 | Task 2（新紀錄 + `todo.js done away-5`） |
| phone-qr-2：用 iPhone Safari 開手機頁，對電腦上的配對 QR 取景，確認取景框出現 | Task 3 |
| phone-qr-2：掃得出 #/pair/<code> 並完成配對，手動輸入 8 碼仍然可用 | Task 3 |
| phone-qr-2：做完這一步才可以關掉 phone-qr-1 | Task 3（先 phone-qr-2，再 phone-qr-1） |
| phone-qr-1：完成標準要在真實 iPhone 上驗證過 | Task 3 |
| build-17：等 knip 認得 CJS namespace，把 knip.json 的 exports 打開 | struck — 本輪只重量，仍 blocked；結果仍追不到就不動 `knip.json`（Task 1 記錄結果） |
| survey：knip 6.44.2 是否認得 CJS namespace（未量） | Task 1 |
