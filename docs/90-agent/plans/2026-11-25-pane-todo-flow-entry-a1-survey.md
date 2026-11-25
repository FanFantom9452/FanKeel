---
status: design-intent
task: task-20261125T080438
---

# Pane TODO 分頁 — A1 survey 讀法 Implementation Plan

**Goal:** 一個不碰檔案系統的 `hooks/pane-survey.ts`，把 survey 報告與 TODO 條目檔的文字讀成 Pane 的 TODO 分頁（A2）要畫的資料。
**Architecture:** Pane 的 mod 不能 require `lib/`（hooks/pane-gate.ts:1-3），所以 station 與 lib 的讀法在這裡重寫一份：TODO 列照 station-ui/src/components/GatePage.tsx:213-271 `gateTodosOf`，結論、class、route 與三個計數照 lib/gatereport.js:61-150 `parseReport` 的 survey 規則，`reads:` 照 lib/handoff.js:831-843 `readsOf`，條目檔照 lib/todo.js:349-360 `parse` 與 lib/docs.js:424 `frontmatter`。tests/pane-survey.test.js 把每一條釘在它抄的那段程式上，做法同 tests/pane-gate.test.js。
**Tech Stack:** Node >=22.13（package.json `engines`），hooks 是 Node 直接載入的 `.ts`（只用可抹除的型別語法），測試是 `node:test` + `node:assert/strict`，沒有任何依賴。
**Spec:** ../records/task-20261125T080438/design-2.md

**Planned at:** 16f9c2c97

本組只做 index 的 §1（survey 報告與 TODO 檔的讀法）；index：2026-11-25-pane-todo-flow-entry-index.md。

## Global Constraints

- hooks 的 `.ts` 不能 require `lib/`：引擎載不到它，規則要抄一份並由測試釘住（hooks/pane-gate.ts:1-3，tests/pane-gate.test.js）。`hooks/pane-survey.ts` 只有純函式，不讀檔、不碰 `$`、不 import 任何東西。
- 只用 Node 能直接抹掉的 TypeScript 語法：`type`、型別註記、`as const`；不用 `enum`、`namespace`、參數屬性（hooks/pane-gate.ts 的寫法）。
- hooks 的排版：兩格縮排、不加分號、單引號（hooks/pane-gate.ts）；tests 的排版：`'use strict';`、四格縮排、分號（tests/pane-gate.test.js、tests/pane-picks.test.js）。
- 測試用 `pathToFileURL(path.join(__dirname, '..', 'hooks', '<name>.ts')).href` 動態 import（tests/pane-gate.test.js:10）；暫存目錄只從 `tests/tmp.js` 拿（tests/tmp.js:27），不用系統 temp 以外的路徑。
- 不加依賴：plugin 沒有 dependencies（package.json；lib/docs.js:422-423「A real parser would be a dependency, and this plugin has none」）。
- `reads:` 最多 8 行（lib/render.js:758 `at most 8 lines`）。
- 重畫預算：Pane 每 250 ms 重畫，survey 塊一次不得超過 5 ms（design-2.md `## Situation` 的 budget 行）；快取是 A2 的事，本組只保證一次解析遠低於它。
- 實作者只跑自己的測試檔 `node --test tests/pane-survey.test.js`，不跑整套。

## Risks

- `parseReport` 的結論是「第一行散文」，而盤點型報告（docs/90-agent/records/task-20261124T130719/survey.md:1）第一行是 `> fankeel map — …` 引文，lib 照樣把它當結論 — Task 1 — 照抄並用測試釘住與 lib 相同；不修，寫進 notes 交給 A2／後續決定。
- 真的紀錄檔可能被搬動或改名，測試讀不到 — Task 1 — 測試開頭先 `assert.ok(fs.existsSync(...))`，失敗時訊息就是那個路徑。
- GatePage.tsx 的 `ROW`／`DO_NOW` 若改寫成跨行或換變數名，抽原始碼的釘子會抓不到 — Task 1 — 抽不到時 `assert.ok(theirs, ...)` 直接紅，不會默默通過。
- TODO 條目檔可能被關閉或封存，內容會變 — Task 2 — 測試不讀 docs/90-agent/todo/docs-23.md 本檔，用照抄進測試的那份文字。

## Task 1: survey 報告 → `Survey`

