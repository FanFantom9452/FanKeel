#!/usr/bin/env node
'use strict';
// A real station (scripts/station.js serve) holding one real registry on fake sessions, for shooting
// the pages tests/fixtures/mobile-station.js has no session for:
//
//   node tests/fixtures/focus-station.js [--port 28890] [--idle 10] [--rich] [--gate-flip]  then  node scripts/render.js --config
//
// Three sessions in one scratch project, each a real registry entry with real files:
//   GATE  survey stage, a gate held (survey-pending.json), survey.md with a mermaid flowchart,
//         a claimed plan; no background shell.         /f/<id>/gate, /f/<id>/plan, /m#/s/<id>
//   SHELL the same, plus a transcript that launched a background shell still running.
//   PHOTO a phone-attached session whose chat has a phone message with two "[圖片] <path>" lines
//         naming real PNGs under its phone uploads/ directory.                  /m#/s/<id>
//   PLAN, VERIFY, AUDIT  a gate held at that stage, its report in the stage's template and, for PLAN, the
//         plan file (tests/fixtures/gate-plan.md) the report names: Risks, Dispatch lines, a struck Coverage row.
//         Every held gate's `json gate` block carries a full `plain` (tests/plain-fixture.js), so the gate page
//         draws .gv-plain and the phone's 關卡 pane (/m#/s/<PLAN id>/gate) draws m-gate-plain.
//   BOARD a gate held like GATE, its build directory holding tests/fixtures/design-flow.board
//         (views with "›" badges: breadcrumbs, jump menu, legend).          /f/<id>/gate
//   LANES the same with tests/fixtures/lanes-fork.board (lane heads, a fork). The gate page
//         draws only a session's first board by name, so each board gets its own session.
//   GATEBOARD the same with tests/fixtures/plan-11-groups.board copied as gate.board (the plan's 11-group
//         overview); the gate page draws the board named `gate` before the first by name.   /f/<id>/gate
//   SCHEMA, SCHEMA-PENDING, SCHEMA-ERROR, SCHEMA-EMPTY  verify gates in a second project, a git repo whose
//         profile sets schema.snapshot (one profile per project, so VERIFY above keeps no redline): the snapshot
//         is tests/fixtures/schema/gate-before.jsonl at 08:00 and gate-after.jsonl at 09:30, the working tree's.
//         SCHEMA's redline and ERD are laid out before the station serves; SCHEMA-PENDING's layout can never be
//         saved, so it stays pending; SCHEMA-ERROR's saved layout is an error; SCHEMA-EMPTY started after 09:30,
//         so nothing changed and the ERD is empty.                                    /f/<id>/gate
//   MULTI a survey gate asking four questions at once (the third multi-select).    /m#/s/<id>/gate
//   THREAD a build-stage task in a third project, a git repo, whose requirement thread (lib/thread.js) is in
//         state ok: tests/fixtures/thread/'s spec, plan, stage reports and evidence, and a ledger whose ranges
//         hold three commits with Fankeel-Req trailers. R1 and R2 are covered end to end; R4 has a task and
//         a commit but no evidence row, so the 任務 tab's R matrix draws a 缺 cell.     #/pm/tasks/<stamp>
// The ids are fixed, so .fankeel/render.json can name the pages. Prints the ids, then the /m url.
// The phone gate screen's diagram needs a wait before it draws, which render.json pages cannot declare, so it
// is shot by hand, and so is the photo chat (a --config shot of a /m page that waits on fetch came out blank): the
// marked node, then a shot after the click; then the photos:
//   node scripts/render.js "http://127.0.0.1:28890/m#/s/<GATE id>" --viewport 412,900 --act tests/fixtures/focus-station-mark.act.json --out .fankeel/build/render-act
//   node scripts/render.js "http://127.0.0.1:28890/m#/s/<PHOTO id>" --viewport 412,900 --act tests/fixtures/focus-station-photos.act.json --out .fankeel/build/render-act
// --gate-flip (render.json m-ask-flip, port 28897): GATE's phone.json reads cycle, one per 2 s poll, through the gate
// held, gone (answered elsewhere), held with no questions yet, and a 500, so the phone's open gate sheet draws its
// 已經答完了, loading and 讀不到 cards in turn. Every other session reads as it would.
// Ctrl+C stops it and removes the scratch dir.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const PLAIN = require('../plain-fixture.js');
const registry = require('../../lib/registry.js');
const profile = require('../../lib/profile.js');
const phone = require('../../lib/phone.js');
const { serve } = require('../../scripts/station.js');

