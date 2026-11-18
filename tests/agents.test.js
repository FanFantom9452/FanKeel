'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---/;
const NAMES = ['fankeel-reader', 'fankeel-judge', 'fankeel-reviewer', 'fankeel-verifier', 'fankeel-fixer', 'fankeel-brain', 'fankeel-render-reviewer', 'fankeel-mockup', 'fankeel-slimmer', 'fankeel-init-scout', 'fankeel-writer', 'fankeel-implementer', 'fankeel-mutator', 'fankeel-mover', 'fankeel-retro', 'fankeel-researcher', 'fankeel-planner', 'fankeel-todo-writer'];

// `fankeel-verifier` is the one named exception: it writes evidence rows to a
// file for the Workflow join, and `Write` is what that takes. It is not less
// constrained than the other three for holding it — `guard.js`'s PreToolUse
// hook matches `Edit|Write|NotebookEdit` (`.claude-plugin/plugin.json`), so
// `Write` is guarded; `Bash`, which eight of the nine hold, is matched by a
// second `guard.js` entry (matcher `Bash|PowerShell`) for five of them —
// `fankeel-reader`, `fankeel-reviewer`, `fankeel-judge`,
// `fankeel-render-reviewer` and `fankeel-slimmer` — not `fankeel-verifier` or `fankeel-brain`, per
// `lib/guard.js`'s `readOnlyAgentType` list.
// `fankeel-fixer` is the second named exception: it makes the small edit
// itself rather than returning it for the parent to apply, so it needs both
// `Edit` and `Write` — never `Bash`, so it never runs the test the edit would
// need.
// `fankeel-brain` is the third: it writes its handoff — the report and gate
// block a controller hands on by path (`lib/handoff.js`) — and, on a build
// stage, the commit file its controller commits from, so it takes `Write` and
// nothing that edits in place.
// `fankeel-mockup` is the fourth: it draws the design stage's mockup page and,
// in a tuning loop, rewrites the one block it is sent — `Edit` and `Write` on
// that page, which is the whole of its job.
// `fankeel-researcher` is the fifth: it writes its long scoring table to one
// file and returns only the conclusion and that path — `Write`, never `Edit`,
// and no `Bash`, so the web is the only thing it reaches beyond that file.
// `fankeel-planner` is the sixth: it writes the one group plan it is sent to
// write — `Write`, never `Edit`.
const MAY_WRITE = { 'fankeel-verifier': ['Write'], 'fankeel-fixer': ['Edit', 'Write'], 'fankeel-brain': ['Write'], 'fankeel-mockup': ['Edit', 'Write'], 'fankeel-writer': ['Edit', 'Write'], 'fankeel-implementer': ['Edit', 'Write'], 'fankeel-mutator': ['Edit'], 'fankeel-researcher': ['Write'], 'fankeel-planner': ['Write'] };

function front(file) {
    const m = FRONT.exec(fs.readFileSync(file, 'utf8'));
    assert.ok(m, file + ' has frontmatter');
    const out = {};
    for (const line of m[1].split(/\r?\n/)) {
        const kv = /^([\w-]+):\s*(.*)$/.exec(line);
        if (kv) out[kv[1]] = kv[2];
    }
    return out;
}

test('every agent parses, names itself after its file, and cannot edit', () => {
    for (const name of NAMES) {
        const f = front(path.join(ROOT, 'agents', name + '.md'));
        assert.equal(f.name, name);
        assert.match(f.tools, /^\[.+\]$/, name + ' tools is a list');
        const tools = f.tools.slice(1, -1).split(',').map((s) => s.trim());
        assert.ok(tools.length > 0, name + ' tools is not empty — an empty list refuses to launch');
        const allowed = MAY_WRITE[name] || [];
        for (const banned of ['Edit', 'Write', 'NotebookEdit']) {
            if (allowed.includes(banned)) continue;
            assert.ok(!tools.includes(banned), name + ' lists ' + banned);
        }
        assert.ok(f.model, name + ' pins a model');
    }
});

test('the manifest ships them all, and no others', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
    assert.deepEqual(manifest.agents, NAMES.map((n) => './agents/' + n + '.md'));
    for (const rel of manifest.agents) assert.ok(fs.existsSync(path.join(ROOT, rel)), rel);
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'agents')).sort(), NAMES.map((n) => n + '.md').sort());
});

// The five cut tags are defined here once. Build's Part 4 and audit's code
// half both point at this section rather than restating it, so a tag that
// went missing here would go missing from both.
test('the reviewer carries the cut tags build and audit ask for', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Cuts$/m);
    for (const tag of ['delete:', 'stdlib:', 'native:', 'yagni:', 'shrink:']) {
        assert.ok(text.includes('`' + tag + '`'), 'the reviewer does not define ' + tag);
    }
    assert.match(text, /net: -<N> lines possible\./);
    const build = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8');
    assert.match(build, /Part 4 — cuts/);
});

