# K ready — notes for the plan-stage session

## 1. 已併進計畫的（舊 notes §1、§2）

- `tests/brief.test.js:131`、`:151-152` 與 `tests/brief-group.test.js:52` 的舊名斷言：現在是 Task 1 的 `Test:`，在第 7 步改。不再有預期中的紅。
- `lib/gatereport.js:152-172` 的 `newest()` 原本只認 `^build-g\d+\.md$`，gate 頁會讀不到帶 stem 的報告（findings K-1）：現在是 Task 1 的 `Modify:`，第 6 步改。`-commit`、`-failed`、`-answer` 不算候選。`tests/gatereport.test.js` 在 :152 之後加一條帶 stem 的案例。
- `hooks/guard.js:59` 認得帶 stem 的報告名：搬到 Task 2 第 3 步，測試在 `tests/group-report-name.test.js` 檔尾。`-commit`、`-failed`、`-answer` 照舊不受保護。Risks 的引用改成 `tests/guard-handoff-write.test.js:62`（researcher 寫 `survey-sources.md` 要放行）。
- `agents/fankeel-brain.md:144` 和 Agents 路徑的新規則 `review-<plan stem>-<n>.txt`：搬到 Task 3 第 1 步，由 session 寫，測試加在 `tests/brief-group.test.js` 檔尾。
- `ProfileSetup.tsx` 的 :1、:63、:284 改成十一題：在 Task 2。

## 2. 為了每個任務最多 3 個 `Modify:` 調的配置

要改的檔共 9 個（加了 `lib/gatereport.js`），2 個非 user 任務只放得下 6 個。目前的配置：

- Task 1：`lib/handoff.js`、`lib/render.js`、`lib/gatereport.js`。產生報告名的地方和讀報告名的地方放在一起。
- Task 2：`hooks/guard.js`、`station-ui/src/lib/profile-setup.ts`、`station-ui/src/components/ProfileSetup.tsx`。這兩件事彼此無關，放在一起只是為了守住上限。
- Task 3（`Dispatch: user`）：`agents/fankeel-brain.md`、`docs/02-architecture/users.md`。brain 規則是 markdown，由 session 在第 1-2 步跟 users.md 一起寫、一起 commit，不等 Desktop 實按。實按之後的 chip 句另外一個 commit。
- `skills/fankeel-build/SKILL.md` 不改，淨增 0 bytes。單一 brain 照 skill 的 `review-<n>.txt` 命名，不會撞名。
- lint 規定一個測試檔最多 2 個任務寫，所以 `tests/group-report-name.test.js` 只給 Task 1、2 寫，brain 規則那條放進 `tests/brief-group.test.js`（Task 1、3 寫）。

## 3. 協調者要求的 Read 調整

- 拿掉了 `assets/station-v2/index.html` 的 Read，因為它屬於 L 組。users.md 的 Shell 句也不再寫這個路徑，改寫 "The station is served at `/v2` (the bundle the Framework line names)"。:13 的 Framework 行原本就有 `` `assets/station-v2/` ``，`tests/worktree-land-order.test.js:51` 照樣找得到。
- `lib/profile.js:46` 照舊是 Read，註明歸 F0 組、只讀。
- `lib/remote.js` 現在已列在 `## 共用介面`（C → K 只讀），Task 3 的 Read 照舊。

## 4. 本組 owns 以外、留待後續

- `tests/handoff-commit-stem.test.js:30` 的測試標題寫 "the report file does not take the stem"。斷言仍然會過（沒給 plan、`/r` 也不存在），但標題已經不對。建議改成 "with no plan and nothing on disk, the report keeps the plain group name"。
- `station-ui/src/components/Settings.test.tsx:9` 的註解還寫「ProfileSetup（十題）」，應改成十一題。只是註解，不影響測試。
- `docs/90-agent/todo/build-20.md`、`pane-30.md`、`station-ui-13.md` 在 land 時關。

## 5. Pane 那一點（§9 第二點）

程式碼已經在 `main` 上：9deeda8a8、cce30d7ab（pane-30）在 `hooks/pane.ts:755-793` 加了 `REMOTE_BUSY`／`REMOTE_NONE` 兩種 toast，`tests/pane-remote-press.test.js:150-184` 涵蓋。K 不改 `hooks/pane.ts`，剩下的只有在 Desktop 上實按，見 Task 3。