const argPort = process.argv.indexOf('--port');
const PORT = argPort > 0 ? Number(process.argv[argPort + 1]) : 28890;
// Minutes with no request before the fixture exits on its own; --idle 0 never
// does. One an agent started by hand and forgot held port 28893 into land's
// suite on 2026-11-11 (judgement 2026-11-10-land-close-agent-residue).
// --rich: transcripts with usage and a replayable timeline on four sessions, and two archived weekly reports, so
// the pages that draw cost, compare, the timeline and 週報 have data to draw. Off by default: the tests that start
// this fixture keep the sessions they were written against.
const RICH = process.argv.includes('--rich');
const FLIP = process.argv.includes('--gate-flip');
const IDLE_MIN = require('./idle-arg.js').idleMinutes(process.argv);
const IDS = {
    gate: 'f0c05000-0000-4000-8000-000000000001',
    shell: 'f0c05000-0000-4000-8000-000000000002',
    photo: 'f0c05000-0000-4000-8000-000000000003',
    board: 'f0c05000-0000-4000-8000-000000000004',
    lanes: 'f0c05000-0000-4000-8000-000000000005',
    plan: 'f0c05000-0000-4000-8000-000000000006',
    verify: 'f0c05000-0000-4000-8000-000000000007',
    audit: 'f0c05000-0000-4000-8000-000000000008',
    schema: 'f0c05000-0000-4000-8000-000000000009',
    schemaPending: 'f0c05000-0000-4000-8000-000000000010',
    schemaError: 'f0c05000-0000-4000-8000-000000000011',
    schemaEmpty: 'f0c05000-0000-4000-8000-000000000012',
    survey: 'f0c05000-0000-4000-8000-000000000013',
    multi: 'f0c05000-0000-4000-8000-000000000014',
    gateboard: 'f0c05000-0000-4000-8000-000000000015',
    thread: 'f0c05000-0000-4000-8000-000000000016',
};
const SLUG = 'fankeel-focus-fixture';
const SURVEY_TODOS = [['ask-4', 'ask 截圖｜事後查不回'], ['audit-14', 'audit 技能｜沒提 sweep'], ['design-19', '工作流從使用者出發｜待做'], ['handoff-6', '交棒｜away 被當 handoff'],
    ['land-20', 'land clean 未登記行｜沒交代'], ['mobile-1', '範圍面板｜點擊間距 2px'], ['pane-21', 'Pane｜Desktop 實機沒點過'], ['render-11', 'a11y 探針｜modal 後也算'],
    ['station-116', '`/phone/attach`｜沒人呼叫'], ['station-ui-10', '手機 /m 離開列｜305 寬破版'], ['station-ui-12', 'station 新 bundle｜沒重拍'], ['station-ui-21', 'k-ready 計畫｜第三項沒做'],
    ['station-ui-23', '手機 gate 面板｜選項在首屏下'], ['survey-8', '盤點 gate｜只給 md 無頁'], ['todo-11', 'todo-writer｜寫到主 checkout']];
const PLAN = path.join(__dirname, '..', '..', 'docs', '99-archive', '2026-10-18-deny-posix-helpers.md');