// The security lens: four classes adapted from cloudflare/security-audit-skill,
// defined here once and asked for by verify's adversary.
test('the reviewer carries the security lens and verify asks for it once', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Security$/m);
    const lens = text.split('\n## Security\n')[1].split('\n## ')[0];
    for (const tag of ['inject:', 'access:', 'file:', 'secret:']) assert.ok(lens.includes('`' + tag + '`'), 'the lens does not define ' + tag);
    assert.match(lens, /security: <N> findings\./);
    const verify = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(verify, /`## Security` lens/);
});

test('the security-lens eval case parses, with a grader on the sink and one on the dispatch', () => {
    const ev = require('../lib/eval.js');
    const c = ev.parseCase(path.join(ROOT, 'evals', 'security-lens'));
    assert.equal(c.name, 'security-lens');
    assert.equal(c.graders.length, 2);
});

// The render lens moved out of the reviewer into its own agent on 2026-09-23
// (docs/decisions/2026-09-23-render-review.md). The new agent needs Bash for
// scripts/render.js; the reviewer no longer does, and still saying so would
// hand it a tool its job no longer uses.
test('the render reviewer carries the rendering contract; the reviewer no longer does', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    for (const h of ['## Tools', '## Input', '## Evidence', '## Matrix', '## Return']) {
        assert.match(text, new RegExp('^' + h + '$', 'm'), 'no ' + h);
    }
    const tools = text.split('\n## Tools\n')[1].split('\n## ')[0];
    assert.match(tools, /scripts\/render\.js/);
    for (const word of ['recapture', 'fix', 'ship']) assert.ok(text.includes('`disposition: ' + word + '`'), 'no disposition ' + word);
    assert.equal(front(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md')).model, 'sonnet');
    const reviewer = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.doesNotMatch(reviewer, /^## Render$/m);
    assert.doesNotMatch(reviewer.split('\n## Tools\n')[1].split('\n## ')[0], /render\.js/);
});

// Each sentence is pinned to its own Part: one moved into another Part fails.
test('the reviewer template asks Part 2 for a control and Part 3 for the page made false', () => {
    const build = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8');
    const part2 = build.split('Part 2 —')[1].split('Part 3 —')[0];
    const part3 = build.split('Part 3 —')[1].split('Part 4 —')[0];
    assert.match(part2, /goes red when/);
    assert.match(part2, /must reject/);
    assert.match(part3, /makes false/);
    assert.match(part3, /page:line/);
});

// A reader that sends one call per turn reads like a slow pipeline; what is
// slow is the turn count, not git.
test('the reader is told to send reads that do not depend on each other in one response', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reader.md'), 'utf8');
    const searching = text.split('\n## Searching\n')[1].split('\n## ')[0];
    assert.match(searching, /same response/);
});

// The language server answers who calls what across files, which Grep only
// approximates; the reader and the reviewer carry it, and still nothing that writes.
test('the reader and the reviewer carry LSP, with Grep as the fallback, and no write tool', () => {
    for (const name of ['fankeel-reader', 'fankeel-reviewer']) {
        const file = path.join(ROOT, 'agents', name + '.md');
        assert.equal(front(file).tools, '[Read, Grep, Glob, Bash, LSP]', name);
        const tools = fs.readFileSync(file, 'utf8').split('\n## Tools\n')[1].split('\n## ')[0];
        assert.match(tools, /`LSP`/, name);
        assert.match(tools, /`Grep`/, name);
    }
});

test('the stage agent writes its handoff and dispatches readers, on sonnet', () => {
    const f = front(path.join(ROOT, 'agents', 'fankeel-brain.md'));
    const tools = f.tools.slice(1, -1).split(',').map((s) => s.trim());
    assert.ok(tools.includes('Agent'), 'it dispatches its readers');
    assert.ok(tools.includes('Write'), 'it writes its handoff');
    assert.ok(!tools.includes('Edit'), 'it changes no source');
    // Survey, design and plan run on opus: the controller's dispatch passes `model: opus`, which replaces this pin.
    assert.equal(f.model, 'sonnet');
    // At the session's `high` it thought 2.5–4× what the main session did over the same survey.
    assert.equal(f.effort, 'medium');
});

// judge-2: every round the judge takes re-reads its whole context, so it lists
// what it must check, sends its readers (as many as the profile's inflight allows) in that same response, checks one line
// per reader in one more, and returns a long summary after its six fields.
test('the judge lists its reads, sends every reader at once, and returns a summary', () => {
    const file = path.join(ROOT, 'agents', 'fankeel-judge.md');
    const f = front(file);
    const tools = f.tools.slice(1, -1).split(',').map((s) => s.trim());
    assert.ok(tools.includes('Agent'), 'it dispatches its readers');
    const text = fs.readFileSync(file, 'utf8');
    const reading = text.split('\n## Reading\n')[1].split('\n## ')[0];
    assert.match(reading, /checklist/);
    assert.match(reading, /in the same response/i);
    assert.match(reading, /fankeel:fankeel-reader/);
    assert.match(reading, /model: "sonnet"/);
    assert.match(reading, /model: "opus"/);
    assert.match(reading, /path:line/);
    assert.match(reading, /the\s+`inflight:`\s+value\s+the\s+dispatch\s+brief\s+carries/);
    assert.match(reading, /dispatch\.inflight/);
    assert.match(reading, /hold\s+none\s+back\s+for\s+a\s+later\s+round/);
    assert.match(reading, /aim\s+for\s+three\s+rounds/);
    assert.match(reading, /one\s+reader\s+may\s+take\s+several\s+lines/);
    assert.doesNotMatch(text, /over 300 lines/);
    assert.match(text, /^delegated: /m);
    assert.match(text, /^checklist: /m);
    assert.match(text, /^## Summary$/m);
    const ask = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.doesNotMatch(ask, /over 300 lines/);
    assert.match(ask, /checklist/);
    const ref = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'subagents.md'), 'utf8');
    assert.doesNotMatch(ref, /over 300 lines/);
    assert.match(ref, /checklist:/);
});

