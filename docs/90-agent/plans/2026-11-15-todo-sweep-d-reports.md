---
status: design-intent
last_verified: 2026-11-15
---

# TODO 全表盤點 11-15 D 組：報告與判決 Implementation Plan

**Goal:** 讀完 Trovara 的分支寫成報告並關掉 foreign-2；把 design 模型盲測的結果與「維持現況」寫進判決 84 的後續紀錄並關掉 design-16。
**Architecture:** 兩個純文件 task，彼此不碰同一個檔，可同時派出。Trovara 只用 `git -C` 讀，不 checkout、不寫入；TODO 的開與關只經 `scripts/todo.js`；判決的 `.html` 只由 `scripts/judge.js html` 重產，不手寫。
**Tech Stack:** Node >=22.13（`package.json` 的 `engines`），git，fankeel 自己的 `scripts/todo.js`、`scripts/judge.js`、`scripts/docs-check.js`、`scripts/todo-check.js`、`scripts/sessions.js`。
**Spec:** [../../../.fankeel/build/task-20261115T061851/design.md](../../../.fankeel/build/task-20261115T061851/design.md)
**Planned at:** 419faee58

## Global Constraints

- 專案根目錄沒有 `CLAUDE.md`；規範來自 `CONTRIBUTING.md`、`.fankeel/docs.json` 與 `.fankeel/map.md`（`node F:/ymlab/fankeel-dist/scripts/map.js` 於 HEAD 419faee58 產出：2522 份 markdown，6 planned，595 retired，735 undeclared）。
- `package.json`：`"private": true`，`"engines": { "node": ">=22.13" }`，不加任何相依套件。這組不改程式。
- `.fankeel/docs.json`：`docs/90-agent/reports` 是 `"role": "report", "audience": "agent"`；`docs/90-agent/judgements` 是 `"role": "report"`。報告頁的 frontmatter 照現有報告（`docs/90-agent/reports/2026-11-14-gate-first-try-check.md:1-4`）：`status: current`、`last_verified: YYYY-MM-DD`。
- `scripts/todo.js:4` 寫明它是 TODO 檔的唯一寫入者：開新條目用 `todo.js new --label --title --description --state --body [--link]`，關條目用 `todo.js done <id> --sha <sha> [--session <id>] [--record <text> --commits <sha,sha>]`（`scripts/todo.js:37-38`）。不手改 TODO 檔的 frontmatter。
- `todo.js new` 的 `--description` 必須依序各含一次 `現在：`、`缺什麼：`、`不補會怎樣：`，且以 `現在：` 開頭（`gapRefusal`，`scripts/todo.js:20-33`）。
- `todo.js done` 的 `--sha` 必須是 commit sha（`SHA` 檢查，`lib/todo.js:582`），所以先 commit 工作本身，再拿那個 sha 關條目，再 commit 一次。
- `scripts/judge.js html <judgement.md>` 依 `.md` 重產旁邊的 `.html`（`scripts/judge.js:168-172,346-348`）；`judge.js followup` 只收「分支外」回答（`scripts/judge.js:325-326`），判決 84 的回答在選項內，所以不能用它，後續紀錄手寫在 `.md`、再跑 `judge.js html`。
- Trovara（`F:/ymlab/SBIR/ProjectWorkspace/Trovara`）唯讀：只用 `git -C <Trovara> …` 與讀檔，不 `checkout`、不 `fetch`、不刪分支、不寫入任何檔。
- 文件用繁體中文寫；commit 訊息照 repo 現有形狀 `docs: …`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 實作者只跑自己的檢查指令（下面每個 task 的 docs-check／todo-check），不跑整套。

## Risks

- Trovara 的 99 條分支裡 78 條是 `worktree-agent-*`（已查：`git -C <Trovara> for-each-ref refs/heads`），其中 65 條已 merge 進 main 卻沒刪；日期 2026-10-16 到 2026-11-07，晚於 2026-10-21 的只有 2 條。fankeel 的 land-6（`docs/90-agent/todo/land-6.md`，2026-10-21 done，sha 310df451）修過這件事 — Task 1 — 先比對分支日期與 land-6 的修正日，晚於修正的 2 條才是「修了還在發生」的證據，其餘是修正前的殘留，不另開 TODO。
- `scripts/sessions.js` 需要 `--project <slug>`（`scripts/sessions.js:199`）；`~/.claude/projects` 只有 `F--ymlab-SBIR-ProjectWorkspace`，沒有 Trovara 自己的 slug — Task 1 — 先跑 `ls ~/.claude/projects | grep -i sbir`，用找到的 slug；跑不出 Trovara 的分項就在報告的 `unread:` 寫明。
- 判決 84 的 `.html` 頁若 `judge.js html` 失敗（例如缺 station CSS），`.md` 與 `.html` 會不同步 — Task 2 — 跑完看輸出是否為 `fankeel — judgement page: <path>`，不是就停下回報。