const REPORT = [
    '# SURVEY 報告', '',
    '結論先說：路線分兩段，先查再改，改完驗證。圖在下面，點方塊可以標記。', '',
    '```mermaid', 'flowchart TD', '  A["讀地圖"] --> B{"已有現成的？"}', '  B -- 是 --> C["沿用"]', '  B -- 否 --> D["新寫一個"]', '  C --> E["驗證"]', '  D --> E', '```', '',
    '| 項目 | 結果 |', '| --- | --- |', '| 現成的 | 有兩個可沿用 |', '',
].join('\n');
// One report per stage with a gate page beyond survey, each in lib/stages.js's template.
const STAGES = {
    plan: {
        route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], next: 'Build',
        report: 'docs/plans/gate-plan.md — 2 tasks\n\n1. the reader — lib/a.js, tests/a.test.js\n2. the tab — assets/b.js\n\nconstraints: 12 lines, from map.md\nlint: clean\nreviewer: 1 gap, fixed\nthen AskUserQuestion\n',
    },
    verify: {
        route: ['survey', 'build', 'verify', 'land'], next: 'Land',
        report: '- the gate hook copies the report — held\n- the tab draws plan — did not hold\n- docs: none\n- fixed here: docs/x.md:3\n- adversary: the copy never ran → build\nthen AskUserQuestion\n',
    },
    audit: {
        route: ['audit', 'land'], next: 'Land',
        report: '- docs/a.md:4 — names a file that is gone\n- docs/a.md:9 × docs/b.md:2 — disagree on the cap\n\n| 檔案 | 行 | 問題 | 影響的頁面 | 建議的修法 | 現況 | 負責的階段 | 備註 |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n| docs/a.md | 4 | 名稱指到已經不存在的檔案，所以讀者點進去找不到內容 | docs/01-guide/start.md、docs/01-guide/gate.md | 改成現在的檔名並重跑 docs-check 確認 | 未處理 | audit | 這一格故意寫得很長，好讓表格比版面還寬 |\n| docs/b.md | 2 | 與 docs/a.md 對上限的說法不同，一邊寫 2400 一邊寫 2500 | docs/90-agent/reference/render.md | 以 lib/stages.js 的數字為準，兩頁都改 | 處理中 | build | 同上 |\n\nadversary: none\nclean: lib/ — nothing wrong\nthen AskUserQuestion\n',
    },
};
const stageQuestions = (stage, next) => [{
    header: stage, multiSelect: false,
    question: stage + ' -> ' + next + ' | fixture : 這一站收尾，下一步要進哪一站？',
    options: [{ label: 'Go to ' + next + ' (Recommended)', description: '照報告走' }, { label: 'Stay in ' + stage, description: '再來一輪' }, { label: '先停下來', description: '這輪到此為止' }],
}];
const MULTI = ['範圍', '做法', '測試', '收尾'].map((header, i) => ({
    header, multiSelect: i === 2,
    question: '第 ' + (i + 1) + ' 題｜' + header + '要怎麼走？',
    options: [{ label: '照建議走 (Recommended)', description: '沿用現成的' }, { label: '換一個做法', description: '多花一輪' }, { label: '先跳過', description: '之後再說' }],
}));
const QUESTIONS = [{
    header: 'Survey', multiSelect: false,
    question: 'Survey -> Design | fixture : 照圖走，下一步要進哪一站？',
    options: [{ label: 'Go to Design (Recommended)', description: '沿用現成的，進設計' }, { label: 'Stay in Survey', description: '再查一輪' }, { label: '先停下來', description: '這輪到此為止' }],
}];