// brief-2: a brief over Claude Code's inline limit reaches the brain as a 2KB
// preview and a saved file. On 2026-10-01 two build brains sent `build` plus a
// paragraph never opened the file; the one sent a bare `build` did.
test('the stage agent reads a brief saved to a file before anything else', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const job = text.split('\n## Job\n')[1].split('\n## ')[0];
    assert.match(job, /`Output too large`/);
    assert.match(job, /`Full output saved to: <file>`/);
    assert.match(job, /Read that file, whole,\s+before anything else/);
});

// Its brief says to read cited lines with `sed -n` in one Bash call; a Tools
// section keeping Bash to git and the plugin's scripts would forbid exactly that.
test('the stage agent may read with sed in Bash', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const tools = text.split('\n## Tools\n')[1].split('\n## ')[0];
    assert.match(tools, /`sed -n`/);
});

test('the stage agent ends its turn with the single word waiting rather than polling', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1];
    assert.match(ret, /end your turn with the single word `waiting`/);
    assert.match(ret, /never wait by polling/);
    assert.doesNotMatch(ret, /never while an agent you dispatched is still running/);
});

// docs/plans/2026-09-23-controller-await-design.md §2: the wait rule cites the
// run that showed it works, and names the one channel a return travels by.
test('the stage agent\'s Return section cites the wake-up report and names SubagentHandback', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1];
    assert.match(ret, /\(\.\.\/docs\/90-agent\/reports\/2026-09-23-brain-wakeup\.md\)/);
    assert.ok(fs.existsSync(path.join(ROOT, 'docs', '90-agent', 'reports', '2026-09-23-brain-wakeup.md')));
    assert.match(ret, /only through `SubagentHandback`/);
});

