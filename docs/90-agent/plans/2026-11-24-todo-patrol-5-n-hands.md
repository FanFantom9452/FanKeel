---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）N 組：要你親手做的四條 Implementation Plan

**Goal:** 你在 Claude Code Desktop 和手機上親手點過三件事，各自的結果決定四條 TODO 能不能關：pane-21、pane-30、station-ui-21、station-103。
**Architecture:** 三個任務都是 `**Dispatch:** user`，排在本輪最後（L 重建 bundle、M 改帳之後）。由你點，session 照你說的結果先跑 `scripts/archive.js` 封存兩份舊計畫、成功了才跑 `scripts/todo.js done` 關檔，最後 commit。任何一步結果不對，就不關那條，由 session 把你看到的照原樣寫進那條 TODO（`todo.js amend --append`）。
**Tech Stack:** Claude Code Desktop 的 Pane（`hooks/pane.ts`）；React 版 station 的 `/m`（`assets/station-v2/`，由 L 組重建），透過 Tailscale tailnet 在手機上開；`scripts/todo.js`、`scripts/archive.js`、`scripts/station.js`（Node）。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- 所有指令在 `F:/ymlab/fankeel` 下跑（index:15）；下面的 shell 區塊都是 bash（Git Bash）。
- `docs/90-agent/todo/*.md` 只透過 `scripts/todo.js` 改，不手改（index:15）。關檔用 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`；要附結果就加 `--record <text>`，沒給 `--commits` 時記錄會掛在 `--sha` 那個 commit 下（`lib/todo.js:590`）。`--sha` 一定要給，否則會被拒（`lib/todo.js:582`）。
- 結果沒過時寫回 TODO 用 `node F:/ymlab/fankeel/scripts/todo.js amend <id> --append <text>`（`scripts/todo.js:11`）。
- `scripts/archive.js <page.md>...` 先檢查全部、有一個不行就一個都不搬並以 1 結束（`scripts/archive.js:162-164`）；搬的時候 `git mv` 進 archive 目錄、把 `status: design-intent` 改成 `status: current`，並自己 `git add`（`scripts/archive.js:65-77`）。所以 commit 前不必再 add 那幾個計畫檔。
- Pane 的六個 tab 是 總覽、代理、Shell、任務、筆記、花費（`hooks/pane-lang.ts:99-104`）；Open station 按下後顯示 `開啟中…`（`hooks/pane-lang.ts:153`），最多 5 秒（`hooks/pane.ts:875`）。
- 遠端 chip 被拒時的 toast 原文（zh）：session 在跑，是 `遠端沒打開：session 在跑，等它停下或打 /remote-control`；這裡不能代打指令，是 `遠端沒打開：這裡不能代打指令，請打 /remote-control`（`hooks/pane.ts:910-919`）。同時 debug log 記一行 `fankeel pane: Remote Control not opened, <錯誤原文>`，同一句只記一次（`logOnce`，`hooks/pane.ts:88-91`、`:937`）。
- Pane 的 debug log 只有用 `--debug` 啟動的 Claude Code 才寫，檔案在 `~/.claude/debug/<session id>.txt`（`docs/90-agent/records/task-20261121T152016/survey.md:20`）。
- 手機 `/m` 底部有四個分頁：等你、Sessions、TODO、回顧（`docs/90-agent/reference/station.md:618`）；`/m` 的網址來自 `serve.json` 的 `remote.url`（`docs/90-agent/reference/station.md:70`），要開 `station.remote`、Tailscale 有回應才會有；沒回應時 `remote.warning` 說原因（`:71`）。station 預設綁 `28888`（`:882`），`serve --detach` 遇到已在跑的 station 會直接接上、印出網址後返回（`:886`、`:930`）。
- 回覆用繁體中文；commit 訊息照現有格式 `docs(todo): …`，每個 `git commit` 都以 `-m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"` 結尾。
- 這三個任務都不要派 subagent：Pane 只在 Desktop 裡畫，手機在你手上。

