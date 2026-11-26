#!/usr/bin/env node
'use strict';

// Files what a `fankeel-judge` subagent answered. The judge is read-only by
// construction, so the parent session is the one that writes — and what it
// writes is what it received, verbatim: the brief it sent and the answer that
// came back. A record is never overwritten; a second on the same slug gets -2.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');
const registry = require('../lib/registry.js');
const docs = require('../lib/docs.js');
const { posix } = require('../lib/tracked.js');
const page = require('../lib/judgepage.js');
const askhuman = require('../lib/askhuman.js');
const serve = require('../lib/serve.js');
const profile = require('../lib/profile.js');
const gatepage = require('../lib/gatepage.js');
const { parseModel } = require('../lib/title.js');
const seen = require('../lib/seen.js');
const live = require('../lib/live.js');
const { ASK } = require('../lib/stages.js');
const askimages = require('../lib/askimages.js');

const STATION_CSS = path.join(__dirname, '..', 'assets', 'station', 'station.css');

// A literal options table, the same shape `scripts/docs-check.js` already
// writes its own in. `lib/skills.js`'s `acceptedFlags()` reads this shape (and
// two others) straight off the source text, so a flag table built from a name
// array at runtime — the previous shape here — reads as no table at all, and
// every flag on a line naming this script then fails the unknown-flag gate.
const OPTIONS = {
    session: { type: 'string' },
    brief: { type: 'string' },
    answer: { type: 'string' },
    transcript: { type: 'string' },
    slug: { type: 'string' },
    model: { type: 'string' },
    root: { type: 'string' },
    project: { type: 'string' },
    record: { type: 'string' },
    answers: { type: 'string' },
    supersedes: { type: 'string' },
    out: { type: 'string' },
    git: { type: 'string' },
    'git-images': { type: 'string' },
};

function fail(msg) {
    process.stdout.write(msg + '\n');
    process.exit(1);
}

function parse(argv) {
    const { values, positionals } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: OPTIONS });
    for (const f of Object.keys(OPTIONS)) if (values[f] !== undefined && typeof values[f] !== 'string') fail('--' + f + ' needs a value.');
    return { verb: positionals[0], file: positionals[1], opts: values };
}

function readAnswer(spec) {
    if (spec === '-') return fs.readFileSync(0, 'utf8');
    return fs.readFileSync(spec, 'utf8');
}

// A judge hands back through a SubagentHandback call when it has one: the call's
// message is the judgement, and the text after it is only "handing back now".
// Without one, the answer is the last assistant text. Filed on 2026-10-19 as
// that one trailing line, because the skill said "the last assistant message".
function answerFromTranscript(file) {
    let handback = null;
    let text = '';
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        let entry;
        try { entry = JSON.parse(line); } catch { continue; }
        const content = entry && entry.type === 'assistant' && entry.message && entry.message.content;
        if (!Array.isArray(content)) continue;
        for (const c of content) {
            if (c.type === 'tool_use' && c.name === 'SubagentHandback' && c.input && typeof c.input.message === 'string') handback = c.input.message;
        }
        const said = content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
        if (said.trim()) text = said;
    }
    return handback !== null ? handback : text;
}

// The judge's own model, read off its transcript as `fable 5.1`: the alias
// the dispatch named can move between builds, the id it ran under cannot.
function modelFromTranscript(file) {
    let found = null;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        let entry;
        try { entry = JSON.parse(line); } catch { continue; }
        const parsed = entry && entry.type === 'assistant' && entry.message ? parseModel(entry.message.model) : null;
        if (parsed) found = parsed.alias + ' ' + parsed.version;
    }
    return found;
}

function freePath(dir, base) {
    let file = path.join(dir, base + '.md');
    for (let n = 2; fs.existsSync(file); n++) file = path.join(dir, base + '-' + n + '.md');
    return file;
}

// judge-12: `html: yes` opened briefs while it decided the page; it names nothing.
// survey-7: `record:` (judgement 92's judged column) and `sources:` head a
// brief the same way and name nothing either; judge-10 adds `related:`.
const HEADER = /^(?:html:\s*yes|record:.*|sources:.*|related:.*)$/i;