// A small real PNG: a w x h gradient, so a thumbnail has something to show.
function png(w, h, rgb) {
    const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type, data) => {
        const t = Buffer.concat([Buffer.from(type), data]);
        const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
        const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(t));
        return Buffer.concat([len, t, sum]);
    };
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
        raw[y * (w * 3 + 1)] = 0;
        for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) raw[y * (w * 3 + 1) + 1 + x * 3 + c] = Math.round(rgb[c] * (0.6 + 0.4 * ((x / w + y / h) / 2)));
    }
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function seed(base) {
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
    fs.copyFileSync(PLAN, path.join(root, 'docs', 'plans', 'x.md'));
    fs.copyFileSync(path.join(__dirname, 'gate-plan.md'), path.join(root, 'docs', 'plans', 'gate-plan.md'));
    // the AUDIT report's docs/a.md:4 and docs/b.md:2 refs open a file in the Files tab
    for (const n of ['a', 'b']) fs.writeFileSync(path.join(root, 'docs', n + '.md'), ['# ' + n, '', 'the cap is 2400', 'a line the ref points at', 'last line', ''].join('\n'));
    const db = path.join(base, 'db-ws');
    const tw = path.join(base, 'thread-ws');
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: new Date().toISOString(), [path.resolve(db)]: new Date().toISOString(), [path.resolve(tw)]: new Date().toISOString() }) + '\n');
    if (!profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok) throw new Error('station.remote not written');
    const handoff = require('../../lib/handoff.js');
    const until = Date.now() + 24 * 3600e3;
    // `project` is what the PM 任務 table's 專案 column and filter read (lib/station-v3-tasks.js taskRow), one per root here.
    const projectAt = { [root]: 'fixture-app', [db]: 'fixture-schema', [tw]: 'fixture-thread' };
    const mk = (id, task, extra, at = root) => {
        const data = Object.assign({ active: true, task, project: projectAt[at], stage: 'survey', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], claims: ['docs/plans/x.md'],
            started: '2026-10-30T09:00:00.000Z', updated: new Date().toISOString(), moves: [['survey', 1]], configDir: cfg }, extra);
        registry.writeSession(at, id, data);
        return data;
    };
    const held = (id, data, stage = 'survey', report = REPORT, questions = QUESTIONS, next = 'Design', at = root) => {
        const dir = handoff.dirFor(at, data);
        fs.mkdirSync(dir, { recursive: true });
        // The gate page draws its pick buttons and its AI-decisions block from the report's own `json gate` fence (lib/handoff.js readGate).
        fs.writeFileSync(path.join(dir, stage + '.md'), report + '\n```json gate\n' + JSON.stringify({ questions, next, plain: PLAIN }) + '\n```\n');
        const gateAt = Date.now() - 60e3;
        fs.writeFileSync(handoff.pendingPath(at, data, stage), JSON.stringify({ questions, until, at: gateAt }) + '\n');
        // hooks/gate.js stamps `gateAt` (registry.gateOpen) on every real held gate; /v2 counts a session as waiting only by it.
        registry.writeSession(at, id, Object.assign(data, { gateAt }));
    };
    held(IDS.gate, mk(IDS.gate, '畫面驗證用：沒有背景指令的關卡'));
    held(IDS.shell, mk(IDS.shell, '畫面驗證用：有背景指令的關卡'));
    // A session's boards are the .board files in handoff.dirFor, the directory held() writes survey.md in
    // (lib/station.js boardDir). That directory is named by `started`, so each board session starts at its
    // own minute: on GATE's, its board would show on the GATE and SHELL pages too.
    for (const [id, task, file, started, as = file] of [[IDS.board, '畫面驗證用：關卡帶白板（多層 view）', 'design-flow.board', '2026-10-30T09:01:00.000Z'],
        [IDS.lanes, '畫面驗證用：關卡帶白板（泳道）', 'lanes-fork.board', '2026-10-30T09:02:00.000Z'],
        [IDS.gateboard, '畫面驗證用：關卡帶 gate 白板（plan 11 組總覽）', 'plan-11-groups.board', '2026-10-30T09:09:00.000Z', 'gate.board']]) {
        const data = mk(id, task, { started });
        held(id, data);
        fs.copyFileSync(path.join(__dirname, file), path.join(handoff.dirFor(root, data), as));
    }
    // PLAN, VERIFY, AUDIT: each starts at its own minute (its own handoff directory), a gate held at its own stage.
    [[IDS.plan, 'plan', '2026-10-30T09:03:00.000Z'], [IDS.verify, 'verify', '2026-10-30T09:04:00.000Z'], [IDS.audit, 'audit', '2026-10-30T09:05:00.000Z']].forEach(([id, stage, started]) => {
        const st = STAGES[stage];
        const data = mk(id, '畫面驗證用：' + stage + ' 關卡', { stage, started, route: st.route, moves: [[stage, 1]] });
        held(id, data, stage, st.report, stageQuestions(stage, st.next), st.next);
    });
    // SCHEMA*: the second project, a git repo whose two commits carry the snapshot before and after.
    registry.ensureLayout(db);
    const gitEnv = (at) => Object.assign({}, process.env, { GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
        GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid', GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at });
    const git = (at, ...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], { cwd: db, env: gitEnv(at), windowsHide: true, stdio: 'ignore' });
    const snap = path.join(db, 'db', 'schema.jsonl');
    fs.mkdirSync(path.dirname(snap), { recursive: true });
    git('2026-10-30T08:00:00Z', 'init', '-q');
    for (const [at, file] of [['2026-10-30T08:00:00Z', 'gate-before.jsonl'], ['2026-10-30T09:30:00Z', 'gate-after.jsonl']]) {
        fs.copyFileSync(path.join(__dirname, 'schema', file), snap);
        git(at, 'add', 'db/schema.jsonl');
        git(at, 'commit', '-q', '-m', file);
    }
    fs.mkdirSync(path.dirname(profile.projectFile(db)), { recursive: true });
    fs.writeFileSync(profile.projectFile(db), JSON.stringify({ 'schema.snapshot': 'db/schema.jsonl' }) + '\n');
    const schema = {};
    for (const [key, task, started] of [['schema', '紅線與結構圖', '2026-10-30T09:06:00.000Z'], ['schemaPending', '結構圖排版中', '2026-10-30T09:07:00.000Z'],
        ['schemaError', '結構圖畫不出', '2026-10-30T09:08:00.000Z'], ['schemaEmpty', '沒動 schema', '2026-10-30T10:00:00.000Z']]) {
        const data = mk(IDS[key], '畫面驗證用：verify 關卡，' + task, { stage: 'verify', started, route: STAGES.verify.route, moves: [['verify', 1]], claims: ['db/schema.jsonl'] }, db);
        held(IDS[key], data, 'verify', STAGES.verify.report, stageQuestions('verify', STAGES.verify.next), STAGES.verify.next, db);
        schema[key] = data;
    }
    // lib/gatereport.js reads schema-erd.json and writes it by a rename; a directory in its place
    // fails both, so every read lays the ERD out again and answers pending.
    fs.mkdirSync(path.join(handoff.dirFor(db, schema.schemaPending), 'schema-erd.json'));
    // SURVEY: the real TODO-patrol survey report, so the gate page's TODO list (gate-todos) has its full 56 rows.
    // MULTI: four questions at once, so the phone sheet draws its pager, the numbered chips and 已選 n / 4 題 (render.json m-ask-multi).
    held(IDS.multi, mk(IDS.multi, '畫面驗證用：一次問四題的關卡', { started: '2026-10-30T10:02:00.000Z' }), 'survey', REPORT, MULTI);
    held(IDS.survey, mk(IDS.survey, '畫面驗證用：survey 關卡帶完整 TODO 清單', { started: '2026-10-30T10:01:00.000Z' }), 'survey',
        fs.readFileSync(path.join(__dirname, '..', '..', 'docs', '90-agent', 'records', 'task-20261124T130719', 'survey.md'), 'utf8'));
    // The survey gate's TODO rows open a TodoPanel from the project's todos (lib/station.js todoOf, a folder
    // bucket with role todo): one entry file per do-now id of that survey, so prev/next/detail have entries to show.
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ preset: 'audience', index: 'docs/README.md', buckets: [{ path: 'docs/90-agent/todo', role: 'todo', audience: 'agent' }] }) + '\n');
    fs.mkdirSync(path.join(root, 'docs', '90-agent', 'todo'), { recursive: true });
    for (const [id, title] of SURVEY_TODOS) {
        const label = id.replace(/-\d+$/, '');
        fs.writeFileSync(path.join(root, 'docs', '90-agent', 'todo', id + '.md'), '---\nlabel: ' + label + '\ntitle: ' + title + '\ndescription: 現在：' + title + '。 缺什麼：照 survey 的 do now 補上。 不補會怎樣：這條一直留在清單裡。\nstate: ready\n---\n\n' + title + ' 的內文：畫面驗證用的假資料，給關卡頁的 TODO 面板有東西可翻。\n- 第一步：讀現況\n- 第二步：照 survey 結論修\n');
    }
    mk(IDS.photo, '畫面驗證用：手機傳來的照片', { stage: 'build', moves: [['build', 1]], route: ['survey', 'build', 'verify'] });
    threadSeed(tw, mk, gitEnv);

    // SHELL: a transcript that launched `node scripts/suite.js` in the background; its output file has no exit line, so it is running.
    const tdir = path.join(cfg, 'projects', SLUG);
    fs.mkdirSync(tdir, { recursive: true });
    const ts = new Date(Date.now() - 4 * 60e3).toISOString();
    const lines = [
        { type: 'assistant', timestamp: ts, message: { content: [{ type: 'tool_use', id: 'tu1', name: 'Bash', input: { command: 'node scripts/suite.js', run_in_background: true } }] } },
        { type: 'user', timestamp: ts, toolUseResult: { backgroundTaskId: 'bsh1' }, message: { content: [{ type: 'tool_result', tool_use_id: 'tu1', content: 'started' }] } },
    ];
    fs.writeFileSync(path.join(tdir, IDS.shell + '.jsonl'), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    const tasks = path.join(os.tmpdir(), 'claude', SLUG, IDS.shell, 'tasks');
    fs.mkdirSync(tasks, { recursive: true });
    fs.writeFileSync(path.join(tasks, 'bsh1.output'), 'running 120 tests\n');

    // PHOTO: attached, a phone message carrying two real photos.
    const up = path.join(phone.dirOf(root, IDS.photo), 'uploads');
    fs.mkdirSync(up, { recursive: true });
    const a = path.join(up, Date.now() + '-a1b2c3.png');
    const b = path.join(up, (Date.now() + 1) + '-d4e5f6.png');
    fs.writeFileSync(a, png(240, 160, [60, 150, 230]));
    fs.writeFileSync(b, png(120, 200, [230, 120, 60]));
    phone.attach(root, IDS.photo, 'fixture phone', Date.now());
    phone.append(root, IDS.photo, { role: 'desktop', text: '這輪先把登入頁修好', at: Date.now() - 5 * 60e3 });
    phone.append(root, IDS.photo, { role: 'assistant', text: '好，改好了，你看一下現在的樣子。', at: Date.now() - 4 * 60e3 });
    phone.append(root, IDS.photo, { role: 'phone', text: '按鈕還是歪的，看這兩張\n[圖片] ' + a + '\n[圖片] ' + b, at: Date.now() - 2 * 60e3 });
    // lib/live.js keeps a sessions/<pid>.json whose pid runs: this process.
    [IDS.gate, IDS.shell, IDS.photo, IDS.board, IDS.lanes, IDS.plan, IDS.verify, IDS.audit, IDS.schema, IDS.schemaPending, IDS.schemaError, IDS.schemaEmpty, IDS.survey, IDS.multi, IDS.gateboard, IDS.thread].forEach((id, i) => {
        fs.writeFileSync(path.join(cfg, 'sessions', (process.pid + i) + '.json'), JSON.stringify({ pid: process.pid, sessionId: id, cwd: i > 7 && i < 12 ? db : i === 15 ? tw : root, entrypoint: 'cli', status: 'busy', startedAt: Date.now() - 10 * 60e3 }));
    });
    if (RICH) richSeed(cfg);
    return { cfg, db, tw, schema, tasksRoot: path.join(os.tmpdir(), 'claude', SLUG) };
}

