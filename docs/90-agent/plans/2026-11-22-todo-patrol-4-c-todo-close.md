---
status: design-intent
task: task-20261121T160736
---

# TODO 全表盤點（第四輪）C：快取重量與關檔 Implementation Plan

**Goal:** 先證明量測的 session 真的等過子 agent 與背景指令，再依原因與快取是否過期數全部重寫；快取過期造成的重寫是 0 就用 `todo.js done --record` 關 cache-2 與 cache-3，紀錄的每個數字都取自 build 時的輸出；station-103 用 E 組的 `todo.js amend` 記下使用者原話與三個可重現步驟、改指向手機版重做，不關。
**Architecture:** 不改程式。Task 1 用 `lib/usage.js` 與 `lib/rewrite.js` 已有的函式（`conversation.js --rewrites` 用的同一組）跑一段一次性的 `node -` 量測，結果寫成 scratch 裡的 JSON；第二段 `node -` 讀那份 JSON，檢查等待次數、組出兩條 `--record` 的字，先印出、確認後才關檔。Task 2 只跑一次 `todo.js amend`。
**Tech Stack:** Node >=22.13（`package.json:8`）；`lib/rewrite.js` 的 `rewritesOf`；`lib/usage.js` 的 `entriesOf`、`agentFiles`、`sessionDirOf`、`agentTypeOf`、`notificationOf`；`lib/detail.js` 的 `transcriptOf`；`lib/live.js` 的 `liveConfigDir`；E 組的 `todo.js amend`。
**Spec:** [survey.md](../records/task-20261121T160736/survey.md)
**Planned at:** 0052474a8

## Global Constraints

- 只改本組 owns 欄的檔：`docs/90-agent/todo/cache-2.md`、`docs/90-agent/todo/cache-3.md`、`docs/90-agent/todo/station-103.md`（index 第 39 行）。三個檔一律透過 `scripts/todo.js` 改，不手改（index 第 43 行）。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`（index 第 23 行）；`--sha` 必填、7 到 40 位 hex（`lib/todo.js:321`、`:582`）；`--record` 配 `--commits <sha,sha>`，每個都要是 sha（`lib/todo.js:590-591`）；`done` 只把 state 改成 done、補 `done.*`、在 body 後加 `完成紀錄` 一節，不刪檔（`lib/todo.js:561-595`）。
- 改還開著的條目只用 E 組加的 `node scripts/todo.js amend <id> [--timing "<after:|on:|upstream:|if: …>"] [--group "<名>"] [--stamp YYYY-MM-DD] [--append "<一段文字>"]`：只改開著的條目，改完印 `amended: <path>`，條目不存在或已關就非零結束（index `## 共用介面` 的 `scripts/todo.js` 列）。Task 2 要等 E land（index 第 47 行 `C after E`）。
- 重寫的原因只有四種：`等子 agent`、`等背景指令`、`等使用者答關卡`、`其他`（`lib/rewrite.js:18`）；每個事件帶 `ttl`（`1h` 或 `5m`，`:101`）與 `expired`（間隔大於該 ttl，`:105`）。`conversation.js --rewrites` 只印超過 ×1.5 門檻的 transcript 的事件（`lib/rewrite.js:124-133`），所以要數全部事件，不只看它印的那幾行。
- 使用者 2026-11-22 plan 站的決定（index 第 45 行）：cache-2、cache-3 都只數快取過期造成的重寫，main 與 stage agent 都算；那個數是 0 就兩條都關；每條 `--record` 都寫明看到的快取還活著的重寫，以及為什麼不算。
- 共用 checkout：commit 前一律跑 `git diff --cached --name-only`，只能出現本 task 列的檔；多了別人的檔就停下來回報，不 `git reset`、不 `git stash`。工作樹上 `.fankeel/profile.json` 與 evidence 檔是別人沒提交的改動，不碰。
- commit 訊息要符合 `.fankeel/profile.json:22` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/`，不用系統 temp。

## Risks

- 量測的 session 沒等過子 agent 或背景指令，量到 0 也證明不了修好 — Task 1 — 第 2 步的檢查：兩個 session 加總的 `main dispatches`、`agents that dispatched children`、`background wakes` 任一是 0，或 271dac13 沒有 transcript，就停下來回報，不關任何條目。survey 量的 539ef61c 在 plan 站量到兩者都是 0，所以不量它。
- `agents woken by a child` 是 0 時，stage agent 那邊的「等子 agent」重寫是 0 只是因為沒有逐個喚醒（b0efa8a07 讓扇出回到主控），不是喚醒後沒重寫 — Task 1 — 第 2 步把這個數字明白印出、寫進 cache-3 的紀錄並說明是哪一種；主控那邊的等子 agent 喚醒仍由 `main dispatches` 與 main 的事件數到。
- 紀錄裡的數字若照 plan 站抄（20 個 stage agent、5 次背景喚醒、0 次子喚醒），c0bc1ec9 在 build 時已長大，紀錄就是錯的 — Task 1 — 紀錄的字由第 3 步的腳本從第 1 步的 JSON 組出，plan 裡不寫死任何數字。
- 271dac13 主控有一次 `等子 agent` 重寫（plan 站量到 request 127，間隔 1m19s，1h 快取還活著），照條目的字面完成條件不成立 — Task 1 — 照使用者 2026-11-22 的決定不算，紀錄把它列出來並寫原因；若 build 時出現任何 `expired` 的事件，就不關、回報那幾行。
- 本任務自己的 session c0bc1ec9 在 build 時還在跑，transcript 會長 — Task 1 — 照實量、照實記；它的事件一樣分過期與否。
- E 組的 `amend` 還沒 land，或形狀跟 `## 共用介面` 不同 — Task 2 — 第 1 步先看 `scripts/todo.js` 的 USAGE 有沒有 `amend`；沒有就停下來回報，不手改條目。

