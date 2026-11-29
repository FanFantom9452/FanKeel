'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { skillFiles, main } = require('../scripts/input-check.js');

// A ratchet, not a target: each cap is the size measured on 2026-11-04 after
// the skill slim (`node scripts/input-check.js --skills`), rounded up to a
// multiple of 100. `fankeel` was capped at 44100 until 2026-11-08, when the
// moves in docs/99-archive/2026-11-08-skill-slim-detail-design.md took it
// to the size measured then, rounded up the same way; the 30000 bar was not
// pursued (the design keeps all 18 rules). So a skill can shrink freely and cannot
// grow unnoticed. Slimming lowers the number in the same change; growing past
// it is a decision, made by raising it here. One per skill: a shared fallback
// let the smallest skill grow fifteen-fold unnoticed. 11-14 todo-sweep：plan 版本章、設計走查、sources: 規則 — five caps raised ahead of the skill edits that need them.
const CAPS = {
    'fankeel': 39500, // measured after the 2026-11-08 slim moves (skill-slim-detail-design); raised by the TODO title format line (11-13 todo-gap), then the ask: 切回 paragraph (11-16 branch-gap E), then dispatch.workflow's fan-out lines (11-16)
    'fankeel-build': 48400, // raised by the ## 共用介面 table in the split-plan paragraph (11-12 todo-batch C), then the TODO title and description format in the new-ask route (11-13 todo-gap), then design.md handed to the render review (11-14 todo-sweep：設計走查), then the task tier baseline, the task check step, the red-check round rules and two ## Output lines (11-16 task-check D), then the neighbour-pause line in ## Output (11-16 neighbour-notify), then raised by the two review checks in Part 3 (build-22, 11-25 todo-patrol J), then the one-commit-per-plan-task --req rule in step 6 (11-28 pm-station R ids), then the fix-round-with-no-plan sentence in step 6 (build-23, 11-29 todo-patrol K1)
    'fankeel-survey': 27200,//raised by the ## Screens kind: bullet in the user map (11-09 screen-jobs), then the do-now title line paragraph (11-10 todo-patrol-3), then the nature: bullet (11-10 design-rules-by-nature), then the why.js line in the history lens (11-10 why-and-followup), then the ## Scale bullet, the scale: report line and the touched exports sentence (11-24 todo-patrol-5 C), then the doc differs: template line (R5, 11-29 handoff-sweep C)
    'fankeel-land': 34900,// raised by the base-red paragraph (land-14), then the background full suite (neighbour-wait, 2026-11-10), then the land.archivePlan cited sentence (11-10), then the **Processes.** paragraph for land.js clean (11-11 land-close-residue) and its printed lines (audit), then the worktree land order (11-13 todo-patrol-three), then the TODO title format line (11-13 todo-gap), then the tune.js serve kind and the plugin-only left line in **Processes.** (11-15 stall-watch), then the rejected.js list/filter/add steps in the retro paragraph (11-15 todo-sweep C retro-2), then the off-base, push-by-distance and snapshot-tag paragraphs in step 6 (11-16 branch-gap E), then the load-rerun and version.js-copy lines (11-16 retro-all), then the notify: lines at stand down (11-16 neighbour-notify), then the **Handed over.** paragraph and land.js release in the worktree order (11-16 handover-land), then the stage agent's land gate waiting on task.js land (11-17 station-react), then raised by the process-tree close and the cite-check --retro step (land-21, retro-3, 11-25 todo-patrol G)
    'fankeel-audit': 24600,// 2026-11-10: + `## Moving one bucket` (docs-move.js --bucket); 11-12: + the stale flow regions row (todo-batch I flows); 11-14: + the --reject step and the rejected brief line (todo-sweep B); 11-24: + the --sweep/--dry-run sentence in the residue section (todo-patrol-5 C), then raised by the last-findings paragraph and the rule-pair report (audit-15, dedup-1, 11-25 todo-patrol J)
    'fankeel-plan': 21200,// raised by the group caps, owns and ## 共用介面 rules in the split section (11-12 todo-batch C), then the **Planned at:** and **Flows:** rules (11-14 todo-sweep：plan 版本章), then the `## Commands a hook stops` section, then the index-owner, unknown-dependency and build-order batch rules (11-27 gate-diagram-fix A), then the R-id Covers line and Coverage table rules (11-28 pm-station R ids); lowered when the split section moved to split.md (11-29 handoff-sweep B, design R3)
    'fankeel-verify': 21000, // raised by one evidence row per design flow (11-14 todo-sweep：設計走查), then the upstream cold-read rule (11-24 handoff-upstream D), then raised by the mockup-match paragraph (render-12, 11-25 todo-patrol K), then the R | 主張 | 證據 evidence table and the Covers line in the verifier brief (11-28 pm-station R ids)
    'fankeel-design': 12900, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查), then the three-step Widths order with design.phone and the read-at-design paragraph (11-19 patrol-2 G); lowered when gate A moved to direction.md and the Widths steps became one phone sentence (11-19 design-entry-gate D), then the upstream cold-read rule (11-24 handoff-upstream D), then the flow entry-screen sentence (11-25 pane-todo-flow-entry B), then the costliest: trade-off line (judgement 2026-11-26-threads-useeffect-taste); lowered when step 3, the mockup, moved to mockup.md (11-27 station-v3 J, judgement 2026-11-24-workflow-users-first:171), then the R<n> promise-id paragraph (11-28 pm-station R ids)
    'fankeel-init': 14500, // raised by the TODO title format line (11-13 todo-gap), then the rejected.js list/filter/add steps for the slimmer in step 7 (11-15 todo-sweep C retro-2)
    'fankeel-ask': 14400, // raised by the open-ended-question paragraph in step 1 (11-08 altitude); +station: line (11-09 patrol); + the sources: rule, seen.js find before fetching an account (11-14 todo-sweep：sources: 規則); + the workflow line (11-16 dispatch.workflow), then the upstream cold-read rule (11-24 handoff-upstream D), then the pasted-images step and the image description rule in step 1 (11-24 todo-patrol-5 A2), then the several-questions section (11-25 todo-patrol D ask-5)
    'fankeel-explain': 4700,
    'fankeel-weekly': 10900,
    'fankeel-retro-all': 5400, // raised by the rewrite-cause paragraph and report line (11-13 retro-1)
    'fankeel-upgrade': 2100,
    'fankeel-phone': 1000,
    'fankeel-station': 1600,
    'fankeel-stall': 2300, // new skill, measured about 2218 B with the how-many sentence (11-15 stall-watch)
};

