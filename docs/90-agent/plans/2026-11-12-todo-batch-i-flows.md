---
status: design-intent
last_verified: 2026-11-12
---

# I 流程圖生成器 Implementation Plan

**Goal:** 新增 `lib/flows.js`，從程式資料生成四張 mermaid（stage 路線、hook 觸發順序、每站 agent、gate 檢查）與每站鑽入子圖，並由 `scripts/flows.js gen|check` 寫入或比對文件頁的 `<!-- flow:<name> -->` 標記區與 `assets/station/flows.json`。
**Architecture:** `lib/flows.js` 只讀資料來源：`lib/stages.js` 的 `CLASSES`、`FULL_ROUTE`、`agentsFor`，`.claude-plugin/plugin.json` 的 `hooks`（事件照鍵序，matcher 群組與其中 hook 照陣列序），`agents/<name>.md` 前置區的 `model:`，`lib/stagegate.js` 的 `gateErrors`、`stageGate` 原始碼（gate 圖的每個檢查以 `probe` 字串對照 `gateErrors.toString()`，對不上就丟錯而不是畫一張過時的圖）。標記區的掃描與改寫（`regionsIn`、`renderRegions`）也在 lib，是純文字轉換；`scripts/flows.js` 只做讀檔、寫檔、印行與 exit code。四張圖各有一份快照放在 `tests/fixtures/flows/<name>.mmd`。
**Tech Stack:** Node `>=22.13`、`node:test`、`node:child_process` 的 `spawnSync`（只測 CLI 的 exit code），無依賴；輸出是 mermaid flowchart 原始碼，由 station 已 vendored 的 `assets/station/vendor/pele.js` 畫（K 組的事）。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- 快照取自 2026-11-12 的 `160b0ae11`：`.claude-plugin/plugin.json`（8 個事件、20 支 hook）、`lib/stages.js:503-516` 的 `CLASSES`、`lib/stages.js:824-832` 的 `STAGE_AGENTS`、11 個 agent 檔的 `model:`。本批沒有別組擁有這些檔（C 組改的 `agents/fankeel-planner.md` 不在 `agentsFor` 裡，不被讀），但別的 session 可能先改 — Task 1 — 第 6 步先跑生成指令並與本 plan 的快照比對；不一致時用 `git log -1 --format=%h -- <來源檔>` 確認是來源真的變了，才採用生成結果當快照，並在回報裡寫明哪一行、因哪個 commit 而異。
- gate 圖不是 100% 由資料推得：`gateErrors` 是程式碼不是表，所以 `GATE_CHECKS` 手寫四個檢查，以 `probe` 字串綁住原始碼 — Task 1 — 第 6 步確認四個 `probe` 都在 `lib/stagegate.js:48-60` 原文裡（`gate && gate.invalid`、`mine && mine.stage === 'verify'`、`!adversaryLine(file)`、`unreturned(file)`），`stageGate` 的 readGate 選項取自 `lib/stagegate.js:14` 的 `{ pause: …, patrol: … }`。
- `drill()` 用「邊接到 subgraph」（`st --> d`）；pele 有 `subgraphLookup`（`assets/station/vendor/pele.js`），但是否畫得出接到 subgraph 的邊未在本組驗證 — K 組 — 本組只保證 mermaid 原始碼與 `flows.json` 形狀照共用介面表；K 若需改成接節點，改的是 `lib/flows.js` 的 `drill`，要回到本組。
- `agents` 圖與鑽入圖的模型是 agent 檔的預設 `model:`；implementer 實際模型由任務 Dispatch 行決定，mutator、mover 走 `dispatch.floor` — Task 1 — 標籤只寫檔案預設值，不推算派工時的模型。
- 標記區掃描：``` 圍欄內的標記行是範例不是區（文件頁會寫標記語法的示範）；只認 ``` 不認 `~~~` — Task 2 — fixture 的第三段就是圍欄內的範例，測試確認它原樣保留。
- `.gitattributes` 是 `* text=auto eol=lf`，但使用者在 Windows 上直接編輯頁面可能存成 CRLF — Task 2 — `renderRegions` 依原文偵測換行並沿用，測試含 CRLF 一例。
- `tests/flows.test.js` 最後一條比對已提交的 `assets/station/flows.json` 與現在生成的內容；之後任何改 hook、route 或 agent 的變更都要重跑 `node scripts/flows.js gen` — Task 2 — 這是刻意的防漂移，失敗訊息即修法。

## Task 1: lib/flows.js 畫出四張圖與每站鑽入子圖