## Task 1: 證明量到等待，數過期快取的重寫，關 cache-2 與 cache-3

**Files:**
- Modify: `docs/90-agent/todo/cache-2.md` — 快取過期造成的「等子 agent」「等背景指令」重寫是 0 時，`todo.js done --record` 關檔
- Modify: `docs/90-agent/todo/cache-3.md` — 快取過期造成的「等子 agent」重寫是 0 時，`todo.js done --record` 關檔
- Read: `lib/rewrite.js` — `rewritesOf(entries, { sidechain })` 回 `{ events: [{ turn, gapMs, ttl, expired, cause }] }`，`cause` 是 `agent | background | user | other`
- Read: `lib/usage.js` — `entriesOf(file)`、`agentFiles(sessionDir)`、`sessionDirOf(transcriptPath)`、`agentTypeOf(agentFile)`、`notificationOf(entry) → { toolUseId } | null`
- Read: `lib/detail.js` — `transcriptOf(configDir, sessionId)`
- Read: `lib/live.js` — `liveConfigDir()`
- Read: `scripts/conversation.js` — `--rewrites` 的 rows：主控 `sidechain: false`、每個 agent 檔 `sidechain: true`（:107-113）；本 task 的量測照同一種讀法
- Read: `scripts/todo.js` — `done` 的旗標（:129-135）

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries both scripts and the stop rules; transcription plus a measurement.

1. 量兩個 session 的等待與每個重寫事件，寫成 JSON。271dac13 是 b0efa8a07 之後跑過扇出的 session（11-19 03:15Z 開始），c0bc1ec9 是本任務自己的 session：