function firstLine(text) {
    const line = text.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find((l) => l && !HEADER.test(l)) || '';
    return line.length > 120 ? line.slice(0, 117) + '…' : line;
}

// survey-7: the brief's own `sources:` line, read among the header lines
// above its first other line, each source written as lib/seen.js displays it.
function sourcesOf(brief) {
    for (const raw of brief.split('\n')) {
        const l = raw.replace(/^#+\s*/, '').trim();
        if (!l) continue;
        const m = /^sources:\s*(.*)$/i.exec(l);
        if (m) return seen.parseSources(m[1]).map((s) => s.display);
        if (!HEADER.test(l)) return [];
    }
    return [];
}

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): the brief's own
// `related:` line — the older judgements it argues from, or `none (<terms
// tried>)` — read among the header lines as sourcesOf reads `sources:`, and
// copied as written, so why.js reads the same names off the frontmatter.
function relatedOf(brief) {
    for (const raw of brief.split('\n')) {
        const l = raw.replace(/^#+\s*/, '').trim();
        if (!l) continue;
        const m = /^related:\s*(.*)$/i.exec(l);
        if (m) return m[1].trim() || null;
        if (!HEADER.test(l)) return null;
    }
    return null;
}

// judge-8: overlap.md:76 corrected the collide judgement, and collide still
// read as its old conclusion. The older file says so in its own frontmatter,
// so why.js can print it beside the row.
const FRONTMATTER_CLOSE = /^(---\r?\n[\s\S]*?)(\r?\n---\r?(?:\n|$))/;

function supersedeProblem(oldFile) {
    if (!fs.existsSync(oldFile)) return '--supersedes: no judgement at ' + oldFile;
    const text = fs.readFileSync(oldFile, 'utf8');
    if (!FRONTMATTER_CLOSE.test(text)) return '--supersedes: ' + oldFile + ' has no frontmatter to stamp.';
    const by = (docs.frontmatter(text) || {}).superseded_by;
    if (by) return '--supersedes: ' + oldFile + ' is already superseded_by ' + by + '; it is stamped once.';
    return null;
}

function supersede(oldFile, newFile) {
    const text = fs.readFileSync(oldFile, 'utf8');
    const head = FRONTMATTER_CLOSE.exec(text)[1];
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const rel = posix(path.relative(path.dirname(oldFile), newFile));
    fs.writeFileSync(oldFile, head + eol + 'superseded_by: ' + rel + text.slice(head.length));
    return rel;
}

// The index is hand-maintained, so the row is appended under the heading
// Task 3 of the plan created. No heading means no index to keep, and the
// record is still written — the audit's "documents the index never learned
// about" is the safety net there.
function indexRow(indexFile, question, rel, judged, model) {
    if (!fs.existsSync(indexFile)) return false;
    const text = fs.readFileSync(indexFile, 'utf8');
    const at = text.indexOf('## Judgements');
    if (at < 0) return false;
    const tableEnd = (() => {
        const after = text.slice(at);
        const lines = after.split('\n');
        let i = 0;
        while (i < lines.length && !lines[i].startsWith('|')) i++;
        while (i < lines.length && lines[i].startsWith('|')) i++;
        return at + lines.slice(0, i).join('\n').length;
    })();
    const row = '\n| ' + question.replace(/\|/g, '\\|') + ' | [' + rel + '](' + rel + ') — *judged ' + judged.slice(0, 10) + ', ' + model + '* |';
    fs.writeFileSync(indexFile, text.slice(0, tableEnd) + row + text.slice(tableEnd));
    return true;
}

// judge-5: the page beside a record, `<record>.html`, in the station's look.
function writePage(file) {
    return page.pageOf(fs.readFileSync(file, 'utf8'), { stationCss: fs.readFileSync(STATION_CSS, 'utf8') }).then((html) => {
        const out = file.replace(/\.md$/, '') + '.html';
        fs.writeFileSync(out, html);
        return out;
    });
}

// ask-6 (judgement 2026-11-25-orca-parallel-agents.md:210): a batch is every
// judgement in this bucket that one session filed for one task, read off each
// file's frontmatter — ask-5's batch is one session, one open, one record per
// brief. From the second on, record redraws one page listing them all, so it
// is whole once the batch's last judgement is recorded. It sits in batches/
// under the bucket, named after the batch's first judgement, so the bucket
// itself still holds one .md and one .html per judgement.
function batchOf(dir, session, task) {
    return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
        const file = path.join(dir, f);
        return { file, fm: docs.frontmatter(fs.readFileSync(file, 'utf8')) || {} };
    }).filter((j) => j.fm.agent === 'fankeel-judge' && j.fm.session === session && (j.fm.task || '') === task)
        .sort((a, b) => String(a.fm.judged || '').localeCompare(String(b.fm.judged || '')) || a.file.localeCompare(b.file))
        .map((j) => j.file);
}