// THREAD: its own project, so its commits touch neither ws (not a repo) nor db (the schema snapshot's history).
function threadSeed(tw, mk, gitEnv) {
    const handoff = require('../../lib/handoff.js');
    const fix = (name) => fs.readFileSync(path.join(__dirname, 'thread', name), 'utf8');
    const put = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(tw, rel)), { recursive: true });
        fs.writeFileSync(path.join(tw, rel), text);
    };
    registry.ensureLayout(tw);
    const data = mk(IDS.thread, '畫面驗證用：需求線對得上的任務', { stage: 'build', started: '2026-10-30T11:00:00.000Z', moves: [['build', 1]], claims: ['lib/push.js', 'lib/mail.js'] }, tw);
    const dir = path.relative(tw, handoff.dirFor(tw, data));
    put('docs/plans/demo-design.md', fix('spec.md'));
    put('docs/plans/demo.md', fix('plan.md'));
    put(path.join(dir, 'design.md'), fix('design-handoff.md'));
    put(path.join(dir, 'plan.md'), fix('plan-handoff.md'));
    const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args],
        { cwd: tw, env: gitEnv('2026-10-30T11:00:00Z'), windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    git('init', '-q');
    put('.gitignore', '.fankeel/\n');
    git('add', '.gitignore', 'docs');
    git('commit', '-q', '-m', 'docs: the demo spec and plan');
    const c0 = git('rev-parse', 'HEAD');
    const commit = (file, text, subject, req) => {
        put(file, text);
        git('add', file);
        git('commit', '-q', '-m', subject, '-m', 'Fankeel-Task: ' + path.basename(dir) + '\nFankeel-Req: ' + req);
        return git('rev-parse', 'HEAD');
    };
    commit('lib/push.js', "'use strict';\n// retry a failed push three times, a second apart\nmodule.exports = { tries: 3, waitMs: 1000 };\n", 'push: retry a failed push three times', 'R1');
    const c2 = commit('tests/push.test.js', "'use strict';\n// waits a second between tries\n", 'push: test the wait between tries', 'R2');
    const c3 = commit('lib/mail.js', "'use strict';\n// one summary mail a day\nmodule.exports = { daily: true };\n", 'mail: send the daily summary', 'R4');
    put('.fankeel/build/demo/progress.md', ['# fankeel build ledger — plan: docs/plans/demo.md', 'Task 1: complete [' + c0 + '..' + c2 + '] — retry', 'Task 2: complete [' + c2 + '..' + c3 + '] — mail', ''].join('\n'));
    put('.fankeel/build/demo/evidence-task-1.md', fix('evidence.md'));
}