test('input-check --skills lists every stage skill with its size', () => {
    const root = path.join(__dirname, '..');
    const list = skillFiles(root);
    assert.ok(list.length >= 13, 'found ' + list.length);
    for (const s of list) assert.ok(s.bytes > 0 && s.lines > 0 && s.tokens > 0, s.file);
    const out = main(['--root', root, '--skills']).text;
    assert.match(out, /skills\/fankeel-build\/SKILL\.md/);
});

test('every SKILL.md has its own byte cap, and none grows past it', () => {
    const list = skillFiles(path.join(__dirname, '..'));
    const names = list.map((s) => path.basename(path.dirname(s.file))).sort();
    assert.deepEqual(names, Object.keys(CAPS).sort(), 'a skill with no cap of its own, or a cap for no skill');
    for (const s of list) {
        const name = path.basename(path.dirname(s.file));
        assert.ok(s.bytes <= CAPS[name], name + ' is ' + s.bytes + ' bytes, cap ' + CAPS[name]);
    }
});

test('design step 3 lives in mockup.md, and SKILL.md points at it once', () => {
    const dir = path.join(__dirname, '..', 'skills', 'fankeel-design');
    const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    assert.ok(fs.existsSync(path.join(dir, 'mockup.md')), 'no skills/fankeel-design/mockup.md');
    const step = fs.readFileSync(path.join(dir, 'mockup.md'), 'utf8');
    assert.match(step, /^---\r?\nstatus: current\r?\n/);
    assert.match(skill, /### 3\. The mockup — frontend work only/);
    assert.equal(skill.split('[mockup.md](mockup.md)').length - 1, 1, 'one pointer to mockup.md');
    for (const head of [
        '**Flow before screens.**',
        '**First piece, then the rest.**',
        "**The mockup is built from the project's own parts**",
        '**Widths follow the project.**',
        '**Before the gate, the page can be tuned block by block.**',
        '**A review before the gate.**',
        '**One way through the gate.**',
    ]) {
        assert.ok(step.includes(head), 'mockup.md lacks ' + head);
        assert.ok(!skill.includes(head), 'SKILL.md still holds ' + head);
    }
});

test('the plan split section lives in split.md, and SKILL.md points at it once', () => {
    const dir = path.join(__dirname, '..', 'skills', 'fankeel-plan');
    const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    assert.ok(fs.existsSync(path.join(dir, 'split.md')), 'no skills/fankeel-plan/split.md');
    const step = fs.readFileSync(path.join(dir, 'split.md'), 'utf8');
    assert.match(step, /^---\r?\nstatus: current\r?\n/);
    assert.match(skill, /## Splitting a plan that will not fit/);
    assert.equal(skill.split('[split.md](split.md)').length - 1, 1, 'one pointer to split.md');
    for (const head of [
        '**Each group has its own writer.**',
        "A row's `owns` cell is the only place",
        '`<stem>-2-index.md`',
        'Then one reviewer per group plan',
    ]) {
        assert.ok(step.includes(head), 'split.md lacks ' + head);
        assert.ok(!skill.includes(head), 'SKILL.md still holds ' + head);
    }
});