## Risks

- K 組這輪改了 `hooks/pane.ts`、`hooks/pane-status.ts`、`hooks/pane-svg.ts`，Desktop 上的 Pane 可能還是舊版 — Task 1、Task 2 — 開始前先跑 `claude plugin update fankeel`，在 Desktop 開新 session，確認 Pane 是新的（Pane 的 plan 段有本輪 TODO 清單，§14）。
- Desktop 沒用 `--debug` 啟動就沒有 debug log，pane-30 的「各記一次 debug log」做不到 — Task 2 — 第 1 步先找 log 檔；找不到就請你用 `--debug` 重開 Desktop 再按，不關 pane-30。
- 同一個 session 之前已經記過一次 `Remote Control not opened`，`logOnce` 不會再記 — Task 2 — 在新開的 session 按，第 1 步先記下 log 目前的行數，只抄之後新出現的行。
- 手機 `/m` 讀的是 L 組重建的 `assets/station-v2/`；L 沒做完就測，會測到舊 bundle — Task 3 — 先看 `git log --oneline -3 -- assets/station-v2/` 有 L 組的 commit 才開始。
- `scripts/archive.js` 會搬走 `docs/90-agent/plans/2026-11-19-station-redesign-*` 的兩對檔（在 N 的 owns 裡）— Task 1、Task 2 — 跑之前先 `git status` 看這幾個檔沒有別人改到一半；archive.js 以非 0 結束就不關對應的 TODO。
- station-103.md 在 M 組的 owns 裡，Task 3 要關它 — Task 3 — 等 M 組做完（index 的 depends on 有 M），再跑 `todo.js done station-103`；`## 共用介面` 有這一列，已寫在 notes 檔。

## Task 1: Pane 在 Desktop 上點六個 tab、滑過、Open station、縮放、長清單（pane-21）

**Files:**
- Modify: `docs/90-agent/todo/pane-21.md` — 透過 `scripts/todo.js done` 關掉，附上實按結果；沒過就用 `amend --append` 寫回結果
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md` — scripts/archive.js 搬移並改 status，不手改；歸屬見 index N owns
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` — scripts/archive.js 搬移並改 status，不手改；歸屬見 index N owns
- Read: `scripts/todo.js` — 第 7 步的 `new` 會在 `docs/90-agent/todo/` 建新檔 `pane-<n>.md`（檔名由 todo.js 決定，計畫時不知道，所以不列 Modify；見 notes 第 4 點）
- Read: `hooks/pane.ts` — Open station 的 `開啟中…`（:875-903），K 組改完的版本
- Read: `hooks/pane-lang.ts` — 六個 tab 的字（:99-104）
- Read: `scripts/archive.js` — 封存 l-bundle 計畫

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** user — Pane 只畫在 Claude Code Desktop 裡，要你的滑鼠真的點、真的滑過；沒有 subagent 看得到那個畫面。

1. 準備（session 做）。確認 Desktop 上是本輪的 plugin、要封存的檔沒有別人改到一半：

```bash
claude plugin update fankeel
git -C F:/ymlab/fankeel log --oneline -1
git -C F:/ymlab/fankeel status --short -- docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md
```

   `status` 應該什麼都不印。然後在 Claude Code Desktop 開一個新 session，打開 Pane 的 overview。

2. 你點六個 tab：依序點 總覽、代理、Shell、任務、筆記、花費。每點一個，記下「畫面有沒有換成那個 tab 的內容、底線有沒有移到那個 tab」。六個都要換對才算過。

3. 你滑過：滑鼠移到每個 tab 上（不按），看有沒有 hover（字變深或底色變）。再滑過底列的 Open station。記下「有／沒有」。

4. 你按 Open station：按一下，看按鈕是否顯示 `開啟中…`，瀏覽器開了之後（最多 5 秒）是否回到 Open station。記下結果。