**Flows:** none — 本組不畫畫面，A2 認領 F1、F2。

**Files:**
- Modify: `hooks/pane-survey.ts` — 新檔：型別 `Survey`、`SurveyTodo`、`TodoEntry`，`surveyName`、`parseSurvey`、`countOf`，以及給測試釘的 `ROW`、`DO_NOW`、`VERDICTS`
- Test: `tests/pane-survey.test.js`
- Read: `station-ui/src/components/GatePage.tsx` — :221-271 的 `VERDICTS`、`bare`、`ROW`、`DO_NOW`、`todoRowOf`、`gateTodosOf`，照抄
- Read: `lib/gatereport.js` — :22-25 `GATE_BLOCK`、`KEY`、`PROSE`，:41 survey 的 `KEYS`，:61-150 `parseReport`，照抄並在測試裡比對
- Read: `lib/handoff.js` — :148-166 `fileFor`／`handoffPath`（`surveyName` 對照的檔名），:831-843 `readsOf`
- Read: `tests/pane-gate.test.js` — 釘規則的測試寫法
- Read: `tests/tmp.js` — 暫存目錄
- Read: `docs/90-agent/records/task-20261124T130719/survey.md` — 有 `- do now：` 的盤點報告，13 條 do now
- Read: `docs/90-agent/records/task-20261125T080438/survey-2.md` — 沒有 do now 的 bounded 報告

**Interfaces:**
- Consumes: none
- Produces: `surveyName(names: string[]): string | null`；`parseSurvey(text: string): Survey`；`type Survey = { picks: SurveyTodo[]; groups: { name: string; rows: SurveyTodo[] }[]; conclusion: string; cls: string; next: string; reads: { path: string; why: string }[]; counts: { notFound: number; unknown: number; skipped: number } }`；`type SurveyTodo = { id: string | null; title: string; why: string; verdict: 'now' | 'ask' | 'wait' | 'keep' | 'other' }`；另有 `countOf(value: string | undefined): number`。`groups[].name` 是報告裡 `## ` 段名原字（`Ready`、`Needs a decision`、`Blocked`、`Watch`），翻成畫面上的字是 A2 的事；`next` 在 `route: unchanged` 時是 `''`，其餘是 `route:` 後面的原文。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加跑測試。

1. Write the failing test. 新檔 `tests/pane-survey.test.js`：

In `tests/pane-survey.test.js`, the whole new file:

```js
'use strict';
// docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-a1-survey.md: hooks/pane-survey.ts reads a survey report and a
// TODO entry for the Pane's TODO tab. The engine cannot require lib/, so each rule is pinned here to the code it copies.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const handoff = require('../lib/handoff.js');
const { parseReport } = require('../lib/gatereport.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-survey.ts')).href);
const PATROL = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261124T130719', 'survey.md');
const BOUNDED = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261125T080438', 'survey-2.md');
const UI = path.join(ROOT, 'station-ui', 'src', 'components', 'GatePage.tsx');
const read = (file) => {
    assert.ok(fs.existsSync(file), 'fixture moved: ' + file);
    return fs.readFileSync(file, 'utf8');
};

test('surveyName finds the file handoffPath names, on a first and a later lap', async () => {
    const { surveyName } = await load();
    const first = { started: '2026-10-10T20:33:51.000Z', stage: 'survey', moves: [['survey', 1, 0]] };
    const again = Object.assign({}, first, { moves: [['survey', 1, 0], ['design', 2, 0], ['survey', 3, 0]] });
    for (const data of [first, again]) {
        const name = path.posix.basename(handoff.handoffPath('F:/proj', data, 'survey'));
        assert.equal(surveyName(['context.md', 'survey-pending.json', name, 'design.md']), name);
    }
    assert.equal(surveyName(['survey.md', 'survey-2.md', 'survey-10.md']), 'survey-10.md');
    assert.equal(surveyName(['survey-2.md', 'survey.md']), 'survey-2.md');
    assert.equal(surveyName(['survey-pending.json', 'survey-2-pending.json', 'surveyor.md', 'survey-g1.md']), null);
    assert.equal(surveyName([]), null);
});

test('ROW, DO_NOW and the verdict words are GatePage.tsx\'s', async () => {
    const m = await load();
    const ui = read(UI);
    const src = (name) => {
        const got = new RegExp('^const ' + name + ' = /(.+)/;$', 'm').exec(ui);
        assert.ok(got, 'GatePage.tsx has no one-line `const ' + name + ' = /…/;`');
        return got[1];
    };
    assert.equal(m.ROW.source, src('ROW'));
    assert.equal(m.DO_NOW.source, src('DO_NOW'));
    const verdicts = /^const VERDICTS = (.+)$/m.exec(ui);
    assert.ok(verdicts, 'GatePage.tsx has no one-line VERDICTS');
    assert.deepEqual(m.VERDICTS.map((v) => v[0]), [...verdicts[1].matchAll(/\['([^']+)', '\w+'/g)].map((x) => x[1]));
});

test('the patrol report: 13 do-now picks in the do-now line order, the other 43 under their headings', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(read(PATROL));
    assert.deepEqual(s.picks.map((t) => t.id), ['ask-4', 'audit-14', 'design-19', 'handoff-6', 'land-20', 'mobile-1', 'render-11',
        'station-116', 'station-ui-10', 'station-ui-12', 'station-ui-23', 'survey-8', 'todo-11']);
    assert.deepEqual(s.picks[0], { id: 'ask-4', title: 'ask 截圖｜事後查不回', why: '抽圖用 open 旗標還是新 verb，判決留給 design 定', verdict: 'now' });
    assert.deepEqual(s.picks[1], { id: 'audit-14', title: 'audit 技能｜沒提 sweep', why: 'skills/fankeel-audit/SKILL.md:90 的 residue 段沒有 --sweep 與 --dry-run', verdict: 'now' });
    assert.equal(s.picks[7].title, '/phone/attach｜沒人呼叫');
    assert.deepEqual(s.groups.map((g) => [g.name, g.rows.length]), [['Ready', 2], ['Needs a decision', 5], ['Blocked', 8], ['Watch', 28]]);
    assert.deepEqual(s.groups[0].rows[0], { id: 'pane-21', title: 'Pane｜Desktop 實機沒點過', why: '要你在 Desktop 上親手點', verdict: 'ask' });
    assert.deepEqual(s.groups[2].rows[0], { id: 'audit-1', title: 'Trovara 文件｜等新機器再搬', why: '等使用者換新機器（重蓋日期）', verdict: 'wait' });
    assert.deepEqual(s.groups[3].rows[0], { id: 'audit-10', title: '測試｜serve 重啟測試偶發紅', why: '', verdict: 'keep' });
    assert.equal(s.cls, 'architectural');
    assert.match(s.next, /^6 stages: /);
    assert.deepEqual(s.counts, { notFound: 2, unknown: 2, skipped: 1584 });
    assert.equal(s.reads.length, 7);
    assert.deepEqual(s.reads[0], { path: 'docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md', why: '截圖留存的完整規格，以第二節為準' });
});

test('the bounded report: no TODO rows, its first line is the conclusion, route unchanged gives no next', async () => {
    const { parseSurvey } = await load();
    const text = read(BOUNDED);
    const s = parseSurvey(text);
    assert.deepEqual(s.picks, []);
    assert.deepEqual(s.groups, []);
    assert.equal(s.conclusion, text.split(/\r?\n/)[0]);
    assert.equal(s.cls, 'bounded');
    assert.equal(s.next, '');
    assert.deepEqual(s.counts, { notFound: 1, unknown: 3, skipped: 1584 });
    assert.equal(s.reads.length, 8);
    assert.deepEqual(s.reads[0], { path: 'docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md', why: '判決的 pick 與 Summary，兩刀的做法、行數與測試名' });
});

test('conclusion, class, route and the three counts read what parseReport reads', async () => {
    const { parseSurvey, countOf } = await load();
    const odd = ['> quoted first', 'source: git', '', '結論在這裡。', 'class: bounded', 'skipped: none', 'class: architectural — 後寫的算', 'route: unchanged'].join('\n');
    for (const text of [read(PATROL), read(BOUNDED), odd]) {
        const ours = parseSurvey(text);
        const theirs = parseReport('survey', text);
        assert.equal(ours.conclusion, theirs.conclusion || '');
        assert.equal(ours.cls, String(theirs.class || '').trim().split(/\s+/)[0]);
        assert.equal(ours.next, /^unchanged\b/.test(String(theirs.route || '').trim()) ? '' : String(theirs.route || '').trim());
        assert.deepEqual(ours.counts, { notFound: countOf(theirs.notFound), unknown: countOf(theirs.unknown), skipped: countOf(theirs.skipped) });
    }
    assert.equal(parseSurvey(odd).cls, 'architectural');
});

test('countOf: none is 0, a leading number is that number, else the items between ； or 、', async () => {
    const { countOf } = await load();
    assert.equal(countOf(undefined), 0);
    assert.equal(countOf(''), 0);
    assert.equal(countOf('none'), 0);
    assert.equal(countOf('無'), 0);
    assert.equal(countOf('沒有（全讀到）'), 0);
    assert.equal(countOf('沒有宣告的 a'), 1);
    assert.equal(countOf('1584 個檔沒有宣告規則；3 個超過上限'), 1584);
    assert.equal(countOf('`pane-survey`（要新建的測試檔）'), 1);
    assert.equal(countOf('甲；乙；丙'), 3);
    assert.equal(countOf('69d3790a 有沒有跑過扇出；mobile-1 相鄰的是哪個 a.m-btn'), 2);
    assert.equal(countOf('judge.images、phone/attach 都沒有宣告（前者還沒做）'), 2);
});

test('reads are readsOf\'s lines, at most 8, split at the first em dash', async () => {
    const { parseSurvey } = await load();
    const dir = tmp('pane-survey-');
    const nine = ['結論。', '', 'reads:', 'old.md — 被後面的蓋掉', '', 'reads:', ...Array.from({ length: 9 }, (_, i) => '- f' + i + '.md — 原因 ' + i), 'bare.md', '', '```json gate', '{}', '```'].join('\n');
    for (const text of [read(PATROL), read(BOUNDED), nine, '沒有 reads 的報告']) {
        const file = path.join(dir, 'survey.md');
        fs.writeFileSync(file, text);
        const ours = parseSurvey(text).reads.map((r) => (r.why ? r.path + ' — ' + r.why : r.path));
        assert.deepEqual(ours, handoff.readsOf(file).slice(0, 8));
    }
    assert.deepEqual(parseSurvey(nine).reads[0], { path: 'f0.md', why: '原因 0' });
});

test('GatePage.test.tsx\'s odd rows read the same here: a named title with no row, no verdict, an unknown verdict', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(['- do now：`沒有這列`；有一列', '', '## Ready', '- a-1 有一列 — do now', '- b-2 沒結論的列', '- c-3 怪結論 — 證據 — maybe later'].join('\r\n'));
    assert.deepEqual(s.picks, [
        { id: null, title: '沒有這列', why: '', verdict: 'now' },
        { id: 'a-1', title: '有一列', why: '', verdict: 'now' },
    ]);
    assert.deepEqual(s.groups, [{ name: 'Ready', rows: [
        { id: 'b-2', title: '沒結論的列', why: '', verdict: 'other' },
        { id: 'c-3', title: '怪結論', why: '證據', verdict: 'other' },
    ] }]);
    assert.deepEqual(parseSurvey(''), { picks: [], groups: [], conclusion: '', cls: '', next: '', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } });
});

test('one parse of the 180-line patrol report stays far under the 5 ms redraw budget', async () => {
    const { parseSurvey } = await load();
    const text = read(PATROL);
    parseSurvey(text);
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 50; i++) parseSurvey(text);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 50;
    assert.ok(ms < 5, ms.toFixed(3) + ' ms a parse');
});
```