**Files:**
- Modify: `lib/flows.js` — 新檔：`FLOW_NAMES`、`flow(name)`、`drill(stage)` 與它們用的 hook、agent、gate 讀取函式
- Read: `lib/stages.js` — `FULL_ROUTE`（:492）、`CLASSES`（:503-516）、`agentsFor`（:833-835），不改
- Read: `lib/stagegate.js` — `gateErrors`（:48-60）、`stageGate`（:11-16）的原始碼文字，不改
- Read: `.claude-plugin/plugin.json` — `hooks` 物件，鍵序與陣列序即觸發序，不改
- Read: `agents/fankeel-reader.md` — 前置區 `model:`；同理讀 `agents/fankeel-reviewer.md`、`agents/fankeel-researcher.md`、`agents/fankeel-render-reviewer.md`、`agents/fankeel-fixer.md`、`agents/fankeel-writer.md`、`agents/fankeel-implementer.md`、`agents/fankeel-verifier.md`、`agents/fankeel-mutator.md`、`agents/fankeel-mover.md`、`agents/fankeel-retro.md` 的同一行，不改
- Test: `tests/flows.test.js`
- Test: `tests/fixtures/flows/route.mmd`
- Test: `tests/fixtures/flows/hooks.mmd`
- Test: `tests/fixtures/flows/agents.mmd`
- Test: `tests/fixtures/flows/gate.mmd`

**Interfaces:**
- Consumes: `FULL_ROUTE: string[]`、`CLASSES: { [cls]: { route: string[], means: string } }`、`agentsFor(stage) → string[]`（`lib/stages.js`）；`stageGate`、`gateErrors`（`lib/stagegate.js`，只讀 `.toString()`）
- Produces: `FLOW_NAMES = ['route', 'hooks', 'agents', 'gate']`；`flow(name: string) → string`（mermaid 原始碼，第一行 `%% flow:<name>`，未知名字丟 `Error('unknown flow "<name>"')`）；`drill(stage: string) → string`（第一行 `%% flow:drill:<stage>`，`stage` 不在 `FULL_ROUTE` 丟 `Error('unknown stage "<stage>"')`）— 共用介面表 `lib/flows.js` 列

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test. 在 `tests/flows.test.js` 寫入：

```js
'use strict';

// docs-1: the four generated pipeline diagrams, each against its snapshot
// under tests/fixtures/flows/. A change to CLASSES, the plugin manifest's
// hooks, agentsFor or gateErrors changes a snapshot on purpose: regenerate it
// with `node -e` over flow(name) and read the diff before committing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { FLOW_NAMES, flow, drill } = require('../lib/flows.js');

const FIX = path.join(__dirname, 'fixtures', 'flows');
const snap = (name) => fs.readFileSync(path.join(FIX, name + '.mmd'), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');

test('FLOW_NAMES is the four diagrams, in the order the docs place them', () => {
    assert.deepEqual(FLOW_NAMES, ['route', 'hooks', 'agents', 'gate']);
});

for (const name of FLOW_NAMES) {
    test('flow(' + name + ') matches its snapshot', () => {
        const out = flow(name);
        assert.equal(out.split('\n')[0], '%% flow:' + name);
        assert.equal(out, snap(name));
    });
}

test('drill(stage) opens one stage: its dispatch hooks, its agents, its gate hooks', () => {
    for (const stage of FULL_ROUTE) {
        const out = drill(stage);
        assert.equal(out.split('\n')[0], '%% flow:drill:' + stage);
        assert.match(out, /SubagentStart · brief\.js/);
        assert.match(out, /PreToolUse · gate\.js/);
        assert.match(out, /fankeel-reader · sonnet/);
    }
    assert.match(drill('build'), /fankeel-implementer/);
    assert.doesNotMatch(drill('survey'), /fankeel-implementer/);
    assert.equal(drill(' Build '), drill('build'));
});

test('an unknown flow or stage throws rather than drawing nothing', () => {
    assert.throws(() => flow('nope'), /unknown flow "nope"/);
    assert.throws(() => drill('nope'), /unknown stage "nope"/);
});
```

2. Write the four snapshots. 在 `tests/fixtures/flows/route.mmd` 寫入：

```mermaid
%% flow:route
flowchart LR
  subgraph spike["spike"]
    spike_survey["survey"]
    spike_survey --> spike_build["build"]
  end
  subgraph bounded["bounded"]
    bounded_survey["survey"]
    bounded_survey --> bounded_design["design"]
    bounded_design --> bounded_build["build"]
    bounded_build --> bounded_verify["verify"]
    bounded_verify --> bounded_land["land"]
  end
  subgraph architectural["architectural"]
    architectural_survey["survey"]
    architectural_survey --> architectural_design["design"]
    architectural_design --> architectural_plan["plan"]
    architectural_plan --> architectural_build["build"]
    architectural_build --> architectural_verify["verify"]
    architectural_verify --> architectural_audit["audit"]
    architectural_audit --> architectural_land["land"]
  end
```

在 `tests/fixtures/flows/hooks.mmd` 寫入：