5. 你換縮放：Desktop 裡按 `Ctrl` + `=` 放大兩次、`Ctrl` + `-` 縮小到比原本小兩次，最後 `Ctrl` + `0` 回原樣。每個大小看 Client 那一列的格子寬度是否對齊、字有沒有被切掉。記下哪個大小不對。

6. 你看長清單：切到 代理 和 任務。代理多（例如 9 個）或任務多（例如 38 個）時，清單是能捲動、被截掉、還是把 Pane 撐爆。手邊沒有那麼多就記下「沒有那麼多可看」。

7. 判斷（session 做）。第 2 步六個 tab 都換對、第 3 步看得到 hover，才是過；第 4-6 步不對的地方另開新 TODO，不擋這條關檔。沒過就寫回、不關，停在這裡：

```bash
node F:/ymlab/fankeel/scripts/todo.js amend pane-21 --append "2026-11-24 Desktop 實按：<你在第 2-6 步看到的，照原樣>"
```

   過了就先封存 l-bundle 計畫，封存成功（結束碼 0、印出兩行 `archived …`）才關檔；封存失敗就把它印的錯誤寫回 pane-21、不關：

```bash
cd F:/ymlab/fankeel
if node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md; then
  node scripts/todo.js done pane-21 --sha "$(git rev-parse --short HEAD)" --record "2026-11-24 使用者在 Desktop 實按：六個 tab 切換正確、滑過有 hover；Open station <第 4 步結果>；縮放 <第 5 步結果>；長清單 <第 6 步結果>；l-bundle 計畫與 notes 已封存"
else
  node scripts/todo.js amend pane-21 --append "2026-11-24 Desktop 實按都過，但 scripts/archive.js 封存 l-bundle 失敗：<它印的錯誤>；未關檔"
fi
```

   第 4-6 步有不對的，每一件開一條新 TODO。body 用 `$'…'`，讓 `完成條件：` 自成一行：

```bash
node F:/ymlab/fankeel/scripts/todo.js new --label pane --title "Pane｜<看到的問題>" --description "<現在／缺什麼／不補會怎樣>" --state ready --body $'來源：pane-21 的 Desktop 實按，2026-11-24。<原樣描述>\n完成條件：<什麼算修好>'
```

8. Commit（session 做）。archive.js 已經 stage 了搬移；這裡加上 TODO 的改動與新檔：

```bash
git -C F:/ymlab/fankeel add docs/90-agent/todo
git -C F:/ymlab/fankeel commit -m "docs(todo): pane-21 closed after the Desktop clicks; l-bundle plan archived" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 遠端 chip 在閒置和跑 turn 時各按一次（pane-30、station-ui-21）

**Files:**
- Modify: `docs/90-agent/todo/pane-30.md` — 透過 `scripts/todo.js done` 關掉，附兩次的結果與 debug log 行；沒過就 `amend --append`
- Modify: `docs/90-agent/todo/station-ui-21.md` — 同一次實按關掉，附 toast 原文與兩個文件條件的行號；缺了就 `amend --append`
- Read: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md` — scripts/archive.js 搬移並改 status，不手改；歸屬見 index N owns（FILE_CAP 3，本 task 已有兩個 Modify）
- Read: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md` — scripts/archive.js 搬移並改 status，不手改；歸屬見 index N owns（FILE_CAP 3，本 task 已有兩個 Modify）
- Read: `scripts/archive.js` — 封存 k-ready 計畫
- Read: `hooks/pane.ts` — `pressRemote`、`REMOTE_BUSY`、`REMOTE_NONE`（:905-946），debug log 那行（:937）
- Read: `tests/pane-remote-press.test.js` — 被拒顯示原因的測試（:150-184）
- Read: `agents/fankeel-brain.md` — group brain 的審查檔名（:134）
- Read: `docs/02-architecture/users.md` — `nature: tool, app`（:11）、Shell 那句的頂列與 `/m`（:16）、`## Screens`（:53）

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** user — 「session 正在跑 turn 的那一刻按 chip」只有你的滑鼠做得到，subagent 看不到 Desktop 的 Pane。