function writeBatch(dir, session, task) {
    const files = batchOf(dir, session, task);
    if (files.length < 2) return null;
    const out = path.join(dir, 'batches', path.basename(files[0], '.md') + '.html');
    const cards = files.map((f) => page.cardOf(fs.readFileSync(f, 'utf8'),
        posix(path.relative(path.dirname(out), f.replace(/\.md$/, '.html')))));
    const title = '這批判決：' + cards.length + ' 題（' + path.basename(files[0]).slice(0, 10) + '）';
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, page.batchPageOf(cards, { title, stationCss: fs.readFileSync(STATION_CSS, 'utf8') }));
    return out;
}

// The page's fixed address on the station: its origin from serve.json when a
// station is recorded, else the route alone. The route is relative to the
// registry root, the base lib/gatepage.js serves from; a page outside that
// root has no address the station can serve, so the answer is ''.
function stationUrl(root, session, configDir, htmlFile) {
    const rel = gatepage.routeOf(root, htmlFile);
    if (rel === null) return '';
    const rec = serve.readServeRecord(configDir || profile.configDirOf());
    const origin = rec && typeof rec.url === 'string' ? rec.url.replace(/\/+$/, '') : '';
    return origin + gatepage.pagePath(session, rel);
}

// ask-4 A3：抽圖那一步印的 `images:` 值由 script 讀 profile 的 judge.images，主對話不自己判斷
// （108:119-123）。session 有 entry 時讀它的專案與機器層，沒有就讀 registry root 與這台機器。
function imagesMode(root, mine) {
    const got = mine ? profile.profileFor(root, mine) : profile.read(root, profile.configDirOf());
    return got.values['judge.images'] || 'ask';
}

// ask-4 A9、A10：brief 旁有 manifest 時，決定哪幾張進 git，並寫出 `## Images` 那一段。
// git 全部複製，local 一張都不複製，ask 只複製 --git-images 點名的（108:163）。
// 檢查都在寫判決之前，失敗時什麼都沒寫。
function imagePlan(root, mine, opts, file, brief) {
    const manifest = askimages.manifestFor(opts.brief);
    if (!manifest) {
        if (opts['git-images']) fail('--git-images: no images beside ' + opts.brief + ' (judge.js images writes <n>-<slug>-images.json there). Nothing was filed.');
        return { section: [], copies: [], notes: [] };
    }
    const mode = imagesMode(root, mine);
    const all = manifest.images.map((i) => i.k);
    const notes = [];
    let wanted = [];
    if (mode === 'git') wanted = all;
    else if (opts['git-images']) {
        const ks = askimages.parseList(opts['git-images']);
        if (!ks) fail('--git-images is a comma list of image numbers, such as 1,3. Nothing was filed.');
        const unknown = ks.filter((k) => !all.includes(k));
        if (unknown.length) fail('--git-images: no image ' + unknown.join(', ') + '; this brief has ' + all.join(', ') + '. Nothing was filed.');
        if (mode === 'local') notes.push('images: local — --git-images ignored; judge.js images --record <judgement.md> --git <k,...> adds them later');
        else wanted = ks;
    }
    const desc = askimages.descriptionsOf(brief);
    const lines = manifest.images.map((i) => askimages.imageLine({
        k: i.k, src: i.file, tracked: wanted.includes(i.k), recordFile: file,
        desc: desc.get(i.k) || askimages.NO_DESC, session: manifest.session || opts.session, line: i.line,
    }));
    return { section: askimages.section(lines), copies: manifest.images.filter((i) => wanted.includes(i.k)), notes };
}