## Task 1: Trovara 分支報告並關掉 foreign-2

**Files:**
- Modify: `docs/90-agent/reports/2026-11-15-trovara-branches.md` — 新建：讀過的分支、反覆出現的問題與證據、該開成 fankeel TODO 的項目
- Modify: `docs/90-agent/todo/foreign-2.md` — 只經 `todo.js done` 改成 done 並附完成紀錄
- Modify: `docs/90-agent/todo/<label>-<n>.md` — 新建，一條以上：步驟 5 `todo.js new` 為每條「該開成 TODO」開的新條目（`<label>-<n>` 是它印出的 id，plan 時還不知道；index D 列 owns 的 `docs/90-agent/todo/`）；別組點名的條目不碰
- Read: `docs/90-agent/todo/land-6.md` — 已修過的 worktree 殘留問題，用來分辨「舊殘留」與「修了還在發生」
- Read: `docs/90-agent/reports/2026-11-14-gate-first-try-check.md` — 報告頁的 frontmatter 與段落形狀
- Read: `scripts/todo.js` — `new`／`done` 的參數
- Read: `scripts/sessions.js` — `--breakdowns --project <slug>`

**Interfaces:** none
**Flows:** none
**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. 收集分支清單與狀態（唯讀；`T` 是 Trovara 路徑）：

```sh
T=F:/ymlab/SBIR/ProjectWorkspace/Trovara
git -C $T rev-parse --abbrev-ref HEAD            # 應印 feat/role-workbench
git -C $T for-each-ref --sort=-committerdate --format='%(refname:short)|%(committerdate:short)|%(subject)' refs/heads
git -C $T branch --merged main | wc -l
git -C $T branch --no-merged main
git -C $T worktree list
git -C $T rev-list --all --count                 # 應印 3492
```

2. 讀非 agent 分支（`feat/`、`archive/`、`docs/`、`fix/`、`main`，共 21 條）每條相對 main 的 commit 與 fankeel 痕跡：

```sh
for b in $(git -C $T for-each-ref --format='%(refname:short)' refs/heads | grep -v '^worktree-agent-'); do
  echo "== $b"; git -C $T log --oneline main..$b | head -20
done
git -C $T log --all --date=short --format='%h|%ad|%D|%s' | grep -iE 'revert|fixup|redo|again|hook|gate|fankeel|denied|reject' | head -80
ls $T/.fankeel/build | wc -l                     # 應印 52
ls $T/.fankeel/build $T/docs/90-agent $T/docs/judgements
grep -rlE 'denied|refused|rejected|退回|拒' $T/.fankeel/build --include='*.md' | head -40
```

3. 讀 agent 分支的殘留，對照 land-6 的修正日 2026-10-21：

```sh
git -C $T for-each-ref --format='%(refname:short) %(committerdate:short)' 'refs/heads/worktree-agent-*' | awk '$2>"2026-10-21"'
git -C $T branch --merged main | grep -c worktree-agent      # 已查為 65
ls ~/.claude/projects | grep -i sbir
node F:/ymlab/fankeel/scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace
```

4. Write `docs/90-agent/reports/2026-11-15-trovara-branches.md`。每條「反覆出現」的問題至少要有兩處證據（分支、commit sha 或 Trovara 的 .fankeel/build 任務資料夾路徑），只出現一次的歸到「只見一次」。下面的骨架照填，`<…>` 全部換成步驟 1-3 讀到的實值，第一條已查到的事實照抄。In `docs/90-agent/reports/2026-11-15-trovara-branches.md`, write:

```md
---
status: current
last_verified: 2026-11-15
---

# Trovara 分支讀完（11-15）：fankeel 在大專案上留下的反覆問題

一句話：<讀了幾條分支、找到幾條反覆問題、建議開幾條 TODO>。

來源條目：[foreign-2](../todo/foreign-2.md)。專案：F:/ymlab/SBIR/ProjectWorkspace/Trovara，HEAD feat/role-workbench，99 條分支、3492 個 commit，最早 commit 2026-03-19。只用 `git -C` 讀，沒有 checkout。

## 量法

- 分支清單：`git -C <Trovara> for-each-ref --sort=-committerdate refs/heads`
- 合併狀態：`git branch --merged main`／`--no-merged main`，`git worktree list`
- fankeel 痕跡：`git log --all` 中 revert、fixup、hook、gate 字樣的 commit；`.fankeel/build/` 52 個任務資料夾裡被拒或退回的紀錄；`scripts/sessions.js --breakdowns --project <slug>`
- 對照 fankeel 版號：<哪裡讀出 Trovara 當時用的 fankeel 版本，例如 build 報告或 commit 訊息裡的 0.x.y>

## 讀過的分支

| 分支群 | 條數 | 最新 commit 日期 | 已 merge 進 main | 讀了什麼 |
|---|---|---|---|---|
| feat/ | 15 | <日期> | <n> | <每條 main..branch 的 commit> |
| archive/ | 3 | <日期> | <n> | <…> |
| docs/、fix/、main | 3 | <日期> | <n> | <…> |
| worktree-agent-* | 78 | 2026-11-07 | 65 | 日期與合併狀態；內容只抽查 <n> 條 |

## 反覆出現的問題

### 1. agent worktree 分支 merge 後沒刪

- 證據：78 條 `worktree-agent-*`，65 條已 merge 進 main 仍在；日期 2026-10-16 到 2026-11-07。
- 對照：fankeel land-6（[land-6](../todo/land-6.md)）2026-10-21 修了「只在成功路徑清理」，sha 310df451。晚於修正日的 <n> 條：<分支名與日期>。
- 判斷：<修正日前的是舊殘留；修正後仍出現的 <n> 條說明修正沒涵蓋哪條路徑，或「沒有修正後的殘留，這條不開 TODO」>。

### 2. <問題名>

- 證據：<分支>、<commit sha>、<.fankeel/build/<task>/… 路徑>（至少兩處）
- 對照：<fankeel 版號或已存在的 fankeel TODO id>
- 判斷：<為什麼是 fankeel 的問題而不是 Trovara 自己的>

## 只見一次

- <問題> — <證據>

## 該開成 fankeel 的 TODO

| 問題 | TODO id | 為什麼該開 |
|---|---|---|
| <問題名> | <todo.js new 印出的 id，或「已有 <id>」> | <…> |

## 不開的

- <問題> — <原因：已有 TODO <id>、修正日前的殘留、Trovara 自己的流程>

unread: <沒讀到的：例如 sessions.js 沒有 Trovara 自己的 slug、某些分支只看了 log 沒看 diff>
```

5. 每條「該開成 TODO」的問題各開一條（先 `grep -rl '<關鍵字>' docs/90-agent/todo` 確認沒有重複；已有的寫進「不開的」）。指令形狀，`<…>` 換成實值；印出的 id 填回報告表格：

```sh
cd F:/ymlab/fankeel
node scripts/todo.js new --label <既有 label，例如 land、build、gate> \
  --title '<問題名>｜Trovara' \
  --description '現在：<Trovara 上看到的現象與次數>。 缺什麼：<fankeel 哪裡沒處理>。 不補會怎樣：<大專案上的後果>。' \
  --state ready \
  --link docs/90-agent/reports/2026-11-15-trovara-branches.md \
  --body '來源：2026-11-15 foreign-2 讀 Trovara 分支。證據：<分支／commit／路徑>。'
```

6. 檢查新報告：docs-check 不得印出任何含 `trovara-branches` 的行；todo-check 不得印出新開條目的 id：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js --quiet 2>&1 | grep trovara-branches ; echo "docs-check lines above: expect none"
node scripts/todo-check.js 2>&1 | tail -20
```

7. Commit 報告與新 TODO，拿 sha 關 foreign-2，再 commit：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reports/2026-11-15-trovara-branches.md docs/90-agent/todo
git commit -m "docs: foreign-2 — Trovara branches report" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
SHA=$(git rev-parse --short HEAD)
node scripts/todo.js done foreign-2 --sha $SHA --session f0fcb7d0-cee6-4084-8d3c-593439307a36 \
  --record '讀完 Trovara 的 99 條分支，報告在 docs/90-agent/reports/2026-11-15-trovara-branches.md，列出反覆出現的問題與證據，並開了該開的 fankeel TODO。' \
  --commits $SHA
node scripts/todo-check.js 2>&1 | grep foreign-2 ; echo "expect no foreign-2 line above"
git add docs/90-agent/todo/foreign-2.md
git commit -m "docs: close foreign-2" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: design 模型比較寫進判決 84 並關掉 design-16

**Files:**
- Modify: `docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md` — 檔尾加 `## 後續紀錄` 一段
- Modify: `docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.html` — 只由步驟 3 的 `judge.js html` 重產，不手寫
- Modify: `docs/90-agent/todo/design-16.md` — 只經 `todo.js done` 改成 done 並附完成紀錄
- Read: `.fankeel/build/task-20261115T061851/mockup-review.md` — 三張的 disposition 與各張多出的問題
- Read: `.fankeel/build/task-20261115T061851/design.md` — gate `plain.result` 的理由（:76）與「維持現況」選項（:106-107）
- Read: `scripts/judge.js` — `html` 動詞重產 `.html`

**Interfaces:** none
**Flows:** none
**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. 確認檔尾目前是 `## 人類的回答` 段，最後一行是 `decision: 照 做一次並排比較 → …`（`docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md:261-268`），而且還沒有 `## 後續紀錄`：