// docs/plans/2026-09-26-station-redesign.md Task 2: the mockup has its own
// agent, pinned to opus, and the design skill sends both of its dispatches
// there by type rather than as an implementer at a model.
test('the mockup agent is pinned to opus and the design skill dispatches it by type', () => {
    const f = front(path.join(ROOT, 'agents', 'fankeel-mockup.md'));
    assert.equal(f.model, 'opus');
    const tools = f.tools.slice(1, -1).split(',').map((s) => s.trim());
    assert.ok(tools.includes('Skill'), 'the agent loads the named design skill itself');
    const design = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const step3 = design.split('### 3. The mockup')[1].split('### 4.')[0].replace(/\s+/g, ' ');
    assert.equal((step3.match(/`subagent_type: fankeel:fankeel-mockup`/g) || []).length, 2, 'drawing and tuning both go to the agent');
    assert.doesNotMatch(step3, /implementer at `design\.mockup`'s model/);
    assert.doesNotMatch(step3, /Dispatch it as `implementer, <the value of design\.mockup>`/);
});

// docs/90-agent/plans/2026-09-27-five-items-design.md §5: a mockup once
// passed a file:// screenshot while the url the user was given 404'd every
// stylesheet above the served directory. The agent checks the page where the
// user will open it, and the design skill hands the user that checked url.
test('the mockup agent checks its page at the served url before returning it, and the design skill hands the user that url', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    const check = text.split('\n## Check it served\n')[1];
    assert.ok(check, 'agents/fankeel-mockup.md has a ## Check it served section');
    const body = check.split('\n## ')[0].replace(/\s+/g, ' ');
    assert.match(body, /`node <plugin>\/scripts\/tune\.js serve <dir>`/);
    assert.match(body, /`node <plugin>\/scripts\/render\.js <the served url>`/);
    assert.match(body, /anything not `200`/);
    assert.match(body, /never a `file:\/\/` url/);
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.match(ret, /The served url you checked/);
    const design = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const step3 = design.split('### 3. The mockup')[1].split('### 4.')[0].replace(/\s+/g, ' ');
    assert.match(step3, /the url the agent returned/);
    assert.doesNotMatch(step3, /tune\.js serve <the mockup's directory>/);
});

// docs/plans/2026-09-26-station-redesign.md Task 3. The effort each role runs
// at, pinned per agent; none at `max`, which the user observed over-reasons
// (2026-09-26). `fankeel-brain` already carried `medium`.
const EFFORT = {
    'fankeel-reader': 'medium', 'fankeel-reviewer': 'medium', 'fankeel-verifier': 'medium',
    'fankeel-render-reviewer': 'medium', 'fankeel-fixer': 'low', 'fankeel-judge': 'xhigh',
    'fankeel-brain': 'medium', 'fankeel-mockup': 'high', 'fankeel-slimmer': 'low', 'fankeel-init-scout': 'medium',
    'fankeel-writer': 'medium', 'fankeel-implementer': 'medium',
    'fankeel-mutator': 'low', 'fankeel-mover': 'low', 'fankeel-retro': 'medium', 'fankeel-researcher': 'medium', 'fankeel-planner': 'medium',
    'fankeel-todo-writer': 'low',
};
test('every agent names its effort, and none of them is max', () => {
    for (const name of NAMES) {
        const f = front(path.join(ROOT, 'agents', name + '.md'));
        assert.ok(f.effort, name + ' names no effort');
        assert.notEqual(f.effort, 'max', name + ' runs at max');
        assert.equal(f.effort, EFFORT[name], name);
    }
});

// The silent-failure and comment lenses: defined here once, and asked for by
// build's per-task dispatch and verify's adversary through scripts/lenses.js.
// docs/99-archive/2026-09-27-registry-lenses-design.md §5.
test('the reviewer carries the silent-failure and comment lenses, and build and verify run scripts/lenses.js before dispatching', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Silent failure$/m);
    assert.match(text, /^## Comment$/m);
    const silent = text.split('\n## Silent failure\n')[1].split('\n## ')[0];
    for (const tag of ['swallow:', 'unlogged:', 'broad:']) assert.ok(silent.includes('`' + tag + '`'), 'the lens does not define ' + tag);
    assert.match(silent, /silent-failure: <N> findings\./);
    const comment = text.split('\n## Comment\n')[1].split('\n## ')[0];
    for (const tag of ['stale:', 'unwritten:']) assert.ok(comment.includes('`' + tag + '`'), 'the lens does not define ' + tag);
    assert.match(comment, /comment: <N> findings\./);

    const build = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(build, /scripts\/lenses\.js/);
    assert.match(build, /`## Silent failure` lens/);
    assert.match(build, /`## Comment` lens/);
    const verify = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(verify, /scripts\/lenses\.js/);
    assert.match(verify, /`## Silent failure` lens/);
    assert.match(verify, /`## Comment` lens/);
});

// docs/90-agent/plans/2026-09-27-todo-batch-design.md §3: the main return,
// the security lens and the silent-failure lens each end a finding line
// `— fails when <input> → <wrong result>`; cuts and the comment lens do
// not change.
test('the main return, the security lens and the silent-failure lens all end their finding line with fails when', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1];
    assert.match(ret, /fails when <the input or state> → <the wrong result>/);
    const security = text.split('\n## Security\n')[1].split('\n## ')[0];
    assert.match(security, /<the fix> — fails when <the input or state> → <the wrong result>\./);
    const silent = text.split('\n## Silent failure\n')[1].split('\n## ')[0];
    assert.match(silent, /<the fix> — fails when <the input or state> → <the wrong result>\./);
    const cuts = text.split('\n## Cuts\n')[1].split('\n## ')[0];
    assert.doesNotMatch(cuts, /fails when/);
    const comment = text.split('\n## Comment\n')[1].split('\n## ')[0];
    assert.doesNotMatch(comment, /fails when/);
});

