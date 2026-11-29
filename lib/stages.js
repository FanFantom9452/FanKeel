'use strict';

const profile = require('./profile.js');

// The discipline. R1's stage list, and the rules that hang off it.
//
// Seven stages, because each one has to earn its own rules and a list nobody can
// hold in their head is a list nobody follows. They are named for what is being
// produced, not for how it feels: `survey` produces a statement of what already
// exists, `design` an agreed approach, `plan` a decomposition someone with no
// context could execute, `build` the change, `verify` evidence, `audit` a list
// of what is no longer true, `land` a clean repository.
//
// `plan` is its own stage rather than the head of `build` because approving a
// plan is a human gate, and `build`'s discipline is that it does not stop to
// ask. That read as a contradiction for two releases: the first rule below said
// never end a *step* silently, and a step in `skills/fankeel-plan/SKILL.md` is
// one plan task — so `build` appeared to owe a gate every two to five minutes,
// which is the one gate it is defined not to have. The unit is the stage.
// `build` runs every task the ledger or the file table lists open and then asks
// once, and the word `step` no longer appears in any gate rule.
//
// That settled two senses and left a third unnamed, which is how a settled word
// comes unsettled. All three, and where each is allowed:
//
//   plan task     `skills/fankeel-plan/SKILL.md` — two to five minutes, no gate
//   route entry   here and `skills/fankeel/SKILL.md`'s route rules, and what
//                 `positionIn` returns as `{ step, steps }` for `(3 of 7)`
//   gate unit     gone. It was the stage all along, and saying "step" for it is
//                 what produced the contradiction above
//
// The first two are safe because they live in different files about different
// subjects and neither is injected. What must not come back is the third: a rule
// in this file saying `step` reads as the plan sense to the one stage that must
// not stop, so a gate rule says *stage* or it says nothing.
//
// Every stage name must survive TokenBar's ReadMode — lowercase, [a-z0-9-], at
// most sixteen characters — because it is what the statusline badge carries.

// Injected at every stage. Four rules, and four is roughly the ceiling — but the
// reason is attention, not price. Input is cheap and output is not, so buying a
// shorter, better-shaped answer with a longer preamble is nearly always the right
// trade; what it cannot buy is a preamble so long it gets skimmed. Size these by
// whether they will still be followed.
//
// These are about how to talk rather than what to do, and this block is the only
// place they live. fankeel ships no output style, so a rule about the voice that
// is not injected here reaches nobody: the user stays on Claude Code's default,
// and a subagent never saw a style anyway. That is why they cost a line each on
// every prompt rather than sitting somewhere cheaper.
//
// The first rule names the tool, and that is the whole point of it. Earlier it
// said `end every step by asking what comes next`, and a real design stage ended
// with three numbered options in a paragraph — which is asking, and is also the
// failure: the options were on screen and the user still had to type one out.
// SKILL.md named `AskUserQuestion` for the Start flow, but SKILL.md is read once
// at session start and this rides every prompt, so this is where it has to be
// said.
//
// It also carries the recommendation, and that is a collision being settled
// rather than a phrasing. The tool's own description says to put the recommended
// option first and label it; the rule here says option one is the approval. Those
// agree until a finding argues against advancing — and then they cannot both be
// obeyed, so one of them silently loses and the reader cannot tell which.
//
// Position and recommendation are separated instead. Option one is the approval
// always, so the user knows where the approval lives without reading; the
// `(Recommended)` label says which one is backed, and it can sit on any of them.
// The old second rule's "Recommended option first" is gone, which is what pays
// for this: the pair is seventeen characters shorter than what it replaced, in a
// block where `build` had six to spare.
//
// The fourth rule is here because what it prevents is a failed tool call, not a
// badly written one, and only this block rides every prompt. Measured over one real
// session: seventeen `AskUserQuestion` calls, of which two serialised their
// Chinese as unicode escapes rather than writing the characters. Both of those
// corrupted mid-word — \u9privately\u9375 where a word should have been, a stray
// `masks` in another — and neither parsed. The fifteen written in literal
// characters all went through.
// escape-1 (2026-10-19): reworded to say only that. The old wording spelled out
// the escape it forbade, and a prompt showing one is copied; it also promised
// a parse failure, while the slip that does harm parses and silently stores a
// different character. Twenty-odd turns of the old rule did not stop four
// escaped menus in one SBIR session, so the hook in hooks/gate.js is what
// catches a slip; this rule only stops teaching it.
//
// Its second half closes the same class of failure one level up. A code concept
// written out in prose drifts to a homophone the second time it is typed, and the
// two spellings then read as two concepts. Same session: `逾期` written 35 times
// and `逆期` 8, for one identifier.
//
// The third rule's dispatch clause is here rather than in `survey`, which is
// where it started. Five stages dispatch — survey readers, plan a tier per task,
// build an implementer, verify and audit a reader per page or pair — and only
// survey said what it was sending. The asymmetry read as though survey were the
// only stage that cost anything, and a fan-out nobody announced is spend the
// user is paying for and could not see coming. One clause in the always-on block
// covers all five; `survey`'s own copy came out in the same change, and paid
// for most of this one.
//
// It says "before it goes" and "how many" because the first version said
// neither, and a review caught both. That draft read "a dispatch and its model"
// and hung off "say what you actually did" — so a fan-out of four satisfied it
// by naming one model in the wrap-up, after the bill. Every other surface says
// count and model, and prospectively; this is the copy that survives a
// compaction, so a weaker clause here is the one that outlives them.
//
// It fits because three clauses went the other way. `survey` lost "which no
// flag lifts", `build` lost "in passing", and the rule above lost a word —
// decoration on instructions complete without it, all of it spelled out at
// length in the stage skills. ALWAYS is capped on its own, at ALWAYS_CAP bytes
// in lib/render.js (tests/inject-caps.test.js), and a rule added here has to
// be bought rather than granted: that test's message names the part over.
//
// A figure did stand here, and it said 6 while the test's own diagnostic said
// 23, because it was written from the arithmetic of one change and never
// re-read against a run. Ten of the 23 bought `or none` in the rule below —
// which is the amount the stale number would have refused. That is why no
// number stands here now: take the diagnostic.
// Whether a stated `Done when` actually ends the gate loop, or only renames it is
// untested: `ALWAYS[0]`'s `or none` is the clause that would tell, and it lives in
// the model loop, where no test in this repository reaches it.
const ALWAYS = [
    'Never end a stage silently or in prose: AskUserQuestion, 3 at least, never dropping the pause. Header: `This→Next`, `→Next` past 12 columns; stem `This -> Next | project : task，<決定>？`, initial capital. Option one is the approval: `{{NEXT_LABEL}}` or `Wrap up — 收工`; mark it `(Recommended)`, never moved. Option two names the open decision, or none — never unfinished work. Label: `Stay in This`.',
    'Background belongs in the option descriptions, consequence first; stem is one line.',
    'Say what you actually did (a failed test, a thing you could not check) and a dispatch before it goes: how many, which model.',
    'Write CJK characters directly in tool input. Name a code concept in code — `overdue`, not a translation of it.',
];

// Rules that depend on the profile. Kept beside `ALWAYS` rather than inside it
// so every consumer of `ALWAYS` and of a stage's `rules` still reads a list of
// strings. `when` is a profile key; a leading `!` negates it. A value is
// "on" when it is `true` or a non-empty string other than 'false'.
//
// Empty rather than removed: `rulesFor`'s `on(ALWAYS_WHEN)` and the mechanism
// it exercises stay exactly as written, and the export stays for whatever
// already reads it.
const ALWAYS_WHEN = [];