// --rich: a transcript for four sessions (usage on every request, a stage move, edits, tests, a commit, a
// dispatch and its return, 12 turns in all), so cost, the compare tray and the timeline table have rows; and
// two archived weekly reports, the newer one asking two questions, so the report view and its reply editor draw.
function richSeed(cfg) {
    const tdir = path.join(cfg, 'projects', SLUG);
    fs.mkdirSync(tdir, { recursive: true });
    const stamp = (turn, s) => new Date(Date.parse('2026-10-30T09:10:00.000Z') + (turn * 60 + s) * 1000).toISOString();
    for (const [n, id] of [IDS.gate, IDS.plan, IDS.verify, IDS.board].entries()) {
        const out = [];
        const asst = (turn, rid, content, mult) => out.push({ type: 'assistant', requestId: id.slice(-4) + rid, timestamp: stamp(turn, 1),
            message: { model: 'claude-opus-5-5', content, usage: { input_tokens: 800 * mult, output_tokens: 300 * mult, cache_read_input_tokens: 24000 * mult,
                cache_creation_input_tokens: 2500 * mult, cache_creation: { ephemeral_5m_input_tokens: 2500 * mult, ephemeral_1h_input_tokens: 0 } } } });
        const res = (turn, tid, text) => out.push({ type: 'user', timestamp: stamp(turn, 3), message: { content: [{ type: 'tool_result', tool_use_id: tid, content: text }] } });
        const use = (tid, name, input) => ({ type: 'tool_use', id: tid, name, input });
        const m = n + 1;
        out.push({ type: 'user', timestamp: stamp(0, 0), message: { role: 'user', content: '照圖走，先查現成的，再決定要不要改。' } });
        asst(0, 'a', [use('t1', 'Bash', { command: 'node scripts/task.js start --task "fixture task"' })], m);
        res(0, 't1', 'fankeel — started, at survey');
        asst(1, 'b', [use('t2', 'Read', { file_path: 'lib/a.js' })], m);
        res(1, 't2', 'file text');
        asst(2, 'c', [use('t3', 'Bash', { command: 'node scripts/task.js stage design' })], m);
        res(2, 't3', 'fankeel — survey to design');
        asst(3, 'd', [use('t4', 'Edit', { file_path: 'lib/a.js', old_string: 'a', new_string: 'b' }), use('t5', 'Edit', { file_path: 'tests/a.test.js', old_string: 'a', new_string: 'b' })], m);
        res(3, 't4', 'edited');
        res(3, 't5', 'edited');
        asst(4, 'e', [use('t6', 'Agent', { description: '讀 lib/a.js', prompt: 'read lib/a.js and say what it exports', subagent_type: 'fankeel:fankeel-reader' })], m);
        res(5, 't6', 'lib/a.js exports one function');
        asst(6, 'f', [use('t7', 'Bash', { command: 'node --test tests/a.test.js' })], m);
        res(6, 't7', 'ℹ tests 12\nℹ pass 12\nℹ fail 0');
        asst(7, 'g', [use('t8', 'Bash', { command: 'git commit -m "feat: fixture change"' })], m);
        res(7, 't8', '[main a1b2c3' + n + '] feat: fixture change');
        for (let k = 8; k < 12; k++) {
            asst(k, 'h' + k, [use('t' + (10 + k), 'Edit', { file_path: 'docs/page-' + k + '.md', old_string: 'x', new_string: 'y' })], m);
            res(k, 't' + (10 + k), 'edited');
        }
        fs.writeFileSync(path.join(tdir, id + '.jsonl'), out.map((l) => JSON.stringify(l)).join('\n') + '\n');
    }
    const wr = require('../../lib/weekly-render.js');
    const ws = require('../../lib/weekly-store.js');
    const QS = [{ id: 'q1', repo: 'fixture-app', text: 'Gitea 帳號開好了嗎？' }, { id: 'q2', repo: 'fixture-bench', text: '可以先試跑嗎？', reply: '可以。', repliedAt: '2026-01-10T06:05:00.000Z' }];
    const page = (title, qs) => '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>' + title + '</title><style>body{background:#fff;color:#1a1a1a;font:15px/1.6 system-ui,sans-serif;margin:0}.page{max-width:720px;margin:0 auto;padding:16px}</style></head><body><main class="page">\n<h1>' + title + '</h1>\n'
        + '<p>這週完成 3 件、進行中 2 件。</p>\n' + (qs ? wr.questionsSection(qs, 6) + '\n' : '') + '<footer class="report-foot" data-block="footer">fixture</footer>\n</main>\n'
        + '<script>\ndocument.documentElement.classList.add(\'js\');\n</script>\n</body></html>';
    const archive = (since, until, counts, qs) => Object.assign({ since, until, generated: until, projects: ['fixture-app', 'fixture-bench'], counts, events: [], carry: [], next: [] }, qs ? { questions: qs } : {});
    ws.save(cfg, '2026-01-09', { json: archive('2026-01-03', '2026-01-09', { done: 3, ongoing: 2 }, QS), html: page('工作週報 2026-01-09', QS) });
    ws.save(cfg, '2026-01-02', { json: archive('2025-12-27', '2026-01-02', { done: 5, ongoing: 1 }), html: page('工作週報 2026-01-02') });
}