2. Run it and watch it fail:

```
node --test tests/pane-survey.test.js
```

Expected: every test fails at `load()` — `hooks/pane-survey.ts` does not exist (`ERR_MODULE_NOT_FOUND`).

3. Write the minimal implementation. 新檔 `hooks/pane-survey.ts`：

In `hooks/pane-survey.ts`, the whole new file:

```ts
// Reading a task's survey report and one TODO entry file, for the Pane's TODO tab
// (docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-a1-survey.md). The engine cannot require lib/ or
// station-ui/, so the rules are written again here and tests/pane-survey.test.js pins each one to the code it
// copies: the TODO rows to station-ui/src/components/GatePage.tsx gateTodosOf, the conclusion, class, route
// and counts to lib/gatereport.js parseReport, the reads to lib/handoff.js readsOf, the entry to lib/todo.js parse.
// Pure: no fs, no `$`; the mod reads the files and caches by mtime and size.

export type SurveyTodo = { id: string | null; title: string; why: string; verdict: 'now' | 'ask' | 'wait' | 'keep' | 'other' }
export type Survey = {
  picks: SurveyTodo[]
  groups: { name: string; rows: SurveyTodo[] }[]
  conclusion: string
  cls: string
  next: string
  reads: { path: string; why: string }[]
  counts: { notFound: number; unknown: number; skipped: number }
}
export type TodoEntry = { id: string; title: string; description: string; state: string; label: string; group: string; done: string; body: string[] }

// lib/handoff.js fileFor names the first lap `survey.md` and the n-th `survey-<n>.md`; the newest lap is the one shown.
export function surveyName(names: string[]): string | null {
  let best: string | null = null
  let lap = 0
  for (const name of names) {
    const m = /^survey(?:-(\d+))?\.md$/.exec(name)
    if (!m) continue
    const n = m[1] ? Number(m[1]) : 1
    if (n > lap) {
      lap = n
      best = name
    }
  }
  return best
}

// GatePage.tsx VERDICTS, ROW, DO_NOW and bare. `needs the user` is `ask` here; the words a verdict is drawn
// with are the Pane's (hooks/pane-lang.ts), not the station's.
export const VERDICTS = [['do now', 'now'], ['needs the user', 'ask'], ['waiting on', 'wait'], ['keep', 'keep']] as const
export const ROW = /^- ([a-z][a-z0-9-]*-\d+) (.+)$/
export const DO_NOW = /^- do now[：:]\s*(.+)$/
const bare = (s: string): string => s.split('`').join('').trim()

