---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 H1 detail Implementation Plan

**Goal:** the PM task detail draws a stage report's markdown tables as tables (station-ui-32), its jump buttons scroll only the detail pane (station-ui-29), and its head line drops the project and its `·` when the project is empty (station-122).
**Architecture:** all three changes sit in station-ui/src/v3/pm/Detail.tsx. The report body reuses the client-side markdown block parser `reportBlocks` from station-ui/src/lib/mreport.ts (the one MobileAsk draws its tables from) and draws its blocks as React elements, so no html string is injected; fenced blocks stay in a `pre`, and the trailing `json gate` fence is dropped. `jump` sets `.pm-detail`'s own `scrollTop` instead of calling `scrollIntoView`. Two render.json rows point the wide-table check at the PM detail.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2, vitest 5.1.0 with jsdom 31.0.0 and @testing-library/react 16.3.3 (station-ui/package.json); Node `node:test` for the render.json test (package.json `test`).
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- station-ui code is TypeScript with two-space indent and single quotes; every file opens with a `// station-ui/src/<path> — <what it is>` comment line in 繁體中文, as Detail.tsx:1 and Detail.test.tsx:1 do.
- tests/*.js files open with `'use strict';`, four-space indent, single quotes, `node:test` and `node:assert/strict`.
- No new dependency: station-ui/package.json and package.json stay as they are.
- `@/` resolves to `station-ui/src` (station-ui/vite.config.ts:100, :158); v3 code already imports `@/lib/*` (station-ui/src/v3/review/model.ts:3).
- vitest runs `src/**/*.test.{ts,tsx}` under jsdom with `./src/vitest-setup.ts` (station-ui/vite.config.ts:175-179); that setup stubs `Element.prototype.scrollIntoView` with `??=` (station-ui/src/vitest-setup.ts:14) and runs `cleanup()` after each test.
- An implementer runs only its own test file — `npm --prefix station-ui exec vitest run src/v3/pm/<file>` or `node --test tests/pm-gate-render-rows.test.js` — plus `npm --prefix station-ui run check`; the parent runs `node scripts/suite.js --fast` before committing the group.
- Do not run `npm --prefix station-ui run build` in this group: it rewrites the committed assets/station-v2/ and assets/station-v3/, which H2 also changes; the bundle is rebuilt once after H1 and H2 land (notes file).
- station-ui/src/v3/pm/shell.css stays untouched (station-ui-29 `limit:`), unless render review still measures the shell taller than the viewport.
- The TODO entries are closed by `record.js write` at land, not by editing docs/90-agent/todo/station-ui-32.md, station-ui-29.md or station-122.md.
- Commit subjects use the repo's prefix style (`fix:`, `test:`).

## Risks

- `reportBlocks` knows no code fences (station-ui/src/lib/mreport.ts:19-61), so a fence would come out as paragraphs with the ``` lines in them — Task 2 — the body splits fences out first and draws them in `pre`; its test has a fenced report.
- The fixture's audit report ends in a `json gate` fence (tests/fixtures/focus-station.js:178) that the server's own `reportHtml` strips (lib/mdhtml.js:286-290); drawn raw it would show JSON — Task 2 — the body drops a trailing `json gate` fence before parsing, and the test asserts `json gate` is not in the text.
- The existing test "a stage report is read only when its details open, as plain text" (Detail.test.tsx:117-128) expects the literal `# survey 全文`; as markdown it becomes the heading `survey 全文` — Task 2 — that test is rewritten in the same task.
- The render row `pm-detail-rep` waits for `details.pm-rep[open] pre` (.fankeel/render.json:84); with no fence in that report there is no `pre` any more — Task 3 — the row's expect moves to `.pm-md`.
- Session `f0c05000-0000-4000-8000-000000000008` opened straight from the URL may have no task row; `Detail` then takes the id as the session (Detail.tsx:179, the id is not a stamp) and still draws the gate block — Task 3 — the row's `ready` waits for the report summary itself, not for the task table.
- The TODO acceptance lines read `npx vitest run station-ui/src/v3/pm/...` from the repo root, where no vitest config exists — Tasks 1, 2 — the plan runs `npm --prefix station-ui exec vitest run src/v3/pm/...`; the notes file asks the session to use that at land.