// SCHEMA and SCHEMA-ERROR: the ERD laid out through lib/gatereport.js itself, so the first shot is not
// the pending state; SCHEMA-ERROR's saved layout then becomes an error under the same key.
async function layOut(db, schema) {
    const gatereport = require('../../lib/gatereport.js');
    const handoff = require('../../lib/handoff.js');
    gatereport.read(db, schema.schema);
    gatereport.read(db, schema.schemaError);
    await gatereport.erdSettled();
    const file = path.join(handoff.dirFor(db, schema.schemaError), 'schema-erd.json');
    const { key } = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, JSON.stringify({ key, error: 'fixture: the layout threw' }));
}

// tailscale CLI faked as in tests/fixtures/mobile-station.js: this machine alone, nothing leaves it.
function tailscaleRun() {
    const status = { BackendState: 'Running', Self: { DNSName: 'office.fake.ts.net.' }, Peer: {} };
    return (args) => (args.join(' ') === 'status --json' ? { status: 0, stdout: JSON.stringify(status), stderr: '' } : { status: 0, stdout: '{}', stderr: '' });
}

async function main() {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-focus-fixture-'));
    const { cfg, db, tw, schema, tasksRoot } = seed(base);
    await layOut(db, schema);
    process.chdir(base);
    if (FLIP) {
        // scripts/station.js keeps its server to itself; its handler is wrapped where it is made.
        let n = 0;
        const create = http.createServer;
        http.createServer = (h) => create((req, res) => {
            if (!req.url.startsWith('/station/phone.json?id=' + IDS.gate)) return h(req, res);
            const phase = n++ % 4;
            if (phase === 3) { res.writeHead(500, { 'content-type': 'text/plain' }); return res.end('fixture: --gate-flip\n'); }
            if (phase) {
                const end = res.end;
                res.end = (body) => {
                    if (res.statusCode !== 200) return end.call(res, body);
                    const v = JSON.parse(body);
                    v.gate = phase === 1 ? null : Object.assign({}, v.gate, { questions: [] });
                    return end.call(res, JSON.stringify(v));
                };
            }
            return h(req, res);
        });
    }
    const s = await serve({ configDir: cfg, roots: [path.join(base, 'ws'), db, tw], port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }) });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { for (const d of [base, tasksRoot]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* tmp-clean gets it */ } } });
    const stop = () => { s.close(); process.exit(0); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    const port = Number(new URL(s.url).port);
    process.stdout.write(JSON.stringify(IDS) + '\nhttp://127.0.0.1:' + port + '/m\n');
}

main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