function holds(when, values) {
    if (!when) return true;
    const neg = when.charAt(0) === '!';
    const [key, want] = (neg ? when.slice(1) : when).split('=');
    const v = values ? values[key] : undefined;
    const on = want !== undefined ? String(v) === want : v === true || (typeof v === 'string' && v !== '' && v !== 'false');
    return neg ? !on : on;
}

// Step 0, and deliberately not a stage. A route is the stages one task goes
// through, and at the `/fankeel` prompt there is no task yet — asking for it is
// what this step is for, so a place on a route here would be a route for a thing
// that does not exist. `hooks/inject.js` had already reached that conclusion in a
// comment and then injected nothing behind it, which left the `init` badge a
// promise with no rules to keep. These are the rules. They ride the
// additionalContext that prompt already carries, so nothing that iterates
// `STAGES`, `FULL_ROUTE` or `CLASSES` changes.
const INIT = [
    'Run `{{ORIENT}}`, show it.',
    'Read the TODO: `orient`\'s `todo:`/`TODO.md`. `## Ready` is no option — the patrol builds it; skip 在做/交棒; `## Needs a decision`: one option each, rest via Other; the last option is always the patrol, labelled `TODO 全表盤點`, on `survey,plan,build,verify,land`, whenever `orient` prints it; else cluster, not per bullet; no TODO: the commits.',
    '「某週週報提到的問題」: `<plugin>/scripts/weekly.js questions --grep <詞>` finds it; give it to `start`.',
    'AskUserQuestion, never prose: project if several, task; no `branch.limit` in `.fankeel/profile.json`: working line, how often back to main → `profile set branch.limit`/`branch.theme`.',
    'URLs: own line or `<…>`, never before CJK text or full-width punctuation.',
    'Then `{{TASK}} start` and begin the route\'s first stage in the same turn.',
];

// No stage's shape, because there is no stage. What it fills in is what was on
// screen before the question — the difference between a menu and a guess.
const INIT_TEMPLATE = [
    '<what orient returned>',
    '<TODO clusters, or recent commits>',
    '<the station line, if any>',
    '',
    'then AskUserQuestion',
].join('\n');

// Every stage's last rule is the shape of its output, and they are all the same
// shape: the thing the stage produced, then the question. What differs is the
// form the product takes and how much room it gets.
//
// A line format, not only a length. A count bounds how much gets written and
// says nothing about what has to be read to find one line, and a paragraph under
// the count is still a paragraph. Prose is what is left over for the things a
// line format cannot hold.
//
// The format itself is the template's job, not the rule's. Where the skeleton a
// few lines down already shows `- path:line — what it is`, the rule above it says
// only "one line per finding" — a shape written twice is paid for twice, and the
// copy that gets followed is the one that can be filled in.
//
// Alongside the rule, each stage carries a `template`: the skeleton itself rather
// than a description of it. The rule survived a design stage writing nine hundred
// words, and the reason is that describing a shape and showing one are not the
// same instruction. The template is the more expensive of the two and the cheaper
// place to spend — it is read once per turn by the model and never by the user,
// where every word it saves is a word the user does not have to read.
//
// They are replacements for the rules that used to sit there, not additions. The
// old ones pointed in the right direction without bounding anything — `in the
// fewest words that let someone say yes or no` is unfalsifiable, and a design
// stage produced nine hundred words under it. A number can be missed; a
// direction cannot be.
//
// A file-and-description line leads with the path. `build`'s rule says one line
// per file and `design`'s asks for a table of files, so the file is what each
// line is keyed by, and the diffstat the report is read beside is path-led too.
// The description is the part whose length varies; leading with it would land
// the path and the `+n/-m` in a different column on every line. Asked on
// 2026-09-02 and kept as it is.
// `land` carries this and `build` does not, and the reason is arithmetic rather
// than intent: build's rules sat at their cap when this was written, and a
// cap is displaced into rather than raised, so
// build's copy rides step 4 of its skill instead, read once on entering the
// stage. The next session's init and survey read `git log` before they read
// any code, which is what the bullets are for: a subject that fits on one line,
// one bullet per change with the module it landed in, and prose only for what a
// bullet cannot hold. Asking for the reason alone came back as five paragraphs
// under a 107-character subject.
const COMMIT = 'Commit: `type: what changed` under 60 characters; one bullet per change, `- <what changed> — <module>`; one paragraph.';