```mermaid
%% flow:hooks
flowchart TB
  subgraph SessionStart["SessionStart"]
    SessionStart_0["carry.js<br/>startup · clear · fork"]
  end
  subgraph UserPromptSubmit["UserPromptSubmit"]
    UserPromptSubmit_0["inject.js"]
  end
  subgraph PostToolUse["PostToolUse"]
    PostToolUse_0["resume.js<br/>AskUserQuestion"]
    PostToolUse_0 --> PostToolUse_1["touch.js<br/>Edit · Write · NotebookEdit"]
    PostToolUse_1 --> PostToolUse_2["gate-write.js<br/>Write · Edit"]
    PostToolUse_2 --> PostToolUse_3["budget.js"]
  end
  subgraph SubagentStart["SubagentStart"]
    SubagentStart_0["brief.js"]
    SubagentStart_0 --> SubagentStart_1["agent-end.js"]
  end
  subgraph SubagentStop["SubagentStop"]
    SubagentStop_0["agent-end.js"]
  end
  subgraph Stop["Stop"]
    Stop_0["stop.js"]
  end
  subgraph PreToolUse["PreToolUse"]
    PreToolUse_0["guard.js<br/>Edit · Write · NotebookEdit"]
    PreToolUse_0 --> PreToolUse_1["gate.js<br/>AskUserQuestion"]
    PreToolUse_1 --> PreToolUse_2["guard.js<br/>Bash · PowerShell"]
    PreToolUse_2 --> PreToolUse_3["guard.js<br/>Agent · Task"]
    PreToolUse_3 --> PreToolUse_4["title.js<br/>Agent · Task"]
    PreToolUse_4 --> PreToolUse_5["dispatch-gate.js<br/>Agent · Task"]
    PreToolUse_5 --> PreToolUse_6["relay-cap.js<br/>SendMessage · mcp__ccd_session_mgmt__send_message"]
    PreToolUse_6 --> PreToolUse_7["wrap-up.js<br/>mcp__ccd_turn__wrap_up"]
    PreToolUse_7 --> PreToolUse_8["budget.js"]
  end
  subgraph SessionEnd["SessionEnd"]
    SessionEnd_0["leave.js"]
  end
```

在 `tests/fixtures/flows/agents.mmd` 寫入：

```mermaid
%% flow:agents
flowchart LR
  subgraph st_survey["survey"]
    survey_fankeel_reader["fankeel-reader · sonnet"]
    survey_fankeel_reviewer["fankeel-reviewer · sonnet"]
    survey_fankeel_researcher["fankeel-researcher · sonnet"]
  end
  subgraph st_design["design"]
    design_fankeel_reader["fankeel-reader · sonnet"]
    design_fankeel_reviewer["fankeel-reviewer · sonnet"]
    design_fankeel_researcher["fankeel-researcher · sonnet"]
  end
  subgraph st_plan["plan"]
    plan_fankeel_reader["fankeel-reader · sonnet"]
    plan_fankeel_reviewer["fankeel-reviewer · sonnet"]
  end
  subgraph st_build["build"]
    build_fankeel_reader["fankeel-reader · sonnet"]
    build_fankeel_reviewer["fankeel-reviewer · sonnet"]
    build_fankeel_render_reviewer["fankeel-render-reviewer · sonnet"]
    build_fankeel_fixer["fankeel-fixer · sonnet"]
    build_fankeel_writer["fankeel-writer · sonnet"]
    build_fankeel_implementer["fankeel-implementer · sonnet"]
  end
  subgraph st_verify["verify"]
    verify_fankeel_reader["fankeel-reader · sonnet"]
    verify_fankeel_reviewer["fankeel-reviewer · sonnet"]
    verify_fankeel_render_reviewer["fankeel-render-reviewer · sonnet"]
    verify_fankeel_verifier["fankeel-verifier · sonnet"]
    verify_fankeel_fixer["fankeel-fixer · sonnet"]
    verify_fankeel_mutator["fankeel-mutator · sonnet"]
  end
  subgraph st_audit["audit"]
    audit_fankeel_reader["fankeel-reader · sonnet"]
    audit_fankeel_reviewer["fankeel-reviewer · sonnet"]
    audit_fankeel_fixer["fankeel-fixer · sonnet"]
    audit_fankeel_writer["fankeel-writer · sonnet"]
    audit_fankeel_mover["fankeel-mover · sonnet"]
  end
  subgraph st_land["land"]
    land_fankeel_reader["fankeel-reader · sonnet"]
    land_fankeel_reviewer["fankeel-reviewer · sonnet"]
    land_fankeel_retro["fankeel-retro · opus"]
    land_fankeel_mover["fankeel-mover · sonnet"]
  end
  st_survey --> st_design
  st_design --> st_plan
  st_plan --> st_build
  st_build --> st_verify
  st_verify --> st_audit
  st_audit --> st_land
```

在 `tests/fixtures/flows/gate.mmd` 寫入：

```mermaid
%% flow:gate
flowchart TD
  ask(["AskUserQuestion → gate.js、budget.js"])
  ask --> read["stageGate: readGate(next stage, route, { pause, plain, floor, ids, patrol })"]
  read --> c0
  c0{"gate.invalid"}
  c0 -- yes --> e0["readGate 的 problems 全部列入"]
  e0 --> c1
  c0 -- no --> c1
  c1{"stage 是 verify"}
  c1 -- yes --> c2
  c1 -- no --> done
  c2{"報告沒有 - adversary: 行"}
  c2 -- yes --> e2["at: adversary（缺行）"]
  e2 --> done
  c2 -- no --> c3
  c3{"adversary 行說還沒回"}
  c3 -- yes --> e3["at: adversary（未回）"]
  e3 --> done
  c3 -- no --> done
  done(["gateErrors 回傳清單：空的才放行"])
```