1. 準備（session 做）。確認被拒的測試是綠的（這就是 pane-30「有測試鎖住」那一半），再找 debug log：

```bash
node --test F:/ymlab/fankeel/tests/pane-remote-press.test.js
ls -t ~/.claude/debug/*.txt | head -3
```

   測試預期全綠；不綠就停，回 build 修 `hooks/pane.ts`（K 組）。請你用 `--debug` 啟動 Claude Code Desktop、開一個新 session、打開 Pane，然後在那個 session 打 `/status` 看 session id；log 檔是 `~/.claude/debug/<那個 id>.txt`。`ls` 列不出那個檔，就是沒用 `--debug` 啟動，請你重開，不往下。找到後記下目前的行數，之後只抄新出現的行：

```bash
LOG=~/.claude/debug/<session id>.txt
wc -l < "$LOG"
```

2. 你在 session 閒置時按：Desktop 的 Pane overview 第一列有「遠端」chip。session 沒在跑的時候按一次。記下：Remote Control 有沒有打開（或顯示連結）、有沒有跳出 toast、toast 寫什麼。session 接著抄這次按壓的 log（`<n0>` 是第 1 步的行數）：

```bash
tail -n +$((<n0> + 1)) "$LOG" | grep -n "fankeel pane: Remote Control" || echo "沒有 Remote Control 行"
wc -l < "$LOG"
```

   閒置時打開了，就不會有 `not opened` 那行，記 `log 閒置：沒有 Remote Control not opened 行`。記下這時的行數 `<n1>`。

3. 你在 session 跑 turn 時按：在 Desktop 這個 session 打「把 F:/ymlab/fankeel/docs/90-agent/reference/station.md 全部讀完，一段一段摘要」讓它跑久一點。它在跑的時候按一次 chip。記下 toast 原文。預期是：

```
遠端沒打開：session 在跑，等它停下或打 /remote-control
```

   session 抄這次按壓之後新出現的 log 行，預期有一行 `fankeel pane: Remote Control not opened, <錯誤原文>`：

```bash
tail -n +$((<n1> + 1)) "$LOG" | grep -n "fankeel pane: Remote Control" || echo "沒有 Remote Control 行"
```

4. 判斷（session 做）。兩次都對才算過：閒置時打開或顯示連結；跑 turn 時出現第 3 步那句 toast、log 有 `not opened` 那行。任一次不對（沒有 toast、字不一樣、或跑 turn 時 log 沒有那行）就寫回、不關，停在這裡，由 session 判斷要不要回 build 修 `hooks/pane.ts`：

```bash
node F:/ymlab/fankeel/scripts/todo.js amend pane-30 --append "2026-11-24 Desktop 實按（--debug，log ~/.claude/debug/<session id>.txt）：閒置 <第 2 步原樣>，debug log：<第 2 步抄到的行或沒有>；跑 turn <第 3 步原樣>，debug log：<第 3 步抄到的行或沒有>"
```

5. 對 station-ui-21 的兩個文件條件（session 做）。每個條件 grep 一次，記下印出的行號：

```bash
cd F:/ymlab/fankeel
grep -nF 'review-<plan stem>-<n>.txt' agents/fankeel-brain.md || echo "缺：brain 審查檔名"
grep -nE '^nature: tool, app$' docs/02-architecture/users.md || echo "缺：nature: tool, app"
grep -nE '^- Shell: .*top bar.*/m' docs/02-architecture/users.md || echo "缺：V4 頂列與 /m 那句"
grep -nE '^## Screens$' docs/02-architecture/users.md || echo "缺：## Screens"
```

   今天（43701f3dd）預期是 `agents/fankeel-brain.md:134`、`users.md:11`、`users.md:16`、`users.md:53`。任一行印出 `缺：…`，station-ui-21 就不關，寫回後只做第 6 步的 pane-30 那半：

