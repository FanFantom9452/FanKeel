---
status: design-intent
task: task-20261127T011637
---

# Station v3 shell Implementation Plan — group E2

**Goal:** give `/v3` its entry, top bar, gate drawer and ⌘K, and make `vite build` write a second bundle into `assets/station-v3/` that v2's `emptyOutDir` never touches.
**Architecture:** `main.tsx` renders `<Shell>` around whichever page E1's `pages.ts` registered for the route, and pages never render Shell. Shell reads the route itself, polls `now.json` through E1's `usePoll` (one shared timer, so the home's poll is the same request), owns the `GateDrawer` and the ⌘K `Palette`, and hands pages `useGateDrawer().open()`. `vite.config.ts` runs a second IIFE lib build from `closeBundle`, the same way `lazyBundles()` already does, into the sibling directory of v2's outDir.
**Tech Stack:** React 19.3.1, Vite 8.3.8 (lib mode, `formats: ['iife']`), Tailwind 4.3.5 through `@tailwindcss/vite`, vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3, cmdk 1.1.1, radix-ui 1.8.1, lucide-react 1.72.0, TypeScript 7.0.2 `strict`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md) §3
**Planned at:** cb1e47a67

## Global Constraints

- No new dependency. Every devDependency in `station-ui/package.json` is pinned exact, and the v3 code uses only what is already there: `react`, `react-dom`, `lucide-react`, `cmdk` through `@/components/ui/command`, `radix-ui` through `@/components/ui/sheet`, and `cn` through `@/lib/utils`.
- TypeScript is `strict` with `isolatedModules`, `moduleResolution: bundler`, `jsx: react-jsx`, and the alias `@/*` → `./src/*` (`station-ui/tsconfig.json`). `npm --prefix station-ui run check` (`tsc --noEmit`) must stay clean.
- vitest runs `src/**/*.test.{ts,tsx}` under jsdom with `./src/vitest-setup.ts` (`station-ui/vite.config.ts:106-110`). That setup already stubs `ResizeObserver`, `scrollIntoView`, pointer capture and `matchMedia`, so Radix and cmdk mount in tests, and it runs `cleanup()` after each test.
- `define` sets `process.env.NODE_ENV` only when `command === 'build'` (`vite.config.ts:92`). vitest needs the development React for `act()`, so the v3 build sets it in its own config and the dev/test config is left as it is.
- Bundles are classic IIFE scripts, with no `import(` in them (`tests/station-v2-bundle.test.js`, `src/lib/lazy.test.ts:208`). An eager `import.meta.glob` is fine because Vite turns it into static imports (`src/App.tsx:27`). A dynamic `import()` is not.
- The existing build test copies `vite.config.ts` into a temp root with no `src/v3/` and expects exactly `['app.css','app.js','index.html','review.css','review.js']` in its outDir (`src/lib/lazy.test.ts:206`). So the v3 build has to be skipped when `src/v3/main.tsx` is missing, and it must write nothing into v2's outDir.
- v3 never fetches `/station/station-data.js`, and nothing under `src/v3/` imports `@/lib/poll` or `@/lib/spend`. E1's source scan (`src/v3/api.test.ts`) asserts this over every non-test file in `src/v3/`, so a comment here must not spell the file name either. Every fetch goes through E1's `api.ts`.
- Tokens come from `station-ui/src/index.css`: `--sd-warn` gold (`text-sd-warn`, `border-sd-warn/50`), `--sd-ok`, and the shadcn variables. The theme key is `fk-v2-theme` in `localStorage`, shared with v2 (`src/App.tsx:84`).
- Every clickable box is at least 44×44 (`min-h-11 min-w-11`) with 8 px between neighbours. Use logical properties for left and right (`ms-`, `inset-x`), as `src/components/Shell.tsx:3` does.
- The whole screen fits 1440×900 with no page scroll, and a panel scrolls inside its own box (design-2, the user's rule).
- Each source file opens with a line-1 comment `// station-ui/src/v3/<file> — <what it is>`, the convention throughout `station-ui/src`. A v3 test file starts instead with its `// covers: <render page>#<block>` lines, one per block it asserts (index `## 共用介面`), and the description comment follows them.
- Do not run `npm --prefix station-ui run build` in this group. It rewrites the committed `assets/station-v2/` and creates `assets/station-v3/`, which group M owns and commits. Task 2's temp-dir build test proves the build target instead.
- An implementer runs only `npm --prefix station-ui exec vitest run src/v3/shell.test.tsx` (plus `src/lib/lazy.test.ts` in Task 2) and `npm --prefix station-ui run check`, never the full suite.

## Risks

- `main.tsx`'s eager glob loads F's, G's and H's `index.ts` once they land, and their pages would then render inside these tests. This hits Task 2. Every V3App test calls `clearPages()` before it registers its own probe pages.
- The two `closeBundle` hooks (`lazyBundles`, `v3Bundle`) may run their nested builds in parallel. This hits Task 2. They write different directories and each uses `configFile: false`, and Task 2's temp build test runs the whole chain once.
- `index.css` scans `source(".")`, which is all of `src/`, so the v3 `app.css` also carries v2's classes. This hits Task 2 and M's budget. The size is a one-time load, not a per-poll cost; M's budget test measures it.
- `cmdk`'s own filter would hide server-filtered rows. This hits Task 1. `Command` gets `shouldFilter={false}`, and the page items are filtered in code.

## Task 1: gate drawer and ⌘K

**Files:**
- Modify: `station-ui/src/v3/GateDrawer.tsx` — the bell's right-hand sheet that lists the waiting gates
- Modify: `station-ui/src/v3/Palette.tsx` — ⌘K over tasks (`/station/v3/sessions?q=`), files (`/station/files/search`) and the v3 pages
- Read: `station-ui/src/v3/api.ts` — E1's `getJson`, `resetApi`
- Read: `station-ui/src/v3/route.ts` — E1's `hrefV3`, `type V3Page`
- Read: `station-ui/src/v3/types.ts` — E1's `GateSummary`, `Row`, `SessionsPage`
- Read: `station-ui/src/components/ui/sheet.tsx` — `Sheet`, `SheetContent side="right"`, header parts
- Read: `station-ui/src/components/ui/command.tsx` — `CommandDialog` and the cmdk parts
- Read: `station-ui/src/components/Palette.tsx` — v2's ⌘K markup, kept for the 44 px rows and focus rings
- Read: `scripts/station.js` — `/station/files/search` (:840), which takes `project` (pkey = `root + '/' + project`, `lib/docsearch.js:30`), `q` and `kind`
- Test: `station-ui/src/v3/shell.test.tsx`

**Interfaces:**
- Consumes: `getJson<T>(path: string): Promise<T>` from E1's `station-ui/src/v3/api.ts`; `resetApi(): void` from E1's `station-ui/src/v3/api.ts` (tests only); `hrefV3(page: V3Page, id?: string | null, query?: URLSearchParams | Record<string, string> | null): string` from E1's `station-ui/src/v3/route.ts`; `GateSummary`, `Row`, `SessionsPage` from E1's `station-ui/src/v3/types.ts`
- Produces: `<GateDrawer open: boolean onClose(): void gates: GateSummary[] />` and `waitedLabel(askedAt: number, now: number): string` in `station-ui/src/v3/GateDrawer.tsx`
- Produces: `<Palette open: boolean onOpenChange(open: boolean): void gates: GateSummary[] project: string | null />` and `pkeyOf(r: { root: string, project: string }): string` in `station-ui/src/v3/Palette.tsx`

**Flows:** F1, F3

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `station-ui/src/v3/shell.test.tsx` with:

```tsx
// covers: v3-home#gate-drawer
// covers: v3-home#cmdk-palette
// station-ui/src/v3/shell.test.tsx — v3 外框（design §3）：閘門抽屜、⌘K、外框、入口與第二個 build。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from './api';
import { GateDrawer, waitedLabel } from './GateDrawer';
import { Palette } from './Palette';
import type { GateSummary, Row } from './types';

type Reply = { status?: number; body?: unknown; etag?: string };
// 依網址回覆的假 fetch；mock.calls 留著每次的 url 與 init。
function fakeFetch(route: (url: string) => Reply) {
  const f = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const r = route(String(input));
    const status = r.status ?? 200;
    const body = status === 304 || r.body === undefined ? null : JSON.stringify(r.body);
    return new Response(body, { status, headers: r.etag ? { ETag: r.etag } : {} });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const urls = (f: ReturnType<typeof fakeFetch>) => f.mock.calls.map((c) => String(c[0]));

const gateFixture = (id: string, task: string, askedAt: number): GateSummary => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  task,
  stage: 'design',
  next: 'plan',
  header: 'Design→Plan',
  question: '這份設計可以進 plan 嗎？',
  options: [
    { label: 'Go (Recommended)', description: '照設計走', recommended: true },
    { label: 'Stay', description: '再改一輪', recommended: false },
  ],
  plain: null,
  askedAt,
  basis: [],
  lastAnswer: null,
});
const rowFixture = (id: string, task: string): Row => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  project: 'fankeel',
  task,
  state: 'live',
  stage: 'build',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
  usd: 1.5,
  waitedMs: null,
  endedAt: null,
  updatedAt: 1,
  flags: { stuck: false, clash: false, gate: false, ask: false },
  lastAnswer: null,
});

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('GateDrawer', () => {
  it('says how long each gate has waited', () => {
    expect(waitedLabel(0, 30_000)).toBe('剛問');
    expect(waitedLabel(0, 5 * 60_000)).toBe('已等 5 分');
    expect(waitedLabel(0, 2 * 3_600_000)).toBe('已等 2 小時');
    expect(waitedLabel(0, 3 * 86_400_000)).toBe('已等 3 天');
  });

  it('lists the waiting gates, each a link to its gate page, and closing calls onClose', () => {
    const onClose = vi.fn();
    const now = Date.now();
    render(<GateDrawer open onClose={onClose} gates={[gateFixture('s1aaaaaaaa', '改 Station 首頁', now - 6 * 60_000), gateFixture('s2bbbbbbbb', '', now)]} />);
    const drawer = document.querySelector('[data-block="gate-drawer"]');
    expect(drawer).not.toBeNull();
    expect(screen.getByText('2 個在等你')).toBeTruthy();
    const links = [...document.querySelectorAll('[data-action="open-gate-page"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#/gate/s1aaaaaaaa', '#/gate/s2bbbbbbbb']);
    expect(screen.getByText('已等 6 分')).toBeTruthy();
    expect(screen.getByText('未命名的任務')).toBeTruthy();
    fireEvent.keyDown(drawer as Element, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('says so when nothing waits', () => {
    render(<GateDrawer open onClose={() => {}} gates={[]} />);
    expect(screen.getByText('沒有關卡在等你。')).toBeTruthy();
  });
});

describe('Palette', () => {
  it('asks the server for tasks and files, and picking a task opens its page', async () => {
    const f = fakeFetch((url) =>
      url.startsWith('/station/v3/sessions')
        ? { body: { rows: [rowFixture('s1aaaaaaaa', 'pane 改版')], next: null, total: 1, counts: { all: 1, live: 1, stale: 0, down: 0 } } }
        : { body: { hits: [{ path: 'hooks/pane.ts', line: null, text: null }] } },
    );
    const onOpenChange = vi.fn();
    location.hash = '#/';
    render(<Palette open onOpenChange={onOpenChange} gates={[]} project="F:/ws/fankeel" />);
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'pane' } });
    await waitFor(() => expect(screen.getByText('pane 改版')).toBeTruthy());
    expect(urls(f)).toContain('/station/v3/sessions?q=pane&limit=8');
    expect(urls(f)).toContain('/station/files/search?project=F%3A%2Fws%2Ffankeel&q=pane&kind=name');
    expect(screen.getByText('hooks/pane.ts')).toBeTruthy();
    fireEvent.click(screen.getByText('pane 改版'));
    expect(location.hash).toBe('#/task/s1aaaaaaaa');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('with no project it says files need one, and the pages are always there', async () => {
    fakeFetch(() => ({ body: { rows: [], next: null, total: 0, counts: { all: 0, live: 0, stale: 0, down: 0 } } }));
    render(<Palette open onOpenChange={() => {}} gates={[]} project={null} />);
    expect(screen.getByText('回顧・花費')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'x' } });
    await waitFor(() => expect(screen.getByText('先在頂列選一個專案才搜得到檔案')).toBeTruthy());
  });
});
```

2. Run it and watch it fail, on the missing `./GateDrawer` and `./Palette`:

```
npm --prefix station-ui exec vitest run src/v3/shell.test.tsx
```

3. Write `station-ui/src/v3/GateDrawer.tsx`:

```tsx
// station-ui/src/v3/GateDrawer.tsx — 鈴鐺打開的右側抽屜（mockup shell-bell「開浮動答題框」）：等你決定的關卡，等最久的在上面。只有 Shell 畫它。
// 每張是一個連到 #/gate/<id> 的盒子；答題由關卡頁（G 組）做，這裡不 import 它，免得 E2 等 G。焦點鎖、Esc 與焦點歸還由 Radix Dialog 給。
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { hrefV3 } from './route';
import type { GateSummary } from './types';

type Props = { open: boolean; onClose(): void; gates: GateSummary[] };

export function waitedLabel(askedAt: number, now: number): string {
  const m = Math.max(0, Math.floor((now - askedAt) / 60_000));
  if (m < 1) return '剛問';
  if (m < 60) return '已等 ' + m + ' 分';
  const h = Math.floor(m / 60);
  if (h < 24) return '已等 ' + h + ' 小時';
  return '已等 ' + Math.floor(h / 24) + ' 天';
}

export function GateDrawer({ open, onClose, gates }: Props) {
  const now = Date.now();
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" data-block="gate-drawer" className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="tabular-nums">{gates.length} 個在等你</SheetTitle>
          <SheetDescription>等最久的在最上面；點一張去答。</SheetDescription>
        </SheetHeader>
        <ol data-block="gate-drawer-list" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-4">
          {gates.length === 0 && <li className="text-sm text-muted-foreground">沒有關卡在等你。</li>}
          {gates.map((g) => {
            const rec = g.options.find((o) => o.recommended);
            return (
              <li key={g.id + '@' + g.askedAt}>
                <a href={hrefV3('gate', g.id)} onClick={onClose} data-action="open-gate-page" className="flex min-h-11 flex-col gap-1 rounded-md border p-3 transition-colors duration-150 hover:bg-accent">
                  <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                    <span className="truncate rounded-sm bg-muted px-1">{g.header}</span>
                    <span className="font-mono">{g.sid8}</span>
                    <span className="ms-auto shrink-0 tabular-nums text-sd-warn">{waitedLabel(g.askedAt, now)}</span>
                  </span>
                  <span dir="auto" title={g.task} className="truncate text-sm font-medium">{g.task || '未命名的任務'}</span>
                  <span dir="auto" title={g.question} className="line-clamp-2 text-sm">{g.question}</span>
                  {rec && <span dir="auto" className="truncate text-xs text-muted-foreground">{rec.label}</span>}
                </a>
              </li>
            );
          })}
        </ol>
      </SheetContent>
    </Sheet>
  );
}
```

4. Write `station-ui/src/v3/Palette.tsx`:

```tsx
// station-ui/src/v3/Palette.tsx — v3 的 ⌘K（design §3，取代舊檔案頁）：打字 200 ms 後問 /station/v3/sessions?q= 與 /station/files/search，
// 結果由伺服器篩，所以 cmdk 不再篩（shouldFilter={false}）；頁面項目在這裡比對。檔案開到現有的檔案頁（/#/files），v3 沒有自己的檔案檢視。
import { useEffect, useState } from 'react';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { getJson } from './api';
import { hrefV3 } from './route';
import type { V3Page } from './route';
import type { GateSummary, Row, SessionsPage } from './types';

type Hit = { path: string; line: number | null; text: string | null };
type Props = { open: boolean; onOpenChange(open: boolean): void; gates: GateSummary[]; project: string | null };

// /station/files/search 的 project 是 pkey：root 加上 session 的 project（lib/docsearch.js:30）。
export const pkeyOf = (r: { root: string; project: string }): string => (r.project ? r.root + '/' + r.project : r.root);

const PAGES: { page: V3Page; label: string }[] = [
  { page: 'home', label: '首頁' },
  { page: 'list', label: '任務清單' },
  { page: 'review', label: '回顧' },
  { page: 'spend', label: '回顧・花費' },
];
const ITEM = 'min-h-11 gap-4 transition-colors duration-150 active:bg-accent/70 data-selected:ring-2 data-selected:ring-ring/50 data-selected:ring-inset';

export function Palette({ open, onOpenChange, gates, project }: Props) {
  const [q, setQ] = useState('');
  const [tasks, setTasks] = useState<Row[]>([]);
  const [files, setFiles] = useState<Hit[]>([]);
  const text = q.trim();

  useEffect(() => {
    if (!open || !text) {
      setTasks([]);
      setFiles([]);
      return;
    }
    let alive = true;
    const t = setTimeout(() => {
      getJson<SessionsPage>('/station/v3/sessions?' + new URLSearchParams({ q: text, limit: '8' })).then(
        (p) => alive && setTasks(p.rows),
        () => alive && setTasks([]),
      );
      if (project) {
        getJson<{ hits: Hit[] }>('/station/files/search?' + new URLSearchParams({ project, q: text, kind: 'name' })).then(
          (r) => alive && setFiles(r.hits.slice(0, 8)),
          () => alive && setFiles([]),
        );
      }
    }, 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [open, text, project]);

  const go = (href: string) => {
    onOpenChange(false);
    location.href = href;
  };
  const low = text.toLowerCase();
  const shownGates = gates.filter((g) => !low || (g.task + ' ' + g.question + ' ' + g.sid8).toLowerCase().includes(low));
  const shownPages = PAGES.filter((p) => !low || p.label.toLowerCase().includes(low));

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="搜尋" description="找任務、檔案或頁面；Enter 開啟，Esc 關閉">
      <Command data-block="cmdk-palette" shouldFilter={false}>
        <CommandInput placeholder="搜尋任務名、session id、專案或檔名" value={q} onValueChange={setQ} className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50" />
        <CommandList>
          <CommandEmpty>找不到符合的項目。試試任務名、session id 的前 8 碼或檔名。</CommandEmpty>
          {shownGates.length > 0 && (
            <CommandGroup heading="等你決定">
              {shownGates.map((g) => (
                <CommandItem key={'g' + g.id} value={'gate ' + g.id} onSelect={() => go(hrefV3('gate', g.id))} className={ITEM}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span dir="auto" className="truncate">{g.task || '未命名的任務'}</span>
                    <span dir="auto" className="truncate text-xs text-muted-foreground">{g.question}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{g.sid8}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {tasks.length > 0 && (
            <CommandGroup heading="任務">
              {tasks.map((r) => (
                <CommandItem key={'t' + r.id} value={'task ' + r.id} onSelect={() => go(hrefV3('task', r.id))} className={ITEM}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span dir="auto" className="truncate">{r.task || r.sid8}</span>
                    <span dir="auto" className="truncate text-xs text-muted-foreground">{r.project}{r.stage ? ' · ' + r.stage : ''}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{r.sid8}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {text && project && files.length > 0 && (
            <CommandGroup heading="檔案">
              {files.map((h) => (
                <CommandItem key={'f' + h.path} value={'file ' + h.path} onSelect={() => go('/#/files?' + new URLSearchParams({ project, path: h.path, mode: 'content' }))} className={ITEM}>
                  <span dir="auto" className="min-w-0 flex-1 truncate font-mono text-sm">{h.path}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {text && !project && (
            <CommandGroup heading="檔案">
              <CommandItem value="file none" disabled className={ITEM}>先在頂列選一個專案才搜得到檔案</CommandItem>
            </CommandGroup>
          )}
          {shownPages.length > 0 && (
            <CommandGroup heading="頁面">
              {shownPages.map((p) => (
                <CommandItem key={'p' + p.page} value={'page ' + p.page} onSelect={() => go(hrefV3(p.page))} className={ITEM}>
                  <span className="min-w-0 flex-1 truncate">{p.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
```

5. Run the test and the type check, and watch both pass:

```
npm --prefix station-ui exec vitest run src/v3/shell.test.tsx
npm --prefix station-ui run check
```

6. Commit:

```
git add station-ui/src/v3/GateDrawer.tsx station-ui/src/v3/Palette.tsx station-ui/src/v3/shell.test.tsx
git commit -m "feat(station-ui): v3 gate drawer and palette"
```

## Task 2: the shell, the v3 entry and the second build

**Files:**
- Modify: `station-ui/src/v3/Shell.tsx` — the top bar (project switch, 首頁｜任務｜回顧, 即時, bell, ⌘K, settings), the now.json poll, the `GateDrawer`, `useGateDrawer`, and `<main data-block="screen">` fixed to the viewport
- Modify: `station-ui/src/v3/main.tsx` — `V3App` (route → registered page inside `<Shell>`) and the mount on `#root`
- Modify: `station-ui/vite.config.ts` — `V3_INDEX`, `v3Entry`, `v3Out`, `v3Config`, and a `v3Bundle()` plugin beside `lazyBundles()`
- Read: `station-ui/src/v3/api.ts` — E1's `usePoll`, `resetApi`
- Read: `station-ui/src/v3/route.ts` — E1's `useV3Route`, `goV3`, `hrefV3`, `type V3Page`
- Read: `station-ui/src/v3/pages.ts` — E1's `pageOf`, `registerPage`, `clearPages`
- Read: `station-ui/src/v3/types.ts` — E1's `NowPayload`
- Read: `station-ui/src/components/Shell.tsx` — v2's top-bar classes (`TAB`, `TOOL`, the project-switch label), copied so v3 looks the same
- Read: `station-ui/src/lib/lazy.test.ts` — the temp-dir `vite build` (:180-215) this task's build test copies
- Read: `station-ui/src/index.css` — the tokens the v3 bundle imports
- Test: `station-ui/src/v3/shell.test.tsx`

**Interfaces:**
- Consumes: `usePoll` from E1's `station-ui/src/v3/api.ts`; `useV3Route(): V3Route`, `goV3(page, id?, query?): void` and `hrefV3(page: V3Page, id?: string | null, query?: URLSearchParams | Record<string, string> | null): string` from E1's `station-ui/src/v3/route.ts`; `registerPage(page: string, component: PageView): void`, `pageOf(page: string): PageView | null` and `clearPages(): void` (tests only) from E1's `station-ui/src/v3/pages.ts`; `NowPayload` from E1's `station-ui/src/v3/types.ts`; `<GateDrawer open: boolean onClose(): void gates: GateSummary[] />` from Task 1; `<Palette open: boolean onOpenChange(open: boolean): void gates: GateSummary[] project: string | null />` and `pkeyOf(r: { root: string, project: string }): string` from Task 1
- Produces: `<Shell>{children}</Shell>`, `useGateDrawer(): { open(): void }`, `type ShellPage`, `NOW_PATH = '/station/v3/now.json'` and `projectsOf(now: NowPayload | null): { pkey: string, label: string }[]` in `station-ui/src/v3/Shell.tsx`
- Produces: `V3App(): JSX.Element` in `station-ui/src/v3/main.tsx`; `main.tsx` eagerly loads `./home/index.ts`, `./task/index.ts` and `./review/index.ts` when they exist
- Produces: in `station-ui/vite.config.ts`, `V3_INDEX: string`, `v3Entry(src?: string): string | null`, `v3Out(v2Out: string): string`, `v3Config(entry: string, outDir: string): InlineConfig`. `vite build` writes `index.html`, `app.js` and `app.css` into `assets/station-v3/`, and `index.html` loads `/station-v3/app.css` and `/station-v3/app.js` and carries `<meta name="fk-nonce" content="">` for the `/v3` route to fill

**Flows:** F1, F3

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/v3/shell.test.tsx`, add these lines at the very top, above the two existing `// covers:` lines:

```tsx
// covers: v3-home#shell-header
// covers: v3-home#top-tabs
// covers: v3-home#shell-bell
// covers: v3-list#screen
```

2. Then append to `station-ui/src/v3/shell.test.tsx`:

```tsx
import { execFileSync } from 'node:child_process';
import { V3App } from './main';
import { clearPages, registerPage } from './pages';
import { useGateDrawer } from './Shell';
import type { NowPayload } from './types';

const nowFixture = (waiting: GateSummary[], running: Row[]): NowPayload => ({
  at: 1,
  waiting,
  running,
  recent: [],
  counts: { all: running.length, live: running.length, stale: 0, down: 0 },
  quota: [],
  spend: { today: 0, week: 0, total30: 0, days: [] },
  landedToday: { n: 0, usdPer: null },
  stopped: { n: 0, oldestId: null, oldestMs: null },
});

describe('V3App and Shell', () => {
  const serve = () => fakeFetch(() => ({ body: nowFixture([gateFixture('g1aaaaaaaa', '改首頁', Date.now())], [rowFixture('r1aaaaaaaa', '在跑的')]), etag: 'W/"n"' }));

  it('draws the top bar, the registered page in the screen box, and the bell count from now.json', async () => {
    serve();
    clearPages();
    registerPage('list', () => <p>清單頁</p>);
    location.hash = '#/list';
    render(<V3App />);
    expect(document.querySelector('[data-v3-ready="1"]')).not.toBeNull();
    expect(document.querySelector('[data-block="shell-header"] [data-block="top-tabs"]')).not.toBeNull();
    expect(document.querySelector('[data-block="screen"]')?.textContent).toContain('清單頁');
    expect(document.querySelector('[data-action="nav-tasks"]')?.getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('[data-action="nav-home"]')?.getAttribute('aria-current')).toBeNull();
    await waitFor(() => expect(document.querySelector('[data-block="shell-bell"] [data-count="waiting"]')?.textContent).toBe('1'));
    fireEvent.click(document.querySelector('[data-block="shell-bell"]') as Element);
    await waitFor(() => expect(document.querySelector('[data-block="gate-drawer"] [href="#/gate/g1aaaaaaaa"]')).not.toBeNull());
  });

  it('a page opens the drawer through useGateDrawer, and Shell is drawn once around it', async () => {
    serve();
    clearPages();
    registerPage('home', function HomeProbe() {
      const drawer = useGateDrawer();
      return <button type="button" onClick={drawer.open}>去答</button>;
    });
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelectorAll('[data-block="shell-header"]')).toHaveLength(1);
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    fireEvent.click(screen.getByText('去答'));
    await waitFor(() => expect(document.querySelector('[data-block="gate-drawer"] [href="#/gate/g1aaaaaaaa"]')).not.toBeNull());
  });

  it('useGateDrawer outside Shell is a no-op, so a page renders alone in its own test', () => {
    function Alone() {
      const drawer = useGateDrawer();
      return <button type="button" onClick={drawer.open}>獨自</button>;
    }
    render(<Alone />);
    fireEvent.click(screen.getByText('獨自'));
    expect(document.querySelector('[data-block="gate-drawer"]')).toBeNull();
  });

  it('a page nobody registered says it is not ready, and the gate page lights 任務', () => {
    serve();
    clearPages();
    location.hash = '#/gate/g1aaaaaaaa';
    render(<V3App />);
    expect(screen.getByText('「關卡」還沒做好。')).toBeTruthy();
    expect(document.querySelector('[data-action="nav-tasks"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('Ctrl+K opens the palette', async () => {
    serve();
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    act(() => {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    });
    await waitFor(() => expect(document.querySelector('[data-block="cmdk-palette"]')).not.toBeNull());
  });

  it('the project switch lists the projects on the running rows and writes ?project= into the hash', async () => {
    serve();
    clearPages();
    location.hash = '#/list';
    render(<V3App />);
    const select = document.querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    await waitFor(() => expect([...select.options].map((o) => o.value)).toContain('F:/ws/fankeel'));
    fireEvent.change(select, { target: { value: 'F:/ws/fankeel' } });
    expect(location.hash).toBe('#/list?project=F%3A%2Fws%2Ffankeel');
    // jsdom 的 hashchange 是非同步的：分頁連結等它之後才帶上 project。
    await waitFor(() => expect(document.querySelector('[data-action="nav-review"]')?.getAttribute('href')).toBe('#/review?project=F%3A%2Fws%2Ffankeel'));
  });

  it('a failed now.json read lights 連線中斷', async () => {
    fakeFetch(() => ({ status: 500, body: { error: 'builder threw' } }));
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-block="shell-live"]')?.textContent).toContain('連線中斷'));
    expect(screen.getByRole('alert').textContent).toContain('builder threw');
  });
});

// 真的跑一次 vite build，照 src/lib/lazy.test.ts 的做法：設定檔複製到 station-ui 底下的暫存資料夾，
// --outDir 指到暫存的 station-v2，v3 就寫到它旁邊的 station-v3。
describe('npm run build with a v3 entry', () => {
  const UI = path.resolve(__dirname, '..', '..');
  let tmp = '';
  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = '';
  });
  it('writes index.html, app.js and app.css into station-v3 beside station-v2, and nothing of v3 into v2', () => {
    tmp = fs.mkdtempSync(path.join(UI, '.v3-build-'));
    const root = path.join(tmp, 'station-ui');
    const v2 = path.join(tmp, 'station-v2');
    const v3 = path.join(tmp, 'station-v3');
    fs.mkdirSync(path.join(root, 'src', 'v3'), { recursive: true });
    fs.copyFileSync(path.join(UI, 'vite.config.ts'), path.join(root, 'vite.config.ts'));
    fs.writeFileSync(path.join(root, 'src', 'main.tsx'), "import './main.css';\ndocument.title = 'fk-v2';\n");
    fs.writeFileSync(path.join(root, 'src', 'main.css'), 'body { margin: 0; }\n');
    fs.writeFileSync(path.join(root, 'src', 'v3', 'main.tsx'), "import './v3.css';\ndocument.title = 'fk-v3';\n");
    fs.writeFileSync(path.join(root, 'src', 'v3', 'v3.css'), '.fk-v3 { color: red; }\n');
    fs.mkdirSync(v3);
    fs.writeFileSync(path.join(v3, 'stale.js'), 'old\n');
    const vite = path.join(UI, 'node_modules', 'vite', 'bin', 'vite.js');
    execFileSync(process.execPath, [vite, 'build', '--config', path.join(root, 'vite.config.ts'), '--outDir', v2, '--logLevel', 'error'], {
      cwd: root,
      env: { ...process.env, NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    const read = (dir: string, f: string) => fs.readFileSync(path.join(dir, f), 'utf8');
    expect(fs.readdirSync(v2).sort()).toEqual(['app.css', 'app.js', 'index.html']);
    expect(fs.readdirSync(v3).sort()).toEqual(['app.css', 'app.js', 'index.html']);
    expect(read(v3, 'app.js')).toContain('fk-v3');
    expect(read(v3, 'app.js')).not.toContain('import(');
    expect(read(v2, 'app.js')).not.toContain('fk-v3');
    expect(read(v3, 'app.css')).toContain('.fk-v3');
    const html = read(v3, 'index.html');
    expect(html).toContain('<script src="/station-v3/app.js"></script>');
    expect(html).toContain('<link rel="stylesheet" href="/station-v3/app.css">');
    expect(html).toContain('<meta name="fk-nonce" content="">');
  }, 180_000);
});
```

3. Run it and watch it fail, on the missing `./main` and `./Shell` and then on the missing `station-v3` directory:

```
npm --prefix station-ui exec vitest run src/v3/shell.test.tsx
```

4. Write `station-ui/src/v3/Shell.tsx`:

```tsx
// station-ui/src/v3/Shell.tsx — v3 外框（design §3；mockup.html 的 shell-header、top-tabs、shell-bell）：專案切換、首頁｜任務｜回顧、即時燈、
// 鈴鐺「N 個在等你」、⌘K、偏好齒輪，下面是 <main data-block="screen">：整頁釘在視窗高，不捲；頁裡的面板自己捲。
// main.tsx 把頁包在這裡面，頁自己不畫 Shell。Shell 自己讀路由、輪詢 now.json（與首頁共用同一個輪詢），抽屜歸它管；頁用 useGateDrawer().open() 打開。
// 類別照 components/Shell.tsx（44px 盒子、目前那頁底線 2px、金色 --sd-warn）。
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Bell, ChevronDown, Clock3, FolderGit2, HistoryIcon, Search, Settings, SquareTerminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePoll } from './api';
import { GateDrawer } from './GateDrawer';
import { Palette, pkeyOf } from './Palette';
import { goV3, hrefV3, useV3Route } from './route';
import type { V3Page } from './route';
import type { NowPayload } from './types';

export const NOW_PATH = '/station/v3/now.json';
export type ShellPage = 'home' | 'task' | 'list' | 'review' | 'spend';

// 關卡頁點亮「任務」：它是某個任務的關卡。
const SHELL: Record<V3Page, ShellPage> = { home: 'home', task: 'task', list: 'list', gate: 'task', review: 'review', spend: 'spend' };

// Shell 外面（頁自己的測試）拿到的是什麼都不做的 open。
const DrawerContext = createContext<{ open(): void }>({ open: () => {} });
export const useGateDrawer = (): { open(): void } => useContext(DrawerContext);

const TABS = [
  { key: 'home', label: '首頁', icon: Clock3, to: 'home' as V3Page, on: ['home'] },
  { key: 'tasks', label: '任務', icon: SquareTerminal, to: 'list' as V3Page, on: ['task', 'list'] },
  { key: 'review', label: '回顧', icon: HistoryIcon, to: 'review' as V3Page, on: ['review', 'spend'] },
];
const TAB = 'relative inline-flex min-w-11 self-stretch items-center justify-center gap-2 px-3 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 aria-[current=page]:after:opacity-100';
const TOOL = 'min-h-11 min-w-11 shrink';

// 頂列專案清單：在跑與最近結束的列上的專案；名字是列的 project，沒有就取 root 的最後一段。
export function projectsOf(now: NowPayload | null): { pkey: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const r of [...(now?.running ?? []), ...(now?.recent ?? [])]) {
    const k = pkeyOf(r);
    if (!seen.has(k)) seen.set(k, r.project || k.split(/[\\/]/).filter(Boolean).pop() || k);
  }
  return [...seen].map(([pkey, label]) => ({ pkey, label })).sort((a, b) => a.label.localeCompare(b.label));
}

function withProject(q: URLSearchParams, pkey: string | null): URLSearchParams {
  const n = new URLSearchParams(q);
  if (pkey) n.set('project', pkey);
  else n.delete('project');
  return n;
}

export function Shell({ children }: { children: ReactNode }) {
  const route = useV3Route();
  const page = SHELL[route.page];
  // 讀不到時 usePoll 留著上一份 data，error 就是「即時」燈的錯。
  const { data: now, error: live } = usePoll<NowPayload>(NOW_PATH);
  const [palette, setPalette] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const drawerApi = useMemo(() => ({ open: () => setDrawer(true) }), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const gates = now?.waiting ?? [];
  const waiting = gates.length;
  const projects = useMemo(() => projectsOf(now), [now]);
  const project = route.query.get('project');
  const keep = project ? { project } : null;
  const lost = project !== null && !projects.some((p) => p.pkey === project);
  const here = project === null ? '全部專案' : (projects.find((p) => p.pkey === project)?.label ?? '找不到的專案');
  // ⌘K 的檔案搜尋要一個專案：選了就用它，沒選就用第一個在跑的列的專案。
  const searchIn = project ?? (now?.running[0] ? pkeyOf(now.running[0]) : null);
  const wait = waiting + ' 個在等你';

  return (
    <DrawerContext.Provider value={drawerApi}>
      <div data-v3-ready="1" className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        <header data-block="shell-header" className="z-30 shrink-0 border-b bg-background pt-[env(safe-area-inset-top)]">
          <div className="flex min-h-14 flex-wrap items-center gap-2 px-2 md:px-4">
            <label data-block="project-switch" title={'切換專案：' + here} className="hidden h-11 min-w-0 shrink items-center gap-2 rounded-md border bg-background px-3 text-sm font-semibold hover:bg-accent has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 sm:inline-flex">
              <FolderGit2 className="size-4 shrink-0" aria-hidden="true" />
              <select data-action="switch-project" aria-label="切換專案" dir="auto" value={project ?? ''} onChange={(e) => goV3(route.page, route.id, withProject(route.query, e.target.value || null))} className="h-11 min-w-0 max-w-40 appearance-none truncate bg-transparent outline-none field-sizing-content">
                <option value="">全部專案</option>
                {lost && <option value={project}>找不到的專案</option>}
                {projects.map((p) => <option key={p.pkey} value={p.pkey} dir="auto">{p.label}</option>)}
              </select>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </label>
            <nav aria-label="主導覽" data-block="top-tabs" className="flex min-w-0 self-stretch gap-2">
              {TABS.map(({ key, label, icon: Icon, to, on }) => (
                <a key={key} href={hrefV3(to, null, keep)} data-action={'nav-' + key} title={label} aria-current={on.includes(page) ? 'page' : undefined} className={TAB}>
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </a>
              ))}
            </nav>
            <div className="ms-auto flex min-w-0 items-center gap-2">
              <span role="status" data-block="shell-live" title={live ? live : '伺服器推送有變的列；沒變時輪詢回 304，不再整包重抓'} className="hidden min-w-0 items-center gap-2 px-2 text-xs text-muted-foreground sm:inline-flex">
                <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', live ? 'bg-destructive' : 'bg-sd-ok motion-safe:animate-pulse [animation-iteration-count:3]')} />
                <span className="truncate">{live ? '連線中斷' : '即時'}</span>
              </span>
              <Button variant="outline" size="sm" data-block="shell-bell" data-action="open-gate" onClick={drawerApi.open} aria-label={wait} title="開浮動答題框" className={cn(TOOL, waiting > 0 && 'border-sd-warn/50')}>
                <Bell aria-hidden="true" className={waiting > 0 ? 'text-sd-warn' : undefined} />
                <span className="truncate tabular-nums"><span data-count="waiting">{waiting}</span><span className="hidden md:inline"> 個在等你</span></span>
              </Button>
              <Button variant="outline" size="sm" data-action="open-palette" onClick={() => setPalette(true)} aria-label="⌘K 搜尋任務、檔案" title="⌘K 搜尋任務、檔案" className={TOOL}>
                <Search aria-hidden="true" />
                <kbd className="hidden truncate font-mono text-xs md:inline">⌘K</kbd>
              </Button>
              <Button variant="outline" size="sm" className={TOOL} asChild>
                <a href="/#/prefs" data-action="nav-prefs" aria-label="偏好" title="偏好">
                  <Settings aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
          {live && (
            <div role="alert" className="border-t bg-destructive/10 px-4 py-2 text-sm">
              讀不到 station：{live}。station 還在跑的話，3 秒後會自己再讀。
            </div>
          )}
        </header>
        <main data-block="screen" data-page={page} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
        <GateDrawer open={drawer} onClose={() => setDrawer(false)} gates={gates} />
        <Palette open={palette} onOpenChange={setPalette} gates={gates} project={searchIn} />
      </div>
    </DrawerContext.Provider>
  );
}
```

5. Write `station-ui/src/v3/main.tsx`:

```tsx
// station-ui/src/v3/main.tsx — v3 的入口（design §3）：<V3App /> 掛到 /v3 的 #root。路由選頁，頁由各頁組在自己的 index.ts 註冊（pages.ts），
// 一律包在 <Shell> 裡；eager glob 在 build 時變成靜態 import，檔案還不在就不載（F、G、H 未落地時畫「還沒做好」）。
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { pageOf } from './pages';
import { useV3Route } from './route';
import type { V3Page } from './route';
import { Shell } from './Shell';

import.meta.glob(['./home/index.ts', './task/index.ts', './review/index.ts'], { eager: true });

const NAME: Record<V3Page, string> = { home: '首頁', task: '任務', list: '任務清單', gate: '關卡', review: '回顧', spend: '回顧・花費' };

export function V3App() {
  const route = useV3Route();
  const Page = pageOf(route.page);
  return (
    <Shell>
      {Page ? (
        <Page id={route.id} query={route.query} />
      ) : (
        <p data-block="page-pending" className="m-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">「{NAME[route.page]}」還沒做好。</p>
      )}
    </Shell>
  );
}

const root = document.getElementById('root');
if (root) {
  // 與 v2 同一把外觀設定（App.tsx 的 fk-v2-theme）。
  document.documentElement.classList.toggle('dark', localStorage.getItem('fk-v2-theme') !== 'light');
  createRoot(root).render(<StrictMode><V3App /></StrictMode>);
}
```

6. In `station-ui/vite.config.ts`, extend the header comment and add the v3 build. Replace line 2 (the file's description line) with these two lines:

```ts
// station-ui/vite.config.ts — station v2 打成 classic script（design §2）：build.lib + formats ['iife'] 寫 app.js、app.css，index.html 由 indexHtml() 寫，都進 ../assets/station-v2/，commit 進 repo。
// station v3（2026-11-27 spec §3）是第二個 IIFE：主 bundle 寫完後由 v3Bundle() 再打一次，入口 src/v3/main.tsx 不在就跳過，寫進 v2 outDir 旁邊的 station-v3/（自己的 emptyOutDir，v2 的清不到它）。
```

7. In `station-ui/vite.config.ts`, after `function lazyBundles(): Plugin { … }` (it ends at line 57), add:

```ts
// v3 的頁 serve 在 /v3（scripts/station.js），所以參照寫絕對的 /station-v3/；fk-nonce 的 content 由 serve 填，src/v3/api.ts 的 postForm 要它。
export const V3_INDEX = `<!doctype html>
<html lang="zh-Hant" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="fk-nonce" content="">
<title>fankeel station v3</title>
<link rel="stylesheet" href="/station-v3/app.css">
</head>
<body>
<div id="root"></div>
<script src="/station-v3/app.js"></script>
</body>
</html>
`;

export function v3Entry(src = SRC): string | null {
  const f = path.join(src, 'v3', 'main.tsx');
  return fs.existsSync(f) ? f : null;
}

// v2 的 outDir 旁邊：assets/station-v2 → assets/station-v3；測試用 --outDir 指到暫存資料夾時跟著過去。
export const v3Out = (v2Out: string): string => path.join(path.dirname(v2Out), 'station-v3');

function v3IndexHtml(): Plugin {
  return {
    name: 'station-v3-index',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'index.html', source: V3_INDEX });
    },
  };
}

export function v3Config(entry: string, outDir: string): InlineConfig {
  return {
    configFile: false,
    logLevel: 'warn',
    plugins: [react(), tailwindcss(), v3IndexHtml()],
    resolve: { alias: { '@': SRC } },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    publicDir: false,
    build: {
      outDir,
      // 自己的資料夾：清掉上一次的 v3 檔。v2 的 emptyOutDir 只清 station-v2，碰不到這裡。
      emptyOutDir: true,
      sourcemap: false,
      lib: { entry, name: 'StationV3', formats: ['iife'], fileName: () => 'app.js', cssFileName: 'app' },
    },
  };
}

function v3Bundle(): Plugin {
  let outDir = OUT;
  return {
    name: 'station-v3',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    async closeBundle() {
      const entry = v3Entry();
      if (entry) await build(v3Config(entry, v3Out(outDir)));
    },
  };
}
```

8. In `station-ui/vite.config.ts`, in `defineConfig`, change the plugins line (:88) to:

```ts
  plugins: [react(), tailwindcss(), indexHtml(), lazyBundles(), v3Bundle()],
```

9. Run the test, the existing build test and the type check, and watch all three pass:

```
npm --prefix station-ui exec vitest run src/v3/shell.test.tsx src/lib/lazy.test.ts
npm --prefix station-ui run check
```

10. Commit. Do not run `npm run build` here: `assets/station-v3/` belongs to group M.

```
git add station-ui/src/v3/Shell.tsx station-ui/src/v3/main.tsx station-ui/vite.config.ts station-ui/src/v3/shell.test.tsx
git commit -m "feat(station-ui): v3 shell, entry and second lib build into assets/station-v3"
```

## Coverage

| promise | task |
|---|---|
| `station-ui/vite.config.ts` gains a second lib-mode build into `assets/station-v3/`, with its own outDir, so v2's `emptyOutDir` leaves it alone. The bundle is committed. | Task 2 (build target and test); the committed bundle is group M's `assets/station-v3/` |
| `station-ui/src/v3/` has its own entry and its own fetch layer, `api.ts`, which keeps an ETag per path and polls every 3 s. It imports neither `lib/poll.js`, which polls station-data.js (:33), nor `lib/spend.ts`'s `factsOf`, which reads data.sessions (:89). | Task 2 (`main.tsx` entry); `api.ts` and its source scan are group E1 Task 1 |
| The shell has three top tabs, 首頁｜任務｜回顧. The bell shows the waiting count and opens a gate drawer. ⌘K searches tasks and files, and it replaces the old Files page. It uses the current `app.css` and `review.css` tokens. | Task 2 (tabs, bell, drawer owned by Shell, tokens via `index.css`), Task 1 (gate drawer, ⌘K) |