每個 `.mmd` 檔以一個換行結尾（測試會去掉最後一個 `\n` 再比）。

3. Run it and watch it fail（`lib/flows.js` 還不存在）：

```
git add tests/flows.test.js tests/fixtures/flows
node --test tests/flows.test.js
```

預期：`Cannot find module '../lib/flows.js'`。

4. Write the minimal implementation. 在 `lib/flows.js` 寫入：

```js
'use strict';

// docs-1: the pipeline's four diagrams, drawn from the data that defines them
// rather than by hand — the routes from lib/stages.js, the hooks from the
// plugin manifest (array order is firing order), each stage's agents from
// agentsFor and agents/*.md, the gate from lib/stagegate.js. scripts/flows.js
// writes them into a page's <!-- flow:<name> --> region; docs-audit says when a
// region no longer matches.
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE, CLASSES, agentsFor } = require('./stages.js');
const { stageGate, gateErrors } = require('./stagegate.js');

const ROOT = path.join(__dirname, '..');
const FLOW_NAMES = ['route', 'hooks', 'agents', 'gate'];

const id = (s) => String(s).replace(/[^A-Za-z0-9]/g, '_');
const label = (s) => '"' + String(s).replace(/"/g, '#quot;') + '"';

function manifest() {
    return JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
}

// Every registered hook in firing order: events in the manifest's key order,
// matcher groups and the hooks inside them in array order.
function hookList() {
    const out = [];
    const events = manifest().hooks || {};
    for (const event of Object.keys(events)) {
        for (const group of events[event]) {
            for (const h of group.hooks || []) {
                const m = /hooks\/([\w-]+\.js)/.exec(h.command || '');
                if (m) out.push({ event, matcher: group.matcher || '', script: m[1] });
            }
        }
    }
    return out;
}

// A group with no matcher fires for every tool; a matcher is an anchored
// alternation, the way Claude Code reads it.
function firesFor(hook, event, tool) {
    if (hook.event !== event) return false;
    if (!hook.matcher || tool == null) return true;
    return new RegExp('^(?:' + hook.matcher + ')$').test(tool);
}

function modelOf(name) {
    try {
        const text = fs.readFileSync(path.join(ROOT, 'agents', name + '.md'), 'utf8');
        const m = /^model:\s*(\S+)/m.exec(text);
        return m ? m[1] : '?';
    } catch (e) {
        return '?';
    }
}

// agentsFor's entries are either `fankeel:<name>` or a sentence naming one in
// backticks; the name is what the diagram needs.
function agentNames(stage) {
    const out = [];
    for (const entry of agentsFor(stage)) {
        const m = /fankeel:(fankeel-[\w-]+)/.exec(entry);
        if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

function routeFlow() {
    const out = ['%% flow:route', 'flowchart LR'];
    for (const cls of Object.keys(CLASSES)) {
        const route = CLASSES[cls].route;
        out.push('  subgraph ' + id(cls) + '[' + label(cls) + ']');
        route.forEach((stage, i) => {
            const node = id(cls + '_' + stage) + '[' + label(stage) + ']';
            out.push('    ' + (i ? id(cls + '_' + route[i - 1]) + ' --> ' : '') + node);
        });
        out.push('  end');
    }
    return out.join('\n');
}

function hooksFlow() {
    const out = ['%% flow:hooks', 'flowchart TB'];
    const list = hookList();
    const events = [...new Set(list.map((h) => h.event))];
    for (const event of events) {
        out.push('  subgraph ' + id(event) + '[' + label(event) + ']');
        const mine = list.filter((h) => h.event === event);
        mine.forEach((h, i) => {
            const text = h.script + (h.matcher ? '<br/>' + h.matcher.split('|').join(' · ') : '');
            const node = id(event + '_' + i) + '[' + label(text) + ']';
            out.push('    ' + (i ? id(event + '_' + (i - 1)) + ' --> ' : '') + node);
        });
        out.push('  end');
    }
    return out.join('\n');
}

function agentsFlow() {
    const out = ['%% flow:agents', 'flowchart LR'];
    for (const stage of FULL_ROUTE) {
        out.push('  subgraph ' + id('st_' + stage) + '[' + label(stage) + ']');
        for (const name of agentNames(stage)) {
            out.push('    ' + id(stage + '_' + name) + '[' + label(name + ' · ' + modelOf(name)) + ']');
        }
        out.push('  end');
    }
    FULL_ROUTE.slice(1).forEach((stage, i) => {
        out.push('  ' + id('st_' + FULL_ROUTE[i]) + ' --> ' + id('st_' + stage));
    });
    return out.join('\n');
}

// gateErrors' checks in the order it makes them. `probe` is text its source
// must still contain: a refactor that drops one makes flow('gate') throw
// rather than draw a check the code no longer makes.
const GATE_CHECKS = [
    { probe: 'gate && gate.invalid', ask: 'gate.invalid', yes: 'readGate 的 problems 全部列入', yesNext: 1, noNext: 1 },
    { probe: "mine && mine.stage === 'verify'", ask: 'stage 是 verify', yes: null, yesNext: 2, noNext: 'end' },
    { probe: '!adversaryLine(file)', ask: '報告沒有 - adversary: 行', yes: 'at: adversary（缺行）', yesNext: 'end', noNext: 3 },
    { probe: 'unreturned(file)', ask: 'adversary 行說還沒回', yes: 'at: adversary（未回）', yesNext: 'end', noNext: 'end' },
];

function gateFlow() {
    const src = gateErrors.toString();
    for (const c of GATE_CHECKS) {
        if (!src.includes(c.probe)) throw new Error('flows: gateErrors no longer contains `' + c.probe + '` — update GATE_CHECKS in lib/flows.js');
    }
    const opts = /\{\s*(pause:[^}]*)\}/.exec(stageGate.toString());
    const keys = opts ? [...opts[1].matchAll(/(\w+)\s*:/g)].map((m) => m[1]) : [];
    const entry = hookList().filter((h) => firesFor(h, 'PreToolUse', 'AskUserQuestion')).map((h) => h.script);
    const to = (n) => (n === 'end' ? 'done' : 'c' + n);
    const out = ['%% flow:gate', 'flowchart TD'];
    out.push('  ask([' + label('AskUserQuestion → ' + entry.join('、')) + '])');
    out.push('  ask --> read[' + label('stageGate: readGate(next stage, route, { ' + keys.join(', ') + ' })') + ']');
    out.push('  read --> c0');
    GATE_CHECKS.forEach((c, i) => {
        out.push('  c' + i + '{' + label(c.ask) + '}');
        if (c.yes) {
            out.push('  c' + i + ' -- yes --> e' + i + '[' + label(c.yes) + ']');
            out.push('  e' + i + ' --> ' + to(c.yesNext));
        } else {
            out.push('  c' + i + ' -- yes --> ' + to(c.yesNext));
        }
        out.push('  c' + i + ' -- no --> ' + to(c.noNext));
    });
    out.push('  done([' + label('gateErrors 回傳清單：空的才放行') + '])');
    return out.join('\n');
}

const DRAW = { route: routeFlow, hooks: hooksFlow, agents: agentsFlow, gate: gateFlow };

function flow(name) {
    if (!DRAW[name]) throw new Error('unknown flow "' + name + '"');
    return DRAW[name]();
}

// One stage opened up: the hooks that fire when it dispatches an agent and
// when its gate is asked, and the agents it may dispatch.
const DISPATCH = [['PreToolUse', 'Agent'], ['SubagentStart', null], ['SubagentStop', null]];
const ASKING = [['PreToolUse', 'AskUserQuestion'], ['PostToolUse', 'AskUserQuestion']];

function chain(out, prefix, title, pairs) {
    const list = hookList();
    const hooks = [];
    for (const [event, tool] of pairs) {
        for (const h of list) if (firesFor(h, event, tool)) hooks.push(h);
    }
    out.push('  subgraph ' + prefix + '[' + label(title) + ']');
    hooks.forEach((h, i) => {
        const node = prefix + i + '[' + label(h.event + ' · ' + h.script) + ']';
        out.push('    ' + (i ? prefix + (i - 1) + ' --> ' : '') + node);
    });
    out.push('  end');
}

function drill(stage) {
    const name = String(stage || '').trim().toLowerCase();
    if (!FULL_ROUTE.includes(name)) throw new Error('unknown stage "' + stage + '"');
    const out = ['%% flow:drill:' + name, 'flowchart LR', '  st([' + label(name) + '])'];
    chain(out, 'd', '派 agent 時', DISPATCH);
    out.push('  subgraph ag[' + label('可派的 agent') + ']');
    for (const a of agentNames(name)) out.push('    ' + id('a_' + a) + '[' + label(a + ' · ' + modelOf(a)) + ']');
    out.push('  end');
    chain(out, 'g', '問 gate 時', ASKING);
    out.push('  st --> d', '  d --> ag', '  st --> g');
    return out.join('\n');
}

module.exports = { FLOW_NAMES, flow, drill };
```

