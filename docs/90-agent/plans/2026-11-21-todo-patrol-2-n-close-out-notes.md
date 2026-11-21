# N close-out — notes

## 放不進三個 task 的兩條：station-ui-17、pane-21

每個 task 最多 3 個 `Modify:`（`FILE_CAP`，`ledger.js lint` 報 `Task 3: 7 Modify: files, over FILE_CAP (3)`），`Modify:` 也不能寫資料夾。N 的三個 task 已排滿：

- Task 1：`lib/station.js:1180-1186`、`station-ui/src/lib/phoneWhy.ts`、`docs/90-agent/todo/station-115.md`
- Task 2：`docs/90-agent/todo/station-111.md`、`station-ui-14.md`、`station-ui-15.md`
- Task 3：判決檔、`.fankeel/profile.json`、`docs/90-agent/todo/prose-1.md`

所以這兩條不在 N 的計畫裡。建議交給完成條件本來就落在那裡的組，請握 plan 的 session 決定：

- **station-ui-17**（檔案頁語法色｜深色看不清）：完成條件是「render 截圖在深淺主題下程式碼都讀得清楚」，重拍正是 F 組 Task 3 的事。F 重拍後跑
  `node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-17 --sha 1391f2972 --record "檔案頁的語法色改成深淺兩套（FileViewer.tsx 的 SYNTAX），跟著頁面主題換；F 組重拍後深淺都讀得清楚。" --commits 8fdcc775d,f38ee517a,1391f2972`
  （F 的 owns 沒有 `docs/90-agent/todo/`，要在 F 的 index 列加上 `docs/90-agent/todo/station-ui-17.md`，或在收工清單做。）
- **pane-21**（Pane｜Desktop 實機沒點過）：你選了「六個 tab 之前就測過，程式碼相同算通過」；它的完成條件還要跑 `archive.js` 封存 `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md` 與 `-notes.md`，這兩個檔歸 G。G Task 3 封存時一起關：
  `node F:/ymlab/fankeel-dist/scripts/todo.js done pane-21 --sha <git log -1 --format=%h -- hooks/pane.ts hooks/pane-tabs.ts> --record "你選了：Pane 的六個 tab 之前就在 Desktop 測過，程式碼相同，算通過；l-bundle 兩份計畫已封存。" --commits <同一個 sha>`

## station-115 有一處不歸任何一組：`station-ui/src/lib/review.ts:84`

survey 寫「review.ts 已沒有」，但 b744ce450 上 `station-ui/src/lib/review.ts:84` 仍是
`/** 2–3 件任務逐站並排（舊 Sessions 比較，lib/sessions.ts:240 compareOf 的 stages）…`，
而 station-115 的完成條件要 grep 這個檔。`review.ts` 不在任何一組的 owns，所以 N Task 1 照計畫只改另外兩處；grep 還看得到它，就不關 station-115，只把條目的「要做成」縮成剩下這一處。

若想這次一起關：把 `station-ui/src/lib/review.ts` 加進 N 列的 owns（D、I 都沒有它；I 改 `sessions.ts`，`compareOf` 若被 I 刪掉，這行的 `lib/sessions.ts:240` 引用也要一起改），Task 1 再加一個 `Modify:`——但 Task 1 已有 3 個 `Modify:`，要先把 `docs/90-agent/todo/station-115.md` 的關檔移到別處，或另開一組。

## index lint：N 讀了兩個不在 `## 共用介面` 的檔

`ledger.js --plan <index> lint` 報：

- `group N: station-ui/src/components/Now.tsx from group D is not in 共用介面` — Task 1 的新註解指向 `Now.tsx` 的 `tallyOf`（`:125-126` 讀 `series.landed[n - 1]`），Task 1 第 1 步也 grep `export function tallyOf`。請在 `## 共用介面` 加一列：`station-ui/src/components/Now.tsx` 的 `tallyOf(series: Series | null): Tally`｜產出 D｜使用 N｜N 只在註解裡點名、只 grep，不改。D 若改了這個名字，N Task 1 第 1 步會停下回報。
- `group N: assets/station-v2/app.js from group F is not in 共用介面` — Task 2 第 6 步 grep 已提交的 `app.js` 不含「不問就畫」（station-ui-14 的完成條件）。N 排在 F 之前，讀的是 3fe1aec91 之後已提交的版本。請在 `assets/station-v2/` 那列的使用組加上 N（只 grep，不改）。

`Work.tsx`（D）已在 `## 共用介面` 列出，所以 Task 1 讀它的 `ForceClear` 沒有被報。原本 Task 1 讀 `Mobile.test.tsx`（I）只為了說明它不斷言全文，已拿掉這個 Read，不再跨組。
