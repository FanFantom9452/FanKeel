---
status: design-intent
task: task-20261127T011637
---

# Station v3 home and task list Implementation Plan

**Goal:** the `/v3` 首頁 and 任務 list, as in `mockup.html?frame=home` and `?frame=list`, read only `/station/v3/now.json` and `/station/v3/sessions` and fit 1440×900 with no page scroll.
**Architecture:** everything lives in `station-ui/src/v3/home/`. `bits.tsx` holds the per-field display rules both pages share. `Rail.tsx` is the home's right column. `Home.tsx` is the three-column home. `TaskList.tsx` is the paged list. `index.ts` registers `home` and `list` through group E's `registerPage`. The pages poll through E1's `usePoll` and `getJson` and post 清掉 through E1's `postForm`. E2's `main.tsx` puts `<Shell>` around them, so a page renders only its own root, the first child of `screen`. A page opens E2's drawer with `useGateDrawer().open()`, and the home answers the longest-waiting gate with G's `GateAnswer`.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (strict), Vite 8.3.8, Vitest 5.1.0 on jsdom 31.0.0, @testing-library/react 16.3.3, lucide-react 1.72.0 — all already in `station-ui/package.json`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md) §4
**Index:** [2026-11-27-station-v3-index.md](2026-11-27-station-v3-index.md), row `F home`
**Planned at:** cb1e47a67

## Global Constraints