5. Run it and watch it pass：

```
node --test tests/flows.test.js
```

預期：7 tests、0 fail。

6. 快照與來源核對（Risks 第一、二條）。跑：

```
node -e "const f=require('./lib/flows.js');for(const n of f.FLOW_NAMES)console.log(f.flow(n)===require('fs').readFileSync('tests/fixtures/flows/'+n+'.mmd','utf8').replace(/\n$/,'')?n+' same':n+' DIFFERS')"
```

四行都要是 `same`。有 `DIFFERS` 時先看 `git log -1 --format=%h -- .claude-plugin/plugin.json lib/stages.js lib/stagegate.js agents`；是來源已變才把該檔換成 `flow(n)` 的輸出加一個換行，並在回報寫出差異行與 commit。

7. Commit：

```
git add lib/flows.js tests/flows.test.js tests/fixtures/flows
git commit -m "feat: lib/flows.js draws the four pipeline diagrams"
```

## Task 2: 標記區改寫與 scripts/flows.js gen、check

**Files:**
- Modify: `lib/flows.js` — 加 `regionsIn(text)`、`renderRegions(text)`，`module.exports` 加這兩個名字
- Modify: `scripts/flows.js` — 新檔：`gen`、`check` 兩個子指令，`main(argv)`、`flowsJson()`
- Modify: `assets/station/flows.json` — 新檔，由 `node scripts/flows.js gen` 生成後提交
- Read: `lib/stages.js` — `FULL_ROUTE`（:492），`flows.json` 的 `stages` 鍵照它排，不改
- Read: `tests/tmp.js` — `tmp(prefix) → string`，測試的暫存目錄（離開時自動刪），不改
- Test: `tests/flows.test.js`
- Test: `tests/fixtures/flows/page.md`