// ask-4 A8：`images --record <判決.md> --git <k,...>`，離開時只存本機的圖事後補進 git。
// 主對話在受控階段自己 cp 會被 hooks/guard.js:265 擋，所以由這裡複製、補圖片行、重畫頁面。
function imagesBackfill(opts) {
    if (!opts.git) fail('judge.js images --record <judgement.md> --git <k,...>: name the images to add to git, such as --git 1,3.');
    const file = path.resolve(opts.record);
    if (!fs.existsSync(file)) fail('images: no record at ' + file);
    const ks = askimages.parseList(opts.git);
    if (!ks) fail('--git is a comma list of image numbers, such as 1,3.');
    const done = askimages.backfill(file, ks);
    if (done.error) fail('images: ' + done.error + ' Nothing was copied.');
    const base = opts.project ? path.resolve(opts.project) : (askimages.repoRootOf(file) || path.dirname(file));
    const lines = done.tracked.map((t) => 'tracked: ' + posix(path.relative(base, t)))
        .concat(done.already.map((k) => 'already: 圖 ' + k + ' is in git'));
    if (!done.tracked.length) return lines.join('\n');
    return writePage(file).then((out) => lines.concat('html: ' + out).join('\n'));
}

// ask-4 A1：`images --session <id> --out <dir>/<n>-<slug>`。從 transcript 抽出使用者貼的圖，
// 每張印兩行：絕對路徑，再 `url: <station 網址>`，讓 fankeel-ask 在每題上方印網址（108:134）；
// 組不出網址（圖在 registry root 外）時印 `url: none`。最後印 `images: <judge.images>`。沒有圖，或這個 session 沒有
// transcript（107:67），什麼都不印。不掛在 `open` 上：`open` 跑時還沒定 `<n>-<slug>`，
// 任務進行中它也會提早結束。
function images(opts) {
    if (opts.record) return imagesBackfill(opts);
    if (!opts.session || !opts.out) fail('judge.js images --session <id> --out .fankeel/build/ask/<n>-<slug> [--transcript <jsonl>] [--root <dir>]');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const mine = registry.readSession(root, opts.session);
    const configDir = (mine && mine.configDir) || live.liveConfigDir();
    const file = opts.transcript ? path.resolve(opts.transcript) : require('../lib/detail.js').transcriptOf(configDir, opts.session);
    if (!file || !fs.existsSync(file)) return '';
    const written = askimages.extract(file, opts.out, opts.session);
    if (!written.length) return '';
    const lines = [];
    for (const w of written) lines.push(w.file, 'url: ' + (stationUrl(root, opts.session, configDir, w.file) || 'none'));
    return lines.concat('images: ' + imagesMode(root, mine)).join('\n');
}

// (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): 8 of
// the 11 judgements filed after 2026-10-28 were reported without the block
// skills/fankeel-ask/SKILL.md ## Output asks for. Printed here, the
// controller copies it and adds only `accepted:`; hooks/stop.js checks it.
function replyBlock(r) {
    const rel = (p) => posix(path.relative(r.projectRoot, p));
    return ['reply:', 'judged: ' + r.question, 'model: ' + r.model, 'filed: ' + rel(r.file), 'html: ' + rel(r.out)]
        .concat(r.where ? ['station: ' + r.where] : [], r.plain ? ['', r.plain] : []);
}