```bash
node F:/ymlab/fankeel/scripts/todo.js amend station-ui-21 --append "2026-11-24 檢查：<印出的 缺：… 那幾行>；遠端 chip 實按 toast 為「<第 3 步原文>」；未關檔"
```

6. 過了就先封存 k-ready 計畫，封存成功才關兩條（`--record` 裡「k-ready 計畫已封存」這時才為真）；封存失敗就寫回、兩條都不關。第 5 步有缺時，`then` 裡只跑 pane-30 那一行：

```bash
cd F:/ymlab/fankeel
if node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md; then
  SHA=$(git rev-parse --short HEAD)
  node scripts/todo.js done pane-30 --sha "$SHA" --record "2026-11-24 使用者在 --debug 啟動的 Desktop 各按一次遠端 chip。閒置時：<第 2 步結果>；debug log：<第 2 步抄到的行或沒有 Remote Control not opened 行>。跑 turn 時：toast 為「遠端沒打開：session 在跑，等它停下或打 /remote-control」；debug log：<第 3 步抄到的行>。被拒顯示原因由 tests/pane-remote-press.test.js:150-184 鎖住，第 1 步跑過全綠"
  node scripts/todo.js done station-ui-21 --sha "$SHA" --record "brain 審查檔名在 agents/fankeel-brain.md:<行號>；users.md 的 nature: tool, app 在 :<行號>、V4 頂列與 /m 那句在 :<行號>、## Screens 在 :<行號>；2026-11-24 使用者在 Desktop 按過遠端 chip，被拒的 toast 為「遠端沒打開：session 在跑，等它停下或打 /remote-control」；k-ready 計畫與 notes 已封存"
else
  node scripts/todo.js amend station-ui-21 --append "2026-11-24 實按都過，但 scripts/archive.js 封存 k-ready 失敗：<它印的錯誤>；pane-30 與本條都未關"
fi
```

7. Commit（session 做）。archive.js 已經 stage 了搬移：

```bash
git -C F:/ymlab/fankeel add docs/90-agent/todo
git -C F:/ymlab/fankeel commit -m "docs(todo): pane-30 and station-ui-21 closed after the remote chip presses; k-ready plan archived" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: 手機 /m 三步實測（station-103）

**Files:**
- Modify: `docs/90-agent/todo/station-103.md` — 透過 `scripts/todo.js done` 關檔；M 組先改條件，N 排在 M 之後（`## 共用介面` 有這一列）
- Read: `scripts/station.js` — 第 1 步用 `serve --detach` 接上或在背景啟動 station，不在前景跑
- Read: `assets/station-v2/` — L 組重建的 bundle，手機 `/m` 讀它
- Read: `docs/90-agent/reference/station.md` — `/m` 的分頁（:618）、phone 網址（:70-71）、`--detach`（:886）

**Interfaces:**
- Consumes: `assets/station-v2/` — L 組重建並 commit 的 bundle
- Produces: none

**Flows:** none

**Dispatch:** user — 三步都要在你的手機上、透過 tailnet 點；subagent 沒有手機。

1. 準備（session 做）。確認 L 組的 bundle 已 commit、M 組已改完 station-103；然後接上 station（28888 已在跑就直接接上，沒有就在背景啟動，指令印完網址就返回），再從 `serve.json` 讀手機網址：

```bash
cd F:/ymlab/fankeel
git log --oneline -3 -- assets/station-v2/ docs/90-agent/todo/station-103.md
curl -s -m 1 http://127.0.0.1:28888/station/health || echo "28888 沒有回應"
node scripts/station.js serve --detach
node -e "const f=require('path').join(process.env.CLAUDE_CONFIG_DIR||require('os').homedir()+'/.claude','fankeel','serve.json');const r=JSON.parse(require('fs').readFileSync(f,'utf8')).remote||{};console.log(r.url?'phone: '+r.url.replace(/\/?$/,'/m'):'remote off: '+String(r.warning||'station.remote 沒開').split('\n')[0])"
```

   把 `phone:` 後面的網址單獨一行貼給你。印的是 `remote off: …`，就是 `station.remote` 沒開或 Tailscale 沒回應，先修好再往下。