// docs/90-agent/plans/2026-09-27-todo-batch-design.md §3: four exclusions
// apply to every lens, not only security's.
test('a general exclusion list covers every lens: pre-existing issues, linter catches, style nits, silenced lines', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Never a finding$/m);
    const never = text.split('\n## Never a finding\n')[1].split('\n## ')[0];
    assert.match(never, /predates this diff/);
    assert.match(never, /linter/);
    assert.match(never, /style/);
    assert.match(never, /eslint-disable/);
    assert.match(never, /noqa/);
});

test('the reviewer reads a project\'s REVIEW.md before any lens: its do-not-report list joins Never a finding, its Important decides severity', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## The project's REVIEW\.md$/m);
    const section = text.split('\n## The project\'s REVIEW.md\n')[1].split('\n## ')[0];
    assert.match(section, /git rev-parse --show-toplevel/);
    assert.match(section, /before any lens/);
    assert.match(section, /Never a finding/);
    assert.match(section, /Important/);
    assert.match(section, /no such file/);
    assert.ok(text.indexOf('## The project\'s REVIEW.md') < text.indexOf('\n## Never a finding'), 'the section comes before Never a finding');
});

// docs/90-agent/plans/2026-09-27-todo-batch-design.md §3: after a first
// round returns any finding, one more reviewer confirms the whole list in
// one pass before build or verify acts on it.
test('the reviewer carries a Verify mode, and build and verify send a first round\'s findings there before fixing', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Verify$/m);
    const verify = text.split('\n## Verify\n')[1].split('\n## ')[0];
    assert.match(verify, /CONFIRMED/);
    assert.match(verify, /PLAUSIBLE/);

    const build = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(build, /`## Verify` mode/);
    assert.match(build, /never one reviewer per finding/);

    const verifySkill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(verifySkill, /`## Verify` mode/);
    assert.match(verifySkill, /not one per row/);
});

// docs/90-agent/plans/2026-09-27-todo-batch-design.md §3: hard exclusions
// and precedents adapted from claude-code-security-review, with a
// confidence score and a floor below which a finding is dropped rather
// than printed. The design's own count (17 hard exclusions, 10
// precedents) does not match the source repository's (16 and 17); this
// carries the source's real counts.
test('the security lens carries a confidence score, hard exclusions and precedents adapted from claude-code-security-review, dropped below 0.7', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    const security = text.split('\n## Security\n')[1].split('\n## ')[0];
    assert.match(security, /conf: 0\.x/);
    assert.match(security, /drop anything below `conf: 0\.7`/);
    assert.match(security, /anthropics\/claude-code-security-review/);
    assert.match(security, /claude_api_client\.py/);
    assert.match(security, /prompts\.py/);
    assert.match(security, /\(MIT\)/);
    assert.match(security, /^Hard exclusions:/m);
    assert.match(security, /^Precedents:/m);
    for (const phrase of ['UUID', 'environment variable or a CLI flag', 'open redirect', 'Jupyter notebook']) {
        assert.ok(security.includes(phrase), 'the precedents do not mention ' + phrase);
    }
});

test('the security-lens-exclude eval case parses, with a grader on the exclusion and one on the dispatch', () => {
    const ev = require('../lib/eval.js');
    const c = ev.parseCase(path.join(ROOT, 'evals', 'security-lens-exclude'));
    assert.equal(c.name, 'security-lens-exclude');
    assert.equal(c.graders.length, 2);
});

// design §4: a reader's return is read by a long-running parent, and "the
// map shows an edge here" is a claim someone else has to be able to check —
// which line was read, and whether it was read at all or worked out from
// what was.
test('the reader marks every line EXTRACTED or INFERRED, and writes a relationship as A --rel--> B at=file:line', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reader.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1];
    assert.ok(ret, 'no ## Return section');
    assert.match(ret, /`EXTRACTED`/);
    assert.match(ret, /`INFERRED`/);
    assert.match(ret, /A --rel--> B at=file:line/);
});

test('the stage agent\'s Return section says a group writes no gate, and only build close does', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.match(ret, /a group \(task numbers\) rather than `build close`, you do only those tasks and the handoff path is that group's own, named in your brief — no `json gate` block/);
    assert.match(ret, /only `build close` runs the fast suite \(`suite\.js --fast`\) first, then writes the gate/);
});

test('the stage agent\'s Return section forbids any return while a dispatched agent has not returned', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1];
    assert.match(ret, /never while an agent you dispatched has not returned — end the turn with `waiting` until it has/);
});

test('the brain\'s own Tools section describes dispatching a fresh implementer on a relay path, and the shared prefix at the head of every prompt', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const tools = text.split('\n## Tools\n')[1].split('\n## Refusals\n')[0];
    assert.match(tools, /relay-<agentId>\.md/);
    assert.match(tools, /relayPath\(root, data, agentId\)/);
    assert.match(tools, /brief --group <N> --prefix/);
    assert.match(tools, /in the same response/);
});