**Interfaces:**
- Consumes: Task 1 的 `FLOW_NAMES`、`flow(name) → string`、`drill(stage) → string`（`lib/flows.js`）；`FULL_ROUTE: string[]`（`lib/stages.js`）；`tmp(prefix) → string`（`tests/tmp.js`）
- Produces: `regionsIn(text: string) → Array<{ name: string, line: number, body: string }>`（`line` 是開頭標記的 1 起算行號，`body` 是兩個標記之間的行以 `\n` 接起，`hand` 也列出；``` 圍欄內的標記與未閉合的開頭不算區）；`renderRegions(text: string) → string`（每個非 `hand` 區換成 ```` ```mermaid ```` + `flow(name)` + ```` ``` ````，沿用原文換行；區名不在 `FLOW_NAMES` 也不是 `hand` 時丟 `Error('unknown flow "<name>" at line <n>')`）；`node scripts/flows.js gen [--root <dir>] <page>...` 每頁印 `flows: <page> <n> region(s) written`，最後印 `flows: assets/station/flows.json written`；`node scripts/flows.js check [--root <dir>] <page>...` 不寫檔，過時的區各印 `flows: <page>:<line> <name> stale`，全部一致時印 `flows: <n> region(s) current`，有過時或讀不到、未知區名即 exit 1，沒有子指令 exit 2；`assets/station/flows.json` 為 `{ "version": 1, "route": "<flow('route')>", "stages": { "<stage>": "<drill(stage)>" } }`，鍵依 `FULL_ROUTE`；`scripts/flows.js` 的 `module.exports = { main, flowsJson }`，`main(argv) → { code: number, lines: string[] }` — 共用介面表 `lib/flows.js`、`scripts/flows.js`、`assets/station/flows.json` 三列

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the fixture page. 在 `tests/fixtures/flows/page.md` 寫入（四段：過時的生成區、手畫區、圍欄內的標記範例、空的生成區；開頭標記分別在第 5、14、30 行，圍欄內的那對不算區）：

````md
# Fixture page

A generated region whose body is out of date:

<!-- flow:route -->
```mermaid
flowchart LR
  old --> drawing
```
<!-- /flow -->

A hand-drawn concept diagram, kept as written:

<!-- flow:hand -->
```mermaid
flowchart LR
  idea --> sketch
```
<!-- /flow -->

An example of the marker syntax inside a fence, which is not a region:

```md
<!-- flow:gate -->
<!-- /flow -->
```

An empty region gen fills:

<!-- flow:gate -->
<!-- /flow -->
````

2. Write the failing test. 在 `tests/flows.test.js` 檔尾追加：

```js
// The region scanner and the CLI over tests/fixtures/flows/page.md, copied to
// a scratch root so gen never writes into the fixture or the real
// assets/station/flows.json.
const { spawnSync } = require('node:child_process');
const { regionsIn, renderRegions } = require('../lib/flows.js');
const { main, flowsJson } = require('../scripts/flows.js');
const tmp = require('./tmp.js');

const PAGE = () => fs.readFileSync(path.join(FIX, 'page.md'), 'utf8').replace(/\r\n/g, '\n');

function fixtureRoot() {
    const dir = tmp('fankeel-flows-');
    fs.writeFileSync(path.join(dir, 'page.md'), PAGE());
    return dir;
}

test('regionsIn lists each region at its marker line, hand included, fenced examples skipped', () => {
    const regions = regionsIn(PAGE());
    assert.deepEqual(regions.map((r) => [r.name, r.line]), [['route', 5], ['hand', 14], ['gate', 30]]);
    assert.equal(regions[1].body, '```mermaid\nflowchart LR\n  idea --> sketch\n```');
    assert.equal(regions[2].body, '');
    assert.deepEqual(regionsIn('<!-- flow:route -->\nno closer\n'), []);
});