```bash
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261121T160736/scratch
node - 271dac13-e40d-4d57-883c-fd0cca72f110 c0bc1ec9-0efd-4385-8da6-8895efbb1cfd > .fankeel/build/task-20261121T160736/scratch/cache-measure.json <<'EOF'
const path = require('node:path');
const { transcriptOf } = require('./lib/detail.js');
const { entriesOf, agentFiles, sessionDirOf, agentTypeOf, notificationOf } = require('./lib/usage.js');
const { rewritesOf } = require('./lib/rewrite.js');
const { liveConfigDir } = require('./lib/live.js');
const CHILD = new Set(['Agent', 'Task', 'Workflow']);
const out = [];
for (const id of process.argv.slice(2)) {
    const file = transcriptOf(liveConfigDir(), id);
    if (!file) { out.push({ id: id.slice(0, 8), missing: true }); continue; }
    const rows = [{ name: 'main', f: file, side: false }].concat(agentFiles(sessionDirOf(file))
        .map((f) => ({ name: agentTypeOf(f) + ' ' + path.basename(f, '.jsonl').slice('agent-'.length), f, side: true })));
    const waits = { mainDispatches: 0, agentsWithChildren: 0, agentsWokenByChild: 0, backgroundWakes: 0 };
    const rewrites = [];
    for (const row of rows) {
        const es = entriesOf(row.f) || [];
        const uses = new Map();
        for (const e of es) {
            if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
            for (const b of e.message.content) if (b && b.type === 'tool_use') uses.set(b.id, b);
        }
        const children = [...uses.values()].filter((u) => CHILD.has(u.name)).length;
        if (row.side && children) waits.agentsWithChildren++;
        if (!row.side) waits.mainDispatches += children;
        for (const e of es) {
            const n = notificationOf(e);
            const u = n && uses.get(n.toolUseId);
            if (!u) continue;
            if (!CHILD.has(u.name)) waits.backgroundWakes++;
            else if (row.side) waits.agentsWokenByChild++;
        }
        const r = rewritesOf(es, { sidechain: row.side });
        if (!r) continue;
        for (const ev of r.events) {
            if (ev.cause !== 'agent' && ev.cause !== 'background') continue;
            rewrites.push({ side: row.side ? 'agents' : 'main', name: row.name, cause: ev.cause, turn: ev.turn,
                gapS: Math.round((ev.gapMs || 0) / 1000), ttl: ev.ttl, expired: ev.expired === true });
        }
    }
    out.push({ id: id.slice(0, 8), transcripts: rows.length, waits, rewrites });
}
console.log(JSON.stringify(out, null, 2));
EOF
cat .fankeel/build/task-20261121T160736/scratch/cache-measure.json
```

2. 讀出等待次數並組紀錄，不關檔（`--apply` 不帶）。腳本照下面的規則停：任一 session `missing`、或兩個 session 加總的 `mainDispatches`、`agentsWithChildren`、`backgroundWakes` 任一是 0 → 印 `STOP: …` 並以 2 結束；任一 `expired: true` 的事件 → 印那幾個事件並以 3 結束。`agentsWokenByChild` 每次都印，並照它是不是 0 寫進 cache-3 的紀錄。存成 scratch 檔再跑：