// GatePage.tsx todoRowOf: `- <id> <title> — <evidence> — <verdict>`. A waiting row's why is 等 and its
// condition; any other takes the verdict's closing （…）, else the evidence.
function rowOf(line: string): SurveyTodo | null {
  const m = ROW.exec(line.trim())
  if (!m) return null
  const parts = m[2].split(' — ')
  const last = parts.length > 1 ? parts[parts.length - 1].trim() : ''
  const v = VERDICTS.find(([k]) => last.startsWith(k))
  const paren = /（([^）]*)）\s*$/.exec(last)
  const why = v && v[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1] : bare(parts.slice(1, -1).join(' — '))
  return { id: m[1], title: bare(parts[0]), why, verdict: v ? v[1] : 'other' }
}

// GatePage.tsx gateTodosOf: the do-now line's titles in its order on top, matched to their rows by title (a
// title with no row still lists, id null); every other row under its `## ` heading, the heading as written.
function todosOf(text: string): { picks: SurveyTodo[]; groups: { name: string; rows: SurveyTodo[] }[] } {
  let group = ''
  let named: string[] = []
  const rows: { group: string; row: SurveyTodo }[] = []
  for (const line of text.split(/\r?\n/)) {
    const h = /^## (.+?)\s*$/.exec(line)
    if (h) {
      group = h[1]
      continue
    }
    const d = DO_NOW.exec(line.trim())
    if (d) {
      named = d[1].split('；').map(bare).filter(Boolean)
      continue
    }
    const r = group ? rowOf(line) : null
    if (r) rows.push({ group, row: r })
  }
  const byTitle = new Map<string, SurveyTodo>(rows.map((r) => [r.row.title, r.row]))
  const picks = named.map((t): SurveyTodo => byTitle.get(t) ?? { id: null, title: t, why: '', verdict: 'now' })
  const taken = new Set<SurveyTodo>(picks)
  const groups: { name: string; rows: SurveyTodo[] }[] = []
  for (const { group: g, row } of rows) {
    if (taken.has(row)) continue
    let at = groups.find((x) => x.name === g)
    if (!at) groups.push((at = { name: g, rows: [] }))
    at.rows.push(row)
  }
  return { picks, groups }
}