const STAGES = [
    {
        name: 'survey',
        produces: 'a statement of what already exists',
        rules: [
            'Before creating anything, run and quote `node {{SURVEY}} [--root <dir>] <term>...`.',
            'Map: quote `node {{MAP}}`\'s `ran:` line; entered by `start`, or none in view: run it. Read what is planned but not built.',
            '`fankeel` itself: run its scripts, not `<plugin>`\'s.',
            'Read the docs for this area; fill `doc differs:`.',
            'Scope from the tree before the first term. Capped scan: `--all`; truncated: `--root`; `skipped:` paths to one reader, counts listed. Wide reading or no match: one `fankeel-reader` per lens, one workflow, every path:line checked before it returns.',
            'Read the fankeel-survey skill on entry: ratchet the class with task.js route; user map; --neighbours.',
            'Output: one line per finding, then the question. Under 120 words.',
        ],
        template: [
            '<map summary, quoted>',
            '<scanner block, quoted>',
            '',
            '- path:line — what is there',
            '- path:line — what is there',
            '',
            'planned, not built: <pages or "none">',
            'doc differs: <doc path:line vs code path:line, or "none">',
            'not found: <unmatched terms>',
            'unknown: <needs confirming, or "none">',
            'skipped: <what, why — not N>',
            'users: <path, or "none — <why>">',
            'scale: <the screen\'s ## Scale row, or "none — no screen">',
            'considerations: stops=<class|none>; away=<y|n>; neighbours=<path|none>',
            'branch: <start\'s branch: line|none>, also plain.risk',
            'class: <class> — <why>',
            'route: <unchanged, or the task.js route line>',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'design',
        produces: 'an approach someone agreed to',
        // design §5–§6 (task-20261118T051205): a confirmed `## Situation`
        // comes before the approach (lib/situation.js; hooks/guard.js refuses
        // the mockup without it), and the mockup agent dispatches its own
        // render and module reviews. +35 characters against BLOCK_CAP: the
        // bounded design with a mockup measured 2601 of 2640 before this.
        rules: [
            '`## Situation` confirmed, then the approach; wait for a yes.',
            'Name what would prove it done \u2014 the test that fails now and passes after. "Make it work" is not a criterion.',
            'Check the approach against .fankeel/map.md before presenting it. Name the page, or say none found.',
            'Two or more rows sharing no file and feeding nothing to each other are independent work: put `plan` on the route with `task.js route`.',
            'Read the fankeel-design skill on entry: user map, spec file, design review.',
            'Output: the approach in one sentence, the files as a table, the one thing unverified, then the question. Under 200 words, one approach.',
        ],
        when: [
            { when: 'design.mockup', text: "Mockup first: one page at `design.mockup`'s model, self-reviewed, {{DESIGN_MOCKUP_CLAUSE}}" },
        ],
        template: [
            '<the approach, one sentence>',
            '',
            '| file | change | dispatch |',
            '|---|---|---|',
            '| path | what happens to it | implementer, sonnet — or in-session, with why |',
            '',
            'costliest: <part> — without it the user <sees or does what instead>',
            'proves it done: <the test that fails now and passes after>',
            'against the map: <the page it touches, or "no conflict">',
            'unverified: <the one thing you have not checked>',
            'spec: <plan-bucket path, build handoff path, or "in chat">',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'plan',
        produces: 'a decomposition someone with no context could execute',
        rules: [
            'Write {{PLAN_DIR}}/<date>-<topic>.md, headed by the goal, the spec path, and Global Constraints taken from `node {{MAP}}`.',
            'A task is the smallest unit carrying its own test cycle. Fold setup and docs into the task needing them.',
            'Every step holds the actual code, not a description of it. "TBD", "add appropriate error handling" and "similar to Task N" are failures, not shorthand.',
            'Before the gate: re-run `task.js stage plan`; its `ran:` lint line must read clean (none in view: `task.js intends <f>`, `ledger.js --plan <f> lint`). Then one fankeel-reviewer over design and plan, returning only promises with no task and Files blocks that disagree with their task.',
            'Every `## Task N:` carries `**Files:**`, `**Interfaces:**` and a `**Dispatch:**` line \u2014 `implementer, <model>` or `in-session`; the profile\'s `dispatch.floor` is the floor, and anything above it names why on that line.',
            'Read the fankeel-plan skill on entry: Read:, a fence names its file, ## Coverage.',
            'Output: one line per task as `N. name \u2014 its files`, then the question. Under 100 words.',
        ],
        template: [
            '<plan path> \u2014 <n> tasks',
            '',
            '1. <name> \u2014 path, path',
            '2. <name> \u2014 path',
            '',
            'constraints: <n> lines, from map.md',
            'lint: <its line>',
            'reviewer: clean | <n> gaps, fixed',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'build',
        produces: 'the change itself',
        rules: [
            'Do not stop where the happy path works and the rest is "later": one TODO entry at the detail, as is a new ask that neither blocks nor belongs; ambiguous, ask.',
            'From a plan: `node {{LEDGER}} --plan <f> show` and `task.js intends <f>` first; never redo a task it lists complete. One fankeel-reviewer per task or fix, then `complete <n>`/`fix`.',
            'Decide, record `Ruling:`. Stop where git cannot revert: irreversible, security, out-of-workspace, every path a guess.',
            'A new document is the last resort: use an existing page, or write a generator if derivable.',
            'Read the fankeel-build skill on entry: worktree consent, brief file, reviewer template, fix rows, five rounds, commit shape. At close: suite, then docs-check.',
            'Output: one line per file, then the question. Under 80 words.',
        ],
        template: [
            '- path +12/-3 — what changed',
            '- path (new) — what it is',
            '',
            'done: <n> of <m> — ledger or file table', 'docs-check: clean, or <n> fixed and <n> left',
            'task-check: pass, red, or none',
            'listed: list and 起點就紅 lines, or none',
            'deferred: <heading> — <TODO entry, or omit this line>',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'verify',
        produces: 'evidence, not confidence',
        rules: [
            'Run `node {{SUITE}} --session <id> --fast`, quote it.',
            'Half-built or needing a test: build. Docs-only page: fankeel-fixer here.',
            'Run `node {{DOCS_CHECK}}` and name any page this change just made no longer true.',
            'A coverage claim states its denominator: nine of twenty-one pages, not "the pages".',
            'Before the question, one read-only adversary over the evidence: was it run, on what, by a check that could have failed. Give it paths, never a paste; keep only what it defeats. Where the host opens it, the chain is one workflow.',
            'Read the fankeel-verify skill on entry: ledger ranges, red-green, line by line.',
            'Output: the command and the line that decided it, in a code block, then the question. Filter the run — never paste tens of thousands of characters to report 24.',
        ],
        when: [
            { when: 'security.local', text: '`security.local`: run `node {{SECURITY_LOCAL}}` before the adversary.' },
        ],
        template: [
            '```',
            '$ <command>',
            '<the line that decided it>',
            '```',
            '',
            '- <what you claimed> — held / did not hold',
            '- docs: <page:line that is now false, or "none">',
            '- fixed here: <page:line>, <docs-check>',
            '- adversary: <the claim it defeated → build, or "nothing">',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'audit',
        produces: 'a list of what is no longer true',
        rules: [
            'Quote the `ran:` lines for `node {{DOCS_CHECK}}` and `node {{RESIDUE}}`, non-git too (none in view: run them) — dead references, never opinions.',
            'Fortnightly, `node {{DOCS_AUDIT}}` runs the deep pass, a reader per pair. Code half: three reviewers by lens, cuts only.',
            '`package.json`: `fankeel`? Its scripts, not `<plugin>`.',
            'One read-only adversary, one workflow where the host opens it.',
            'Read the fankeel-audit skill on entry: todo-check after a move; survey.js --miss.',
            'Output: worst-first, one line per finding, then the question. None: say so.',
        ],
        template: [
            'node <plugin>/scripts/docs-check.js',
            '<its output, quoted>',
            '',
            'node <plugin>/scripts/residue.js',
            '<its output, quoted>',
            '',
            'knip --dependencies · PYTHONUTF8=1 deptry . --ignore DEP001,DEP003,DEP004 --no-ansi',
            '<quoted, or which is not installed>',
            '',
            'node <plugin>/scripts/docs-audit.js',
            '<its output, quoted>',
            '',
            '- path:line — what is no longer true',
            '- path:line × path:line — what they disagree about, and which one the code supports',
            '',
            'adversary: <what it defeated, or none>',
            'pairs disagree: <where, or omit this line>',
            'prompt lens: <n>, or none',
            'routed: <heading — the entry, or omit this line>',
            'clean: <what you read and found nothing wrong in>',
            'then AskUserQuestion',
        ].join('\n'),
    },
    {
        name: 'land',
        produces: 'a repository no dirtier than you found it',
        rules: [
            COMMIT,
            'Close the TODO entries only after `record.js write` prints `filed:`, naming each by its title (`todo.js done`, `--record`); `node {{TODO_CHECK}}`.',
            'Set last_verified on checked pages; `node {{MAP}}`.',
            '還剩什麼: 收工清單, verbatim.',
            'Option one stands the task down; `/clear` after, never before.',
            'Integration — {{PROFILE_LAND}}.',
            'Read the fankeel-land skill on entry: worktree.',
            'Gate: 收工, open, `record.js session` then retro, 暫停.',
            'Output: `node {{SUITE}} --session <id> --check` first; red stops.',
        ],
        when: [
            // archive-plan-1 (survey 2026-11-18): a deferred hands step keeps the plan current; its TODO archives it. land sits 58 under tests/render.test.js's 2670, so the long form lives in skills/fankeel-land.
            { when: 'land.archivePlan=true', text: 'A plan that chose an approach leaves a decision record behind, others a report; archived; the profile said so, no question, unless a step is deferred: its TODO archives it.' },
            { when: '!land.archivePlan', text: 'A plan that chose an approach leaves a decision record behind, others a report; then is archived, after asking.' },
            { when: 'land.archivePlan=cited', text: 'A plan that chose an approach leaves a decision record behind, others a report; then `archive.js --cited` on the plan and its design, no question, unless a step is deferred: its TODO archives it; its promote list goes in the gate.' },
        ],
        template: [
            '<sha> <subject>',
            '要求: <the ask, one line>',
            '做了什麼:',
            '  - <what someone can now do>',
            '為什麼這樣做: <the approach; what was given up>',
            '驗過・沒驗過: <checked; not checked>',
            '花費: <from record.js>',
            '還剩什麼: <what is left>',
            'suite: <suite.js line>',
            'ci: <ci-status.js line>',
            '紀錄: <filed: line>',
            'then AskUserQuestion',
        ].join('\n'),
    },
];

// Several rules name a script, and a script's path is only knowable at run time.
// Rules carry a token the caller substitutes rather than a path baked in here,
// so this module stays a plain data file with no idea where it is installed.
//
// What goes in is the caller's decision. `lib/render.js` substitutes
// `<plugin>/scripts/x.js` and states what `<plugin>` is once above the rules,
// because an installed plugin's root is about sixty characters and `audit` names
// three scripts — the same string three times, in the one block whose whole
// discipline is that it still gets read to the end.
// Two kinds, listed apart because a test depends on the difference. A script
// token's value is a path: the same string on every prompt, and `lib/render.js`
// has one for each. A render-time token's value is computed for the block being
// built and differs per stage, so no table can hold it.
const SCRIPT_TOKENS = {
    survey: '{{SURVEY}}',
    map: '{{MAP}}',
    ledger: '{{LEDGER}}',
    todoCheck: '{{TODO_CHECK}}',
    docsCheck: '{{DOCS_CHECK}}',
    docsAudit: '{{DOCS_AUDIT}}',
    residue: '{{RESIDUE}}',
    orient: '{{ORIENT}}',
    task: '{{TASK}}',
    commit: '{{COMMIT}}',
    await: '{{AWAIT}}',
    securityLocal: '{{SECURITY_LOCAL}}',
    suite: '{{SUITE}}',
};
// Filled by `lib/render.js` rather than by a path, because both depend on
// something only the running session knows: which stage comes next on this
// task's route, and what the project's profile answered for `land`.
const RENDER_TOKENS = {
    next: '{{NEXT}}',
    nextLabel: '{{NEXT_LABEL}}',
    profileLand: '{{PROFILE_LAND}}',
    designMockupClause: '{{DESIGN_MOCKUP_CLAUSE}}',
    designHandoff: '{{DESIGN_HANDOFF}}',
    planDir: '{{PLAN_DIR}}',
};
const TOKENS = Object.assign({}, SCRIPT_TOKENS, RENDER_TOKENS);

const NAMES = STAGES.map((s) => s.name);
// Trimmed as well as lowercased. A route arrives from a JSON file or a comma
// separated argument, and ` verify ` failing to be `verify` would be a route
// silently refused over a space nobody can see.
const byName = (name) => STAGES.find((s) => s.name === String(name || '').trim().toLowerCase()) || null;

// A route is the stages this particular task will go through, in order. Not
// every task is seven stages: a typo fix is `build, verify` and a documentation
// sweep is `survey, audit, land`, and pretending otherwise makes the progress
// indicator lie in both directions — a two-stage task looks permanently unfinished
// at 2/7, and a long one gets no credit for the stages it invented.
//
// The route is chosen per task rather than picked from a fixed menu, so the only
// thing enforced here is that every step is a stage this file knows, that no step
// repeats, and that `land` is last if it appears at all. Everything else is the
// caller's judgement, which is where it belongs.
const FULL_ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];

// Three classes, because the route was already choosable and nobody was
// choosing it. A route typed by hand is a decision made silently; a class is
// the same decision made out loud, which is what lets the user disagree with
// it before six stages of work hang off it.
//
// Two rules travel with them and are enforced by nothing here, because neither
// is checkable: when in doubt take the heavier one, and the ratchet is one-way
// — complexity found mid-task upgrades the route and says so, and nothing
// downgrades mid-task.
const CLASSES = {
    spike: {
        route: ['survey', 'build'],
        means: 'a feasibility question whose output is an answer. Anything built is labelled throwaway.',
    },
    bounded: {
        route: ['survey', 'design', 'build', 'verify', 'land'],
        means: 'a scoped change to a flow already in this repository. Design happens in chat: no spec or plan file — only a handoff.',
    },
    architectural: {
        route: FULL_ROUTE.slice(),
        means: 'a new subsystem, or a change to an interface something else depends on.',
    },
};

// Null for anything unrecognised. Defaulting to the long route would turn a typo
// into four extra stages, and defaulting to the short one would skip the gates.
function routeForClass(name) {
    const found = CLASSES[String(name || '').trim().toLowerCase()];
    return found ? found.route.slice() : null;
}

// The inverse. `task.js route` changes what a route is, and a class is the name
// of a route — so a record keeping the class it started with names a route it no
// longer has, and that sentence is injected on every prompt. Null for anything
// nobody presets, which leaves a record with no class rather than a wrong one;
// `lib/render.js` prints nothing when the field is absent.
function classForRoute(route) {
    const want = normaliseRoute(route);
    if (!want) return null;
    for (const name of Object.keys(CLASSES)) {
        const has = CLASSES[name].route;
        if (has.length === want.length && has.every((step, i) => step === want[i])) return name;
    }
    return null;
}

// entry-9 (docs/90-agent/judgements/2026-11-17-six-fixes-design.md, item 6b):
// what `judge.js open` writes for a /fankeel-ask with no task. Not a class in
// CLASSES — tests/route.test.js holds those to three, and `task.js start
// --class` must not take it — and `ask` is no stage in STAGES, so no
// stage.agents list can name it and hooks/guard.js never calls it controlled.
const ASK = {
    stage: 'ask',
    class: 'ask',
    means: 'one /fankeel-ask in a session with no task: the entry the Pane and judge.js record read; a task started later replaces it.',
};

function normaliseRoute(route) {
    if (!Array.isArray(route)) return null;
    const out = [];
    for (const step of route) {
        const found = byName(step);
        if (!found) return null;
        if (out.includes(found.name)) return null;
        out.push(found.name);
    }
    if (!out.length) return null;
    const land = out.indexOf('land');
    if (land !== -1 && land !== out.length - 1) return null;
    return out;
}

// Where this task is along its own route, one-based, or null when the stage is
// not on it. Null rather than a guess: a position invented for a stage the route
// does not contain would draw a progress bar out of nothing.
function positionIn(route, stage) {
    const steps = normaliseRoute(route) || FULL_ROUTE;
    const i = steps.indexOf(String(stage || '').toLowerCase());
    return i === -1 ? null : { step: i + 1, steps: steps.length };
}

// The stage after this one along the route, or null at the end. `land` has no
// successor by construction: what follows it is a new task, which is a decision
// rather than a transition.
function nextStage(name, route) {
    const steps = normaliseRoute(route) || FULL_ROUTE;
    const i = steps.indexOf(String(name || '').toLowerCase());
    if (i === -1 || i === steps.length - 1) return null;
    return steps[i + 1];
}

// A stage this file has never heard of still gets the always-on rules. The field
// is a free string on disk and an unknown value must degrade to less guidance,
// never to none.
//
// A substitution nobody supplied leaves its token in place rather than quietly
// dropping it. A rule reading `node {{SURVEY}}` is visibly broken; one reading
// `node ` is a command that fails somewhere else with no clue why.
// One substitution, three callers: a stage's rules, `init`'s, and the
// controller's, which passes its own tokens.
function substitute(rules, subs, tokens) {
    if (!subs) return rules;
    const map = tokens || TOKENS;
    let out = rules;
    for (const key of Object.keys(map)) {
        const value = subs[key];
        if (!value) continue;
        out = out.map((r) => r.split(map[key]).join(value));
    }
    return out;
}
// A design run in the session leaves nothing a stage agent can read: build's
// brain opens files, never this chat. So where the route goes straight from
// design to build, and build is controlled while design is not, design writes
// its approved shape where `previousHandoff` looks first. Not with plan
// between them: design.md is still its gate report, but the newer plan.md is
// what `previousHandoff` returns. Not a `when` rule: its condition is the route
// and a path, which no profile key carries, and every `when` key must be one.
const DESIGN_TO_BUILD = 'Before the gate, Write the approved output shape to `{{DESIGN_HANDOFF}}` — build\'s agent reads it, not chat.';
// docs/99-archive/2026-11-13-gate-first-try-design.md §2: option one is
// injected as the literal label — `Go to Plan`, cased the way lib/handoff.js
// stageWord cases it — so the first try has it right; hooks/gate.js fixing
// the case is the second line. Derived here rather than in lib/render.js so a
// caller passing only `{ next }` gets it too. Not a stage (the route's end,
// 'standing the task down'): a bare `Go to`, which lib/render.js endOfRoute
// turns into the wrap-up.
function nextLabelOf(next) {
    const name = String(next || '').trim().toLowerCase();
    return NAMES.includes(name) ? 'Go to ' + name.charAt(0).toUpperCase() + name.slice(1) : 'Go to';
}
// todo-10 (survey 2026-11-18): a problem met mid-stage went into a report with
// a promise to file it at land, and task-20261116T202620 lost five that way.
// The report now ends with a `found:` block whose items each name a TODO id;
// `task.js stage` refuses to leave while one names none (scripts/record.js
// foundGaps). Said where no per-prompt cap reaches: once at entry beside the
// report path (gateReportRule) for a stage the session runs. The per-prompt
// block had 11 characters left at survey and 8 at land (06785d682), and a
// controlled brain's brief sits at BRIEF_MAX, so it carries no copy.
const FOUND_RULE = 'A problem met on the way goes under a `found:` line in your report, one `- ` item each, ending in the TODO id it was filed as (`fankeel:fankeel-todo-writer` files one); `task.js stage` refuses to leave while an item names none.';
// R4 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): design
// injects only the rules of the segment design.md has reached. The segment
// comes off the markers lib/situation.js already parses for hooks/guard.js —
// no `confirmed:` in the last `## Situation` → situation; `confirmed:` and
// neither `direction:` nor `mockup: none|one` → direction; a direction and no
// mockup-review.md beside design.md → drawing; then review. A segment names
// its rules by their openings, so `byName('design').rules` stays the one
// list, and with no `subs.designSegment` rulesFor gives every rule as before.
// `mockup: none` never gets a review file, so drawing carries everything the
// gate needs too; it differs from review only by the mockup rule.
// DESIGN_TO_BUILD rides every segment: it is said only when build is
// controlled, and the build brain reads the file it names.
const DESIGN_SEGMENTS = ['situation', 'direction', 'drawing', 'review'];
const DESIGN_APPROACH = ['Name what would prove it done', 'Check the approach against', 'Two or more rows', 'Read the fankeel-design skill', 'Output:'];
const DESIGN_SEGMENT_RULES = {
    situation: { rules: ['`## Situation` confirmed', 'Read the fankeel-design skill'], mockup: false },
    direction: { rules: ['Read the fankeel-design skill'], mockup: true },
    drawing: { rules: DESIGN_APPROACH, mockup: true },
    review: { rules: DESIGN_APPROACH, mockup: false },
};
function designSegment(designText, reviewExists) {
    const situation = require('./situation.js');
    if (situation.situationProblem(designText)) return 'situation';
    const { mockup, direction } = situation.entryLines(designText);
    if (!direction && !(mockup && (mockup.kind === 'none' || mockup.kind === 'one'))) return 'direction';
    return reviewExists ? 'review' : 'drawing';
}
function segmentOf(found, subs) {
    if (!found || found.name !== 'design' || !subs) return null;
    const name = subs.designSegment;
    return typeof name === 'string' && DESIGN_SEGMENTS.includes(name) ? DESIGN_SEGMENT_RULES[name] : null;
}
function rulesFor(stage, subs, values) {
    const found = byName(stage);
    const v = values || profile.read(null, null).values;
    // A controlled design station has no agent that can Write or Edit a
    // mockup page — the researcher's only write is its own research file,
    // and the reader and reviewer in agentsFor('design') read only — so the
    // rule telling the brain to make one would ask for something it cannot
    // do. Filtered here, on a values copy, rather than in `holds`, which
    // only ever compares one key.
    const forWhen = (stage === 'design' && controlling('design', v)) ? { ...v, 'design.mockup': false } : v;
    const on = (list) => (list || []).filter((r) => holds(r.when, forWhen)).map((r) => r.text);
    const toBuild = found && found.name === 'design' && subs && subs.next === 'build' && subs.designHandoff
        && !controlling('design', v) && controlling('build', v) ? [DESIGN_TO_BUILD] : [];
    const seg = segmentOf(found, subs);
    const own = found ? (seg ? found.rules.filter((r) => seg.rules.some((p) => r.startsWith(p))) : found.rules) : [];
    const when = found && (!seg || seg.mockup) ? on(found.when) : [];
    const all = ALWAYS.concat(on(ALWAYS_WHEN), found ? own.concat(when, toBuild) : []);
    const filled = subs && subs.next && !subs.nextLabel ? Object.assign({}, subs, { nextLabel: nextLabelOf(subs.next) }) : subs;
    return substitute(all, filled);
}
// docs/90-agent/plans/2026-11-01-professor-ci-tiers-design.md §6. A stage the
// session runs itself left nothing at its handoff path, so the station's gate
// page (lib/gatereport.js reads that file) drew nothing and the phone had no
// report to show. Printed once at stage entry (scripts/task.js openingLines),
// never in `rules`: every stage's block sits within 50 characters of the 2400
// cap (tests/render.test.js). hooks/gate.js refuses the gate while the file is
// missing, which is what still holds after a compaction drops this line.
const GATE_REPORT_RULE = 'Before the gate, Write this stage\'s report to `{{HANDOFF}}`, ending in a `json gate` block holding the exact questions you then ask; the station\'s gate page reads it, and hooks/gate.js refuses a gate with no report there.';
// design 2026-11-27 gate-diagram-fix §4: the gate board's diamond. Said once at
// stage entry with GATE_REPORT_RULE, not in ALWAYS, which sits at the 2400 cap
// (tests/render.test.js).
const GATE_SHORT_RULE = 'A question may carry `short`, 1 to 20 characters, the decision the gate board\'s diamond shows; readGate refuses a longer one. Without it the board takes the clause between the last `，` and the closing `？` (after `|` when there is no `，`), cut to 19 plus `…` past 20. AskUserQuestion may leave `short` out.';
function gateReportRule(stage, values, file) {
    if (!file || controlling(stage, values)) return null;
    return (GATE_REPORT_RULE + ' ' + FOUND_RULE + ' ' + GATE_SHORT_RULE).split('{{HANDOFF}}').join(file);
}

// docs/03-decisions/2026-11-03-preanswered-gate.md. Said once at stage entry
// (scripts/task.js openingLines), never in `rules`, for GATE_REPORT_RULE's
// reason above. Two shapes: the handover stage — plan, or design on a route
// with no plan — is told its gate's four options; a stage this task
// pre-answered is told how its gate passes and what still stops.
// A pre-answered stage stores a pause label, or PREANSWER_RECOMMENDED: take
// the option its gate marks `(Recommended)` (2026-11-04: option one is not
// always the recommended one). Any other stored value — a record written
// before then, `verify=Land` — reads as PREANSWER_RECOMMENDED too.
const PREANSWER_RECOMMENDED = 'Recommended';
// docs/99-archive/2026-11-11-plan-handover-design.md §3: the plan gate
// (design's, on a route with no plan) is the one handover point. Its four
// options are fixed; hooks/resume.js writes the pre-answers and handoverAt
// when option one is taken. No second question.
const WORD = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
function handoverLabels(route) {
    const steps = normaliseRoute(route) || FULL_ROUTE;
    const stage = steps.includes('plan') ? 'plan' : 'design';
    const next = steps[steps.indexOf(stage) + 1] || null;
    const Next = next ? WORD(next) : '';
    return {
        stage, next,
        handover: 'Go to ' + Next + ' — 交棒，之後全部走 Recommended (Recommended)',
        each: 'Go to ' + Next + ' — 每站照問',
        stay: 'Stay in ' + WORD(stage),
        pause: '暫停 ' + WORD(stage),
    };
}
// answered-by-1: hooks/gate.js marks the answers it takes itself beside the
// stage's answer file; a report words each cited answer by that mark.
const ANSWERED_BY = ' Who answered: hooks/gate.js writes `<stage>-answer.by.json` beside the stage\'s answer file, one entry per question it answered itself (`answeredBy`: `handover`, `away` or `preanswer`), and takes the entry out when the question goes to the user. A report, a gate\'s plain lines, a `todo.js new` body or a 收工清單 note citing an answer with an entry writes 交棒代答 (`away`: 離開時代答; `preanswer`: 預答) and the option taken; with no entry the user answered, and it writes 你選了 — never 使用者答覆 for an answer the gate took.';
// handover-hands-1 (survey 2026-11-18): the wording follows the behaviour — a hands task is deferred, not waited for.
const HANDOVER_ASK ='This gate is the handover. Its options, in this order: `{{HANDOVER}}`, `{{EACH}}`, `{{STAY}}`, `{{PAUSE}}`. Option one hands the wheel over: every later gate and in-stage question takes its (Recommended) option, a question it cannot take is refused rather than left waiting, and push, deletions option one does not list, merge (unless `land.integration` is `merge`), launches, rule edits and edits to a file a neighbour claims are queued for the 收工清單. A `Dispatch: user` task is never waited for: its question takes `晚點做，記到收工清單 (Recommended)`, it becomes a 收工清單 item and a TODO entry, and the task still lands — the report says so, and never, in the report or an option, that build stops or waits for the user before it. Option one\'s description lists every `Delete:` path in the plan — the deletions the user approves with it, which then run unqueued; it may run past the 100-character cap to do so — or says 不刪任何檔 when the plan has none; hooks/gate.js refuses the gate while a `Delete:` path is missing from it. No other question about it.' + ANSWERED_BY;
const PREANSWER_HOLD = 'Pre-answered: this gate takes {{TAKES}} (task.js preanswer). Write the report and the gate as always, `(Recommended)` on exactly one option; hooks/gate.js answers it only when the gate asked is the report\'s `json gate` block — after the plan-gate handover or `task.js away` any other gate is refused, otherwise the user is asked, as with no option, or more than one, marked `(Recommended)`. Git push, deletions, launching programs (Start-Process, start, COM, Office) and edits to a file a neighbour claims: after the plan-gate handover or `task.js away` they are denied and queued for the 收工清單 (a path the handover question listed under `Delete:` runs; any other delete is still queued) — skip them and carry on; otherwise they stop at a permission prompt. Land\'s merge follows the profile\'s `land.integration`: `merge` lets `land.js merge` and `git merge main` into the branch run at land, and, after the handover or `task.js away`, this task\'s own `land.js clean --session <id>` once it proves the merge is in main; no answer, or another one, and the merge is queued like the rest. A means the spec and plan do not name — a new tool, a new file type — is not used: ask with AskUserQuestion mid-stage; after the handover or `task.js away` a single question with exactly one `(Recommended)` option is answered with it, and anything else is refused by hooks/gate.js — take the option you would recommend, record it with `task.js note "later: <the question> → <the option taken>"` for the 收工清單, and carry on.' + ANSWERED_BY + ' Under a stage agent, put this paragraph in its prompt.';
// docs/03-decisions/2026-11-05-away-entrance.md: printed at every stage entry
// (scripts/task.js openingLines), whether or not the task is pre-answered —
// the one move a controller makes when the user says they are leaving.
const AWAY_RULE = 'When the user says they are leaving, run `node {{TASK}} away --session {{SESSION}}` — every gate on the route, and every single-choice question with exactly one (Recommended) option, takes that option; any other question is refused rather than left waiting; push, deletions, merge (except `land.js merge` and `git merge main` at land under `land.integration: merge`), launches and edits to a file a neighbour claims are denied and queued for the list shown when they are back (a path the handover question listed under `Delete:` runs; any other delete is still queued). Never write that a gate passed, and never answer a gate yourself — hooks/gate.js does.';
function awayRule(taskScript, sessionId) {
    return AWAY_RULE.split('{{TASK}}').join(taskScript).split('{{SESSION}}').join(sessionId);
}
function preanswerRule(data) {
    const stage = String((data && data.stage) || '');
    const route = normaliseRoute(data && data.route) || FULL_ROUTE;
    const pre = data && data.preanswer && typeof data.preanswer === 'object' && data.preanswer.answers && typeof data.preanswer.answers === 'object' ? data.preanswer.answers : null;
    const mine = pre && typeof pre[stage] === 'string' ? pre[stage].trim() : '';
    if (mine) return PREANSWER_HOLD.split('{{TAKES}}').join(require('./handoff.js').PAUSE.test(mine) ? '`' + mine + '`' : 'the option whose label ends in `(Recommended)`');
    const asks = stage === 'plan' || (stage === 'design' && !route.includes('plan'));
    const later = route.slice(route.indexOf(stage) + 1);
    if (pre || !asks || !later.length) return null;
    const l = handoverLabels(route);
    return HANDOVER_ASK.split('{{HANDOVER}}').join(l.handover).split('{{EACH}}').join(l.each).split('{{STAY}}').join(l.stay).split('{{PAUSE}}').join(l.pause);
}
// judgement 2026-11-23-cli-plan-gate-no-handover: preanswerRule is said once
// at entry, and a compaction that dropped it left ALWAYS[0]'s plain
// `Go to <Next>` as the only option one in view. At the handover stage, on
// the same conditions as preanswerRule's handover branch, ALWAYS[0] names the
// handover label instead (lib/render.js rulesLines) — the room under the plan
// cap holds one label, not four; hooks/gate.js names all four when one is
// left out. Plan only: design's block, on a route with no plan, sat 20
// characters under its cap, so there the refusal alone carries the labels.
// Null elsewhere.
function handoverNextLabel(data) {
    const route = normaliseRoute(data && data.route) || FULL_ROUTE;
    if (data && data.preanswer && typeof data.preanswer === 'object') return null;
    const l = handoverLabels(route);
    return String((data && data.stage) || '') === 'plan' && l.stage === 'plan' && l.next ? l.handover : null;
}
// docs/99-archive/2026-11-16-away-stuck-design.md §2: the plan's
// `Delete:` paths the handover gate's option one has to list — the same
// list hooks/resume.js stores as preanswer.deletes. The report at the
// handover stage's handoff path (plan.md; design.md when there is none)
// names the plan on its first line, or failing that on a later
// `<path>.md — <n> tasks` line; a plan that
// is an index (lib/planindex.js isIndex) brings in every group plan its
// table links, relative to the index's own directory. Paths resolve against
// the session's checkout (lib/handoff.js baseFor). A file that cannot be
// read adds nothing, so the answer is [] rather than a throw.
// plan-5: a report whose first line is a heading (`# Plan — <task>`) names
// the plan further down; past the first line only a line of that report
// shape, `<path>.md — <n> tasks`, counts, so a `**Spec:**` path is not taken.
const PLAN_NAMED = /([^\s`'"()<>[\]]+\.md)\b/;
const PLAN_LINE = /([^\s`'"()<>[\]]+\.md)`?\s+—\s+\d+\s+tasks?\b/;
function planNamedIn(report) {
    const lines = String(report || '').split(/\r?\n/);
    const first = lines.find((l) => l.trim()) || '';
    const m = PLAN_NAMED.exec(first.replace(/^#+\s*/, ''));
    if (m) return m[1];
    for (const line of lines) {
        const n = PLAN_LINE.exec(line);
        if (n) return n[1];
    }
    return null;
}
function handoverDeletes(root, data) {
    const fs = require('node:fs');
    const path = require('node:path');
    const { handoffPath, baseFor } = require('./handoff.js');
    const { deletesOf } = require('./plantasks.js');
    const { isIndex, parseIndex } = require('./planindex.js');
    const read = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch (e) { return null; } };
    const stage = handoverLabels(data && data.route).stage;
    const reports = [handoffPath(root, data, stage)].concat(stage === 'design' ? [] : [handoffPath(root, data, 'design')]);
    let report = null;
    for (const file of reports) {
        if (report === null && file) report = read(file);
    }
    if (report === null) return [];
    const texts = [report];
    const named = planNamedIn(report);
    const base = baseFor(root, data) || root;
    if (named && base) {
        const plan = path.resolve(base, named);
        const text = read(plan);
        if (text !== null) {
            texts.push(text);
            if (isIndex(text)) {
                for (const g of parseIndex(text).groups) {
                    const t = g.plan ? read(path.resolve(path.dirname(plan), g.plan)) : null;
                    if (t !== null) texts.push(t);
                }
            }
        }
    }
    return [...new Set(texts.flatMap((t) => deletesOf(t)))];
}
function initRules(subs) {
    return substitute(INIT.slice(), subs);
}

// The skeleton for a stage, or null. Null rather than a default: a template for
// the wrong stage is worse than none, because it is followed.
function templateFor(name) {
    const stage = byName(name);
    return stage && stage.template ? stage.template : null;
}

// The controller's block, for a stage handed to a stage agent. For a stage on
// `stage.agents`'s list, `lib/render.js` injects this in place of the stage's
// own rules and shape: the session holding the gate dispatches, relays a path
// and asks, and the stage's rules reach the stage agent through `renderBrief`
// instead. docs/99-archive/2026-09-19-survey-brain-design.md §2.
//
// Its tokens are its own rather than more `TOKENS`: they are filled only here,
// and a stage rule that used one would ship it raw.
//
// There is no `advance` token any more. Baking the route's forward-next stage
// in at render time, before the stage agent has even run, let a route-back
// gate's option one disagree with what its label told the user: verify-3.md's
// own gate labelled option one `build (Recommended)` while verify's
// forward-next was `audit`, and the old rule would have run `stage audit`
// regardless of the label. `controlRules`' option-one rule now tells the
// controller to build the command from the label it just read instead, so
// nothing here substitutes `{{ADVANCE}}` any more — that entry, and the
// `next`/`advance` computation that fed it in `lib/render.js`'s
// `controlBlock`, were this change's own orphan and are gone, not kept
// speculatively for some other reader.
const CONTROL_TOKENS = { handoff: '{{HANDOFF}}', answer: '{{ANSWER}}', session: '{{SESSION}}' };
// Which stages are controlled is no longer a constant here: `lib/profile.js`'s
// `stage.agents` parses to an array of canonical stage names — `false` none,
// `true` `['survey']` for backward compatibility, `all` every stage, or a
// comma list — and `controlling`/`controlFor` read it from the caller's
// `values` rather than from a list only this file could change.
// The one thing a build, design, plan or verify agent asks of its controller: it may not commit, so it
// writes a commit file and returns `commit <file>` where a stage's end returns a
// report path. `scripts/commit.js` does the commit and prints the range.
// "Relay each <paths>: <range> line" was cut 2026-10-01: "what that printed, exactly" already says it, and the cap needed the room for the TODO-title rule.
// escape-1 (2026-10-19): "wait for it to return again" became "wait", to pay for the controller's "Write CJK directly." under the cap.
// nested-repo (2026-10-20): "in its paths' repo" — commit.js resolves paths from the repo it runs in; "If it returns" became "On" to pay for it.
const COMMIT_RULE = 'On `commit <file>`, run `node {{COMMIT}} "<file>"` in its paths\' repo; SendMessage it what that printed, exactly. No gate; wait.';
// A stage agent already in flight (`inflight` on the record, written by
// hooks/brief.js, cleared by hooks/gate.js). `data.inflight` holds one mark
// directly, or — once a build's groups run more than one brain at a time —
// an array; `marksOf` reads either shape the way `lib/registry.js`'s
// `inflights` reads a whole record. The dispatch line stays below every one
// of them: a mark left by an agent that died is only found out by SendMessage.
const marksOf = (raw) => (Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : []).filter((m) => m && typeof m === 'object');
const inflightRule = (stage, mark) => {
    const hasGroup = Number.isInteger(mark.group) && mark.kind !== 'close';
    return 'A ' + stage + ' stage agent is running'
        + (hasGroup ? ' for group ' + mark.group : '')
        + (typeof mark.agentId === 'string' && mark.agentId ? ' (`' + mark.agentId + '`)' : '')
        + ': SendMessage it the user\'s line; wait. Dispatch no other' + (hasGroup ? ' for that group' : '') + ' unless SendMessage says it\'s gone.';
};
// Build alone runs more than one brain at once: one per group `ledger.js
// groups` lists ready, dispatched together, prompt `build group <n>` in place
// of the bare `build` below. Once none is ready and every task is complete,
// one more Agent, prompt `build close`, is the only one that runs the fast
// suite and writes the gate. Wording here is kept to the two phrases Task 19
// quotes verbatim (`build group <n>`, `build close`) plus the two substrings
// tests/stages.test.js checks for. A stage's own part stays under STAGE_CAP
// (tests/inject-caps.test.js), so trim here before adding words.
const BUILD_GROUP_RULE = 'One Agent per ready `{{LEDGER}} groups` group, `build group <n>`; prompt `build close`, runs the suite, writes the gate.';
// Printed once at stage entry (scripts/task.js controllerLines), not in controlRules: the per-turn block is held to BLOCK_CAP (lib/render.js).
const LIST_RULE = 'Host task list (update_plan/TodoWrite): this stage\'s steps; build: one item per plan `## Task N:` title, ticked after each `commit.js:` line from `{{LEDGER}} --plan <f> show`.';
// A hand-back can be lost on the way — a SendMessage to a stopped agent showed
// `queued` and vanished twice on 2026-09-23 — so after anything is sent, the
// controller waits on the files instead: scripts/await.js, in the background.
// What to do on each of its results rides the line it prints. The controlled
// block is held to BLOCK_CAP (lib/render.js; tests/render.test.js),
// so trim here or in the gate/option-one rules before adding words anywhere else.
const AWAIT_RULE = 'After the dispatch, each SendMessage to an unwatched agent, and a no-path finish notification, run `node {{AWAIT}} --session {{SESSION}}` with Bash `run_in_background`, end your turn; never poll. Bash `description` `await: STAGE stage agent`, no `cd`.';
// gate-report §1 (docs/99-archive/2026-11-28-gate-report-design.md): a
// stage in profile `station.link` — all seven by default — prints only the
// lines await.js prints under a handoff: `gate page:` and `phone:` (both from
// lib/render.js gateLinks), or its one `station 沒開` line when no station
// answers; never the handoff path or the report. A stage taken off the list
// also prints the report's text above its gate. LINK_RULE is 77 characters
// against the old link rule's 70, REPORT_RULE 91 against 97, both counting
// the old rule's `Print a returned path` prefix. A controlled block, with
// station.link default or empty, is held to BLOCK_CAP (lib/render.js;
// pinned in tests/render.test.js).
const LINK_RULE = 'Print the `gate page:`/`phone:` lines, await\'s else injected, or `station 沒開`';
const REPORT_RULE = LINK_RULE + ' + report text';

// `values['station.link']` is normally the array lib/profile.js parses it to;
// a `values` built by hand without the key reads as the key's builtin.
function linked(stage, values) {
    const raw = values && values['station.link'];
    const list = Array.isArray(raw) ? raw : profile.parseValue('station.link', profile.KEYS['station.link'].builtin).value;
    return list.includes(String(stage || '').trim().toLowerCase());
}

// model-7: `stage.model.<stage>` names the brain's model; unset, survey,
// design and plan pass opus and the others none (tests/stages.test.js:1059).
// build renderResume was 2399 of 2400 with `no model.`; a set `model: sonnet`
// adds 7, paid for by dropping `subagent_type: ` from the dispatch line.
function brainModel(stage, values) {
    const set = values && values['stage.model.' + stage];
    if (typeof set === 'string' && set) return '`model: ' + set + '`.';
    return ['survey', 'design', 'plan'].includes(stage) ? '`model: opus`.' : 'no model.';
}

// neighbour-notify §A: a pause on a neighbour rides the stage-word rule's tail, not a rule of its own — lib/render.js HUMAN_ONLY drops that rule from machine turns, and `Any other answer` is pinned word for word (tests/stages.test.js:990). 72 characters; build renderResume was 2314 of 2400.
const controlRules = (stage, marks, values) => [
    'You are the controller for ' + stage + '. Write CJK directly. Do not do its work: dispatch, relay a path, ask. Name TODO entries by title, never by id.',
    // todo-5 (2026-10-07): the guard refuses this session's Edit, Write, and writing Bash/PowerShell
    // in a controlled stage, and a TODO kept as a note until down was
    // re-injected every prompt and lost its detail. A reader, not a second
    // brain: hooks/guard.js records every fankeel-brain dispatch here as the
    // stage's own agent. skills/fankeel/SKILL.md carries the rest.
    // todo-acceptance §1 (2026-11-28): the entry is three sections, not a
    // 完成條件 line; shorter, so under tests/render.test.js's 2400.
    'TODO wanted: reader checks it\'s new; implementer: `todo.js new` 要做的/驗收/不算完成, returns file; you run commit.js.',
    ...marks.map((mark) => inflightRule(stage, mark)),
    // A brain at high or xhigh effort is the same agent with `effort` on the
    // dispatch (probe 2026-10-15: the call's effort overrides the file's), sent
    // only after the user said yes. Two options, so hooks/resume.js never files
    // the answer as a stage gate's. The block sits under the 2400 cap.
    'Dispatch one Agent: `fankeel:fankeel-brain`, prompt `' + stage + '`, plus any new user instruction; ' + brainModel(stage, values) + ' Deep thought? AskUserQuestion first, two options; yes adds `effort: "high"`/`"xhigh"`.',
    ...(stage === 'build' ? [BUILD_GROUP_RULE] : []),
    ...(['build', 'design', 'plan', 'verify'].includes(stage) ? [COMMIT_RULE] : []),
    AWAIT_RULE.replace('STAGE', stage),
    // LINK_RULE or REPORT_RULE opens the path rule, at every controlled stage.
    (linked(stage, values) ? LINK_RULE : REPORT_RULE) + ', then read {{HANDOFF}}\'s last `json gate` block and call AskUserQuestion with `questions` copied verbatim; hooks/gate.js adds its `plain` lines to the card. A `relay-<id>.md` path: dispatch a fresh one, prompt plus it; no path: wait.',
    '`node {{TASK}} stage <word> --session {{SESSION}}`, or `node {{TASK}} down --session {{SESSION}}` for down/收工. Neighbour pause: `next` `等 <id8>：<why>`; run its `wait:` line.',
    'Any other answer: SendMessage that agent exactly `The user\'s answer is in {{ANSWER}}.`',
];
const CONTROL_TEMPLATE = ['<gate page: and phone: lines>', 'then AskUserQuestion'].join('\n');

// `values['stage.agents']` is normally the array `lib/profile.js` parses it
// to. A bare `true` is read the same way `parseValue` reads it — survey
// alone — for a `values` object built by hand rather than through `read`.
function controlling(stage, values) {
    const raw = values && values['stage.agents'];
    const list = Array.isArray(raw) ? raw : (raw === true ? ['survey'] : []);
    return list.includes(String(stage || '').trim().toLowerCase());
}

function controlFor(stage, values, subs, inflightRaw) {
    const name = String(stage || '').trim().toLowerCase();
    if (!controlling(name, values)) return null;
    const running = marksOf(inflightRaw).filter((m) => m.stage === name);
    return { rules: substitute(substitute(controlRules(name, running, values), subs), subs, CONTROL_TOKENS), template: CONTROL_TEMPLATE };
}

// The agents a stage agent may dispatch. It has no Workflow tool, so a stage that
// fans out does it with the Agent tool, up to the profile's `dispatch.inflight` in one response. Each kind
// of write has its own plugin agent (docs/99-archive/2026-10-02-docs-writer-design.md):
// the implementer on the model the task's own Dispatch line names, with `effort:`
// on the dispatch when that line names one, and the mutator and the mover on the
// profile's `dispatch.floor`, where no task names one.
const BRAIN_AGENTS = ['fankeel:fankeel-reader', 'fankeel:fankeel-reviewer'];
const STAGE_AGENTS = {
    survey: BRAIN_AGENTS.concat(['fankeel:fankeel-researcher']),
    design: BRAIN_AGENTS.concat(['fankeel:fankeel-researcher']),
    build: BRAIN_AGENTS.concat(['fankeel:fankeel-render-reviewer', 'fankeel:fankeel-fixer', 'fankeel:fankeel-writer', 'an implementer (`fankeel:fankeel-implementer`, with `effort:` set where the task Dispatch line names an effort, on the model named there, with `isolation: "worktree"`)']),
    verify: BRAIN_AGENTS.concat(['fankeel:fankeel-render-reviewer', 'fankeel:fankeel-verifier', 'fankeel:fankeel-fixer', 'a mutator (`fankeel:fankeel-mutator`, on the floor model your brief names, sent to apply a mutation, run the test and restore the file)']),
    audit: BRAIN_AGENTS.concat(['fankeel:fankeel-fixer', 'fankeel:fankeel-writer', 'a mover (`fankeel:fankeel-mover`, on the floor model your brief names, sent to move a file or run a git write)']),
    land: BRAIN_AGENTS.concat(['a retro (`fankeel:fankeel-retro`, only when your brief says the user picked 匯出)', 'a mover (`fankeel:fankeel-mover`, on the floor model your brief names, sent to move a file, merge or clean up)']),
};
function agentsFor(stage) {
    return STAGE_AGENTS[String(stage || '').trim().toLowerCase()] || BRAIN_AGENTS;
}

// The `<plugin>` resolution rules, the one definition. Ten SKILL.md files
// carried them as three bullets in four drifting wordings (judgement
// 2026-11-04, S3). lib/render.js prints this beside a stage agent's skill
// read; skills/fankeel/SKILL.md's `## Script paths` says it word for word
// (tests/plugin-path.test.js). 300 characters at most: the plan brief sits
// nearest BRIEF_MAX. Not in the per-prompt block, which sits at BLOCK_CAP.
const PLUGIN_PATH = 'Resolve every script a skill names against `<plugin>` alone — never the working directory, a home directory or a copy found by name. Where the registry root\'s `package.json` names `fankeel`, run the working tree\'s scripts. A missing script stops the stage: name the path you resolved.';

module.exports = { gateReportRule, GATE_SHORT_RULE, preanswerRule, handoverNextLabel, handoverLabels, handoverDeletes, awayRule,PREANSWER_RECOMMENDED,LIST_RULE, ALWAYS, ALWAYS_WHEN, PLUGIN_PATH, holds, INIT, INIT_TEMPLATE, initRules, STAGES, NAMES, TOKENS, SCRIPT_TOKENS, RENDER_TOKENS, FULL_ROUTE, CLASSES, ASK, byName, nextStage, normaliseRoute, positionIn, routeForClass, classForRoute, rulesFor, designSegment, DESIGN_SEGMENTS, DESIGN_SEGMENT_RULES, templateFor, controlFor, controlling, linked, agentsFor };