```sh
cd F:/ymlab/fankeel
grep -n '^## ' docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md | tail -3
grep -c '後續紀錄' docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md   # 應印 0
```

2. Write the follow-up. At the end of `docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md`, after the `decision:` line and one blank line, append exactly:

```md
## 後續紀錄

followup: 2026-11-15，design 模型並排比較（[design-16](../todo/design-16.md)），在任務 task-20261115T061851（TODO 全表盤點）的 design 關做。

做法：同一份 brief（Desktop 右側 Pane 每個可按目標的四種狀態，F1 到 F5 五條流程），三個設定各畫一張示意頁，盲測標 A、B、C，使用者挑完才揭曉哪張是哪個設定。

| 標記 | 設定 | 示意頁 |
|---|---|---|
| A | Opus 5.5 medium（現況） | .fankeel/build/2026-11-15-pane-states/mockup-a.html |
| B | Opus 5.5 high | .fankeel/build/2026-11-15-pane-states/mockup-b.html |
| C | Fable 5.2 medium | .fankeel/build/2026-11-15-pane-states/mockup-c.html |

結果：使用者看了三張，說感受不出差異，Pane 的樣子挑 A。三張的 render reviewer 走查 F1 到 F5 全部 ok，三張都判 polish（.fankeel/build/task-20261115T061851/mockup-review.md）。

為什麼差不多：brief 把顏色、字型和圓盤都綁在現有程式上，所以三張只差細節。A 的圓盤和現有程式一模一樣；B 改了 brief 釘住的黑色（INK 用 #121212，brief 釘 #000000）；C 寬度寫死（Pane 固定 576px，窄寬時整塊橫捲）。三張共同的問題（邊框對比不到 3:1、灰字不到 4.5:1、選中的 tab 和 Open station 同一個實心底色、圓盤掃描線不停）比各張自己的問題多。

決定：維持現況。design 關照舊用 Opus 5.5 medium，不調高 effort，也不換 Fable 5.2。

仍然有效的：上面第一條 `would flip if`（規則改完後五個有畫面的任務，使用者仍在兩個以上的 design gate 提醒「給誰用、怎麼走」）不變。這次只比了一個畫面，而且 brief 釘得緊，比到的是同一份規格下的細節；到那時再比，brief 只給 `## Use` 與資料表，不釘顏色與元件。
```

3. 重產 `.html` 並檢查（`.html` 旁頁存在，判決頁要跟 `.md` 同步）：

```sh
cd F:/ymlab/fankeel
node scripts/judge.js html docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md
# 應印：fankeel — judgement page: …2026-11-12-design-ux-thinking-weak.html
grep -c '維持現況' docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.html   # 應 >= 1
node scripts/docs-check.js --quiet 2>&1 | grep design-ux-thinking-weak ; echo "expect no line above"
```

4. Commit 判決，拿 sha 關 design-16，再 commit：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.html
git commit -m "docs: design-16 — design model blind test, keep Opus 5.5 medium" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
SHA=$(git rev-parse --short HEAD)
node scripts/todo.js done design-16 --sha $SHA --session f0fcb7d0-cee6-4084-8d3c-593439307a36 \
  --record '三個設定各畫一張 Pane 示意頁盲測，使用者看不出差異，design 關維持 Opus 5.5 medium；結果與理由寫在判決 84 的後續紀錄。' \
  --commits $SHA
node scripts/todo-check.js 2>&1 | grep design-16 ; echo "expect no design-16 line above"
git add docs/90-agent/todo/design-16.md
git commit -m "docs: close design-16" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。 — foreign-2 部分 | Task 1 |
| 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。 — design-16 部分 | Task 2 |
| file table：docs/90-agent/reports/（新） — Trovara 分支讀完寫報告（Trovara 分支｜待讀） | Task 1 |
| file table：docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md — 寫入 A/B/C 盲測結果與決定（design 模型比較） | Task 2 |
| 使用者盲測挑定的那張 mockup 定出 Pane 每個目標的四種狀態；build 照它改 SVG 與 Hit 層，不加設定。 | struck — A 組（index 第 29 行） |
| 三張共同的審查問題不論挑哪張都修：邊框對比 ≥3:1、灰字 ≥4.5:1、只有 Open station 一個實心按鈕 | struck — A 組 |
| hover 由 Hit 層聽 `move`/`enter`/`leave` 記住游標所在目標再重畫 | struck — B 組 |
| 圓盤：paneParts 在 task 區塊任何位置找 route 列，圓盤取代它們，main 列留在圓盤下。 | struck — A 組 |
| Spend「Subagent」改為「前景 agent／Foreground agent」。 | struck — A 組 |