test('renderRegions rewrites generated regions only, keeps line endings, and is idempotent', () => {
    const text = PAGE();
    const out = renderRegions(text);
    const regions = regionsIn(out);
    assert.equal(regions[0].body, '```mermaid\n' + flow('route') + '\n```');
    assert.equal(regions[1].body, regionsIn(text)[1].body);
    assert.equal(regions[2].body, '```mermaid\n' + flow('gate') + '\n```');
    assert.ok(out.includes('```md\n<!-- flow:gate -->\n<!-- /flow -->\n```'));
    assert.equal(renderRegions(out), out);
    assert.equal(renderRegions(text.replace(/\n/g, '\r\n')), out.replace(/\n/g, '\r\n'));
    assert.throws(() => renderRegions('<!-- flow:nope -->\n<!-- /flow -->\n'), /unknown flow "nope" at line 1/);
});

test('check names each stale region and writes nothing; gen rewrites them and writes flows.json; check then passes', () => {
    const dir = fixtureRoot();
    const file = path.join(dir, 'page.md');
    let r = main(['check', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 1, lines: ['flows: page.md:5 route stale', 'flows: page.md:30 gate stale'] });
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE());
    assert.equal(fs.existsSync(path.join(dir, 'assets', 'station', 'flows.json')), false);

    r = main(['gen', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 0, lines: ['flows: page.md 2 region(s) written', 'flows: assets/station/flows.json written'] });
    assert.equal(fs.readFileSync(file, 'utf8'), renderRegions(PAGE()));

    r = main(['check', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 0, lines: ['flows: 2 region(s) current'] });

    const json = JSON.parse(fs.readFileSync(path.join(dir, 'assets', 'station', 'flows.json'), 'utf8'));
    assert.equal(json.version, 1);
    assert.equal(json.route, flow('route'));
    assert.deepEqual(Object.keys(json.stages), FULL_ROUTE);
    assert.equal(json.stages.build, drill('build'));
});

test('the CLI exits 1 on an unknown region name and 2 with no subcommand', () => {
    const dir = tmp('fankeel-flows-');
    fs.writeFileSync(path.join(dir, 'bad.md'), '<!-- flow:nope -->\n<!-- /flow -->\n');
    const cli = path.join(__dirname, '..', 'scripts', 'flows.js');
    let r = spawnSync(process.execPath, [cli, 'check', '--root', dir, 'bad.md'], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, 'flows: bad.md unknown flow "nope" at line 1\n');
    r = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stdout, /^usage: node scripts\/flows\.js gen/);
});

test('the committed assets/station/flows.json is what gen writes now', () => {
    const file = path.join(__dirname, '..', 'assets', 'station', 'flows.json');
    assert.equal(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), flowsJson());
});
```

3. Run it and watch it fail：

```
git add tests/fixtures/flows/page.md
node --test tests/flows.test.js
```

預期：`Cannot find module '../scripts/flows.js'`（Task 1 的 7 條在載入失敗前不會跑；建好後應全綠）。

4. Write the minimal implementation. 在 `lib/flows.js` 的 `module.exports` 那行之前追加：

```js
// A region runs from a `<!-- flow:<name> -->` line to the next
// `<!-- /flow -->` line. Lines inside a ``` fence outside any region are an
// example, not a region; an unclosed opener is ignored.
const OPEN = /^<!-- flow:([\w:-]+) -->\s*$/;
const CLOSE = /^<!-- \/flow -->\s*$/;
const FENCE = /^\s*```/;

function regionsIn(text) {
    const lines = String(text).split(/\r?\n/);
    const out = [];
    let fenced = false;
    for (let i = 0; i < lines.length; i++) {
        if (FENCE.test(lines[i])) { fenced = !fenced; continue; }
        const m = fenced ? null : OPEN.exec(lines[i]);
        if (!m) continue;
        let j = i + 1;
        while (j < lines.length && !CLOSE.test(lines[j]) && !OPEN.test(lines[j])) j++;
        if (j >= lines.length || !CLOSE.test(lines[j])) continue;
        out.push({ name: m[1], line: i + 1, body: lines.slice(i + 1, j).join('\n') });
        i = j;
    }
    return out;
}

// Last region first, so the line numbers of the ones above stay true.
function renderRegions(text) {
    const src = String(text);
    const eol = src.includes('\r\n') ? '\r\n' : '\n';
    const lines = src.split(/\r?\n/);
    for (const r of regionsIn(src).reverse()) {
        if (r.name === 'hand') continue;
        if (!FLOW_NAMES.includes(r.name)) throw new Error('unknown flow "' + r.name + '" at line ' + r.line);
        let j = r.line;
        while (!CLOSE.test(lines[j])) j++;
        lines.splice(r.line, j - r.line, '```mermaid', ...flow(r.name).split('\n'), '```');
    }
    return lines.join(eol);
}
```

並把 `lib/flows.js` 的匯出行換成：

```js
module.exports = { FLOW_NAMES, flow, drill, regionsIn, renderRegions };
```