function record(opts) {
    if (!opts.session) fail('--session <id> is required: the record names the session that asked.');
    if (!opts.brief || !opts.slug || !opts.answer === !opts.transcript) fail('record needs --brief <path>, --slug <a-z0-9-> and one of --answer <path|-> or --transcript <agent-<id>.jsonl>.');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(opts.slug)) fail('--slug is lowercase ascii, digits and dashes.');
    const oldFile = opts.supersedes ? path.resolve(opts.supersedes) : null;
    if (oldFile) {
        const problem = supersedeProblem(oldFile);
        if (problem) fail(problem + ' Nothing was filed.');
    }
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const mine = registry.readSession(root, opts.session);
    if (!mine || mine.active !== true) fail('No active entry for ' + opts.session + ' under ' + root);
    const warned = [];
    const projectRoot = docs.projectRootsFor(root, opts.project ? [opts.project] : (mine.project ? [mine.project] : []), (w) => warned.push(w))[0] || root;
    const brief = fs.readFileSync(opts.brief, 'utf8');
    const answer = opts.transcript ? answerFromTranscript(opts.transcript) : readAnswer(opts.answer);
    // Filed on 2026-09-11 with nothing under `## Answer`: the answer came from a
    // background agent's `tasks/<id>.output`, which is 0 bytes, and this exited 0.
    if (!answer.trim()) fail('The answer is empty, so there is nothing to record. A background judge\'s answer is the last assistant message in <session>/subagents/agent-<id>.jsonl; its tasks/<id>.output is 0 bytes.');
    // The judge's shape opens with `pick:` (agents/fankeel-judge.md); without it
    // what was piped is not the judgement, whatever else it says.
    if (!/^pick:/m.test(answer)) fail('The answer has no pick: line, so it is not what the judge answered. Pass --transcript <session>/subagents/agent-<id>.jsonl and record takes the SubagentHandback message, or the last assistant text where there is none.');
    const asks = askhuman.parse(answer);
    const askProblem = askhuman.problem(asks);
    if (askProblem) fail('The ask human: block is malformed, so nothing was filed. ' + askProblem);
    const human = asks.questions.length > 0;
    const judged = new Date().toISOString();
    const model = (opts.transcript && modelFromTranscript(opts.transcript)) || opts.model || 'fable';
    const bucket = docs.bucketFor(projectRoot, 'judgements');
    const dir = path.join(projectRoot, ...bucket.rel.split('/'));
    fs.mkdirSync(dir, { recursive: true });
    const file = freePath(dir, judged.slice(0, 10) + '-' + opts.slug);
    const pics = imagePlan(root, mine, opts, file, brief);
    const body = [
        '---',
        'judged: ' + judged,
        'model: ' + model,
        'agent: fankeel-judge',
        'task: ' + JSON.stringify(mine.task || ''),
        'session: ' + opts.session,
        'stage: ' + (mine.stage || ''),
        'human: ' + (human ? 'yes' : 'no'),
        ...(sourcesOf(brief).length ? ['sources: ' + sourcesOf(brief).join(', ')] : []),
        ...(relatedOf(brief) ? ['related: ' + relatedOf(brief)] : []),
        '---',
        '',
        '# ' + firstLine(brief),
        '',
        '## Question',
        '',
        brief.trimEnd(),
        '',
        ...pics.section,
        '## Answer',
        '',
        answer.trimEnd(),
        '',
    ].join('\n');
    fs.writeFileSync(file, body);
    const tracked = pics.copies.map((i) => askimages.copyImage(i.file, file, i.k));
    const stamped = oldFile ? supersede(oldFile, file) : null;
    const indexFile = path.join(projectRoot, 'docs', 'README.md');
    const rel = posix(path.relative(path.dirname(indexFile), file));
    const indexed = indexRow(indexFile, firstLine(brief), rel, judged, model);
    // judge-5: the judge's own plain words go back to the session, so the
    // user reads the pick and why without opening the file.
    const plain = page.plainOf(answer);
    const lines = warned.concat(
        'fankeel — judgement filed: ' + file,
        pics.notes,
        tracked.map((t) => 'tracked: ' + posix(path.relative(projectRoot, t))),
        stamped ? 'superseded: ' + oldFile + ' — superseded_by: ' + stamped : [],
        indexed ? 'index row: ' + indexFile : 'no ## Judgements table in ' + indexFile + '; add the row by hand',
        plain ? 'plain:\n' + plain : 'plain: none — the answer has no ## 白話 section; the judgement is in the file',
        bucket.declared ? [] : 'judgements: wrote ' + bucket.rel + ' — not declared; add ' + JSON.stringify(bucket.row) + ' to .fankeel/docs.json',
    );
    // A judgement that asks a person is read on the page, so it is always paged.
    if (human) lines.push('questions: ' + JSON.stringify(askhuman.questionsOf(asks)));
    return writePage(file).then((out) => {
        // judge-12: the page is written for every record, so it is named for every record.
        if (human) lines.push('page: ' + out);
        lines.push('html: ' + out);
        const where = stationUrl(root, opts.session, mine.configDir, out);
        if (where) lines.push('station: ' + where);
        // ask-6: the frontmatter wrote task as JSON.stringify; docs.frontmatter strips its quotes.
        const batch = writeBatch(dir, opts.session, JSON.stringify(mine.task || '').slice(1, -1));
        if (batch) lines.push('batch: ' + batch);
        lines.push('');
        lines.push(...replyBlock({ question: firstLine(brief), model, file, projectRoot, out, where, plain }));
        return lines.join('\n');
    });
}