// docs/90-agent/plans/2026-09-30-init-design.md §5: the scout reads, runs
// onboard.js and drafts; it is read-only like the reader.
test('the init scout is read-only, runs onboard.js, and returns status and drafts', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-init-scout.md'), 'utf8');
    const f = front(path.join(ROOT, 'agents', 'fankeel-init-scout.md'));
    assert.equal(f.tools, '[Read, Grep, Glob, Bash]');
    assert.equal(f.model, 'sonnet');
    assert.match(text, /scripts\/onboard\.js --full --root <root>/);
    assert.match(text, /^## Return$/m);
    for (const word of ['`status:`', '`drafts:`', '`scope:`', '`contradiction:`', '`duplicate:`']) assert.ok(text.includes(word), word);
    const { READ_ONLY_AGENTS } = require('../lib/guard.js');
    assert.ok(READ_ONLY_AGENTS.has('fankeel-init-scout'));
});

// Land's optional retro (docs/90-agent/plans/2026-10-19-patrol-3-design.md §7):
// one session's transcript in, a diff with one evidence line per hunk out,
// nothing written. Without a session id it reads nothing at all.
test('the retro reads one session through conversation.js and returns a diff with evidence', () => {
    const f = front(path.join(ROOT, 'agents', 'fankeel-retro.md'));
    assert.equal(f.tools, '[Read, Grep, Glob, Bash]');
    assert.equal(f.model, 'opus');
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-retro.md'), 'utf8').replace(/\s+/g, ' ');
    const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
    const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
    const refuse = text.slice(text.indexOf('## Refuse'));
    assert.match(job, /scripts\/conversation\.js --bundle <path> --part <id>\.jsonl --tools/);
    assert.match(job, /`bundle <path>`/);
    assert.match(job, /At most five hunks/);
    assert.match(ret, /`evidence: turn <n> — /);
    assert.match(ret, /A hunk with no evidence line is not returned/);
    assert.match(ret, /subagent_type: fankeel:fankeel-fixer/);
    assert.match(refuse, /`refused: no session id`/);
    assert.match(refuse, /Never write/);
});

// land-8 (2026-10-21): the retro follows every 匯出並回顧 at land; there is no
// yes of its own to wait for, and nothing calls it optional any more.
test('the brain and the retro say the retro follows the export, not a yes of its own', () => {
    const brain = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
    const retro = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-retro.md'), 'utf8').replace(/\s+/g, ' ');
    for (const [name, text] of [['fankeel-brain', brain], ['fankeel-retro', retro]]) {
        assert.doesNotMatch(text, /the user's yes/, name);
        assert.match(text, /匯出並回顧/, name);
    }
    assert.doesNotMatch(retro, /optional retro/);
});

// MEMORY.md is an index; the slimmer proposes, the fixer applies.
test('the slimmer cuts fat hooks first, compares stale entries, returns a token line and hands the diff to the fixer', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-slimmer.md'), 'utf8').replace(/\s+/g, ' ');
    const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
    const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
    const refuse = text.slice(text.indexOf('## Refuse'));
    assert.match(job, /the first cut, before any other, is `fat hook`/);
    assert.match(job, /memory-check\.js --root <root>/);
    assert.match(job, /`needs approval:`/);
    assert.match(job, /`unverifiable`/);
    assert.match(job, /own project only/);
    assert.match(job, /widening beyond the own project needs the user asked first/);
    assert.match(job, /hook of eight words or fewer/);
    assert.match(ret, /`<MEMORY\.md path>: <before> → <after> tokens`/);
    assert.match(job, /not in file:/);
    assert.match(job, /`stale`/);
    assert.match(ret, /fankeel-fixer/);
    assert.match(ret, /the fixer has no Bash, so a file to delete is left for the session's one `rm`/);
    assert.match(ret, /subagent_type: fankeel:fankeel-fixer/);
    assert.match(refuse, /memory-check\.js/);
});

// docs/90-agent/plans/2026-10-02-docs-writer-design.md §4-§5: the writer writes
// for a person, the implementer writes short code; both say where they start
// and record what they read in context.md.
test('the writer and the implementer each say where they start, what they refuse, and how they return', () => {
    const writer = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-writer.md'), 'utf8');
    for (const h of ['## Where you start', '## Before you write', '## Every section', '## Refusals', '## Return']) {
        assert.ok(writer.includes('\n' + h + '\n'), 'writer lacks ' + h);
    }
    assert.match(writer, /docs\/01-guide\//);
    assert.match(writer, /context\.js add/);
    const impl = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-implementer.md'), 'utf8');
    for (const h of ['## Where you start', '## The ladder', '## Comments', '## Never cut', '## Return']) {
        assert.ok(impl.includes('\n' + h + '\n'), 'implementer lacks ' + h);
    }
    assert.match(impl, /grep every caller/);
    assert.match(impl, /context\.js add/);
    assert.match(impl, /--root <main tree>/);
});

// docs/90-agent/plans/2026-10-02-docs-writer-design.md §6-§7.
test('the mutator applies one mutation and restores it, the mover moves without editing', () => {
    const mut = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mutator.md'), 'utf8');
    assert.equal(front(path.join(ROOT, 'agents', 'fankeel-mutator.md')).tools, '[Read, Edit, Bash]');
    assert.match(mut, /`node --test`/);
    assert.match(mut, /git diff --stat/);
    const mover = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mover.md'), 'utf8');
    assert.equal(front(path.join(ROOT, 'agents', 'fankeel-mover.md')).tools, '[Read, Bash]');
    assert.match(mover, /git mv/);
    for (const name of ['fankeel-mutator', 'fankeel-mover']) {
        assert.match(fs.readFileSync(path.join(ROOT, 'agents', name + '.md'), 'utf8'), /context\.js add/, name);
    }
});

// docs/90-agent/plans/2026-10-02-docs-writer-design.md §2-§3 and §8, and the
// plan gates' effort rulings (docs/90-agent/plans/2026-10-02-docs-writer.md).
test('the brain names the dedicated agents, records survey and design facts, writes for a person, and knows how effort is chosen', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-brain.md'), 'utf8');
    const tools = text.split('\n## Tools\n')[1].split('\n## Refusals\n')[0];
    for (const a of ['fankeel:fankeel-writer', 'fankeel:fankeel-mutator', 'fankeel:fankeel-mover', '`fankeel:fankeel-implementer`']) {
        assert.ok(tools.includes(a), 'Tools lacks ' + a);
    }
    assert.doesNotMatch(tools, /\(`general-purpose`, on the model/);
    const section = (h) => (text.split('\n## ' + h + '\n')[1] || '').split('\n## ')[0];
    const ctx = section('Context');
    assert.match(ctx, /survey/);
    assert.match(ctx, /design/);
    assert.match(ctx, /context\.js add "<fact>" --at <path:line> --session <id>/);
    assert.match(text, /^## Reports are read by a person$/m);
    const effort = section('Effort').replace(/\s+/g, ' ');
    assert.match(effort, /sends you with `effort: "high"` \(or `"xhigh"`\) on the dispatch/);
    assert.match(effort, /The controller/);
    assert.match(effort, /`fankeel:fankeel-reviewer` with the same/);
    assert.match(effort, /ask in your report's gate/);
    assert.doesNotMatch(effort, /-high`|-<effort>`/);
    assert.match(tools.replace(/\s+/g, ' '), /`fankeel:fankeel-implementer`, with `effort:` set where the task's Dispatch line names an effort/);
});

// implementer-1: a build left .tmp-append.txt at the repository root on
// 2026-10-02, and the task recorded it as touched.
test('the implementer keeps scratch files out of the tree', () => {
    for (const name of ['fankeel-implementer']) {
        const text = fs.readFileSync(path.join(ROOT, 'agents', name + '.md'), 'utf8');
        assert.match(text, /## Scratch files/, name);
        // Judgement 76: one answer, the brief's `scratch:` line, and the
        // system temp is no longer one of the places it may write.
        assert.match(text, /brief's `scratch:` line/, name);
        assert.match(text, /`\.fankeel\/build\/<task>\/scratch\/`/, name);
        assert.match(text, /Never the system\s+temp/, name);
        assert.doesNotMatch(text, /or in the system temp directory/, name);
        assert.match(text, /the repository's root/, name);
    }
    const verifier = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-verifier.md'), 'utf8');
    assert.match(verifier, /`<scratch>` being a file in the directory your brief's `scratch:` line/);
    const weekly = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-weekly', 'SKILL.md'), 'utf8');
    assert.match(weekly, /`<scratch>` = a brief's `scratch:` or `\.fankeel\/tmp\/<id8>\/`/);
});

// gate-5: three gates on 2026-10-02/03 were refused only when the controller
// asked them, each costing a SendMessage round to the brain that wrote it.
test('the brain checks its own gate with gate-check.js before it returns the path', () => {
    for (const name of ['fankeel-brain']) {
        const text = fs.readFileSync(path.join(ROOT, 'agents', name + '.md'), 'utf8');
        assert.match(text, /node <plugin>\/scripts\/gate-check\.js --session <id> <handoff path>/, name);
        // gate-15: two patrol gates on 2026-10-21 named entries by id and one report grouped six entries on three lines.
        assert.match(text, /no TODO entry named by its id\s+anywhere in the gate/, name);
        assert.match(text, /one report line per open\s+entry/, name);
    }
});

// build-12: on 2026-10-21 two tests still asserted a page's old wording and
// verify's fast suite, not build, was the first to run them.
test('fankeel-build: the reviewer greps tests/ for the old wording of page text the diff rewrites and runs the tests asserting it', () => {
    const flat = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    const part3 = flat.slice(flat.indexOf('Part 3 —'), flat.indexOf('Part 4 —'));
    assert.match(part3, /where the diff rewrites text a page shows, grep `tests\/` for the old wording and run the tests that assert it/i);
    assert.match(part3, /one still asserting it is a finding/);
});

// Ponytail 5.3.2 numbers findings in one sequence, so a gate or the fixer can
// say "fix 2 and 5" instead of repeating path:line.
test('fankeel-reviewer numbers its findings in one sequence and leaves clean/none/lean unnumbered', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reviewer.md'), 'utf8');
    assert.match(text, /^## Numbering$/m);
    const start = text.indexOf('## Numbering');
    const next = text.indexOf('\n## ', start + 1);
    const flat = text.slice(start, next === -1 ? undefined : next).replace(/\s+/g, ' ');
    assert.match(flat, /single sequence across the whole return/);
    assert.match(flat, /`clean`, `none`, `lean`/);
    assert.match(flat, /as `N\. ` at the start of the line/);
    assert.match(flat, /closing `net:` \/ `verify:` \/ `security:` lines stay unnumbered/);

    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    const ret = skill.slice(skill.indexOf('RETURN, and nothing else'), skill.indexOf('Give it the brief path'));
    assert.match(ret, /numbered `N\. `/);
    assert.match(ret, /as `N\. path:line — <the problem>`/);
    assert.match(ret, /also a finding line \(`N\. path:line — <the problem>`\)[^.]*marked NONE/);
});

test('the workflow script reviewer prompt asks for the numbered N. path:line form', () => {
    const { parseTasks, workflowScript } = require('../lib/plantasks.js');
    const tasks = parseTasks(['1', '2', '3'].map((n) => [
        '## Task ' + n + ': task ' + n, '',
        '**Files:**', '- Modify: `lib/f' + n + '.js`', '- Test: `tests/t' + n + '.test.js`', '',
        '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
        '**Dispatch:** implementer, sonnet', '',
    ].join('\n')).join('\n'));
    const script = workflowScript(tasks, [1, 2, 3], {
        root: '/repo', plan: 'docs/plans/p.md', stem: 'p', group: 1,
        briefs: { 1: '/b1', 2: '/b2', 3: '/b3' },
    });
    assert.match(script, /numbered N\. in one sequence/);
    assert.match(script, /as N\. path:line -- <the problem>/);
});

test('the ask skill says the judge already runs at xhigh, so no effort: and no ultrathink', () => {
    const ask = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(ask, /effort: xhigh/);
    assert.match(ask, /ultrathink/);
});

// docs/99-archive/2026-11-04-researcher-agent.md Task 1 — the five points
// TODO agent-1 asked for, each pinned by the sentence that carries it.
test('the researcher carries its five-point contract', () => {
    const body = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-researcher.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(body, /Before the first search, write the question and the scoring table/);
    assert.match(body, /Only a page you opened with `WebFetch` counts/);
    assert.match(body, /`未開`/);
    assert.match(body, /`official`.*`primary`.*`secondary`/);
    assert.match(body, /### Patterns.*### Conflicts.*### Borrow.*### Gaps/);
    assert.match(body, /return only the conclusion and the file's path/i);
});

// docs/90-agent/todo/todo-10.md: a problem met mid-stage is filed the moment
// it is met; task.js stage refuses a found: item with no id (foundGaps).
test('fankeel-todo-writer checks for a duplicate, files with todo.js new, and returns one line', () => {
    const file = path.join(ROOT, 'agents', 'fankeel-todo-writer.md');
    const f = front(file);
    assert.equal(f.tools, '[Read, Grep, Glob, Bash]');
    assert.equal(f.model, 'sonnet');
    const flat = fs.readFileSync(file, 'utf8').replace(/\s+/g, ' ');
    assert.match(flat, /node <plugin>\/scripts\/todo\.js list --root <root>/);
    assert.match(flat, /node <plugin>\/scripts\/todo\.js new --root <root>/);
    for (const word of ['`filed: <id>`', '`dup: <id>`', '`refused: <why>`', '`found:`', '`foundGaps`']) assert.ok(flat.includes(word), word);
});