在 `scripts/flows.js` 寫入：

```js
#!/usr/bin/env node
'use strict';

// docs-1: writes the generated pipeline diagrams into each page's
// <!-- flow:<name> --> regions and assets/station/flows.json (gen), or names
// the regions that no longer match without writing anything (check).
// lib/flows.js draws them; scripts/docs-audit.js runs the same comparison.
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { flow, drill, regionsIn, renderRegions } = require('../lib/flows.js');

const REPO = path.join(__dirname, '..');
const USAGE = 'usage: node scripts/flows.js gen [--root <dir>] <page>... | check [--root <dir>] <page>...';

function parseArgs(argv) {
    const args = { cmd: argv[0] || '', root: REPO, pages: [] };
    for (let i = 1; i < argv.length; i++) {
        if (argv[i] === '--root') args.root = path.resolve(argv[++i] || '.');
        else args.pages.push(argv[i]);
    }
    return args;
}

// What the station's diagram drills into (group K reads it).
function flowsJson() {
    const stages = {};
    for (const stage of FULL_ROUTE) stages[stage] = drill(stage);
    return JSON.stringify({ version: 1, route: flow('route'), stages }, null, 2) + '\n';
}

// The regions whose body differs from what gen would write, in page order.
function staleIn(text) {
    const now = regionsIn(text);
    const want = regionsIn(renderRegions(text));
    return now.filter((r, i) => r.name !== 'hand' && r.body !== want[i].body);
}

function main(argv) {
    const a = parseArgs(argv);
    if (a.cmd !== 'gen' && a.cmd !== 'check') return { code: 2, lines: [USAGE] };
    const lines = [];
    let code = 0;
    let current = 0;
    for (const page of a.pages) {
        const file = path.resolve(a.root, page);
        let text;
        try {
            text = fs.readFileSync(file, 'utf8');
        } catch (e) {
            lines.push('flows: ' + page + ' unreadable');
            code = 1;
            continue;
        }
        let out;
        try {
            out = renderRegions(text);
        } catch (e) {
            lines.push('flows: ' + page + ' ' + e.message);
            code = 1;
            continue;
        }
        const drawn = regionsIn(text).filter((r) => r.name !== 'hand').length;
        if (a.cmd === 'gen') {
            if (out !== text) fs.writeFileSync(file, out);
            lines.push('flows: ' + page + ' ' + drawn + ' region(s) written');
        } else {
            const stale = staleIn(text);
            for (const r of stale) lines.push('flows: ' + page + ':' + r.line + ' ' + r.name + ' stale');
            if (stale.length) code = 1;
            current += drawn;
        }
    }
    if (a.cmd === 'gen') {
        const dest = path.join(a.root, 'assets', 'station', 'flows.json');
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, flowsJson());
        lines.push('flows: assets/station/flows.json written');
    } else if (!code) {
        lines.push('flows: ' + current + ' region(s) current');
    }
    return { code, lines };
}

if (require.main === module) {
    const { code, lines } = main(process.argv.slice(2));
    process.stdout.write(lines.join('\n') + '\n');
    process.exitCode = code;
}

module.exports = { main, flowsJson };
```

5. 生成並提交真的 `assets/station/flows.json`（不帶頁面時只寫這個檔；文件頁的標記由 J 組插，本組不碰任何 docs 頁）：

```
node scripts/flows.js gen
```

預期輸出一行：`flows: assets/station/flows.json written`。

6. Run it and watch it pass：

```
node --test tests/flows.test.js
```

預期：12 tests、0 fail。

7. Commit：

```
git add lib/flows.js scripts/flows.js assets/station/flows.json tests/flows.test.js tests/fixtures/flows/page.md
git commit -m "feat: flows.js gen and check write flow regions"
```

## Coverage

| promise | task |
|---|---|
| lib/flows.js 從程式資料生成四張 mermaid：各 class 的 stage 路線（lib/stages.js 的 `FULL_ROUTE`、`CLASSES`）、hook 觸發順序（.claude-plugin/plugin.json，陣列序即觸發序）、每站派的 agent（agents/*.md 與 stage 規則）、gate 檢查流程（lib/stagegate.js 的 `gateErrors`）。 | Task 1（`routeFlow`、`hooksFlow`、`agentsFlow`、`gateFlow`；鑽入用的 `drill` 也在此） |
| scripts/flows.js gen 把生成結果寫進文件頁的 `<!-- flow:<name> -->` 與 `<!-- /flow -->` 之間，嵌在 docs/02-architecture/pipeline.md 等現有頁原位。 | Task 2（`renderRegions` 與 `gen`、`check`，在 fixture 頁上測；pipeline.md 等頁的標記由 J 組插入） |
| 測試：改 `CLASSES` 的一個 route 後 docs-audit 報 defect，`flows.js gen` 後轉綠；四張圖各有一條快照測試。 | Task 1（四張快照：`tests/fixtures/flows/{route,hooks,agents,gate}.mmd`）；docs-audit 那半句屬 J 組 |