```bash
cd F:/ymlab/fankeel
cat > .fankeel/build/task-20261121T160736/scratch/cache-close.js <<'EOF'
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = 'F:/ymlab/fankeel';
const sessions = JSON.parse(fs.readFileSync(path.join(root, '.fankeel/build/task-20261121T160736/scratch/cache-measure.json'), 'utf8'));
const apply = process.argv.includes('--apply');
const missing = sessions.filter((s) => s.missing).map((s) => s.id);
if (missing.length) { console.log('STOP: no transcript for ' + missing.join(', ')); process.exit(2); }
const sum = (k) => sessions.reduce((n, s) => n + s.waits[k], 0);
const total = { mainDispatches: sum('mainDispatches'), agentsWithChildren: sum('agentsWithChildren'),
    agentsWokenByChild: sum('agentsWokenByChild'), backgroundWakes: sum('backgroundWakes') };
for (const s of sessions) console.log(s.id + ': ' + s.transcripts + ' transcripts; main dispatches ' + s.waits.mainDispatches
    + ', agents that dispatched children ' + s.waits.agentsWithChildren + ', agents woken by a child ' + s.waits.agentsWokenByChild
    + ', background wakes ' + s.waits.backgroundWakes);
const zero = ['mainDispatches', 'agentsWithChildren', 'backgroundWakes'].filter((k) => total[k] === 0);
if (zero.length) { console.log('STOP: no wait measured — ' + zero.join(', ') + ' is 0 across both sessions'); process.exit(2); }
const all = sessions.flatMap((s) => s.rewrites.map((r) => Object.assign({ session: s.id }, r)));
const LABEL = { agent: '等子 agent', background: '等背景指令' };
const line = (r) => r.session + ' ' + (r.side === 'main' ? '主控' : r.name) + ' request ' + r.turn + '（' + LABEL[r.cause] + '，間隔 ' + r.gapS + 's，' + r.ttl + ' 快取' + (r.expired ? '已過期' : '還活著') + '）';
const expired = all.filter((r) => r.expired);
if (expired.length) { console.log('STOP: expired-cache rewrites:'); for (const r of expired) console.log('  ' + line(r)); process.exit(3); }
const count = (cause, side) => all.filter((r) => r.expired && r.cause === cause && r.side === side).length;
const per = sessions.map((s) => 'session ' + s.id + '：' + s.transcripts + ' 個 transcript，主控派了 ' + s.waits.mainDispatches
    + ' 個子 agent，' + s.waits.agentsWithChildren + ' 個 stage agent 派過子 agent，stage agent 被子 agent 喚醒 '
    + s.waits.agentsWokenByChild + ' 次，背景指令喚醒 ' + s.waits.backgroundWakes + ' 次').join('；');
const live = (causes) => {
    const ls = all.filter((r) => !r.expired && causes.includes(r.cause));
    return ls.length
        ? '快取還活著時的重寫 ' + ls.length + ' 次：' + ls.map(line).join('、') + '。這些不算：重寫時快取還沒過期，不是閒置造成的'
        : '快取還活著時的重寫 0 次';
};
const ruling = '使用者 2026-11-22 在 TODO 全表盤點（第四輪）plan 站決定，cache-2、cache-3 都只數快取過期造成的重寫，主控與 stage agent 都算，量到 0 就關。';
const head = 'b0efa8a07 之後重量（task-20261121T160736 build）：' + per + '。依 lib/rewrite.js 的原因數兩個 session 的全部重寫（不只 conversation.js --rewrites 印出的超門檻 transcript）。';
const woke = total.agentsWokenByChild === 0
    ? 'stage agent 被子 agent 逐個喚醒 0 次：b0efa8a07 讓 stage agent 把扇出交回主控，子 agent 回到主控，所以 stage agent 那邊沒有逐個喚醒可重寫；主控那邊的等子 agent 喚醒照樣數在內。'
    : 'stage agent 被子 agent 逐個喚醒 ' + total.agentsWokenByChild + ' 次，這些喚醒造成的重寫也數在內。';
const record = {
    'cache-3': head + woke + '快取過期造成的「等子 agent」重寫：主控 ' + count('agent', 'main') + ' 次、stage agent ' + count('agent', 'agents') + ' 次。'
        + live(['agent']) + '。' + ruling + 'survey 量的 539ef61c 沒有 stage agent 等子 agent、也沒有背景指令喚醒，不算證據。',
    'cache-2': head + '快取過期造成的重寫：「等子 agent」主控 ' + count('agent', 'main') + ' 次、stage agent ' + count('agent', 'agents')
        + ' 次；「等背景指令」主控 ' + count('background', 'main') + ' 次、stage agent ' + count('background', 'agents') + ' 次。'
        + live(['agent', 'background']) + '。' + ruling,
};
for (const id of ['cache-3', 'cache-2']) {
    console.log('\n' + id + ' --record:\n' + record[id]);
    if (apply) execFileSync(process.execPath, [path.join(root, 'scripts/todo.js'), 'done', id, '--sha', 'b0efa8a07',
        '--record', record[id], '--commits', 'b0efa8a07'], { cwd: root, stdio: 'inherit' });
}
EOF
node .fankeel/build/task-20261121T160736/scratch/cache-close.js
echo "exit $?"
```

`exit 2` 或 `exit 3` → 停在這裡，回報第 1 步的 JSON 與這一步的整段輸出，不關任何條目。`exit 0` → 讀一遍印出的兩段 `--record`：每個數字都要跟上面四行等待次數與 JSON 對得上，`agents woken by a child` 的數字要出現在 cache-3 那段。

3. 關兩條並 commit：