## Task 1: head line without an empty project, jump scrolls only the detail pane

**Components:** none

**Files:**
- Modify: `station-ui/src/v3/pm/Detail.tsx` — `jump` (:20) sets `.pm-detail`'s `scrollTop`; the head line (:191) joins only non-empty parts
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve`
- Read: `station-ui/src/v3/api.ts` — `resetApi`
- Read: `station-ui/src/v3/pm/pm.css` — `.pm-detail` is the pane with `overflow-y: auto` (:37, :90)
- Test: `station-ui/src/v3/pm/Detail-head.test.tsx`
- Test: `station-ui/src/v3/pm/jump.test.tsx`

**Interfaces:**
- Consumes: `rowOf(stamp: string, over?: Partial<TaskRow>): TaskRow`, `threadOf(over?: Partial<ThreadPayload>): ThreadPayload`, `serve(route: (url: string, init?: RequestInit) => unknown)` from station-ui/src/v3/pm/fixtures.ts; `resetApi()` from station-ui/src/v3/api.ts
- Produces: none — `jump` stays module-private; the head line keeps `p.pm-dim` inside `[data-block="detail-head"]`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing head-line test. Create `station-ui/src/v3/pm/Detail-head.test.tsx`:

```tsx
// station-ui/src/v3/pm/Detail-head.test.tsx — 詳情頭行（station-122）：project 空時不以「 · 」起頭，plan 與 stage 照舊；project 有值時與原本相同。
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const head = () => document.querySelector('[data-block="detail-head"] p.pm-dim')?.textContent;
const settle = () => screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');

describe('Detail head line', () => {
  it('with no project it starts at plan, with no leading ·', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1', { project: '' })} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('plan 6/6 · verify');
  });

  it('with a project it prints project · plan · stage as before', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('fankeel · plan 6/6 · verify');
  });

  it('with no project, no plan and no stage it still prints plan — · —', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1', { project: '', planTotal: 0, planDone: 0, stage: '' })} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('plan — · —');
  });
});
```

2. Write the failing jump test. Create `station-ui/src/v3/pm/jump.test.tsx`:

```tsx
// station-ui/src/v3/pm/jump.test.tsx — 詳情的跳轉鈕（station-ui-29）：只捲 .pm-detail 自己的 scrollTop，不呼叫 scrollIntoView（它會連 overflow:hidden 的外殼一起捲，整頁上移、露出黑帶）。
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Detail jump buttons', () => {
  it.each([
    ['需求線', 'pm-th'],
    ['程式', 'pm-dc'],
    ['花費', 'pm-ds'],
  ])('%s scrolls only the detail pane to #%s', async (label, target) => {
    const into = vi.spyOn(Element.prototype, 'scrollIntoView');
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
    await screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');
    const pane = document.querySelector('.pm-detail') as HTMLElement;
    const el = document.getElementById(target) as HTMLElement;
    let top = 40;
    Object.defineProperty(pane, 'scrollTop', { configurable: true, get: () => top, set: (v: number) => { top = v; } });
    vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect);
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top: 400 } as DOMRect);
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(into).not.toHaveBeenCalled();
    // 40 已捲 + (400 − 100) 目標離窗格頂的距離
    expect(top).toBe(340);
  });
});
```

3. Run them and watch them fail:

```
npm --prefix station-ui exec vitest run src/v3/pm/Detail-head.test.tsx src/v3/pm/jump.test.tsx
```

Expected: the first head test gets ` · plan 6/6 · verify`; each jump case sees `scrollIntoView` called and `top` still 40.

4. Write the jump. In `station-ui/src/v3/pm/Detail.tsx`, replace line 20 (`const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });`) with:

```tsx
// 只捲詳情窗格自己（station-ui-29）：scrollIntoView 會連 overflow:hidden 的外殼（shell.css .pm）一起捲，1280 寬整頁上移約 177px、露出黑帶。
const jump = (id: string) => {
  const el = document.getElementById(id);
  const pane = el?.closest<HTMLElement>('.pm-detail');
  if (el && pane) pane.scrollTop += el.getBoundingClientRect().top - pane.getBoundingClientRect().top;
};
```

5. Write the head line. In `station-ui/src/v3/pm/Detail.tsx`, replace line 191 (`{row && <p className="pm-dim">{row.project} · plan … · {row.stage || '—'}</p>}`) with:

```tsx
        {/* project 空（單 repo 任務）時連同它後面的 · 一起略過（station-122）；plan 與 stage 一定有字。 */}
        {row && <p className="pm-dim">{[row.project, 'plan ' + (row.planTotal ? row.planDone + '/' + row.planTotal : '—'), row.stage || '—'].filter(Boolean).join(' · ')}</p>}