// lib/gatereport.js GATE_BLOCK, KEY, PROSE and the survey KEYS.
const GATE_BLOCK = /`{3}json gate\r?\n[\s\S]*?\r?\n`{3}/g
const KEY = /^([A-Za-z][A-Za-z ,-]*|白話|要求|做了什麼|為什麼這樣做|驗過・沒驗過|花費|還剩什麼|紀錄)[:：][ \t]*(.*)$/
const PROSE = /^(?!#|- |\||```|fankeel )\S/
const KEYS = new Map<string, string>([['planned, not built', 'planned'], ['not found', 'notFound'], ['unknown', 'unknown'], ['skipped', 'skipped'], ['class', 'class'], ['route', 'route']])

// lib/gatereport.js parseReport for a survey: a key the report repeats is its last line's (the quoted scanner
// block comes first); the conclusion is the first prose line that is not a lowercase `key: value` line.
function keyed(text: string): { lead: string; values: Map<string, string> } {
  const lines = text.replace(GATE_BLOCK, '').split(/\r?\n/)
  const nameOf = (line: string): { key: RegExpExecArray | null; name: string | undefined } => {
    const key = KEY.exec(line)
    return { key, name: key ? KEYS.get(key[1].trim().toLowerCase()) : undefined }
  }
  const last = new Map<string, number>()
  lines.forEach((line, i) => {
    const { name } = nameOf(line)
    if (name) last.set(name, i)
  })
  const values = new Map<string, string>()
  let lead: string | null = null
  lines.forEach((line, i) => {
    if (!line.trim() || line.trim() === 'then AskUserQuestion') return
    const { key, name } = nameOf(line)
    if (key && name && last.get(name) === i) {
      values.set(name, key[2])
      return
    }
    if (lead === null && !(key && /^[a-z]/.test(key[1])) && PROSE.test(line)) lead = line
  })
  return { lead: lead ?? '', values }
}

// How many a `not found:`, `unknown:` or `skipped:` value names: none (none, 無, 沒有, a dash) is 0; a value
// that opens on a number standing alone is that number (`skipped: 1584 個…`, not `69d3790a …`); else its items, split at ； or, failing that, 、.
// A closing （…） is a note, not an item.
export function countOf(value: string | undefined): number {
  const v = bare(String(value ?? '').replace(/（[^）]*）|\([^)]*\)/g, ''))
  if (!v || /^(?:none|n\/a|無|沒有|—|-)(?![\p{L}\p{N}])/iu.test(v)) return 0
  const n = /^(\d+)(?=\s|個|$)/.exec(v)
  if (n) return Number(n[1])
  const semi = v.split('；').filter((p) => p.trim())
  return semi.length > 1 ? semi.length : v.split('、').filter((p) => p.trim()).length
}

// lib/handoff.js readsOf: the last line that is exactly `reads:`, then one `<path> — <why>` a line to the next
// blank line or fence; at most 8 (lib/render.js:758).
function readsIn(text: string): { path: string; why: string }[] {
  const marks = [...text.matchAll(/^reads:[ \t]*$/gm)]
  if (!marks.length) return []
  const out: string[] = []
  for (const raw of text.slice(marks[marks.length - 1].index).split(/\r?\n/).slice(1)) {
    const l = raw.trim()
    if (!l || l.startsWith('```')) break
    out.push(l.replace(/^[-*]\s+/, ''))
  }
  return out.slice(0, 8).map((l) => {
    const at = l.indexOf(' — ')
    return at < 0 ? { path: l, why: '' } : { path: l.slice(0, at).trim(), why: l.slice(at + 3).trim() }
  })
}