// entry-9: /fankeel-ask opens this before its brief. With no active entry the
// session gets one of a single stage, `ask`, shaped like hooks/inject.js's init
// entry: the Pane opens on it and record files against it. An init entry with
// no task is replaced, as task.js start replaces it; any other active entry is
// a task already running, and is left exactly as it is.
function open(opts) {
    if (!opts.session) fail('--session <id> is required: the entry is this session\'s.');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const mine = registry.readSession(root, opts.session);
    const initOnly = Boolean(mine) && mine.stage === 'init' && !mine.task;
    if (mine && mine.active === true && !initOnly) return 'judge.js: ' + (mine.task || mine.stage) + ' is active — nothing opened';
    const stamp = new Date().toISOString();
    const data = {
        active: true, stage: ASK.stage, class: ASK.class, task: '',
        configDir: live.liveConfigDir() || undefined, host: live.liveHostId() || undefined,
        started: stamp, updated: stamp,
    };
    if (!registry.replace(root, opts.session, data)) fail('judge.js: could not write the ask entry for ' + opts.session + ' under ' + root);
    return 'judge.js: opened ask entry for ' + opts.session.slice(0, 8);
}

// The answers the person gave AskUserQuestion, appended under `## 人類的回答`
// once. A record that is already answered is never answered again: a second
// question out of the same judgement is a second judgement (--record on a new one).
function answered(opts) {
    if (!opts.session) fail('--session <id> is required: the record names the session that asked.');
    if (!opts.record || !opts.answers) fail('answered needs --record <judgement.md> and --answers <path|->.');
    const file = path.resolve(opts.record);
    if (!fs.existsSync(file)) fail('answered: no record at ' + file);
    const text = fs.readFileSync(file, 'utf8');
    const asks = askhuman.parse(text);
    if (!asks.questions.length) fail('This record has no ask human: questions, so there is nothing to answer.');
    if (askhuman.parseAnswered(text)) fail('This record already has ## 人類的回答; it is answered once.');
    const fm = docs.frontmatter(text) || {};
    if (fm.session !== opts.session) fail('This record belongs to session ' + (fm.session || 'unknown') + ', not ' + opts.session + '.');
    let answers;
    try {
        answers = JSON.parse(readAnswer(opts.answers));
    } catch (e) {
        fail('--answers is not JSON: ' + e.message);
    }
    const { rows, decision, missing } = askhuman.answersOf(asks, answers);
    if (missing.length) fail('No answer for: ' + missing.map((q) => '「' + q + '」').join('；') + '. Nothing was filed.');
    const section = askhuman.sectionOf(rows, decision, new Date().toISOString());
    fs.writeFileSync(file, text.trimEnd() + '\n\n' + section + '\n');
    const lines = ['decision: ' + decision];
    if (decision === askhuman.OUTSIDE_DECISION) lines.push('questions: ' + JSON.stringify(askhuman.followupOf(rows, path.basename(file))));
    const sidecar = file.replace(/\.md$/, '') + '.html';
    if (!fs.existsSync(sidecar)) return lines.join('\n');
    return writePage(file).then((out) => lines.concat('page: ' + out).join('\n'));
}