```

6. Run them and watch them pass, with the type check and the existing detail tests:

```
npm --prefix station-ui exec vitest run src/v3/pm/Detail-head.test.tsx src/v3/pm/jump.test.tsx src/v3/pm/Detail.test.tsx
npm --prefix station-ui run check
```

Expected: all pass; Detail.test.tsx:187 still reads `fankeel · plan 6/6 · —`.

7. Commit: `fix: PM detail head skips an empty project, jumps scroll only the detail pane`.

## Task 2: the full report draws markdown tables as tables

**Components:** none

**Files:**
- Modify: `station-ui/src/v3/pm/Detail.tsx` — `Report` (:25-41) keeps a note or the markdown; new `ReportBody`, `Blocks`, `Inline`; header comment line 3
- Modify: `station-ui/src/v3/pm/Detail.test.tsx` — the plain-text report test (:117-128) expects the drawn heading
- Read: `station-ui/src/lib/mreport.ts` — `reportBlocks(md: string): Block[]` and `Block` (:5-10, :64)
- Read: `station-ui/src/v3/pm/api.ts` — `fetchReport`, `ReportText` (:28, :42)
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve`
- Read: `station-ui/src/v3/pm/pm.css` — `.pm-mx` table look (:67-69), `.pm-empty`
- Test: `station-ui/src/v3/pm/report-table.test.tsx`

**Interfaces:**
- Consumes: `reportBlocks(md: string): Block[]` and `type Block` from station-ui/src/lib/mreport.ts; `fetchReport(sessionId: string, stage: string): Promise<{ text: string | null; tooBig: boolean }>` from station-ui/src/v3/pm/api.ts
- Produces: inside `details.pm-rep`, once read: `div.pm-md` holding the drawn report (tables as `table.pm-mx`, fences as `pre`), or `p.pm-empty[role="status"]` for 讀取中…, too big, or a read error — Task 3's render rows wait for `details.pm-rep[open] table` and `.pm-md`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `station-ui/src/v3/pm/report-table.test.tsx`:

```tsx
// station-ui/src/v3/pm/report-table.test.tsx — 看這站的全文（station-ui-32）：報告的 markdown 表格畫成 table、不放進 pre；圍欄留在 pre；結尾的 json gate 圍欄不畫。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const URL_ = '/station/v3/s/s-T1/report?stage=survey';
const TABLE = [
  '## 發現', '',
  '| 檔案 | 行 | 問題 |', '| --- | --- | --- |',
  '| docs/a.md | 4 | 名稱指到已經不存在的檔案 |', '| docs/b.md | 2 | 對上限的說法不同 |', '',
  'adversary: none', '',
  '```json gate', '{"questions":[],"next":"Land"}', '```', '',
].join('\n');

async function openReport(body: { text: string | null; tooBig: boolean }) {
  serve((u) => (u === URL_ ? body : threadOf()));
  render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
  const d = (await screen.findByText('看這站的全文')).closest('details') as HTMLDetailsElement;
  d.open = true;
  fireEvent(d, new Event('toggle'));
  return d;
}

describe('看這站的全文', () => {
  it('a markdown table becomes a table with its head and rows, and nothing is in a pre', async () => {
    const d = await openReport({ text: TABLE, tooBig: false });
    await waitFor(() => expect(d.querySelector('table')).not.toBeNull());
    expect(d.querySelector('pre')).toBeNull();
    expect([...d.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['檔案', '行', '問題']);
    expect([...d.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent))).toEqual([
      ['docs/a.md', '4', '名稱指到已經不存在的檔案'],
      ['docs/b.md', '2', '對上限的說法不同'],
    ]);
    expect(d.querySelector('h4')?.textContent).toBe('發現');
    expect(d.textContent).toContain('adversary: none');
    expect(d.textContent).not.toContain('json gate');
    expect(d.textContent).not.toContain('|');
  });

  it('a fenced block stays in a pre and the text around it does not', async () => {
    const d = await openReport({ text: '先跑\n\n```\nnode scripts/x.js\n```\n\n再看', tooBig: false });
    await waitFor(() => expect(d.querySelector('pre')).not.toBeNull());
    expect(d.querySelector('pre')?.textContent).toBe('node scripts/x.js');
    expect([...d.querySelectorAll('.pm-md > p')].map((p) => p.textContent)).toEqual(['先跑', '再看']);
  });

  it('inline code in a cell is a code element and ** is dropped', async () => {
    const d = await openReport({ text: '| a | b |\n| --- | --- |\n| `lib/x.js` | **重要** |', tooBig: false });
    await waitFor(() => expect(d.querySelector('td code')?.textContent).toBe('lib/x.js'));
    expect(d.querySelectorAll('td')[1].textContent).toBe('重要');
  });

  it('a report over 2 MB says so instead of the text', async () => {
    const d = await openReport({ text: null, tooBig: true });
    await waitFor(() => expect(d.querySelector('[role="status"]')?.textContent).toBe('報告超過 2 MB，這裡不顯示'));
    expect(d.querySelector('.pm-md')).toBeNull();
  });
});
```

2. Run it and watch it fail:

```
npm --prefix station-ui exec vitest run src/v3/pm/report-table.test.tsx
```

Expected: no `table` under the details — the text is in a `pre`.

3. Write the imports. In `station-ui/src/v3/pm/Detail.tsx`, after line 10 (`import type { Plain, Spend, … } from './api';`), add:

```tsx
import { reportBlocks } from '@/lib/mreport';
import type { Block } from '@/lib/mreport';
```

4. Write the header comment. In `station-ui/src/v3/pm/Detail.tsx`, replace line 3 with:

```tsx
// 一站的報告全文（R22）在它的 <details> 打開時才讀 /station/v3/s/<session id>/report?stage=，用手機 gate 報告同一份 reportBlocks（@/lib/mreport）拆塊畫出：表格是 table、圍欄是 pre，結尾的 json gate 圍欄不畫（station-ui-32）。
```

5. Write the renderer and the new `Report`. In `station-ui/src/v3/pm/Detail.tsx`, replace the whole `function Report` (lines 25-41) with:

```tsx
// 報告結尾的 json gate 圍欄是給 hook 讀的（lib/handoff.js readGate），server 的 reportHtml 也不畫它（lib/mdhtml.js bodyLines）。
const GATE_TAIL = /\n?```json gate\n[\s\S]*?\n```\s*$/;
// reportBlocks 不認圍欄：先把圍欄切出來放 pre，其餘才拆塊。
function partsOf(text: string): { code: boolean; text: string }[] {
  const out: { code: boolean; text: string }[] = [];
  let buf: string[] = [];
  let code = false;
  for (const l of text.replace(/\r\n?/g, '\n').replace(GATE_TAIL, '').split('\n')) {
    if (/^\s*```/.test(l)) {
      out.push({ code, text: buf.join('\n') });
      buf = [];
      code = !code;
    } else buf.push(l);
  }
  out.push({ code, text: buf.join('\n') });
  return out.filter((p) => p.code || p.text.trim());
}