// A survey report's text → what the TODO tab draws. `next` is the route line as written, '' when it reads
// `unchanged`: the caller knows the route and names the stage after survey itself.
export function parseSurvey(text: string): Survey {
  const src = String(text ?? '')
  const { lead, values } = keyed(src)
  const { picks, groups } = todosOf(src)
  const route = (values.get('route') ?? '').trim()
  return {
    picks,
    groups,
    conclusion: lead,
    cls: (values.get('class') ?? '').trim().split(/\s+/)[0],
    next: /^unchanged\b/.test(route) ? '' : route,
    reads: readsIn(src),
    counts: { notFound: countOf(values.get('notFound')), unknown: countOf(values.get('unknown')), skipped: countOf(values.get('skipped')) },
  }
}
```

4. Run it and watch it pass:

```
node --test tests/pane-survey.test.js
```

Expected: 9 tests pass. If `conclusion, class, route and the three counts read what parseReport reads` fails on the patrol report, compare `theirs.conclusion` with ours before changing either: the patrol report's first line is the quoted `> fankeel map — …`, and parseReport takes it as the conclusion — ours must take the same line.

5. Commit:

```
git add hooks/pane-survey.ts tests/pane-survey.test.js
git commit -m "feat: pane-survey reads a survey report for the Pane TODO tab"
```

## Task 2: TODO 條目檔 → `TodoEntry`

**Flows:** none — 同 Task 1。

**Files:**
- Modify: `hooks/pane-survey.ts` — 加 `parseTodoEntry`
- Test: `tests/pane-survey.test.js`
- Read: `lib/todo.js` — :35-39 `DONE_LINE`／`hasDoneLine`，:322 `FRONT`，:349-360 `parse`，測試裡比對
- Read: `lib/docs.js` — :420-440 `FRONTMATTER` 與 `frontmatter` 的 `key: value` 讀法，照抄
- Read: `hooks/pane.ts` — :811-816 `field`（標題空白時用 id 的慣例在 :846）
- Read: `docs/90-agent/todo/docs-23.md` — 測試抄進去的那份條目

**Interfaces:**
- Consumes: `type TodoEntry`（Task 1 已在 `hooks/pane-survey.ts` 宣告）
- Produces: `parseTodoEntry(id: string, text: string): TodoEntry`，`type TodoEntry = { id: string; title: string; description: string; state: string; label: string; group: string; done: string; body: string[] }`；`title` 空白時是 `id`；`done` 是第一行 `完成條件：` 之後的字，加上它下面到空行為止的各行（以 `\n` 接），沒有時為 `''`；`body` 是去掉 frontmatter、頭尾空白後的行，沒有內文時是 `[]`。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加跑測試。

1. Write the failing test. 加在 `tests/pane-survey.test.js` 檔尾：

In `tests/pane-survey.test.js`, append at the end of the file:

```js
const todo = require('../lib/todo.js');
// docs/90-agent/todo/docs-23.md, its frontmatter and three of its body lines as written on 2026-11-25.
const DOCS_23 = [
    '---',
    'label: docs',
    'title: docs｜一次研究很多題沒有說明',
    'description: 現在：guide 12 頁沒有一頁說要同時研究很多題時怎麼做，使用者只好開很多對話、各自 commit。',
    'state: ready',
    'group: 多線研究',
    '---',
    '',
    '**這條是索引，不是規格。** 規格是判決 [2026-11-25-orca-parallel-agents](../judgements/2026-11-25-orca-parallel-agents.md) 的原文：§7（:199-205）三步與 :211。',
    '- 要做什麼：在 `docs/01-guide/getting-started.md` 新增「一次研究很多題」一節。',
    '',
    '完成條件：getting-started.md 有這一節，三步與判決 §7 一致、例子可照抄；version.js 與 todo-check.js 通過。',
    '',
].join('\n');

test('parseTodoEntry reads the five fields and the body lib/todo.js parse reads, and the 完成條件 line', async () => {
    const { parseTodoEntry } = await load();
    for (const text of [DOCS_23, DOCS_23.replace(/\n/g, '\r\n')]) {
        const ours = parseTodoEntry('docs-23', text);
        const theirs = todo.parse(text);
        for (const k of ['title', 'description', 'state', 'label', 'group']) assert.equal(ours[k], theirs[k], k);
        assert.equal(ours.body.join('\n'), theirs.body.replace(/\r\n/g, '\n'));
        assert.equal(ours.done !== '', todo.hasDoneLine(text));
    }
    const e = parseTodoEntry('docs-23', DOCS_23);
    assert.equal(e.id, 'docs-23');
    assert.equal(e.title, 'docs｜一次研究很多題沒有說明');
    assert.equal(e.group, '多線研究');
    assert.equal(e.done, 'getting-started.md 有這一節，三步與判決 §7 一致、例子可照抄；version.js 與 todo-check.js 通過。');
    assert.equal(e.body.length, 4);
    assert.match(e.body[0], /^\*\*這條是索引/);
});