- Paths: this group owns `station-ui/src/v3/home/` and nothing else. `../api`, `../types`, `../pages` (group E1), `../Shell` (group E2, for `useGateDrawer`) and `../task/GateAnswer` (group G) are read, never edited. The shapes come from the index's `## 共用介面`.
- Pages never render `Shell` or `GateDrawer` (`main.tsx` wraps every registered page and Shell owns the drawer and the waiting count). Each page's root is the first child of `screen` and carries `data-block="screen-home"` or `"screen-list"`. Pages never post directly: the only POST here is `/clear-stale`, through `postForm`, with `root` from each stale row (scripts/station.js:1503; v2's caller is `station-ui/src/components/Work.tsx:122`).
- v3 never fetches `/station/station-data.js`, and it imports neither `station-ui/src/lib/poll.js` nor `station-ui/src/lib/spend.ts` (spec §3). The only URLs this group requests are `/station/v3/now.json` and `/station/v3/sessions?…` (through `usePoll` or `getJson`) and `POST /clear-stale` (through `postForm`). No file in this directory contains the string `station-data`.
- The whole screen is 1440×900 with no page scroll. A column or table that cannot fit scrolls inside its own box (`overflow-y: auto; overscroll-behavior: contain`), as in `mockup.html` `.hm-rows` and `.hm-wbody > .hm-gate`.
- Tokens: keep Station's own. These are `--sd-warn` (gold, `oklch(0.52 0.12 70)` light and `oklch(0.8 0.1 80)` dark, `station-ui/src/index.css:87,125`), `--sd-ok`, `--sd-muted-ink`, `--border`, `--muted`, `--card`, `--foreground`, `--ring` and `--destructive`. Add no new palette. The chart split's five colours are copied exactly from `station-ui/src/components/Spend.css:2-3` (`--sp-1`…`--sp-5`) under local names, because that file is v2's and is not in the v3 bundle.
- Charts are flat 2D. Each one uses at most 5 colours, and it shows the top N plus 其他 (spec ## 圖表規則).
- Real lengths: a task name runs to 120 mixed characters (`clamp2` plus a `title` with the full text), and an option description to 9,201 characters (the tooltip is capped at 400, `tip()`). A task with no name shows `沒有任務名 <sid8> · <stage>` with the id never cut. Missing money shows `—` with `aria-label="沒有花費紀錄"`, never `$0`.
- Tests: `npm test` is `vitest run` with `include: ['src/**/*.test.{ts,tsx}']`, `environment: 'jsdom'` and `setupFiles: ['./src/vitest-setup.ts']` (`station-ui/vite.config.ts:106-110`). The setup file stubs `ResizeObserver` and `matchMedia` but not `IntersectionObserver`, so code that uses it checks `typeof IntersectionObserver` first. `npm run check` is `tsc --noEmit` (strict, `@/*` → `src/*`, `station-ui/tsconfig.json`).
- No dependency may be added. Everything listed is already a devDependency.
- File headers follow the existing station-ui style: a `// station-ui/src/<path> — <what it is>` comment, in Traditional Chinese like the neighbouring files. Every test file starts with one `// covers: <render page>#<block>` line per block it asserts (`v3-home`, `v3-list`), before that comment.
- There is no `CLAUDE.md` at the repo root (checked). The project map is `.fankeel/map.md` at cb1e47a67, and `station-ui/` is "station v2's React + Vite source; its build is committed" (map.md:88).
- An implementer runs only their own test file, `cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/<file>`, plus `npx tsc --noEmit`. The parent runs the fast suite.

## Risks

- E1's and E2's files are not written yet. The plan imports `useGateDrawer` from `../Shell` (the index's `Shell.tsx` row), `usePoll`/`getJson`/`postForm` from `../api` and `registerPage` from `../pages` — Tasks 2, 3 — open `station-ui/src/v3/Shell.tsx`, `api.ts` and `pages.ts` first, and if `useGateDrawer` lives in another file, import it from there.
- `now.json` carries only `stopped.n`, not the stale rows, so 清掉 reads `/station/v3/sessions?state=stale&limit=100` page by page for the roots, then posts once per root — Task 2. With 27 stale rows that is one GET. A registry with thousands would take one GET per 100.
- v2 holds 清掉 for 5 s with an undo toast (`Work.tsx:102-110`). v3 has no toast, so the button clears on click. The server still refuses rows idle under its age rule unless `force` is sent (scripts/station.js:1510), and v3 never sends `force` — Tasks 1, 2.
- `/clear-stale` answers a form POST with a redirect to `/?cleared=n`, and with 409 `cleared n; refused m` when it refuses rows (:1519-1526). `clearStale` treats any `ok` result as cleared and shows the first line of a refusal — Task 2. If `postForm` sends `Accept: application/json`, the 200/409 split is the same.
- G's `GateAnswer` renders the options, the typed answer and the receipt, not the question or the plain lines (G plan Task 1). So the home keeps its own `<h3 id="gq-home">` and `<Plain>` — Task 2.

## Task 1: shared display rules and the home's right column

**Files:**
- Modify: `station-ui/src/v3/home/bits.tsx` — new: `dur`, `usd`, `hhmm`, `md`, `wdhm`, `endLabel`, `dayLabel`, `tip`, `dotsOf`, `Dots`, `Name`, `Dash`, `Cost`
- Modify: `station-ui/src/v3/home/Rail.tsx` — new: `QuotaBars`, `quotaNotes`, `SpendBox`, `Spend30`, `topModels`, `chartTop`, `Landed`, `Stopped`
- Modify: `station-ui/src/v3/home/base.css` — new: the shared field classes plus the rail's quota bars, spend chart and stopped row
- Read: `station-ui/src/v3/types.ts` — `NowPayload`, `Row`, `Kind` (group E)
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup.html` — lines 21-107 and 332-384 (CSS), 468-536 and 623-667 (field rules, chart tooltip)
- Read: `station-ui/src/components/Spend.css` — lines 2-3, the five chart colours to copy
- Test: `station-ui/src/v3/home/Rail.test.tsx`

**Interfaces:**
- Consumes: `NowPayload`, `Row`, `Kind` from `station-ui/src/v3/types.ts` (index ## 共用介面)
- Produces: `dur(ms: number): string`; `usd(v: number): string`; `hhmm(t: number): string`; `md(t: number): string`; `wdhm(t: number): string`; `endLabel(t: number, now: number): string`; `dayLabel(day: string): string`; `tip(s: string): string`; `dotsOf(route: string[], stage: string | null): ('done'|'now'|'todo')[]`; `<Dots route stage />`; `<Name row: Pick<Row,'task'|'sid8'|'stage'|'flags'> />`; `<Dash label />`; `<Cost v: number | null />` in `bits.tsx`. `<QuotaBars quota />`, `quotaNotes(a)`, `<SpendBox spend />`, `<Spend30 days total />`, `topModels(m, n = 4): [string, number][]`, `chartTop(days): number`, `<Landed n usdPer />`, `<Stopped stopped onClear?: () => Promise<string> />` in `Rail.tsx`.

**Flows:** F2

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, `station-ui/src/v3/home/Rail.test.tsx`:

In `station-ui/src/v3/home/Rail.test.tsx`:

```tsx
// covers: v3-home#quota
// covers: v3-home#spend-30d
// covers: v3-home#landed-today
// covers: v3-home#stopped
// station-ui/src/v3/home/Rail.test.tsx — 首頁右欄與欄位收法（spec §4；mockup.html?frame=home 的 home-rail）。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NowPayload } from '../types';
import { dotsOf, dur, endLabel, Name, tip, usd } from './bits';
import { chartTop, Landed, QuotaBars, quotaNotes, Spend30, Stopped, topModels } from './Rail';

const MIN = 60e3;
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const K = { input: 1, output: 2, cacheRead: 3, cacheWrite5m: 0, cacheWrite1h: 0.5 };
const day = (d: number, u: number) => ({ day: '2026-11-' + String(d).padStart(2, '0'), usd: u, kinds: K, models: { 'opus-5-5': u } });
const A = (o: Partial<NowPayload['quota'][number]> = {}): NowPayload['quota'][number] => ({
  key: 'k1', name: '帳號 1', w5: { pct: null, resetAt: null, lastReadAt: at(1, 9) }, w7: { pct: 9, resetAt: at(26, 12), runOutAt: null }, ...o });

describe('bits', () => {
  it('formats waits, money, stage dots and tooltips by the mockup rules', () => {
    expect([dur(23 * MIN), dur(533 * MIN), dur((9 * 24 + 1) * 60 * MIN)]).toEqual(['23 分', '8 時 53 分', '9 天 1 時']);
    expect([usd(0.004), usd(1650.78), usd(0)]).toEqual(['<$0.01', '$1,650.78', '$0.00']);
    expect(dotsOf(['survey', 'design', 'plan'], 'design')).toEqual(['done', 'now', 'todo']);
    expect(dotsOf(['survey', 'design'], 'ask')).toEqual(['todo', 'todo']);
    expect(tip('x'.repeat(9201))).toHaveLength(400 + '…（全文在關卡頁）'.length);
    expect([endLabel(at(27, 10, 43), at(27, 12)), endLabel(at(18, 13, 9), at(27, 12))]).toEqual(['10:43', '11/18 13:09']);
  });
  it('a nameless session says so, then its id and stage; ask says 只問答', () => {
    const f = { stuck: false, clash: false, gate: false, ask: false };
    const { container } = render(<><Name row={{ task: '', sid8: 'abcd1234', stage: 'build', flags: f }} /><Name row={{ task: '', sid8: 'ef012345', stage: null, flags: { ...f, ask: true } }} /></>);
    expect(container.textContent).toBe('沒有任務名 abcd1234 · build沒有任務名 ef012345 · 只問答（ask）');
  });
});

describe('Rail', () => {
  it('quota: no 5h reading names the last one; a 7d run-out date turns the bar gold', () => {
    expect(quotaNotes(A())).toEqual({ n5: '沒有讀數 · 最後讀數 11/1', n7: '週四 12:00 重設', warn7: false });
    const { container } = render(<QuotaBars quota={[A({ w7: { pct: 9, resetAt: null, runOutAt: at(29, 7, 24) } })]} />);
    const warn = container.querySelector('[data-warn]')!;
    expect(warn.getAttribute('aria-label')).toBe('帳號 1 · 7d 已用 9%（剩 91%），約 週日 07:24 用完');
    render(<QuotaBars quota={[]} />);
    expect(screen.getByText(/讀不到額度/)).toBeTruthy();
  });
  it('chart: top four models plus 其他, the axis rounds up to $200 steps', () => {
    expect(topModels({ a: 5, b: 4, c: 3, d: 2, e: 1, f: 1 })).toEqual([['a', 5], ['b', 4], ['c', 3], ['d', 2], ['其他', 2]]);
    expect([chartTop([day(26, 439.22)]), chartTop([day(26, 0)])]).toEqual([600, 200]);
  });
  it('chart: End shows today split by kind and model, ArrowLeft the day before; 30 zero days are the empty state', () => {
    render(<Spend30 days={[day(26, 439.22), day(27, 237.72)]} total={676.94} />);
    const plot = screen.getByRole('group');
    fireEvent.keyDown(plot, { key: 'End' });
    const tipBox = screen.getByRole('status');
    expect(tipBox.textContent).toContain('11/27');
    expect(tipBox.textContent).toContain('今天，還沒過完');
    expect(tipBox.textContent).toContain('cache read$3.00');
    expect(tipBox.textContent).not.toContain('cache write 5m');
    fireEvent.keyDown(plot, { key: 'ArrowLeft' });
    expect(screen.getByRole('status').textContent).toContain('$439.22');
    render(<Spend30 days={[day(27, 0)]} total={0} />);
    expect(screen.getByText(/近 30 天沒有花費/)).toBeTruthy();
  });
  it('landed and stopped: counts, the oldest, and 清掉 says what the clear action answered', async () => {
    render(<Landed n={5} usdPer={47.77} />);
    expect(screen.getByText('$47.77 / 件')).toBeTruthy();
    const { rerender } = render(<Stopped stopped={{ n: 27, oldestId: '13655c3e-aaaa', oldestMs: (9 * 24 + 1) * 60 * MIN }} />);
    expect(screen.getByText('13655c3e')).toBeTruthy();
    expect(screen.getByText('到任務頁清掉 27 個').getAttribute('href')).toBe('#/list?state=stale');
    const clear = vi.fn(async () => '清掉了 1 個專案裡停了沒收的 session');
    rerender(<Stopped stopped={{ n: 27, oldestId: null, oldestMs: null }} onClear={clear} />);
    fireEvent.click(screen.getByText('清掉 27 個 session'));
    expect(await screen.findByText('清掉了 1 個專案裡停了沒收的 session')).toBeTruthy();
    expect(clear).toHaveBeenCalledOnce();
    rerender(<Stopped stopped={{ n: 0, oldestId: null, oldestMs: null }} />);
    expect(screen.getByText(/沒有停了沒收的 session/)).toBeTruthy();
  });
});
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/Rail.test.tsx
```

Expected: fails, because bits.tsx and Rail.tsx do not exist yet.

3. Write the shared field rules.

In `station-ui/src/v3/home/bits.tsx`:

```tsx
// station-ui/src/v3/home/bits.tsx — 首頁與任務清單共用的欄位收法（mockup.html 的 nameHtml、tip、dots、usd）。
import type { Row } from '../types';
import './base.css';

const MIN = 60_000;
const pad = (n: number) => String(n).padStart(2, '0');
const WD = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

// 等了多久：23 分、8 時 53 分、9 天 1 時
export function dur(ms: number): string {
  const m = Math.max(0, Math.floor(ms / MIN));
  if (m < 60) return m + ' 分';
  const h = Math.floor(m / 60);
  return h < 24 ? h + ' 時 ' + (m % 60) + ' 分' : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 時';
}
export const usd = (v: number) => (v > 0 && v < 0.01 ? '<$0.01' : '$' + v.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const hhmm = (t: number) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };
export const wdhm = (t: number) => WD[new Date(t).getDay()] + ' ' + hhmm(t);
// 結束時間：今天只寫 HH:MM，別天加 M/D
export const endLabel = (t: number, now: number) => (new Date(t).toDateString() === new Date(now).toDateString() ? hhmm(t) : md(t) + ' ' + hhmm(t));
// 'YYYY-MM-DD' → 'M/D'
export const dayLabel = (day: string) => { const [, m, d] = day.split('-'); return Number(m) + '/' + Number(d); };
// 提示框放全文，封頂 400 字：9,201 字的選項說明不變成 9,201 字的提示框
export const tip = (s: string) => (s.length > 400 ? s.slice(0, 400) + '…（全文在關卡頁）' : s);
export function dotsOf(route: string[], stage: string | null): ('done' | 'now' | 'todo')[] {
  const at = stage ? route.indexOf(stage) : -1;
  return route.map((_, i) => (at >= 0 && i < at ? 'done' : i === at ? 'now' : 'todo'));
}
export function Dots({ route, stage }: { route: string[]; stage: string | null }) {
  return <span className="hm-dots" aria-hidden="true">{dotsOf(route, stage).map((a, i) => <span key={i} className="hm-dot" data-at={a} />)}</span>;
}
// 沒有任務名：說沒有，再接 id（不截）和站
export function Name({ row }: { row: Pick<Row, 'task' | 'sid8' | 'stage' | 'flags'> }) {
  if (row.task) return <b className="clamp2" dir="auto" title={tip(row.task)}>{row.task}</b>;
  const ask = row.flags.ask;
  return (
    <b className="noname" title={ask ? 'ask：只問問題的 session，沒有任務名也沒有路線' : undefined}>
      沒有任務名 <span className="mono">{row.sid8}</span> · {ask ? '只問答（ask）' : row.stage ?? '—'}
    </b>
  );
}
export const Dash = ({ label }: { label: string }) => <span className="dash" aria-label={label}>—</span>;
export const Cost = ({ v }: { v: number | null }) => (v == null ? <Dash label="沒有花費紀錄" /> : <>{usd(v)}</>);
```

4. Write the right column.

In `station-ui/src/v3/home/Rail.tsx`:

```tsx
// station-ui/src/v3/home/Rail.tsx — 首頁右欄（spec §4、mockup.html?frame=home 的 home-rail）：額度長條、今天／本週、30 天花費、今日落地、停了沒收。
import { useState } from 'react';
import { ChevronRight, Hourglass, Trash2 } from 'lucide-react';
import type { Kind, NowPayload } from '../types';
import { dayLabel, dur, hhmm, md, usd, wdhm } from './bits';

type Quota = NowPayload['quota'][number];
type Day = NowPayload['spend']['days'][number];

export function quotaNotes(a: Quota): { n5: string; n7: string; warn7: boolean } {
  const n5 = a.w5.pct == null ? '沒有讀數' + (a.w5.lastReadAt ? ' · 最後讀數 ' + md(a.w5.lastReadAt) : '') : a.w5.resetAt ? hhmm(a.w5.resetAt) + ' 重設' : '';
  const warn7 = a.w7.runOutAt != null;
  const n7 = a.w7.pct == null ? '沒有讀數' : a.w7.runOutAt != null ? '約 ' + wdhm(a.w7.runOutAt) + ' 用完' : a.w7.resetAt ? wdhm(a.w7.resetAt) + ' 重設' : '';
  return { n5, n7, warn7 };
}
function Bar({ acct, w, pct, note, warn }: { acct: string; w: '5h' | '7d'; pct: number | null; note: string; warn: boolean }) {
  const p = pct == null ? null : Math.round(Math.min(100, Math.max(0, pct)));
  const label = acct + ' · ' + w + (p == null ? ' ' + note : ' 已用 ' + p + '%（剩 ' + (100 - p) + '%）' + (note ? '，' + note : ''));
  return (
    <a className={'qb' + (p == null ? ' qb-none' : '')} href="#/review" data-action="open-quota" data-warn={warn ? '' : undefined} aria-label={label} title={label}>
      <span className="qb-w">{w}</span>
      {p != null && <span className="qb-t" aria-hidden="true"><i style={{ inlineSize: p + '%' }} /></span>}
      {p != null && <span className="qb-n">{p}<small>%</small></span>}
      <span className="qb-r"><span>{note}</span></span>
    </a>
  );
}
export function QuotaBars({ quota }: { quota: Quota[] }) {
  if (quota.length === 0) return <section className="hm-quota" data-block="quota" data-state="error"><h2>額度</h2><p>讀不到額度：還沒有 session 回報 5h 或 7d 的用量。下一個 session 回報後就會出現。</p></section>;
  return (
    <section className="hm-quota" data-block="quota" aria-labelledby="h-quota">
      <h2 id="h-quota">額度 <span className="hm-hs">已用 %</span></h2>
      {quota.map((a) => {
        const n = quotaNotes(a);
        return (
          <div className="qb-acct" key={a.key}>
            <span className="qb-name" dir="auto">{a.name}</span>
            <Bar acct={a.name} w="5h" pct={a.w5.pct} note={n.n5} warn={false} />
            <Bar acct={a.name} w="7d" pct={a.w7.pct} note={n.n7} warn={n.warn7} />
          </div>
        );
      })}
    </section>
  );
}
const KN: [Kind, string][] = [['cacheRead', 'cache read'], ['cacheWrite1h', 'cache write 1h'], ['cacheWrite5m', 'cache write 5m'], ['output', 'output'], ['input', 'input']];
// 前 n 名加「其他」，一張圖最多 5 色
export function topModels(m: Record<string, number>, n = 4): [string, number][] {
  const s = Object.entries(m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const other: [string, number] = ['其他', s.slice(n).reduce((t, [, v]) => t + v, 0)];
  return s.length <= n + 1 ? s : [...s.slice(0, n), other];
}
export const chartTop = (days: Day[]) => Math.max(200, Math.ceil((Math.max(0, ...days.map((d) => d.usd)) * 1.1) / 200) * 200);
function Part({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <>
      <h4>{title}</h4>
      {items.map(([k, v], i) => v > 0 && (
        <div className="sp-tip-row" key={k}><i className="sp-sw" style={{ background: 'var(--hm-sp-' + (i + 1) + ')' }} /><span>{k}</span><span>{usd(v)}</span></div>
      ))}
    </>
  );
}
export function Spend30({ days, total }: { days: Day[]; total: number }) {
  const [cur, setCur] = useState(-1);
  const last = days.length - 1;
  if (total === 0 || last < 0) return <figure className="sc" data-block="spend-30d" data-state="empty"><figcaption className="sc-cap"><span>近 30 天每天花費</span><span>共 <b>$0.00</b></span></figcaption><p>近 30 天沒有花費。session 跑起來之後，每天一根長條會從右邊長出來。</p></figure>;
  const top = chartTop(days);
  const show = (i: number) => setCur(Math.max(0, Math.min(last, i)));
  const d = cur >= 0 ? days[cur] : null;
  const wd = (s: string) => '日一二三四五六'[new Date(s + 'T00:00').getDay()];
  const keys: Record<string, number> = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: last };
  return (
    <figure className="sc" data-block="spend-30d">
      <figcaption className="sc-cap"><span>近 30 天每天花費</span><span>共 <b>{usd(total)}</b></span></figcaption>
      <div className="sc-plot" tabIndex={0} role="group" aria-label="近 30 天每天花費長條圖；左右鍵逐日看成分和 model 的拆分" aria-describedby="sc-tip"
        onPointerLeave={() => setCur(-1)} onFocus={() => show(cur < 0 ? last : cur)} onBlur={() => setCur(-1)}
        onKeyDown={(e) => { if (e.key in keys) { e.preventDefault(); show(keys[e.key]); } if (e.key === 'Escape') setCur(-1); }}>
        <span className="sc-g sc-g1" aria-hidden="true"><span>${top.toLocaleString('en')}</span></span>
        <span className="sc-g sc-g2" aria-hidden="true"><span>${(top / 2).toLocaleString('en')}</span></span>
        <span className="sc-cols" aria-hidden="true">
          {days.map((x, i) => (
            <span key={x.day} className={'sc-col' + (i === cur ? ' on' : '')} data-today={i === last ? '' : undefined} onPointerMove={() => i !== cur && show(i)}>
              {x.usd > 0 && <i className="sc-bar" style={{ blockSize: ((x.usd / top) * 100).toFixed(1) + '%' }} />}
            </span>
          ))}
        </span>
        <table className="sr-only"><caption>近 30 天每天花費</caption><tbody>{days.map((x, i) => <tr key={x.day}><th scope="row">{dayLabel(x.day)}{i === last ? ' 今天' : ''}</th><td>{usd(x.usd)}</td></tr>)}</tbody></table>
      </div>
      <p className="sc-x" aria-hidden="true"><span>{dayLabel(days[0].day)}</span><span className="sc-x-t"><i />今天 {dayLabel(days[last].day)}</span></p>
      <div id="sc-tip" className="sc-tip" role="status" hidden={!d} style={{ insetInlineStart: 'clamp(0px, calc(' + (((cur + 0.5) / days.length) * 100).toFixed(1) + '% - 7.5rem), calc(100% - 15rem))' }}>
        {d && <>
          <h3><span>{dayLabel(d.day)}（{wd(d.day)}）{cur === last ? ' 今天，還沒過完' : ''}</span><span>{usd(d.usd)}</span></h3>
          <Part title="依成分" items={KN.map(([k, n]): [string, number] => [n, d.kinds[k] ?? 0])} />
          <Part title="依 model" items={topModels(d.models)} />
        </>}
      </div>
    </figure>
  );
}
export function SpendBox({ spend }: { spend: NowPayload['spend'] }) {
  return (
    <section className="hm-spend" data-block="spend" aria-labelledby="h-spend">
      <h2 id="h-spend">花費<a className="hs-go" href="#/review/spend" data-action="open-spend">回顧・花費<ChevronRight aria-hidden="true" /></a></h2>
      <div className="hm-today" data-block="spend-today">
        <a href="#/review/spend" data-action="open-spend" title="今天花了多少；點進回顧・花費"><span>今天</span><b>{usd(spend.today)}</b></a>
        <a href="#/review/spend" data-action="open-spend" title="這週一起花了多少；點進回顧・花費"><span>本週</span><b>{usd(spend.week)}</b></a>
      </div>
      <Spend30 days={spend.days} total={spend.total30} />
    </section>
  );
}
export function Landed({ n, usdPer }: NowPayload['landedToday']) {
  if (n === 0) return <p className="hm-landed" data-block="landed-today" data-state="empty">今天還沒有落地。任務跑完 land 那一站，這裡會加一件，點進回顧看每件花多少。</p>;
  return (
    <a className="hm-landed" href="#/review" data-block="landed-today" data-action="open-review" title="今天落地幾件、每件花多少；點進回顧">
      <span>今日落地</span><span><b>{n}</b> 件</span><span>{usdPer == null ? '—' : usd(usdPer) + ' / 件'}</span>
    </a>
  );
}
// 清掉：onClear（首頁給 clearStale）每個 root POST 一次 /clear-stale，回一句話；沒給 onClear 時連到任務頁「停了沒收」
export function Stopped({ stopped, onClear }: { stopped: NowPayload['stopped']; onClear?: () => Promise<string> }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const { n, oldestId, oldestMs } = stopped;
  if (n === 0) return <p className="hm-stop-s" data-block="stopped" data-state="empty">沒有停了沒收的 session。關掉視窗但沒收的 session 會出現在這裡，可以一次清掉。</p>;
  const go = async (clear: () => Promise<string>) => {
    setBusy(true);
    try { setSaid(await clear()); } catch (e) { setSaid('沒有清掉：' + (e instanceof Error ? e.message : String(e))); } finally { setBusy(false); }
  };
  return (
    <div className="hm-stop" data-block="stopped">
      <Hourglass className="hm-eic warn" aria-label="停了沒收" />
      <a className="hm-stop-n" href="#/list?state=stale" data-action="list-stopped"><b>{n}</b> 個停了沒收</a>
      {oldestId && <p className="hm-stop-s">最久 <span className="mono">{oldestId.slice(0, 8)}</span>{oldestMs != null && <>，停了 <span>{dur(oldestMs)}</span></>}</p>}
      {onClear
        ? <button type="button" className="hm-stop-b" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} onClick={() => void go(onClear)}>
            <Trash2 aria-hidden="true" /><span>{busy ? '清除中…' : '清掉 ' + n + ' 個 session'}</span></button>
        : <a className="hm-stop-b" href="#/list?state=stale" data-action="clear-stale">到任務頁清掉 {n} 個</a>}
      {said && <p className="hm-stop-s" role="status">{said}</p>}
    </div>
  );
}
```

5. Write the styles: the shared field classes and the rail, from `mockup.html` lines 191-195, 332-384 and 101-107.

In `station-ui/src/v3/home/base.css`:

```css
/* station-ui/src/v3/home/base.css — 首頁與任務清單的欄位收法、右欄（mockup.html 的 clamp、qb、sc、hm-stop）。顏色只用 Station 既有 token。 */
.clamp1 { display: block; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clamp2, .clamp3 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; min-inline-size: 0; } .clamp3 { -webkit-line-clamp: 3; }
.noname { font-weight: 500; color: var(--sd-muted-ink); } .noname .mono, .mono { font-family: var(--font-mono); }
.dash { color: var(--sd-muted-ink); } .hm-dots { display: inline-flex; gap: 4px; flex-shrink: 0; }
.hm-dot { inline-size: 8px; block-size: 8px; box-sizing: border-box; border: 1px solid var(--muted-foreground); border-radius: 50%; } .hm-dot[data-at="done"] { background: var(--muted-foreground); }
.hm-dot[data-at="now"] { border-color: var(--foreground); background: var(--foreground); box-shadow: 0 0 0 2px var(--background), 0 0 0 3px var(--foreground); }
.hm-eic { inline-size: 16px; block-size: 16px; margin-block-start: 4px; color: var(--sd-ok); flex-shrink: 0; } .hm-eic.warn { color: var(--sd-warn); }
.hm-hs { margin-inline-start: auto; font-size: 12px; font-weight: 400; color: var(--sd-muted-ink); white-space: nowrap; }
/* Spend.css:2-3 的前五色，換本地名：v3 bundle 不帶 v2 的 Spend.css */
:root { --hm-sp-1: #2a78d6; --hm-sp-2: #eb6834; --hm-sp-3: #1baf7a; --hm-sp-4: #eda100; --hm-sp-5: #e87ba4; }
.dark { --hm-sp-1: #3987e5; --hm-sp-2: #d95926; --hm-sp-3: #199e70; --hm-sp-4: #c98500; --hm-sp-5: #d55181; } .hm-quota { display: flex; flex-direction: column; gap: 4px; }
.qb-acct { display: grid; gap: 8px; } .qb-acct + .qb-acct { margin-block-start: 4px; padding-block-start: 8px; border-block-start: 1px solid var(--border); }
.qb-name { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qb { display: grid; grid-template-columns: 24px minmax(0, 1fr) 40px; align-items: center; column-gap: 8px; min-block-size: 44px; margin-inline: -8px; padding: 4px 8px; border-radius: 6px; color: inherit; text-decoration: none; transition: background-color 150ms ease-out; }
.qb:hover { background: var(--muted); } .qb:focus-visible, .sc-plot:focus-visible, .hm-stop-b:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.qb-w { font-size: 12px; font-weight: 600; color: var(--sd-muted-ink); }
.qb-t { display: block; block-size: 8px; border-radius: 2px; background: color-mix(in oklch, var(--foreground) 14%, transparent); overflow: hidden; }
.qb-t i { display: block; block-size: 100%; border-radius: 2px; background: var(--muted-foreground); } .qb[data-warn] .qb-t i { background: var(--sd-warn); }
.qb-none { min-block-size: 32px; } .qb-none .qb-r { grid-column: 2; grid-row: 1; }
.qb-n { justify-self: end; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; } .qb-n small { font-size: 12px; color: var(--sd-muted-ink); }
.qb-r { grid-column: 2 / -1; min-inline-size: 0; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qb[data-warn] .qb-r { color: var(--sd-warn); font-weight: 600; } .hm-spend { display: flex; flex-direction: column; gap: 8px; padding-block-start: 16px; border-block-start: 1px solid var(--border); }
.hm-spend h2 { display: flex; align-items: center; margin: 0; font-size: 14px; }
.hs-go { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; font-size: 13px; font-weight: 400; color: var(--sd-muted-ink); }
.hs-go svg { inline-size: 14px; block-size: 14px; } .hm-today { display: flex; gap: 24px; align-items: flex-end; }
.hm-today a { display: flex; flex-direction: column; color: inherit; text-decoration: none; font-size: 12px; } .hm-today b { font-size: 24px; font-variant-numeric: tabular-nums; }
.sc { position: relative; margin: 0; display: flex; flex-direction: column; gap: 4px; } .sc-cap { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--sd-muted-ink); }
.sc-cap b { font-size: 14px; color: var(--foreground); } .sc-plot { position: relative; block-size: 120px; border-radius: 2px; }
.sc-g { position: absolute; inset-inline: 0; border-block-start: 1px solid color-mix(in oklch, var(--foreground) 9%, transparent); pointer-events: none; } .sc-g1 { inset-block-start: 0; }
.sc-g2 { inset-block-start: 50%; } .sc-g span { position: absolute; inset-block-start: 2px; font-size: 12px; line-height: 1; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.sc-cols { position: absolute; inset: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: 2px; border-block-end: 1px solid color-mix(in oklch, var(--foreground) 24%, transparent); }
.sc-col { display: flex; align-items: flex-end; justify-content: center; min-inline-size: 0; }
.sc-bar { display: block; inline-size: 100%; max-inline-size: 24px; border-radius: 2px 2px 0 0; background: color-mix(in oklch, var(--muted-foreground) 75%, transparent); }
.sc-col[data-today] .sc-bar { background: var(--sd-warn); } .sc-col.on { background: color-mix(in oklch, var(--foreground) 7%, transparent); }
.sc-col.on:not([data-today]) .sc-bar { background: var(--foreground); } .sc-x { display: flex; justify-content: space-between; margin: 0; font-size: 12px; color: var(--sd-muted-ink); }
.sc-x-t { display: inline-flex; align-items: center; gap: 4px; color: var(--foreground); font-weight: 600; } .sc-x-t i { inline-size: 8px; block-size: 8px; border-radius: 2px; background: var(--sd-warn); }
.sc-tip { position: absolute; inset-block-end: calc(100% + 4px); inline-size: 15rem; padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--card); pointer-events: none; z-index: 5; }
.sc-tip h3 { display: flex; justify-content: space-between; gap: 8px; margin: 0 0 4px; font-size: 13px; } .sc-tip h4 { margin: 8px 0 4px; font-size: 12px; font-weight: 500; color: var(--sd-muted-ink); }
.sp-tip-row { display: grid; grid-template-columns: 8px minmax(0, 1fr) auto; align-items: center; gap: 8px; font-size: 12px; line-height: 1.6; }
.sp-sw { inline-size: 8px; block-size: 8px; border-radius: 2px; }
.hm-landed { display: flex; align-items: baseline; gap: 8px; margin: 0; padding-block: 8px; font-size: 13px; color: inherit; text-decoration: none; } .hm-landed b { font-size: 18px; }
.hm-stop { display: grid; grid-template-columns: 18px minmax(0, 1fr); align-items: center; gap: 0 8px; padding-block-start: 16px; border-block-start: 1px solid var(--border); }
.hm-stop-n { display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; font-size: 14px; color: inherit; }
.hm-stop-s { grid-column: 2; margin: 0; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); }
.hm-stop-b { grid-column: 2; justify-self: start; display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; margin-block-start: 8px; padding-inline: 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; color: inherit; }
.hm-stop-b svg { inline-size: 14px; block-size: 14px; }
```

6. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/Rail.test.tsx && npx tsc --noEmit
```

7. Commit:

```
git -C F:/ymlab/fankeel add station-ui/src/v3/home/bits.tsx station-ui/src/v3/home/Rail.tsx station-ui/src/v3/home/base.css station-ui/src/v3/home/Rail.test.tsx
git -C F:/ymlab/fankeel commit -m "feat(station-v3): home rail — quota bars, 30-day spend chart, landed, stopped"
```

## Task 2: the home page

**Files:**
- Modify: `station-ui/src/v3/home/Home.tsx` — new: the three-column home (`等你決定`, `在跑` with `最近結束`, the rail)
- Modify: `station-ui/src/v3/home/home.css` — new: the three-column grid and the row and gate styles
- Read: `station-ui/src/v3/home/bits.tsx` — `dur`, `endLabel`, `hhmm`, `tip`, `Dots`, `Name`, `Cost` (Task 1)
- Read: `station-ui/src/v3/home/Rail.tsx` — `QuotaBars`, `SpendBox`, `Landed`, `Stopped` (Task 1)
- Read: `station-ui/src/v3/api.ts` — `usePoll`, `getJson`, `postForm` (group E1)
- Read: `station-ui/src/v3/types.ts` — `NowPayload`, `GateSummary`, `Row`, `SessionsPage` (group E1)
- Read: `station-ui/src/v3/Shell.tsx` — `useGateDrawer` (group E2)
- Read: `station-ui/src/components/Work.tsx` — lines 111-128, v2's 清掉: one `/clear-stale` per root
- Read: `station-ui/src/v3/task/GateAnswer.tsx` — `GateAnswer` (group G)
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup.html` — lines 21-92 and 196-259 (CSS), 397-405 (the home frame), 476-536 (row rules and caps)
- Test: `station-ui/src/v3/home/Home.test.tsx`

**Interfaces:**
- Consumes: `usePoll<T>(path: string|null, ms = 3000): { data: T|null, error: string|null, loading: boolean }`, `getJson<T>(path: string): Promise<T>` and `postForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>` from `station-ui/src/v3/api.ts`; `useGateDrawer(): { open(): void }` from `station-ui/src/v3/Shell.tsx`; `<GateAnswer gate: GateSummary compact?: boolean />` from `station-ui/src/v3/task/GateAnswer.tsx`; `NowPayload`, `GateSummary`, `Row`, `SessionsPage`; Task 1's `dur`, `endLabel`, `hhmm`, `tip`, `Dots`, `Name`, `Cost`, `QuotaBars`, `SpendBox`, `Landed`, `Stopped`
- Produces: `default function Home(): JSX.Element`; `HomeBody({ now: NowPayload, error: string | null, onMore(): void })`; `clearStale(): Promise<string>`; `CAPS = { waiting: 2, running: 8 }` in `station-ui/src/v3/home/Home.tsx`

**Flows:** F1, F2

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `station-ui/src/v3/home/Home.test.tsx`:

```tsx
// covers: v3-home#screen-home
// covers: v3-home#list-waiting
// covers: v3-home#task-gate
// covers: v3-home#gate-basis
// covers: v3-home#list-running
// covers: v3-home#recent-ended
// covers: v3-home#stopped
// station-ui/src/v3/home/Home.test.tsx — v3 首頁（spec §4、mockup.html?frame=home）：只讀 now.json，等最久的攤開答，在跑只列在跑，放不下收成「再 N 個」，清掉每個 root 送一次。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GateSummary, NowPayload, Row, SessionsPage } from '../types';
vi.mock('../api', () => ({ usePoll: vi.fn(), getJson: vi.fn(), postForm: vi.fn(), postAnswer: vi.fn() }));
const drawer = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../Shell', () => ({ useGateDrawer: () => drawer }));
vi.mock('../task/GateAnswer', () => ({ GateAnswer: ({ gate, compact }: { gate: GateSummary; compact?: boolean }) => <div data-testid="answer" data-id={gate.id} data-compact={String(!!compact)} /> }));
import { getJson, postForm, usePoll } from '../api';
import Home, { clearStale } from './Home';

const MIN = 60e3;
const AT = new Date(2026, 10, 27, 11, 46).getTime();
const F = { stuck: false, clash: false, gate: false, ask: false };
const R = (o: Partial<Row>): Row => ({ id: 'r', sid8: 'r0000000', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
  usd: 1.5, waitedMs: null, endedAt: null, updatedAt: AT, flags: F, lastAnswer: null, ...o });
const G = (i: number): GateSummary => ({ id: 'g' + i, sid8: 'g' + i, root: 'F:/r', task: '四模型（Fable/Opus/Sonnet/Haiku）各畫一版全新 Station', stage: 'design', next: '收工', header: 'Design -> 收工',
  question: '四模型基準草圖，看完就收工？ ' + i, options: [{ label: 'Wrap up — 收工', description: '收工', recommended: true }], plain: { done: '畫了四張', result: '差在組織方式', decide: '收工或補畫', risk: '沒跑審查' },
  askedAt: AT - (533 + i) * MIN, basis: [], lastAnswer: null });
const N = (o: Partial<NowPayload> = {}): NowPayload => ({ at: AT, waiting: [G(0)], running: [R({ id: 'a' })], recent: [], counts: { all: 987, live: 1, stale: 27, down: 959 }, quota: [],
  spend: { today: 238.87, week: 1650.78, total30: 0, days: [] }, landedToday: { n: 0, usdPer: null }, stopped: { n: 0, oldestId: null, oldestMs: null }, ...o });
const poll = vi.mocked(usePoll);
const show = (now: NowPayload | null, error: string | null = null) => { poll.mockReturnValue({ data: now, error, loading: !now }); return render(<Home />); };

describe('v3 home', () => {
  it('polls now.json and nothing else; the page root is screen-home, with no shell of its own', () => {
    const { container } = show(N({ waiting: [G(0), G(1), G(2)] }));
    expect(new Set(poll.mock.calls.map((c) => c[0]))).toEqual(new Set(['/station/v3/now.json']));
    expect((container.firstElementChild as HTMLElement).dataset.block).toBe('screen-home');
  });
  it('the longest-waiting gate is open with its question, plain lines and a compact answer box', () => {
    show(N({ waiting: [G(0), G(1)] }));
    expect(document.getElementById('gq-home')!.textContent).toBe('四模型基準草圖，看完就收工？ 0');
    expect(screen.getByText('等了 8 時 53 分')).toBeTruthy();
    expect(screen.getByText('差在組織方式')).toBeTruthy();
    expect(screen.getByTestId('answer').dataset).toMatchObject({ id: 'g0', compact: 'true' });
    expect(screen.getByText('全文').closest('a')!.getAttribute('href')).toBe('#/gate/g0');
  });
  it('past two more waiting rows the rest fold into 再 N 個, which opens the drawer', () => {
    show(N({ waiting: Array.from({ length: 30 }, (_, i) => G(i)) }));
    expect(screen.getAllByRole('list', { name: '其他在等你的關卡' })[0].querySelectorAll('a.hm-row')).toHaveLength(2);
    fireEvent.click(screen.getByText(/再 27 個在等/));
    expect(drawer.open).toHaveBeenCalledOnce();
  });
  it('在跑 lists running rows only, eight on screen, with the gate flag, id and dash cost', () => {
    const run = Array.from({ length: 12 }, (_, i) => R({ id: 'a' + i, sid8: 'a' + i, usd: i === 1 ? null : 2 }));
    run[0] = R({ id: 'w', sid8: 'w0000000', stage: 'design', flags: { ...F, gate: true }, waitedMs: 23 * MIN });
    show(N({ running: run }));
    const rows = screen.getByRole('list', { name: '在跑的 session' }).querySelectorAll('a.hm-row');
    expect(rows).toHaveLength(8);
    expect(rows[0].getAttribute('data-need')).toBe('gate');
    expect(rows[0].textContent).toContain('等你 23 分');
    expect(rows[0].textContent).toContain('w0000000');
    expect(rows[1].querySelector('[aria-label="沒有花費紀錄"]')).toBeTruthy();
    expect(screen.getByText('再 4 個在跑，在任務頁看全部 ›').getAttribute('href')).toBe('#/list?state=live');
  });
  it('最近結束 shows how each ended, its project and time; the foot links the list of all 987', () => {
    show(N({ recent: [R({ id: 'e1', state: 'down', stage: 'land', project: 'Trovara', endedAt: AT - 60 * MIN }), R({ id: 'e2', state: 'down', stage: 'build', task: '', sid8: '22b89883' })] }));
    const list = screen.getByRole('list', { name: '最近結束的 2 個任務' });
    expect(list.textContent).toContain('落地Trovara · 10:46 結束');
    expect(list.textContent).toContain('沒有任務名 22b89883 · build');
    expect(screen.getByText('已結束 959 個').closest('a')!.getAttribute('href')).toBe('#/list?state=down');
    expect(screen.getByText('在任務頁搜尋全部 987 個 ›')).toBeTruthy();
  });
  it('empty, loading and error states', () => {
    show(N({ waiting: [], running: [] }));
    expect(screen.getByText(/沒有人在等你/)).toBeTruthy();
    expect(screen.getByText(/沒有任務在跑/)).toBeTruthy();
    show(null);
    expect(document.querySelector('[data-block="screen-home"][aria-busy="true"]')).toBeTruthy();
    show(null, 'now.json 回 502');
    expect(screen.getByRole('alert').textContent).toContain('now.json 回 502');
  });
  it('清掉 reads every stale page and posts /clear-stale once per root, through postForm only', async () => {
    const S = (id: string, root: string) => R({ id, root, state: 'stale' });
    const pg = (rows: Row[], next: string | null): SessionsPage => ({ rows, next, total: 3, counts: { all: 987, live: 1, stale: 3, down: 959 } });
    vi.mocked(getJson).mockResolvedValueOnce(pg([S('s1', 'F:/a'), S('s2', 'F:/b')], 'c2')).mockResolvedValueOnce(pg([S('s3', 'F:/a')], null));
    vi.mocked(postForm).mockResolvedValue({ ok: true, status: 200, text: '' });
    expect(await clearStale()).toBe('清掉了 2 個專案裡停了沒收的 session');
    expect(vi.mocked(getJson).mock.calls.map((c) => c[0])).toEqual(['/station/v3/sessions?limit=100&state=stale', '/station/v3/sessions?limit=100&state=stale&cursor=c2']);
    expect(vi.mocked(postForm).mock.calls).toEqual([['/clear-stale', { root: 'F:/a' }], ['/clear-stale', { root: 'F:/b' }]]);
    vi.mocked(getJson).mockResolvedValueOnce(pg([S('s1', 'F:/a')], null));
    vi.mocked(postForm).mockResolvedValueOnce({ ok: false, status: 409, text: 'cleared 0; refused 1\ns1: active' });
    expect(await clearStale()).toBe('沒有全部清掉：cleared 0; refused 1');
    show(N({ stopped: { n: 3, oldestId: null, oldestMs: null } }));
    expect(screen.getByText('清掉 3 個 session')).toBeTruthy();
  });
});
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/Home.test.tsx
```

Expected: fails, because Home.tsx does not exist yet.

3. Write the page.

In `station-ui/src/v3/home/Home.tsx`:

```tsx
// station-ui/src/v3/home/Home.tsx — v3 首頁（spec §4、mockup.html?frame=home）：等你決定｜在跑＋最近結束｜右欄。只讀 /station/v3/now.json，一屏放完，放不下的收成「再 N 個」。
// Shell 由 main.tsx 包在外面：這頁的根是 screen 的第一個子元素，「再 N 個」用 useGateDrawer 開 Shell 的答題框。
import { CircleCheck, CircleX, Hand, LoaderCircle, Maximize2 } from 'lucide-react';
import { getJson, postForm, usePoll } from '../api';
import { useGateDrawer } from '../Shell';
import { GateAnswer } from '../task/GateAnswer';
import type { GateSummary, NowPayload, Row, SessionsPage } from '../types';
import { Cost, Dots, dur, endLabel, hhmm, Name, tip } from './bits';
import { Landed, QuotaBars, SpendBox, Stopped } from './Rail';
import './home.css';

export const CAPS = { waiting: 2, running: 8 };
const PL: [keyof NonNullable<GateSummary['plain']>, string][] = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '風險']];

function Plain({ gate }: { gate: GateSummary }) {
  if (!gate.plain) return <p className="hm-basis" data-block="gate-basis"><span>依據</span><a href={'#/gate/' + gate.id} data-action="open-basis">{gate.basis[0]?.label ?? '關卡頁的報告'}</a></p>;
  const p = gate.plain;
  return <dl className="hm-plain" data-block="gate-basis">{PL.map(([k, w]) => p[k] && <div key={k}><dt>{w}</dt><dd className="clamp1" dir="auto" title={tip(p[k])}>{p[k]}</dd></div>)}</dl>;
}
function HeadGate({ gate, at }: { gate: GateSummary; at: number }) {
  return (
    <article className="hm-gate" data-block="task-gate" aria-labelledby="gq-home">
      <header className="hm-gh">
        <Hand className="hm-hand" aria-label="等你決定" />
        <a className="hm-gate-t clamp2" dir="auto" href={'#/task/' + gate.id} data-action="open-task" title={tip(gate.task)}>{gate.task || '沒有任務名 · ' + gate.sid8}</a>
        <a className="hm-ib" href={'#/gate/' + gate.id} data-action="expand-gate" title="展開成關卡頁看全文"><Maximize2 aria-hidden="true" /><span>全文</span></a>
      </header>
      <p className="hm-gmeta"><span>{gate.stage}{gate.next ? ' → ' + gate.next : ''}</span><span className="mono">{gate.sid8}</span><span className="hm-wait">等了 {dur(at - gate.askedAt)}</span></p>
      <h3 id="gq-home" className="hm-q clamp3" dir="auto" title={tip(gate.header + ' | ' + gate.question)}>{gate.question}</h3>
      <Plain gate={gate} />
      <GateAnswer gate={gate} compact />
    </article>
  );
}
function Waiting({ gates, at, onMore }: { gates: GateSummary[]; at: number; onMore(): void }) {
  const [head, ...rest] = gates;
  return (
    <section className="hm-col" data-block="list-waiting" data-job="first" aria-labelledby="h-wait" data-state={head ? undefined : 'empty'}>
      <h2 id="h-wait" className="hm-h"><Hand className="hm-hic wait" aria-hidden="true" /><span>等你決定</span><span className="hm-count">{gates.length}</span><span className="hm-hs">等最久的攤開在這裡答</span></h2>
      {!head ? <p className="hm-only">沒有人在等你。有 session 停在關卡時，等最久的那關會攤開在這裡，頂列鈴鐺也會跳數字。</p> : (
        <div className="hm-wbody">
          <HeadGate gate={head} at={at} />
          {rest.length > 0 && (
            <ul className="hm-rows" aria-label="其他在等你的關卡">
              {rest.slice(0, CAPS.waiting).map((g) => (
                <li key={g.id}><a className="hm-row" href={'#/gate/' + g.id} data-action="open-task">
                  <Hand className="hm-eic warn" aria-label="等你" />
                  <span className="hm-t"><b className="clamp2" dir="auto" title={tip(g.task)}>{g.task || '沒有任務名 · ' + g.sid8}</b>
                    <small dir="auto" title={tip(g.header + ' | ' + g.question)}><span className="hm-stage">{g.stage}{g.next ? ' → ' + g.next : ''}</span><span className="hm-note">{g.question}</span></small></span>
                  <span className="hm-r hm-wait"><span className="sr-only">等了 </span>{dur(at - g.askedAt)}</span>
                </a></li>
              ))}
              {rest.length > CAPS.waiting && <li><button type="button" className="hm-more" data-action="open-gate" onClick={onMore}>再 {rest.length - CAPS.waiting} 個在等，開答題框看全部 ›</button></li>}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
function RunRow({ row }: { row: Row }) {
  const f = row.flags;
  const need = f.gate ? 'gate' : f.stuck ? 'stuck' : f.clash ? 'clash' : undefined;
  const flag = f.gate ? '等你' + (row.waitedMs != null ? ' ' + dur(row.waitedMs) : '') : f.stuck ? '卡住' : f.clash ? '撞檔' : '';
  const Icon = need ? Hand : LoaderCircle;
  return (
    <li><a className="hm-row" href={'#/task/' + row.id} data-action="open-task" data-need={need}>
      <Icon className={'hm-eic' + (need ? ' warn' : '')} aria-label={need ? flag : '在跑'} />
      <span className="hm-t"><Name row={row} />
        <small className={'hm-sub' + (need ? ' warn' : '')} title={tip([row.stage, flag, row.lastAnswer && '最後答 ' + row.lastAnswer].filter(Boolean).join(' · '))}>
          {row.route.length > 0 && <Dots route={row.route} stage={row.stage} />}
          {row.stage && <span className="hm-stage">{row.stage}</span>}
          {row.task && <span className="mono hm-id">{row.sid8}</span>}
          {flag && <span className="hm-flag">{flag}</span>}
          {row.lastAnswer && <span className="hm-note">最後答 {row.lastAnswer}</span>}
        </small></span>
      <span className="hm-r"><span className="sr-only">花費 </span><Cost v={row.usd} /></span>
    </a></li>
  );
}
function Recent({ rows, at, ended }: { rows: Row[]; at: number; ended: number }) {
  return (
    <section className="hm-recent" data-block="recent-ended" aria-labelledby="h-recent">
      <h3 id="h-recent" className="hm-rh"><span>最近結束</span><a href="#/list?state=down" data-action="open-ended">已結束 {ended} 個</a></h3>
      <ul className="hm-rows hm-end" aria-label={'最近結束的 ' + rows.length + ' 個任務'}>
        {rows.map((r) => (
          <li key={r.id}><a className="hm-row" href={'#/task/' + r.id} data-action="open-task">
            {r.stage === 'land' ? <CircleCheck className="hm-eic" aria-label="落地結束" /> : <CircleX className="hm-eic warn" aria-label={'停在 ' + (r.stage ?? '—')} />}
            <span className="hm-t"><Name row={r} /><small><span>{r.stage === 'land' ? '落地' : '停在 ' + (r.stage ?? '—')}</span><span dir="auto">{r.project}{r.endedAt != null ? ' · ' + endLabel(r.endedAt, at) + ' 結束' : ''}</span></small></span>
            <span className="hm-r"><span className="sr-only">花費 </span><Cost v={r.usd} /></span>
          </a></li>
        ))}
      </ul>
    </section>
  );
}
function Running({ now }: { now: NowPayload }) {
  const run = now.running;
  return (
    <section className="hm-col" data-block="list-running" data-job="spot" aria-labelledby="h-run" data-state={run.length ? undefined : 'empty'}>
      <h2 id="h-run" className="hm-h"><LoaderCircle className="hm-hic" aria-hidden="true" /><span>在跑</span><a className="hm-count" href="#/list?state=live" data-action="list-sessions">{run.length}</a><span className="hm-hs">右邊是 session 花費</span></h2>
      <div className="hm-runbody">
        {run.length === 0 ? <p className="hm-only">沒有任務在跑。在任何專案打 /fankeel 開一個任務，它會出現在這裡。</p> : (
          <ul className="hm-rows hm-run" aria-label="在跑的 session">
            {run.slice(0, CAPS.running).map((r) => <RunRow key={r.id} row={r} />)}
            {run.length > CAPS.running && <li><a className="hm-more" href="#/list?state=live" data-action="open-list">再 {run.length - CAPS.running} 個在跑，在任務頁看全部 ›</a></li>}
          </ul>
        )}
        {run.length > 0 && run.length < 4 && now.stopped.n > 0 && <p className="hm-only"><span>只有 {run.length} 個在跑。</span><span>停了沒收的 {now.stopped.n} 個在右欄。</span></p>}
        <Recent rows={now.recent} at={now.at} ended={now.counts.down} />
      </div>
      <p className="hm-foot"><a href="#/list" data-action="open-tasks">在任務頁搜尋全部 {now.counts.all} 個 ›</a></p>
    </section>
  );
}
// 清掉：now.json 只帶停了幾個，所以 state=stale 的列一頁 100 讀完，每個 root POST 一次 /clear-stale（v2 Work.tsx:121 同一條；nonce 由 postForm 帶）
export async function clearStale(): Promise<string> {
  const roots = new Set<string>();
  let cursor: string | null = null;
  do {
    const q = new URLSearchParams({ limit: '100', state: 'stale' });
    if (cursor) q.set('cursor', cursor);
    const p: SessionsPage = await getJson<SessionsPage>('/station/v3/sessions?' + q.toString());
    for (const r of p.rows) roots.add(r.root);
    cursor = p.next;
  } while (cursor);
  const refused: string[] = [];
  for (const root of roots) {
    const r = await postForm('/clear-stale', { root });
    if (!r.ok) refused.push(r.status ? r.text.trim().split('\n')[0] : '連不上 station serve');
  }
  return refused.length ? '沒有全部清掉：' + refused[0] : '清掉了 ' + roots.size + ' 個專案裡停了沒收的 session';
}
export function HomeBody({ now, error, onMore }: { now: NowPayload; error: string | null; onMore(): void }) {
  return (
    <div className="hm" data-block="screen-home">
      <Waiting gates={now.waiting} at={now.at} onMore={onMore} />
      <Running now={now} />
      <aside className="hm-col hm-rail" data-block="home-rail" aria-label="額度、花費、落地、停了沒收">
        <QuotaBars quota={now.quota} />
        <SpendBox spend={now.spend} />
        <Landed {...now.landedToday} />
        <Stopped stopped={now.stopped} onClear={clearStale} />
        <p className="hm-fresh">{now.counts.all} 個 session 由伺服器算好 · {hhmm(now.at)} 更新{error ? ' · 這次沒讀到：' + error : ''}</p>
      </aside>
    </div>
  );
}
export default function Home() {
  const { data, error } = usePoll<NowPayload>('/station/v3/now.json');
  const drawer = useGateDrawer();
  if (data) return <HomeBody now={data} error={error} onMore={drawer.open} />;
  if (error) return <div className="hm" data-block="screen-home"><div className="hm-err" role="alert"><p>首頁沒讀到：{error}。</p><p>每 3 秒會自己再讀一次；鈴鐺和聊天裡的關卡連結照樣會出現。</p></div></div>;
  return <div className="hm" data-block="screen-home" aria-busy="true"><span className="sr-only">讀取中</span></div>;
}
```

4. Write the styles, from `mockup.html` lines 21-92 and 196-259.

In `station-ui/src/v3/home/home.css`:

```css
/* station-ui/src/v3/home/home.css — v3 首頁三欄（mockup.html 的 .hm）：1440×900 不捲，欄位在自己的框裡捲。 */
.hm { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 320px; grid-template-rows: minmax(0, 1fr); gap: 32px; padding: 24px; box-sizing: border-box; block-size: 100%; }
.hm-col { display: flex; flex-direction: column; gap: 16px; min-block-size: 0; min-inline-size: 0; } .hm-h { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 15px; font-weight: 600; }
.hm-hic { inline-size: 18px; block-size: 18px; color: var(--sd-muted-ink); flex-shrink: 0; } .hm-hic.wait, .hm-hand { color: var(--sd-warn); }
.hm-count { font-variant-numeric: tabular-nums; color: inherit; } .hm-wbody { display: flex; flex-direction: column; gap: 16px; flex: 1; min-block-size: 0; }
.hm-wbody > .hm-gate { flex: 0 1 auto; min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; } .hm-wbody > .hm-rows { flex: 1 0 64px; min-block-size: 64px; }
.hm-gate { display: flex; flex-direction: column; gap: 8px; flex-shrink: 0; padding: 16px; border: 1px solid color-mix(in oklch, var(--sd-warn) 45%, var(--border)); border-radius: 10px; background: var(--card); }
.hm-gh { display: flex; align-items: flex-start; gap: 8px; } .hm-hand { inline-size: 16px; block-size: 16px; margin-block-start: 8px; flex-shrink: 0; }
.hm-gate-t { flex: 1; min-inline-size: 0; margin-block: 8px; font-size: 14px; font-weight: 600; line-height: 1.4; color: inherit; }
.hm-ib { display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; padding-inline: 8px; font-size: 12px; color: var(--sd-muted-ink); } .hm-ib svg { inline-size: 14px; block-size: 14px; }
.hm-gmeta { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding-inline-start: 24px; font-size: 12px; color: var(--sd-muted-ink); }
.hm-wait { flex-shrink: 0; color: var(--sd-warn); font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; } .hm-q { margin: 0; font-size: 15px; line-height: 1.4; }
.hm-plain { margin: 0; display: grid; gap: 4px; font-size: 13px; line-height: 1.5; } .hm-plain > div { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; }
.hm-plain dt { color: var(--sd-muted-ink); font-size: 12px; } .hm-plain dd { margin: 0; }
.hm-basis { margin: 0; display: flex; gap: 16px; font-size: 13px; color: var(--sd-muted-ink); }
.hm-rows { list-style: none; margin: 0; padding: 0; min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; border-block-start: 1px solid var(--border); }
.hm-row { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: start; column-gap: 16px; min-block-size: 44px; padding: 4px 8px; border-block-end: 1px solid var(--border); color: inherit; text-decoration: none; box-sizing: border-box; transition: background-color 150ms ease-out; }
.hm-row:hover { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.hm-row:focus-visible, .hm-more:focus-visible, .hm-foot a:focus-visible, .hm-ib:focus-visible, .hm-gate-t:focus-visible, .hm-rh a:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.hm-t { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; } .hm-t b { font-size: 14px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.hm-t small { display: flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-t small.warn { color: var(--sd-warn); } .hm-stage, .hm-id { flex-shrink: 0; }
.hm-flag { flex-shrink: 0; font-weight: 600; } .hm-note { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; }
.hm-r { font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-more { display: flex; align-items: center; inline-size: 100%; min-block-size: 36px; padding-inline: 40px 8px; border: 0; background: none; font-size: 13px; color: var(--sd-muted-ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.hm-runbody { display: flex; flex-direction: column; gap: 16px; flex: 0 1 auto; min-block-size: 0; } .hm-runbody > .hm-run { flex: 0 1 auto; min-block-size: 0; }
.hm-only { margin: 0; padding-inline: 8px; display: flex; flex-wrap: wrap; column-gap: 4px; font-size: 13px; line-height: 1.7; color: var(--sd-muted-ink); }
.hm-recent { display: flex; flex-direction: column; gap: 8px; min-block-size: 0; }
.hm-rh { margin: 0; display: flex; align-items: center; justify-content: space-between; padding-inline: 8px; font-size: 13px; font-weight: 600; }
.hm-rh a { min-block-size: 36px; display: inline-flex; align-items: center; font-weight: 400; color: var(--sd-muted-ink); } .hm-end .hm-r { font-weight: 500; color: var(--sd-muted-ink); }
.hm-foot { margin: 0; margin-block-start: auto; font-size: 13px; color: var(--sd-muted-ink); flex-shrink: 0; }
.hm-foot a { display: inline-flex; align-items: center; min-block-size: 36px; color: inherit; }
.hm-fresh { margin: 0; margin-block-start: auto; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); }
.hm-err { grid-column: 1 / -1; font-size: 13px; line-height: 1.7; color: var(--destructive); }
@media (prefers-reduced-motion: reduce) { .hm-row { transition: none; } }
@media (width <= 1100px) { .hm { grid-template-columns: minmax(0, 1fr); block-size: auto; padding: 16px; gap: 24px; } .hm-rows { overflow: visible; } }
```

5. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/Home.test.tsx && npx tsc --noEmit
```

6. Commit:

```
git -C F:/ymlab/fankeel add station-ui/src/v3/home/Home.tsx station-ui/src/v3/home/home.css station-ui/src/v3/home/Home.test.tsx
git -C F:/ymlab/fankeel commit -m "feat(station-v3): home — longest gate inline, running only, recent ended, rail"
```

## Task 3: the task list and page registration

**Files:**
- Modify: `station-ui/src/v3/home/TaskList.tsx` — new: search, the four state tabs, the 50-row table and loading the next page on scroll
- Modify: `station-ui/src/v3/home/list.css` — new: the list layout, where the table scrolls in its own box
- Modify: `station-ui/src/v3/home/index.ts` — new: registers `home` and `list`
- Read: `station-ui/src/v3/home/bits.tsx` — `Name`, `Cost`, `Dash`, `endLabel`, `tip` (Task 1)
- Read: `station-ui/src/v3/api.ts` — `getJson` (group E1)
- Read: `station-ui/src/v3/pages.ts` — `registerPage` (group E1)
- Read: `station-ui/src/v3/types.ts` — `SessionsPage`, `Row` (group E1)
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup.html` — lines 273-292 (CSS), 447-450 (the list frame), 505-507 (row rule)
- Test: `station-ui/src/v3/home/TaskList.test.tsx`

**Interfaces:**
- Consumes: `getJson<T>(path: string): Promise<T>` (throws `ApiError` on a non-2xx) from `station-ui/src/v3/api.ts`; `registerPage(page: string, component: (props: { id: string | null, query: URLSearchParams }) => JSX.Element): void` from `station-ui/src/v3/pages.ts`; `SessionsPage`, `Row`; Task 1's `Name`, `Cost`, `Dash`, `endLabel`, `tip`; Task 2's `default function Home(): JSX.Element`
- Produces: `default function TaskList(props: { id: string | null, query: URLSearchParams }): JSX.Element`; `listPath(state: 'all'|'live'|'stale'|'down', q: string, cursor: string | null): string` in `station-ui/src/v3/home/TaskList.tsx`; `index.ts`, which `main.tsx` imports as `./home`

**Flows:** F3

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `station-ui/src/v3/home/TaskList.test.tsx`:

```tsx
// covers: v3-list#screen-list
// covers: v3-list#list-filter
// covers: v3-list#task-list
// covers: v3-list#list-pager
// station-ui/src/v3/home/TaskList.test.tsx — v3 任務清單（spec §4、mockup.html?frame=list）：搜尋、四個狀態分頁、一頁 50 列、捲到底抓下一頁。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Row, SessionsPage } from '../types';
vi.mock('../api', () => ({ getJson: vi.fn(), usePoll: vi.fn(), postForm: vi.fn(), postAnswer: vi.fn() }));
import { getJson } from '../api';
import TaskList, { listPath } from './TaskList';

const F = { stuck: false, clash: false, gate: false, ask: false };
const R = (i: number, o: Partial<Row> = {}): Row => ({ id: 'id' + i, sid8: 'id' + i, root: 'F:/r', project: 'ils-bench', task: '盤點已 LINK 資料 ' + i, state: 'down', stage: 'land', route: [],
  usd: 6.2, waitedMs: null, endedAt: new Date(2026, 10, 18, 13, 9).getTime(), updatedAt: 0, flags: F, lastAnswer: null, ...o });
const P = (rows: Row[], next: string | null = null): SessionsPage => ({ rows, next, total: 959, counts: { all: 987, live: 1, stale: 27, down: 959 } });
const get = vi.mocked(getJson);
const open = (state = 'down') => render(<TaskList id={null} query={new URLSearchParams({ state })} />);
const asked = () => get.mock.calls.map((c) => new URL('http://x' + String(c[0])).searchParams);
beforeEach(() => get.mockReset());

describe('v3 task list', () => {
  it('listPath asks for 50 rows of one state, with the search and the cursor', () => {
    const p = new URL('http://x' + listPath('down', 'scenes 表', 'c2'));
    expect(p.pathname).toBe('/station/v3/sessions');
    expect(Object.fromEntries(p.searchParams)).toEqual({ limit: '50', state: 'down', q: 'scenes 表', cursor: 'c2' });
  });
  it('shows the rows, the tab counts with the current one marked, a dash for no cost', async () => {
    get.mockResolvedValue(P([R(1), R(2, { usd: null, stage: 'build', task: '' })]));
    const { container } = open();
    expect(await screen.findByText('盤點已 LINK 資料 1')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).dataset.block).toBe('screen-list');
    expect(screen.getByText('沒有任務名 id2 · build')).toBeTruthy();
    expect(screen.getByRole('link', { name: '已結束 959' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: '全部 987' }).getAttribute('href')).toBe('#/list');
    expect(document.querySelectorAll('[data-block="task-list"] tbody tr')).toHaveLength(2);
    expect(document.querySelector('tbody [aria-label="沒有花費紀錄"]')).toBeTruthy();
    expect(screen.getByText(/已結束 1–2，共 959 個/)).toBeTruthy();
  });
  it('下一頁 asks for the next cursor and appends', async () => {
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockResolvedValueOnce(P([R(51)]));
    open();
    fireEvent.click(await screen.findByRole('button', { name: '下一頁 ›' }));
    expect(await screen.findByText('盤點已 LINK 資料 51')).toBeTruthy();
    expect(asked()[1].get('cursor')).toBe('c2');
    expect(document.querySelectorAll('tbody tr')).toHaveLength(2);
  });
  it('typing searches after a pause; nothing found says what was searched', async () => {
    get.mockResolvedValueOnce(P([R(1)])).mockResolvedValue(P([]));
    open('all');
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'scenes 表' } });
    await waitFor(() => expect(asked().some((s) => s.get('q') === 'scenes 表')).toBe(true));
    expect(await screen.findByText(/沒有任務名、session id 或專案含「scenes 表」/)).toBeTruthy();
  });
  it('a failed read says so and retries this page only', async () => {
    get.mockRejectedValueOnce(new Error('/station/v3/sessions 回 500')).mockResolvedValueOnce(P([R(1)]));
    open();
    expect((await screen.findByRole('alert')).textContent).toContain('回 500');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取任務清單' }));
    expect(await screen.findByText('盤點已 LINK 資料 1')).toBeTruthy();
  });
});
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/TaskList.test.tsx
```

Expected: fails, because TaskList.tsx does not exist yet.

3. Write the list.

In `station-ui/src/v3/home/TaskList.tsx`:

```tsx
// station-ui/src/v3/home/TaskList.tsx — v3 任務清單（spec §4、mockup.html?frame=list）：搜尋任務名、session id、專案；全部｜在跑｜停了沒收｜已結束；一頁 50 列，捲到底抓下一頁。表格在自己的框裡捲。
import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleX, Hourglass, LoaderCircle, Search } from 'lucide-react';
import { getJson } from '../api';
import type { Row, SessionsPage } from '../types';
import { Cost, Dash, endLabel, Name, tip } from './bits';
import './list.css';

const TABS = [['all', '全部'], ['live', '在跑'], ['stale', '停了沒收'], ['down', '已結束']] as const;
type State = (typeof TABS)[number][0];

export function listPath(state: State, q: string, cursor: string | null): string {
  const p = new URLSearchParams({ limit: '50', state });
  if (q) p.set('q', q);
  if (cursor) p.set('cursor', cursor);
  return '/station/v3/sessions?' + p.toString();
}
function StateIcon({ r }: { r: Row }) {
  if (r.state === 'live') return <LoaderCircle className="hm-eic" aria-label="在跑" />;
  if (r.state === 'stale') return <Hourglass className="hm-eic warn" aria-label="停了" />;
  return r.stage === 'land' ? <CircleCheck className="hm-eic" aria-label="落地結束" /> : <CircleX className="hm-eic warn" aria-label={'結束在 ' + (r.stage ?? '—') + '，沒落地'} />;
}
export default function TaskList({ query }: { id: string | null; query: URLSearchParams }) {
  const raw = query.get('state');
  const st: State = TABS.some(([k]) => k === raw) ? (raw as State) : 'all';
  const [typed, setTyped] = useState(query.get('q') ?? '');
  const [q, setQ] = useState(typed.trim());
  const [rows, setRows] = useState<Row[]>([]);
  const [page, setPage] = useState<SessionsPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const end = useRef<HTMLParagraphElement>(null);
  const load = useCallback(async (cursor: string | null) => {
    const my = ++seq.current;
    setBusy(true);
    try {
      const p = await getJson<SessionsPage>(listPath(st, q, cursor));
      if (my !== seq.current) return;
      setPage(p);
      setRows((r) => (cursor ? [...r, ...p.rows] : p.rows));
      setError(null);
    } catch (e) {
      if (my === seq.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (my === seq.current) setBusy(false);
    }
  }, [st, q]);
  useEffect(() => { setRows([]); setPage(null); void load(null); }, [load]);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 250); return () => clearTimeout(t); }, [typed]);
  // 捲到底自動抓下一頁；jsdom 沒有 IntersectionObserver，下一頁鈕照樣在
  useEffect(() => {
    const next = page?.next;
    if (typeof IntersectionObserver === 'undefined' || !end.current || !next || busy) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) void load(next); });
    io.observe(end.current);
    return () => io.disconnect();
  }, [page, busy, load]);
  const label = TABS.find(([k]) => k === st)![1];
  const at = Date.now();
  // Shell 由 main.tsx 包在外面：這頁的根是 screen 的第一個子元素
  return (
    <div className="tl" data-block="screen-list">
      <div className="tl-bar" data-block="list-filter">
        <label className="tl-search"><span className="sr-only">搜尋任務名、session id、專案</span><Search aria-hidden="true" />
          <input type="search" placeholder="搜尋任務名、session id、專案" data-action="search" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <nav className="tl-f" aria-label="依狀態篩選">
          {TABS.map(([k, w]) => (
            <a key={k} className="tl-tab" href={k === 'all' ? '#/list' : '#/list?state=' + k} data-action="filter" aria-current={k === st ? 'page' : undefined}>
              {w} <span className="tl-n">{page ? page.counts[k] : ''}</span>
            </a>
          ))}
        </nav>
      </div>
      {error && rows.length === 0 ? (
        <section className="tl-list" data-block="task-list" data-state="error"><div className="tl-err" role="alert">
          <p>任務清單沒讀到：{error}。</p><p>首頁的等你和在跑不受影響；重試只重抓這一頁 50 列。</p>
          <button type="button" data-action="retry-list" onClick={() => void load(null)}>重新讀取任務清單</button></div></section>
      ) : page && rows.length === 0 ? (
        <section className="tl-list" data-block="task-list" data-state="empty"><p className="tl-empty">
          {q ? <>沒有任務名、session id 或專案含「{q}」。換個字，或<a href="#/list" data-action="clear-search" onClick={() => setTyped('')}>清掉搜尋看全部 {page.counts.all} 個 ›</a></> : '這一類目前沒有 session。'}</p></section>
      ) : (
        <section className="tl-list" data-block="task-list" data-job="spot" aria-label={label + '的任務，最近有動靜的在上面'} aria-busy={!page || undefined}>
          <table className="tl-t">
            <thead><tr><th scope="col"><span className="sr-only">狀態</span></th><th scope="col">任務</th><th scope="col">session</th><th scope="col">專案</th><th scope="col">最後一站</th><th scope="col">花費</th><th scope="col">結束</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><StateIcon r={r} /></td>
                  <th scope="row"><a href={'#/task/' + r.id} data-action="open-task"><Name row={r} /></a>{r.lastAnswer && <small className="tl-last" title={tip(r.lastAnswer)}>最後答 {r.lastAnswer}</small>}</th>
                  <td className="mono">{r.sid8}</td>
                  <td dir="auto" className="tl-proj" title={r.project}>{r.project}</td>
                  <td>{r.stage ?? <Dash label="沒有站" />}</td>
                  <td className="num"><Cost v={r.usd} /></td>
                  <td className="num">{r.endedAt != null ? endLabel(r.endedAt, at) : <Dash label="還沒結束" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <p className="tl-page" data-block="list-pager" ref={end}>
        {page && <span>{label} 1–{rows.length}，共 {page.total} 個 · 一次抓 50 列，捲到底自動抓下一頁</span>}
        {error && rows.length > 0 && <span role="alert">下一頁沒讀到：{error}</span>}
        {page?.next && <button type="button" data-action="next-page" disabled={busy} onClick={() => void load(page.next)}>下一頁 ›</button>}
      </p>
    </div>
  );
}
```

4. Write the styles, from `mockup.html` lines 273-292.

In `station-ui/src/v3/home/list.css`:

```css
/* station-ui/src/v3/home/list.css — v3 任務清單（mockup.html 的 .tl）：搜尋列與分頁固定，表格在自己的框裡捲。 */
.tl { display: flex; flex-direction: column; gap: 16px; padding: 16px 24px 24px; box-sizing: border-box; block-size: 100%; min-inline-size: 0; }
.tl-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; flex-shrink: 0; }
.tl-search { flex: 1 1 320px; display: flex; align-items: center; gap: 8px; min-block-size: 36px; padding-inline: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 40%, var(--card)); border-radius: 6px; }
.tl-search:focus-within { outline: 2px solid var(--ring); outline-offset: 2px; } .tl-search svg { inline-size: 16px; block-size: 16px; color: var(--sd-muted-ink); flex-shrink: 0; }
.tl-search input { flex: 1; min-inline-size: 0; min-block-size: 32px; border: 0; background: transparent; font-size: 14px; color: var(--foreground); outline: none; } .tl-f { display: flex; gap: 4px; }
.tl-tab { font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; padding-inline: 12px; border-block-end: 2px solid transparent; font-size: 13px; color: var(--sd-muted-ink); text-decoration: none; }
.tl-tab[aria-current="page"] { border-color: var(--sd-warn); color: var(--foreground); font-weight: 600; } .tl-list { flex: 1; min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; }
.tl-t { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.tl-t thead th { position: sticky; inset-block-start: 0; background: var(--background); text-align: start; font-weight: 500; color: var(--sd-muted-ink); white-space: nowrap; }
.tl-t th, .tl-t td { padding: 8px; border-block-end: 1px solid var(--border); vertical-align: top; text-align: start; } .tl-t tbody th { font-weight: 400; min-inline-size: 0; }
.tl-t tbody th a { display: block; min-block-size: 24px; color: inherit; text-decoration: none; } .tl-t td:first-child { inline-size: 16px; padding-inline-end: 0; }
.tl-t .mono, .tl-t .num { white-space: nowrap; font-variant-numeric: tabular-nums; } .tl-proj { max-inline-size: 16ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tl-last { display: block; font-size: 12px; color: var(--sd-muted-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-inline-size: 72ch; }
.tl-page { margin: 0; display: flex; align-items: center; gap: 16px; font-size: 13px; color: var(--sd-muted-ink); flex-shrink: 0; }
.tl-page button, .tl-err button { min-block-size: 36px; padding-inline: 8px; border: 1px solid var(--border); border-radius: 6px; background: none; color: var(--foreground); cursor: pointer; }
.tl-err { font-size: 13px; line-height: 1.7; color: var(--destructive); } .tl-empty { margin: 0; padding: 16px 8px; font-size: 13px; color: var(--sd-muted-ink); }
@media (width <= 1100px) { .tl { block-size: auto; } .tl-list { overflow-x: auto; } }
```

5. Register both pages.

In `station-ui/src/v3/home/index.ts`:

```ts
// station-ui/src/v3/home/index.ts — 首頁組的兩頁：#/ 首頁、#/list 任務清單（main.tsx import './home'）。
import { registerPage } from '../pages';
import Home from './Home';
import TaskList from './TaskList';

registerPage('home', Home);
registerPage('list', TaskList);
```

6. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/home/TaskList.test.tsx && npx tsc --noEmit
```

7. Commit:

```
git -C F:/ymlab/fankeel add station-ui/src/v3/home/TaskList.tsx station-ui/src/v3/home/list.css station-ui/src/v3/home/index.ts station-ui/src/v3/home/TaskList.test.tsx
git -C F:/ymlab/fankeel commit -m "feat(station-v3): task list — search, state tabs, 50 per page, next page on scroll"
```

## Coverage

| promise | task |
|---|---|
| The home matches `mockup.html?frame=home`: 等你決定: the longest-waiting gate open, answerable inline | Task 2 (the head gate with G's `GateAnswer compact`) |
| 在跑: running rows only, plus 最近結束 | Task 2 |
| quota bars | Task 1 (`QuotaBars`) |
| 30-day spend bars with a hover split | Task 1 (`Spend30`, with a split by kind and model in the tooltip and keyboard stepping) |
| 今日落地 | Task 1 (`Landed`) |
| 停了沒收 with 清掉 | Task 1 (`Stopped`, busy and the answer line), Task 2 (`clearStale` posts `/clear-stale` once per stale root through `postForm`) |
| The task list matches `mockup.html?frame=list`: a search box, 全部｜在跑｜停了沒收｜已結束 tabs, 50 rows per page, and the next page loaded on scroll. | Task 3 |
| Neither page scrolls at 1440×900. | Tasks 2, 3 (`.hm` and `.tl` are `block-size: 100%`; columns and the table scroll inside their own box). Proven at render review by group M |
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB with 987 sessions | Task 2 (the home reads only `/station/v3/now.json`, which the test asserts). The network log belongs to group M |
| A task card and the list's first page each load ≤100 KB | Task 3 (one `limit=50` page). The measurement belongs to group M |
| Every v3 page at 1440×900 has no page scroll | Tasks 2, 3. The render review belongs to group M |