// 行內只認 `code` 與 **粗體**（粗體去掉記號）；其餘照字放，React 會跳脫，不注入 html。
function Inline({ s }: { s: string }) {
  return <>{s.split(/(`[^`]+`)/).map((p, i) => (/^`[^`]+`$/.test(p) ? <code key={i}>{p.slice(1, -1)}</code> : p.replace(/\*\*([^*]+)\*\*/g, '$1')))}</>;
}

function Blocks({ bs }: { bs: Block[] }) {
  return (
    <>
      {bs.map((b, i) => {
        if (b.kind === 'section') return <section key={i}><h4 dir="auto"><Inline s={b.title} /></h4><Blocks bs={b.body} /></section>;
        if (b.kind === 'table') {
          return (
            <div key={i} className="pm-md-tw" style={{ overflowX: 'auto' }}>
              <table className="pm-mx">
                <thead><tr>{b.head.map((h, j) => <th key={j} scope="col" dir="auto"><Inline s={h} /></th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} dir="auto"><Inline s={c} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (b.kind === 'list') {
          const items = b.items.map((t, j) => <li key={j} dir="auto" style={{ whiteSpace: 'pre-wrap' }}><Inline s={t} /></li>);
          return b.ordered ? <ol key={i} start={b.start}>{items}</ol> : <ul key={i}>{items}</ul>;
        }
        return <p key={i} dir="auto" style={{ whiteSpace: 'pre-wrap' }}><Inline s={b.text} /></p>;
      })}
    </>
  );
}

function ReportBody({ text, path }: { text: string; path: string }) {
  return (
    <div className="pm-md" title={path} style={{ maxHeight: 320, overflow: 'auto', fontSize: 13 }}>
      {partsOf(text).map((p, i) => (p.code ? <pre key={i} dir="auto"><code>{p.text}</code></pre> : <Blocks key={i} bs={reportBlocks(p.text)} />))}
    </div>
  );
}

type Got = { kind: 'note'; text: string } | { kind: 'md'; text: string } | null;

function Report({ sid, stage, path }: { sid: string; stage: string; path: string }) {
  const [got, setGot] = useState<Got>(null);
  const load = (open: boolean) => {
    if (!open || got !== null) return;
    setGot({ kind: 'note', text: '讀取中…' });
    fetchReport(sid, stage).then(
      (f) => setGot(f.tooBig || f.text === null ? { kind: 'note', text: '報告超過 2 MB，這裡不顯示' } : { kind: 'md', text: f.text }),
      (e) => setGot({ kind: 'note', text: '讀不到報告：' + (e instanceof Error ? e.message : String(e)) }),
    );
  };
  return (
    <details className="pm-rep" onToggle={(e) => load(e.currentTarget.open)}>
      <summary>看這站的全文</summary>
      {got && (got.kind === 'note' ? <p className="pm-empty" role="status">{got.text}</p> : <ReportBody text={got.text} path={path} />)}
    </details>
  );
}
```

6. Write the existing test's new expectation. In `station-ui/src/v3/pm/Detail.test.tsx`, replace lines 117-128 (the test `'a stage report is read only when its details open, as plain text'`) with:

```tsx
  it('a stage report is read only when its details open, and its markdown is drawn', async () => {
    const f = open(threadOf());
    await waitFor(() => expect(screen.getByText('看這站的全文')).toBeTruthy());
    const url = '/station/v3/s/s-T1/report?stage=survey';
    expect(f.mock.calls.map((c) => String(c[0]))).not.toContain(url);
    f.mockImplementation(async (input: RequestInfo | URL) => new Response(JSON.stringify(String(input) === url ? { text: '# survey 全文', tooBig: false } : threadOf())));
    const d = screen.getByText('看這站的全文').closest('details') as HTMLDetailsElement;
    d.open = true;
    fireEvent(d, new Event('toggle'));
    await waitFor(() => expect(d.querySelector('.pm-md h4')?.textContent).toBe('survey 全文'));
    expect(d.querySelector('pre')).toBeNull();
    expect(f.mock.calls.map((c) => String(c[0]))).toContain(url);
  });
```

7. Run them and watch them pass, with the type check:

```
npm --prefix station-ui exec vitest run src/v3/pm/report-table.test.tsx src/v3/pm/Detail.test.tsx
npm --prefix station-ui run check
```

Expected: all pass; `check` prints no error (the `<ol start>` is typed on `ol` only).

8. Commit: `fix: PM detail draws report tables as tables, not inside a pre`.

## Task 3: render rows for the wide report table in the PM detail

**Components:** none

**Files:**
- Modify: `.fankeel/render.json` — two new rows after `pm-detail-rep` (:84); `pm-detail-rep`'s expect waits for `.pm-md`, not `pre`
- Read: `tests/fixtures/focus-station.js` — `IDS.audit` is `f0c05000-0000-4000-8000-000000000008` (:76); its audit report holds the eight-column table (:111) written to `audit.md` (:178, :197-201); origin 28890
- Test: `tests/pm-gate-render-rows.test.js`

**Interfaces:**
- Consumes: from Task 2, `details.pm-rep[open] table` and `div.pm-md` in the PM detail's gate block (`[data-block="detail-gate"]`)
- Produces: render.json pages `f-gate-wide-v3` (viewport `1280,900`) and `f-gate-wide-v3-412` (viewport `412,900`), both at the PM detail URL of session f0c05000-0000-4000-8000-000000000008 on origin 28890

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pm-gate-render-rows.test.js`:

```js
'use strict';
// tests/pm-gate-render-rows.test.js — station-ui-32: the wide gate-report table is checked in the PM detail at 1280 and 412
// wide, on the audit fixture session whose report holds an eight-column table (tests/fixtures/focus-station.js:111).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SID = 'f0c05000-0000-4000-8000-000000000008';
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8')).pages;
const byName = (name) => pages.find((p) => p.name === name);

for (const [name, viewport] of [['f-gate-wide-v3', '1280,900'], ['f-gate-wide-v3-412', '412,900']]) {
    test(name + ' opens the PM detail of the audit fixture at ' + viewport + ' and waits for a table', () => {
        const p = byName(name);
        assert.ok(p, name + ' is a render.json page');
        assert.equal(p.viewport, viewport);
        assert.equal(p.url, 'http://127.0.0.1:28890/v3#/pm/tasks/' + SID);
        assert.ok(p.src.includes('station-ui/src/v3/pm/**'), 'src traces the PM detail');
        assert.ok(p.src.includes('station-ui/src/lib/mreport.ts'), 'src traces the report parser');
        const clicks = p.act.filter((a) => a.click);
        assert.ok(clicks.some((a) => a.click.includes('details.pm-rep summary')), 'opens the report fold');
        assert.ok(p.act.some((a) => a.expect && /details\.pm-rep\[open\].*\btable\b/.test(a.expect)), 'waits for a table');
    });
}

test('pm-detail-rep waits for the drawn report, not a pre', () => {
    const p = byName('pm-detail-rep');
    assert.ok(p);
    const exp = p.act.filter((a) => a.expect).map((a) => a.expect);
    assert.ok(exp.some((e) => e.includes('.pm-md')), 'waits for .pm-md');
    assert.ok(!exp.some((e) => /\bpre\b/.test(e)), 'no expect names pre');
});
```

2. Run it and watch it fail:

```
node --test tests/pm-gate-render-rows.test.js
```

Expected: `f-gate-wide-v3 is a render.json page` fails, and `pm-detail-rep` still names `pre`.

3. Write the rows. In `.fankeel/render.json`, replace line 84 (the `pm-detail-rep` row) with these three lines — the first is `pm-detail-rep` with its `pre` expect moved to `.pm-md`, then the two new rows; keep the trailing comma, since `pm-projects` follows:

```json
    { "name": "pm-detail-rep", "url": "http://127.0.0.1:28890/v3#/pm/tasks", "src": ["station-ui/src/v3/pm/**", "station-ui/src/lib/mreport.ts", "station-ui/src/v3/route.ts", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "tests/fixtures/focus-station.js", "tests/fixtures/thread/**", "assets/station-v3/**"],  "viewport": "1280,900", "ready": "[data-block=\"task-table\"]:not([data-state]) a[data-action=\"open-row\"]", "act": [{ "click": "[data-block=\"task-table\"] a[data-action=\"open-row\"][href*=\"20261030T110000\"]" }, { "expect": "[data-block=\"detail-gate\"] details.pm-rep summary", "within": 8000 }, { "click": "[data-block=\"detail-gate\"] details.pm-rep summary" }, { "expect": "[data-block=\"detail-gate\"] details.pm-rep[open] .pm-md", "text": "spec: docs/plans/demo-design.md", "within": 4000 }, { "shot": "pm-detail-rep" }, { "wait": 300 }] },
    { "name": "f-gate-wide-v3", "url": "http://127.0.0.1:28890/v3#/pm/tasks/f0c05000-0000-4000-8000-000000000008", "src": ["station-ui/src/v3/pm/**", "station-ui/src/lib/mreport.ts", "station-ui/src/v3/route.ts", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v3/**"],  "viewport": "1280,900", "ready": "[data-block=\"detail-gate\"] details.pm-rep summary", "act": [{ "click": "[data-block=\"detail-gate\"] details.pm-rep summary" }, { "expect": "[data-block=\"detail-gate\"] details.pm-rep[open] .pm-md table", "within": 4000 }, { "wait": 300 }] },
    { "name": "f-gate-wide-v3-412", "url": "http://127.0.0.1:28890/v3#/pm/tasks/f0c05000-0000-4000-8000-000000000008", "src": ["station-ui/src/v3/pm/**", "station-ui/src/lib/mreport.ts", "station-ui/src/v3/route.ts", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v3/**"],  "viewport": "412,900", "ready": "[data-block=\"detail-gate\"] details.pm-rep summary", "act": [{ "click": "[data-block=\"detail-gate\"] details.pm-rep summary" }, { "expect": "[data-block=\"detail-gate\"] details.pm-rep[open] .pm-md table", "within": 4000 }, { "wait": 300 }] },
```

4. Run it and watch it pass, and check the file still parses:

```
node --test tests/pm-gate-render-rows.test.js
node -e "JSON.parse(require('fs').readFileSync('.fankeel/render.json','utf8'))"
```

Expected: 3 tests pass; the second command prints nothing.

5. Commit: `test: render rows for the PM detail's wide report table`.

## Coverage

| promise | task |
|---|---|
| station-ui-32 「PM 詳情｜全文沒渲染表格」: station-ui/src/v3/pm/Detail.tsx:38 renders the full text as markdown with tables, not inside a `pre`. | Task 2 (renderer, tests), Task 3 (render rows at 1280 and 412) |
| station-ui-29 「PM 詳情｜程式跳轉捲整頁」: Detail.tsx:20 scrolls only the detail pane, not the page (`scrollIntoView` today). | Task 1 |
| station-122 「PM 詳情頭行｜開頭多分隔點」: Detail.tsx:191 prints the project and the `·` separator only when the project is non-empty. | Task 1 |