test('an entry with no frontmatter, no title or no 完成條件 still reads: the id stands in for the title', async () => {
    const { parseTodoEntry } = await load();
    assert.deepEqual(parseTodoEntry('x-1', 'just body'), { id: 'x-1', title: 'x-1', description: '', state: '', label: '', group: '', done: '', body: ['just body'] });
    assert.deepEqual(parseTodoEntry('x-2', '---\nstate: "done"\n---\n'), { id: 'x-2', title: 'x-2', description: '', state: 'done', label: '', group: '', done: '', body: [] });
    const wrapped = parseTodoEntry('x-3', '---\ntitle: t\n---\n\n  完成條件：第一行\n第二行\n\n不算\n');
    assert.equal(wrapped.done, '第一行\n第二行');
    assert.equal(parseTodoEntry('x-4', '---\ntitle: t\n---\n完成條件：\n').done, '');
});
```

2. Run it and watch it fail:

```
node --test tests/pane-survey.test.js
```

Expected: the two new tests fail with `parseTodoEntry is not a function`; Task 1's nine still pass.

3. Write the minimal implementation. 加在 `hooks/pane-survey.ts` 檔尾：

In `hooks/pane-survey.ts`, append at the end of the file:

```ts
// lib/todo.js FRONT and lib/docs.js frontmatter: a `key: value` line between the opening `---` fences, the key
// lowercased, quotes trimmed, a later line over an earlier one.
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?(?:\n|$)/
// lib/todo.js DONE_LINE: what counts as done, on a line of its own.
const DONE = /^[ \t]*完成條件：(.*)$/

// One TODO entry file's text → what the TODO tab's full view draws. The title falls back to the id, as the
// mod's listing does (hooks/pane.ts todosOf).
export function parseTodoEntry(id: string, text: string): TodoEntry {
  const src = String(text ?? '')
  const m = FRONT.exec(src)
  const fm = new Map<string, string>()
  if (m) {
    for (const line of m[1].split(/\r?\n/)) {
      const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line)
      if (kv) fm.set(kv[1].toLowerCase(), kv[2].trim().replace(/^["']|["']$/g, ''))
    }
  }
  const rest = (m ? src.slice(m[0].length) : src).trim()
  const body = rest ? rest.split(/\r?\n/) : []
  let done = ''
  const at = body.findIndex((l) => DONE.test(l))
  if (at >= 0) {
    const first = (DONE.exec(body[at]) || ['', ''])[1].trim()
    const more: string[] = []
    for (const l of body.slice(at + 1)) {
      if (!l.trim()) break
      more.push(l.trim())
    }
    done = [first, ...more].join('\n').trim()
  }
  const get = (k: string): string => fm.get(k) ?? ''
  return { id, title: get('title') || id, description: get('description'), state: get('state'), label: get('label'), group: get('group'), done, body }
}
```

4. Run it and watch it pass:

```
node --test tests/pane-survey.test.js
```

Expected: 11 tests pass.

5. Commit:

```
git add hooks/pane-survey.ts tests/pane-survey.test.js
git commit -m "feat: pane-survey reads a TODO entry for the Pane TODO tab"
```

## Coverage

Index §1（design-2.md `## Approach` 的 hooks/pane-gate.ts 一列「讀最新 survey-<n>.md…」；index 把它放進新檔 `hooks/pane-survey.ts`，讀檔與快取留在 A2 的 hooks/pane.ts）。

| promise | task |
|---|---|
| 讀最新 survey-<n>.md（do now、TODO 列、結論、class、route、reads、計數） | Task 1 |
| 最新 `survey-<n>.md` 的 `- do now：`、TODO 列 `- <id> <標題> — <證據> — <結論>`（格式同 station-ui/src/components/GatePage.tsx:224-270） | Task 1 |
| 結論句、`class:`、`route:`、`reads:`（最多 8）、`not found:`／`unknown:`／`skipped:` | Task 1 |
| 與按下那條的 docs/90-agent/todo/<id>.md | Task 2 |
| `docs/90-agent/todo/<id>.md` 的 frontmatter（title、description、state、label、group）與內文、`完成條件：` 行 | Task 2 |
| 修改時間＋大小快取 | struck — 本組是純函式不讀檔；快取在讀檔的 hooks/pane.ts，屬 A2 |
| tests/pane-survey.test.js 新測試，照 tests/pane-picks.test.js | Task 1, Task 2 |
| survey 塊不得讓一次重畫超過 5 ms | Task 1（一次解析的量測）；重畫本身屬 A2 |