// The person's answer to the follow-up `answered` printed for an answer outside
// every option, appended once under `## 追問`. `decision:` tells the controller
// whether to write a second brief; `supplement:` is what goes into it.
function followup(opts) {
    if (!opts.session) fail('--session <id> is required: the record names the session that asked.');
    if (!opts.record || !opts.answers) fail('followup needs --record <judgement.md> and --answers <path|->.');
    const file = path.resolve(opts.record);
    if (!fs.existsSync(file)) fail('followup: no record at ' + file);
    const text = fs.readFileSync(file, 'utf8');
    const fm = docs.frontmatter(text) || {};
    if (fm.session !== opts.session) fail('This record belongs to session ' + (fm.session || 'unknown') + ', not ' + opts.session + '.');
    const done = askhuman.parseAnswered(text);
    if (!done || done.decision !== askhuman.OUTSIDE_DECISION) fail('This record has no 分支外 answer, so there is nothing to follow up.');
    if (askhuman.hasFollowup(text)) fail('This record already has ## 追問; it is followed up once.');
    let answers;
    try {
        answers = JSON.parse(readAnswer(opts.answers));
    } catch (e) {
        fail('--answers is not JSON: ' + e.message);
    }
    const out = askhuman.followupSectionOf(askhuman.followupOf(done.rows, path.basename(file)), answers, new Date().toISOString());
    if (out.missing) fail('No answer for: 「' + out.missing + '」. Nothing was filed.');
    fs.writeFileSync(file, text.trimEnd() + '\n\n' + out.section + '\n');
    const lines = ['decision: ' + out.decision];
    if (out.supplement) lines.push('supplement: ' + out.supplement);
    const sidecar = file.replace(/\.md$/, '') + '.html';
    if (!fs.existsSync(sidecar)) return lines.join('\n');
    return writePage(file).then((page) => lines.concat('page: ' + page).join('\n'));
}

function main(argv) {
    const { verb, file, opts } = parse(argv);
    if (verb === 'html') {
        if (!file || !fs.existsSync(file)) fail('judge.js html <judgement.md>: name a record that exists.');
        return writePage(path.resolve(file)).then((out) => 'fankeel — judgement page: ' + out);
    }
    if (verb === 'answered') return answered(opts);
    if (verb === 'followup') return followup(opts);
    if (verb === 'open') return open(opts);
    if (verb === 'images') return images(opts);
    if (verb !== 'record') fail('judge.js record --session <id> --brief <path> (--answer <path|-> | --transcript <jsonl>) --slug <slug> [--model <m>] [--root <dir>] [--project <dir>] [--supersedes <old judgement.md>] [--git-images <k,...>]\njudge.js answered --session <id> --record <judgement.md> --answers <path|->\njudge.js followup --session <id> --record <judgement.md> --answers <path|->\njudge.js html <judgement.md>\njudge.js open --session <id> [--root <dir>]\njudge.js images --session <id> --out .fankeel/build/ask/<n>-<slug> [--transcript <jsonl>] [--root <dir>]\njudge.js images --record <judgement.md> --git <k,...> [--project <dir>]');
    return record(opts);
}

// `images` 沒有圖時回 ''，而共用介面說那時什麼都不印，連空行也不印。
if (require.main === module) Promise.resolve(main(process.argv.slice(2))).then((out) => { if (out) process.stdout.write(out + '\n'); });

module.exports = { firstLine, freePath, indexRow, answerFromTranscript, sourcesOf, relatedOf, supersede, supersedeProblem };