2. 第一步，讀對話：手機開那個網址（沒配對過就照頁面配對），點 Sessions，點進一個正在跑的 session。過的條件：看得到最新的訊息與 Claude 的回覆，不停在「讀取中…」。記下等了幾秒。

3. 第二步，打字回覆：在那個 session 頁打一段字，例如「手機測試：請回我 OK」，送出。過的條件：桌機上那個 session 收到這段字，Claude 接著回應，手機上也看得到那個回應。

4. 第三步，回答 AskUserQuestion：在桌機那個 session 打「用 AskUserQuestion 問我一題，三個選項：甲、乙、丙」。等它停在題目上，回手機點 等你。過的條件：看得到題目和三個選項；點「乙」後，桌機的 session 收到「乙」往下走。

5. 判斷（session 做）。三步都過才關。任一步沒過就寫回、不關，停在這裡：

```bash
node F:/ymlab/fankeel/scripts/todo.js amend station-103 --append "2026-11-24 手機三步實測：一 <結果>；二 <結果>；三 <結果>"
```

   三步都過就關：

```bash
cd F:/ymlab/fankeel
node scripts/todo.js done station-103 --sha "$(git rev-parse --short HEAD)" --record "2026-11-24 使用者在手機透過 tailnet 開 /m 實測三步都通過：讀對話（<秒數> 秒內出現最新訊息）、打字回覆（桌機收到並回應）、回答 AskUserQuestion（點選項後 session 往下走）"
```

6. Commit（session 做）：

```bash
git -C F:/ymlab/fankeel add docs/90-agent/todo
git -C F:/ymlab/fankeel commit -m "docs(todo): station-103 closed after the three phone steps on /m" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 需要使用者親手做的三條不在本輪的 build 裡：Pane｜Desktop 實機沒點過、k-ready 計畫｜第三項沒做、station 等版面重新設計任務（手機三步實測）。 | Task 1（Pane｜Desktop 實機沒點過）、Task 2（k-ready 計畫｜第三項沒做，連同 Pane｜遠端 chip 沒反應）、Task 3（手機三步實測） |
| pane-21 完成條件：Desktop 實機點過六個 tab 切換正確、滑過看得到 hover；做完後封存 l-bundle 計畫 | Task 1（第 2-3 步實按；第 7 步先封存、成功才關） |
| pane-30 完成條件：在 Desktop 上分別於 session 閒置與跑 turn 時按 chip，各記一次結果與 debug log | Task 2（第 2、3 步各記結果並抄 `~/.claude/debug/<session id>.txt` 的行，第 6 步寫進 `--record`） |
| pane-30 完成條件：被拒時 chip 顯示原因，並有測試鎖住 | Task 2（顯示原因：第 3 步的 toast；測試鎖住：第 1 步跑 `tests/pane-remote-press.test.js` 全綠） |
| station-ui-21 完成條件：agents/fankeel-brain.md 寫明 `review-<plan stem>-<n>.txt`；users.md 有 `nature: tool, app`、V4 頂列與 /m 那句、`## Screens` | Task 2（第 5 步 grep，行號寫進 `--record`；缺就 `amend --append`、不關） |
| station-ui-21 完成條件：使用者已在 Desktop 按過遠端 chip，被拒的 toast 文字已記下；已執行 archive.js 封存 k-ready 計畫 | Task 2（第 3 步記 toast；第 6 步先封存、成功才關） |
| station-103 完成條件：手機上 /m 的三步（讀對話、打字回覆、回答 AskUserQuestion）各通過 | Task 3 |