```bash
cd F:/ymlab/fankeel
node .fankeel/build/task-20261121T160736/scratch/cache-close.js --apply
git add docs/90-agent/todo/cache-2.md docs/90-agent/todo/cache-3.md
git diff --cached --name-only
git commit -m "docs: 關 cache-2、cache-3，快取過期造成的等待重寫重量為 0" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`--apply` 要印出 `fankeel todo: closed docs/90-agent/todo/cache-3.md` 與 `fankeel todo: closed docs/90-agent/todo/cache-2.md`；`git diff --cached --name-only` 只能印出這兩個檔。

4. 回報：第 1 步的 JSON、第 2 步印出的四行等待次數與兩段 `--record`、commit sha；停下時改報停的那一行與原因。

## Task 2: station-103 記下原話與三個可重現步驟，改指向手機版重做

**Files:**
- Modify: `docs/90-agent/todo/station-103.md` — `todo.js amend` 補一段、改 timing 與 stamp；state 留 blocked，不關
- Read: `scripts/todo.js` — E 組加的 `amend` 子命令與它的 USAGE

**Interfaces:**
- Consumes: `scripts/todo.js` — 它的 amend 子命令，命令形狀、成功與拒絕時印的字都照 index ## 共用介面 的 scripts/todo.js 列
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the one command and its text; transcription.

1. 確認 E 已 land：

```bash
cd F:/ymlab/fankeel
node scripts/todo.js 2>&1 | grep -n amend
```

沒有任何一行含 `amend` → 停下來回報「E 組的 todo.js amend 還沒 land」，不手改條目。

2. 套用：

```bash
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js amend station-103 \
  --timing "after: 手機版重做 session mobile-station（分支 claude/mobile-station-redesign-8329ec）land" \
  --stamp 2026-11-22 \
  --group "手機版重做" \
  --append "TODO 全表盤點（第四輪）plan 站：使用者說的難用點（附四張手機截圖）原話是「你看 這樣我在手機版能做什麼 那我直接用claude mobile 不就好了 我要的是 原本的功能要有 然後搭配我們的skill可以昇華」。使用者確認「原本的功能」指 Claude mobile 能做的三件事，完成條件要的可重現操作步驟就是這三步，都在手機上透過 tailnet 開 /m 做：（1）開一個 session 讀它的對話：從 /m 點進一個正在跑的 session，看得到它最新的訊息與 Claude 的回覆，不停在「讀取中…」；（2）打字回覆：在那個 session 頁打一段字送出，桌機上該 session 收到這段字，Claude 接著回應；（3）回答 AskUserQuestion：session 停在 AskUserQuestion 時，手機上看得到題目與選項，點一個選項後 session 收到答案往下走。手機版重做交給另一個 session（mobile-station，分支 claude/mobile-station-redesign-8329ec）走完整路線；那個任務 land、這三步各通過，才照完成條件關檔。同一批截圖裡「點進 session 一直讀取中」由本輪 A 組止血（gzip、in-flight guard、timeout），/m 不讀 station-data.js 的根本修法留給手機版重做。"
```

要印出一行以 `amended: ` 開頭、指到 `station-103.md`。非零結束 → 停下來回報整段輸出。

3. 檢查只改了該改的：

```bash
cd F:/ymlab/fankeel
git diff docs/90-agent/todo/station-103.md
```

frontmatter 只有 `timing:` 變成 `after: 手機版重做 session mobile-station（分支 claude/mobile-station-redesign-8329ec）land`、`stamp:` 變成 `2026-11-22`、`group:` 由 `station 版面重新設計` 變成 `手機版重做`；`state: blocked` 不變；body 結尾多了上面那一段，原有的段落一字不少。不符 → 停下來回報 diff，不再跑第二次 amend。

4. commit：

```bash
cd F:/ymlab/fankeel
git add docs/90-agent/todo/station-103.md
git diff --cached --name-only
git commit -m "docs: station-103 記下手機難用原話與三個步驟，改等手機版重做" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`git diff --cached --name-only` 只能印出這一個檔。回報 `amended:` 那一行與 commit sha。

## Coverage

| promise | task |
|---|---|
| cache-2 閒置 agent｜等改版後重量 — 條件成立：b0efa8a07 之後的 session 539ef61c 有 transcript | Task 1（改量 271dac13 與 c0bc1ec9；只數快取過期造成的重寫，是 0 就關） |
| cache-3 stage 等子｜逐個喚醒等重量 — 跟上一條用同一次量測，重寫同樣是 0 | Task 1 |
| unknown: 我不確定 session 539ef61c 的 stage agent 有沒有真的等過子 agent | Task 1（第 2 步先證明有等待，`agents woken by a child` 明白印出並寫進紀錄） |
| station-103 station｜等版面重新設計任務 — 版面重新設計的任務已在 11-20 land | Task 2（不關；記原話與三個步驟，改指向手機版重做） |
