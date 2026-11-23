---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m session 頁 Implementation Plan

**Goal:** The pushed session page of the new /m: `← 任務名 •••`, tabs 對話 · 進度 · Diff · 派工 · TODO, a reply box with 問判官 · 下一站 · 全部 skill, ••• holding 交還電腦 and 停止, and a gate peek bar whose 「回答這題」 raises a sheet drawing `MobileAsk` — reading nothing from `station-data.js`.
**Architecture:** `MobileSession.tsx` keeps its `usePhone` poll of `/station/phone.json` and its held-answer protocol (`sendHeld`, 5 s undo) and gets a new layout around them; every POST and every read goes through `base` (`/station/peer/<machine>` for another computer, `''` here). `MobileFiles.tsx` learns a `base` for its changed-files read and an `embedded` mode so the same list is the Diff tab. Sheets are vaul Drawers with one history entry per open layer, so the phone's back closes the sheet before it leaves the page.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (`strict`), Vitest 5.1.0 + @testing-library/react 16.3.3 on jsdom 31.0.0, vaul 1.1.2 through `@/components/ui/drawer`, lucide-react 1.72.0, Tailwind 4.3.5.
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md)
**Planned at:** 4fce1a7cb

## Global Constraints

- Index rule: do not touch `scripts/station.js:700-800`, `station-ui/src/App.tsx` (`useStation`) or `station-ui/src/lib/poll.js` (index line 13).
- No dependency may be added: everything `station-ui/` uses is a `devDependencies` entry of `station-ui/package.json`, and the root `package.json` has no `dependencies` (`docs/02-architecture/users.md:15`).
- `station-ui/` is built into `assets/station-v2/` by `npm run build` and that build is committed (`docs/02-architecture/layout.md:148`). No task here rebuilds it: the rebuild happens once at land, after group C.
- Copy the structure, text and behaviour of `.fankeel/build/2026-11-22-mobile-station/prototype.html` (session page, lines 1649-1800), not its inline styles. Use the classes that already exist (`m-top`, `m-btn`, `m-icon-btn`, `m-row`, `m-sheet`, `m-sheet-head`, `m-sheet-h`, `m-sheet-body`, `m-field-err`, `sd-h2`, `sd-link`) and Tailwind utilities. `station-ui/src/components/Mobile.css` belongs to no group, so do not edit it.
- Tap targets are at least 44px (`min-h-11` / `size-11`), and adjacent targets get `gap-2`. This is the rule `MobileSession.tsx` already cites (Now.css:106 audit).
- Peer traffic: a session on another computer is read and written only through `'/station/peer/' + encodeURIComponent(machine)`. `lib/peers.js:170-174` `FORWARD` lets through GET `/station/phone.json` and `/station/files/tree|read|diff|download`, and POST `/answer`, `/phone/attach`, `/phone/detach`, `/phone/say`, `/phone/upload` and `/station/stop`.
- No nonce is sent from this page any more: `station-data.js` (which carried it) is not read. A paired phone's device cookie authorises its POSTs (`scripts/station.js:704`).
- UI text is Traditional Chinese. Code comments follow the file's existing mix.
- Implementers run only their own test file: `cd station-ui && npx vitest run src/components/<file>`. The parent runs `npm test` in `station-ui/` before committing the group.
- `npm run check` (tsc) goes red after Task 2 and stays red until group C lands: `station-ui/src/components/Mobile.tsx:434` still passes `data=` (C drops it, index `MobileSession` row). Do not fix `Mobile.tsx` here, because it is C's file.

## Risks

- `MobileAsk` (group B) is not written yet. Task 3 mocks it in its tests, and a prop shape that differs from the index row would only show at build. Hits Task 3. That task checks first that `station-ui/src/components/MobileAsk.tsx` exports `MobileAsk` with exactly `{ questions, plain, report, compact?, disabled?, onSend }`.
- `MobileTodos` (group E) is not written yet either. Task 2 mocks it and passes it `task={id}`, the session id, which is the key the index's `MobileTodos` row (`task?: string /* session id */`) and group E's plan filter on. A different prop shape would only show at build. Hits Task 2. Its step 1 checks that `station-ui/src/components/MobileTodos.tsx` exports `MobileTodos` with exactly `{ base?, root, machine?, task?, empty }`.
- `/phone/say` without attach depends on group A's `phone.say`, which attaches first. Until A lands, a say to an unattached session answers 409. Hits Task 2: its tests stub the route and pass either way, and `sayWhy` keeps a readable 409 line.
- A skill sent as text (`/fankeel-ask`) reaches the session as a Stop-hook block, not as a typed slash command, so whether the model runs it is the model's call. Hits Task 2. It is what the prototype draws (`已送出 /fankeel-ask`), so the task sends the text and says 已送出, nothing more.
- A Radix/vaul modal sets `aria-hidden` on everything outside it, so a test that queries the page while a sheet is open finds nothing. Hits Tasks 2 and 3. Task 3's auto-raised gate sheet would hide the page in every Task 2 test that has a gate, so Task 2's gate tests use `questions: []`, which never raises it (`canAsk` needs a question).
- The rewrite drops about 30 old GatePin edge tests (multi-pick, double tap, StrictMode, a landed answer after the session ended). The hold protocol they covered is carried over verbatim (`answer`, `undo`, the `since` effect), and Task 3 re-tests hold, undo, a gate gone while held, a two-question send, peers and expiry. Hits Task 3.
- Opening a file from another computer's Diff list: the list comes through `base` (Task 1), but `FileView`'s `fetchRead` and `FileViewer` still read this station. This was already true before the redesign and is not fixed here (see notes). Hits Task 1.
- The file view's history entry shares `popstate` with the session page's `useLayer` and group C's shell. The entry is pushed with the same URL, so the shell sees no route change, and no sheet can be open under the full-screen file view, so `useLayer` closing nothing is harmless. Hits Task 1.

## Task 1: MobileFiles reads through a peer prefix and draws inside the Diff tab

**Flows:** F5

**Files:**
- Modify: `station-ui/src/components/MobileFiles.tsx` — `useChanged` takes `base`; `MobileFiles` takes `embedded`; `FileView` pushes one history entry and drops its edge swipe
- Read: `station-ui/src/lib/files.ts` — `fetchTree(q: TreeQuery, fetchImpl?: typeof fetch)` (line 27)
- Test: `station-ui/src/components/MobileFiles.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `useChanged(project: string, session: string, base?: string): Changed` (`base` `''` or omitted reads this station; otherwise `fetchTree(q, (u, i) => fetch(base + String(u), i))`), and `MobileFiles(p: { changed: Changed; project: string; task: string; onBack(): void; embedded?: boolean })`. With `embedded`, the list draws no top bar and no edge swipe, and its heading is `<h2 id="mf-h" class="sr-only">改過的檔</h2>`. `FileView` keeps its props; opening it pushes one history entry (`{ mFile: path }`), a `popstate` closes it to the list, ← closes it and pops its own entry, and it takes no edge swipe.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the code; transcription plus tests.

1. Write the failing tests. In `station-ui/src/components/MobileFiles.test.tsx`, append at the end of the file:

```tsx
describe('MobileFiles in the session page', () => {
  it('useChanged with a base reads the tree through /station/peer/<machine>/', async () => {
    files.fetchTree.mockResolvedValue(tree());
    const seen: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: string) => { seen.push(u); return new Response('{}'); }));
    function Peer() { const c = useChanged(P, 's9', '/station/peer/lab-pc'); return <MobileFiles changed={c} project={P} task="t" onBack={() => {}} embedded />; }
    render(<Peer />);
    await screen.findByRole('button', { name: REMOTE });
    const [q, via] = files.fetchTree.mock.calls[0];
    expect(q).toEqual({ project: P, mode: 'changes', scope: 'session:s9' });
    await via('/station/files/tree?project=x', undefined);
    expect(seen).toEqual(['/station/peer/lab-pc/station/files/tree?project=x']);
    vi.unstubAllGlobals();
  });

  it('embedded draws no back button and no h1, keeps the list named, and still opens a file', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read());
    function Pane() { const c = useChanged(P, 's1'); return <MobileFiles changed={c} project={P} task="t" onBack={() => {}} embedded />; }
    render(<Pane />);
    await screen.findByRole('button', { name: REMOTE });
    expect(files.fetchTree.mock.calls[0]).toEqual([{ project: P, mode: 'changes', scope: 'session:s1' }]);
    expect(list().querySelector('[data-action="back"]')).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: '改過的檔' })).toBeNull();
    expect(document.getElementById(list().getAttribute('aria-labelledby')!)!.textContent).toBe('改過的檔');
    fireEvent.click(screen.getByRole('button', { name: REMOTE }));
    expect(await screen.findByTestId('viewer')).toBeTruthy();
  });

  it('a file view is one history entry: Android back closes it to the list, ← pops its own entry, and an edge swipe does nothing', async () => {
    const push = vi.spyOn(window.history, 'pushState');
    const pop = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    await openRemote(read());
    await screen.findByTestId('viewer');
    expect(push).toHaveBeenCalledTimes(1);
    const view = document.querySelector('[data-block="m-file-view"]')!;
    fireEvent.touchStart(view, { touches: [{ clientX: 8, clientY: 300 }] });
    fireEvent.touchEnd(view, { changedTouches: [{ clientX: 140, clientY: 310 }] });
    expect(document.querySelector('[data-block="m-file-view"]')).not.toBeNull();
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(document.querySelector('[data-block="m-file-view"]')).toBeNull());
    expect([list().hasAttribute('inert'), pop.mock.calls.length]).toEqual([false, 0]);
    fireEvent.click(screen.getByRole('button', { name: REMOTE }));
    await screen.findByTestId('viewer');
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    expect(document.querySelector('[data-block="m-file-view"]')).toBeNull();
    expect([push.mock.calls.length, pop.mock.calls.length]).toEqual([2, 1]);
    push.mockRestore();
    pop.mockRestore();
  });
});
```

2. Run it and watch all three fail (`useChanged` ignores a third argument; `embedded` still draws the `h1` and back button; `FileView` pushes no history entry and an edge swipe closes it):

```
cd station-ui && npx vitest run src/components/MobileFiles.test.tsx
```

3. Write the implementation. In `station-ui/src/components/MobileFiles.tsx`, replace the whole `useChanged` function and its doc comment (lines 23-42) with:

```tsx
/** 這個 session 改過的檔（changes 模式、scope session:<id>）；資料夾不算檔數。project 是 session 的 root（phone.json），空的就不讀。
 *  base 是別台電腦的轉送前綴（/station/peer/<machine>，lib/peers.js FORWARD 放行 /station/files/tree）；空的就讀這台。 */
export function useChanged(project: string, session: string, base = ''): Changed {
  // 結果記著是哪台、哪個 project/session 的：換了 session，舊清單在新的讀回來之前就不算數。
  const key = base + '\n' + project + '\n' + session;
  const [got, setGot] = useState<{ key: string; files: TreeEntry[] | null; error: boolean } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!project) return undefined;
    let live = true;
    setGot((g) => (g && !g.error ? g : null));
    const q = { project, mode: 'changes' as const, scope: 'session:' + session };
    // files.ts 不丟例外：失敗是 ok: false 的 Got（fetch.ts:3）。這台的讀法不帶第二個參數，和改之前一樣。
    void (base ? fetchTree(q, (u, i) => fetch(base + String(u), i)) : fetchTree(q)).then((r) => {
      if (!live) return;
      setGot(r.ok ? { key, files: r.data.entries.filter((e) => e.kind === 'file'), error: false } : { key, files: null, error: true });
    });
    return () => { live = false; };
  }, [base, project, session, key, round]);
  const mine = got && got.key === key ? got : null;
  return { session, files: mine ? mine.files : null, error: mine ? mine.error : false, retry: () => setRound((n) => n + 1) };
}
```

4. In `station-ui/src/components/MobileFiles.tsx`, change the `MobileFiles` signature line (line 145) and the opening `<section …>` plus its `<Top …/>` (lines 157-158) to:

```tsx
export function MobileFiles({ changed, project, task, onBack, embedded = false }: { changed: Changed; project: string; task: string; onBack(): void; embedded?: boolean }) {
```

and, in `station-ui/src/components/MobileFiles.tsx`, the section opening:

```tsx
      <section data-block="m-files" data-state={state} data-embedded={embedded || undefined} className={embedded ? 'flex flex-col' : 'flex min-h-dvh flex-col'} aria-labelledby="mf-h" aria-busy={state === 'loading' || undefined} inert={open !== null} {...(embedded ? {} : swipe)}>
        {/* Inside the session page's Diff tab: the page's own head and tabs stand above it, and a swipe there changes tabs. */}
        {embedded ? <h2 id="mf-h" className="sr-only">改過的檔</h2> : <Top id="mf-h" label="返回 session 頁" title="改過的檔" sub={task} onBack={onBack} />}
```

Also change the comment above `useEdgeSwipe` to name the change. It still runs on every render, unconditionally, because it is a hook. Only the spread is conditional.

5. In `station-ui/src/components/MobileFiles.tsx`, `FileView` becomes one history level and loses its edge swipe (design §1: back closes one level at a time; nothing opens from a screen edge). Replace the line `useEffect(() => { back.current?.focus(); }, []);` (line 94) with:

```tsx
  useEffect(() => { back.current?.focus(); }, []);
  // 看檔是一層（design §1）：打開時推一筆 history，手機的返回（popstate）關回清單；按 ← 關的也退掉自己那筆。ref 擋住 StrictMode 重跑 effect 時多推一筆。
  const pushed = useRef(false);
  const leave = useRef(onBack);
  leave.current = onBack;
  useEffect(() => {
    if (!pushed.current) { window.history.pushState({ mFile: path }, ''); pushed.current = true; }
    const on = () => { pushed.current = false; leave.current(); };
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const close = () => {
    const mine = pushed.current;
    pushed.current = false;
    onBack();
    if (mine) window.history.back();
  };
```

Then, in `FileView` in `station-ui/src/components/MobileFiles.tsx`, delete the line `const swipe = useEdgeSwipe(onBack);` (line 103), replace the `top` line (line 107) with:

```tsx
  const top = <Top label="返回改過的檔" title={name} sub={dirOf(path)} onBack={close} backRef={back} />;
```

and drop ` {...swipe}` from both `<section …>` openings (`m-file-blocked`, line 110, and `m-file-view`, line 131), so they end in `aria-labelledby="fb-h">` and `aria-label={'看檔：' + path}>`. `useEdgeSwipe` stays exported and the full-page list keeps using it.

6. Run it and watch it pass, the old tests included:

```
cd station-ui && npx vitest run src/components/MobileFiles.test.tsx
```

7. Commit:

```
git add station-ui/src/components/MobileFiles.tsx station-ui/src/components/MobileFiles.test.tsx
git commit -m "feat(station-ui): MobileFiles reads a peer's changes through base, embeds in the Diff tab, and its file view is one history level"
```

## Task 2: The session page: ← 任務名 •••, five tabs, reply box with quick skills

**Flows:** F2, F3, F4, F5

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — drop `data`; new head, tabs and panes, reply row, skills and ••• sheets, `useLayer`
- Read: `station-ui/src/components/MobileFiles.tsx` — `useChanged(project, session, base)` and `MobileFiles … embedded` from Task 1
- Read: `station-ui/src/components/ui/drawer.tsx` — `Drawer`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription` (as `Mobile.tsx:297-319` uses them)
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields)` (line 54)
- Read: `station-ui/src/components/MobileTodos.tsx` — `MobileTodos({ base?, root, machine?, task?, empty })` (group E)
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — session page, lines 1649-1800
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: `useChanged(project: string, session: string, base?: string): Changed` and `MobileFiles(p: { …; embedded?: boolean })` from Task 1. `phone.say` (group A): POST `/phone/say` with `root, id, text` works on a session the phone has not attached. `PQuestion` (existing, this file). `MobileTodos(p: { base?: string; root: string | null; machine?: string; task?: string /* session id */; empty: string })` (group E, index 共用介面), which reads `base + '/station/todos.json'` itself.
- Produces: `MobileSession(p: { id: string; machine?: string; back(): void })` (index 共用介面, used by group C). Also these exports: `TABS: string[]`, `SKILLS: { name: string; cmd: string }[]`, `dispatchesOf(chat: Line[], bg: Bg[]): Disp[]`, `paneSwipe(x0: number, dx: number, dy: number, width: number): -1 | 0 | 1`, `type Bg`, `type Disp = { label: string; bg: boolean }`. `PhoneView.gate` gains `plain?: string[]; report?: string | null`, which Task 3 reads. Internal names that Task 3 edits: `useLayer()` returning `{ layer, open(l), close() }` with `type Layer = 'more' | 'skills' | 'gate'`, `Sheet({ block, title, hint, onClose, children })`, and `Progress({ v, now?: ReactNode })`.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the page is a rewrite shown in pieces around kept code (`usePhone`, `GatePin`, the hold effects), and splicing them without dropping a hook order or an effect has to be reasoned about, not transcribed.

1. Check that `station-ui/src/components/MobileTodos.tsx` exports `MobileTodos` with exactly the props above, `{ base?, root, machine?, task?, empty }`, and that its `task` is the session id it filters `/station/todos.json` on. If the shape differs, stop and report rather than adapting this page to it.

2. Write the failing test, in three moves on `station-ui/src/components/MobileSession.test.tsx`. Its tests of what stays as it was stay: `usePhone`'s poll, failures and peer states, the photo prefix and the state icon. Tests of what this task removes or redraws go: `data`, the nonce, 接上遠端, the icon bar, `usePeerChanged`, the 完成 link and the old helper line. So do the gate-pin blocks, because Task 3 writes the gate's tests against the new sheet.

   a. In `station-ui/src/components/MobileSession.test.tsx`, replace the `vi.mock('@/components/MobileFiles', …)` call (lines 20-23) with:

```tsx
// changed.calls keeps each useChanged call's project, session and peer prefix.
const changed = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock('@/components/MobileFiles', () => ({
  useChanged: (project: string, session: string, base?: string) => {
    changed.calls.push([project, session, base]);
    return { session, files: project ? [{ path: 'lib/a.js' }, { path: 'lib/b.js' }] : null, error: false, retry: () => {} };
  },
  MobileFiles: (p: { project: string; embedded?: boolean }) => <section data-block="m-files" data-project={p.project} data-embedded={String(Boolean(p.embedded))} />,
}));
// MobileTodos (group E) fetches on its own; the stub only shows the props this page hands it.
vi.mock('@/components/MobileTodos', () => ({
  MobileTodos: (p: { base?: string; root: string | null; task?: string; empty: string }) => <section data-block="m-task-todo" data-base={p.base ?? ''} data-root={p.root ?? ''} data-task={p.task ?? ''} data-empty={p.empty} />,
}));
```

   b. Cut the dropped tests and the `data` prop with this script. Each cut is found by a title substring, so it does not depend on line numbers. It throws if any title is missing:

```bash
cd station-ui && node - <<'EOF'
const fs = require('fs');
const f = 'src/components/MobileSession.test.tsx';
const L = fs.readFileSync(f, 'utf8').split('\n');
const at = (pred, from = 0) => { const i = L.findIndex((l, k) => k >= from && pred(l)); if (i < 0) throw new Error('not found: ' + pred); return i; };
const g = at((l) => l.startsWith("const Q = 'Design"));
L.splice(g, at((l) => l.startsWith('// A session on another computer')) - g);
L.splice(at((l) => l.startsWith('// station-113: once the phone has attached')));
const h = at((l) => l.startsWith("describe('MobileSession helpers'"));
L.splice(h, at((l) => l === '});', h) - h + 1);
for (const t of ['draws the head and the chat', 'a local stop with no nonce', '停止 needs a second press', 'says a line through /phone/say', '接上遠端 posts /phone/attach', 'an ended session says so, links to 完成', 'an armed 停止 is filled destructive', 'a refused stop says why in Chinese', 'a stop that went through says so', 'an attached session shows 接上遠端 pressed', 'an attach that went through', 'switching to another session drops the old chat', 'reads, says, attaches and answers through', '停止 goes to the other computer', '改過的檔 counts the other computer', 'a peer files/tree read that fails', 'a peer phone.json with no root', 'a peer stop answered']) {
  const i = at((l) => l.startsWith('  it') && l.includes(t));
  L.splice(i, at((l) => l === '  });', i) - i + 1);
}
const s = L.join('\n')
  .replace("import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';", "import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';")
  .replace("import type { StationData } from '@/lib/route';\n", '')
  .replace("import { MobileSession, itemsOf, leftSecs, posOf, sayWhy, toolSum } from './MobileSession';", "import { MobileSession, dispatchesOf, itemsOf, leftSecs, paneSwipe, posOf, sayWhy, toolSum } from './MobileSession';")
  .replace(/^const DATA = .*\n/m, '')
  .replaceAll(' data={DATA}', '');
fs.writeFileSync(f, s);
EOF
```

   c. Append at the end of `station-ui/src/components/MobileSession.test.tsx`. `created` is used by a kept peer test as well. A module-level `const` is initialised before any test runs, so defining it down here is fine:

```tsx
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const BG = [{ id: 'b1', type: 'local_agent', status: 'running', description: 'verifier', command: '', since: T0 }];
const plain = (t: string, status: number) => () => new Response(t, { status });
const created = () => new Response('', { status: 201 });
const tab = (name: string) => screen.getByRole('tab', { name: new RegExp('^' + name) });
const more = () => fireEvent.click(screen.getByRole('button', { name: '更多：交還電腦、停止、複製 session id' }));
// waitFor only retries on a throw, so a missing block must throw.
const shown = (block: string) => waitFor(() => {
  const b = document.querySelector<HTMLElement>('[data-block="' + block + '"]');
  if (!b) throw new Error(block + ' not shown yet');
  return b;
});
const ready = () => screen.findByText('兩處一起改。');
const quick = () => document.querySelector('[data-block="m-skill-quick"]') as HTMLElement;
afterEach(() => { changed.calls.length = 0; });

describe('MobileSession helpers', () => {
  it('groups tools, sums names, says the position, the refusal, the dispatches and the swipe', () => {
    expect(itemsOf(CHAT).map((i) => i.kind)).toEqual(['say', 'say', 'tools', 'say']);
    expect(toolSum(['Read', 'Read', 'Grep'])).toBe('Read ×2 · Grep');
    expect([posOf('build', ROUTE), posOf('', [])]).toEqual(['build 4/7', '—']);
    expect([leftSecs(T0 + 98_400, T0), leftSecs(T0 - 5, T0)]).toEqual([98, 0]);
    expect(sayWhy(0, 'network')).toContain('送不到電腦');
    expect(sayWhy(409, 'the phone has not attached this session')).not.toContain('接上遠端');
    expect(sayWhy(400, 'a message is at most 4000 characters')).toContain('超過 4000 個字');
    expect(dispatchesOf([{ role: 'tool', tool: 'Agent', label: 'plan reviewer' }, { role: 'tool', tool: 'Read', label: 'a.js' }], BG)).toEqual([{ label: 'plan reviewer', bg: false }, { label: 'verifier', bg: true }]);
    expect([paneSwipe(200, -80, 5, 412), paneSwipe(200, 80, 5, 412), paneSwipe(10, -80, 5, 412), paneSwipe(200, -80, 60, 412), paneSwipe(200, -30, 0, 412)]).toEqual([1, -1, 0, 0, 0]);
  });
});

describe('MobileSession page', () => {
  it('draws ← 任務名 •••, five tabs on 對話 and the chat, and no 接上遠端', async () => {
    stub({ '/station/phone.json': json(view({ project: 'fankeel' })) });
    mount();
    await ready();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TASK);
    const head = document.querySelector('[data-block="m-session-head"]')!.textContent!;
    expect([head.includes('fankeel'), head.includes('build 4/7')]).toEqual([true, true]);
    expect(screen.getAllByRole('tab').map((t) => t.textContent!.replace(/\d+$/, ''))).toEqual(['對話', '進度', 'Diff', '派工', 'TODO']);
    expect(tab('對話').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('log').getAttribute('aria-label')).toBe('和「' + TASK + '」的對話');
    expect(document.querySelector('[data-action="remote"]')).toBeNull();
  });

  it('Diff is this session\'s files from phone.json\'s root, embedded; arrows and a swipe change tabs, an edge swipe does not', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await ready();
    expect(changed.calls.at(-1)).toEqual([ROOT, 's1', '']);
    fireEvent.click(tab('Diff'));
    const files = document.querySelector('[data-block="m-files"]')!;
    expect([files.getAttribute('data-project'), files.getAttribute('data-embedded'), tab('Diff').textContent]).toEqual([ROOT, 'true', 'Diff2']);
    fireEvent.keyDown(tab('Diff'), { key: 'ArrowRight' });
    expect([tab('派工').getAttribute('aria-selected'), document.activeElement === tab('派工')]).toEqual(['true', true]);
    const panes = document.querySelector('[data-block="m-panes"]')!;
    fireEvent.touchStart(panes, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(panes, { changedTouches: [{ clientX: 200, clientY: 105 }] });
    expect(tab('TODO').getAttribute('aria-selected')).toBe('true');
    fireEvent.touchStart(panes, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchEnd(panes, { changedTouches: [{ clientX: 120, clientY: 100 }] });
    expect(tab('TODO').getAttribute('aria-selected')).toBe('true');
  });

  it('進度 lists the route, 派工 the agents and background tasks, TODO hands MobileTodos this root and task', async () => {
    stub({ '/station/phone.json': json(view({ chat: [...CHAT, { role: 'tool', tool: 'Agent', label: 'plan reviewer', at: T0 }], background: BG })) });
    mount();
    await ready();
    fireEvent.click(tab('進度'));
    const route = document.querySelector('[data-block="m-route"]')!;
    expect([...route.querySelectorAll('li')].map((li) => li.getAttribute('data-d'))).toEqual(['done', 'done', 'done', 'cur', 'next', 'next', 'next']);
    expect(route.textContent).toContain('這一站');
    fireEvent.click(tab('派工'));
    expect(document.querySelector('[data-block="m-dispatch"]')!.textContent).toMatch(/plan reviewer.*派出.*verifier.*背景跑著/);
    fireEvent.click(tab('TODO'));
    const todo = document.querySelector('[data-block="m-task-todo"]')!;
    expect(['data-base', 'data-root', 'data-task', 'data-empty'].map((a) => todo.getAttribute(a))).toEqual(['', ROOT, 's1', '這個任務沒有 TODO']);
  });

  it('a line goes to /phone/say without attaching or a nonce, and stays at the end of the chat as 已送達', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/say': created });
    mount();
    await ready();
    fireEvent.click(tab('進度'));
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const mine = await waitFor(() => { const li = document.querySelector('[data-block="m-chat"] [data-action="say"]'); if (!li) throw new Error('no echo'); return li; });
    expect([mine.textContent!.includes('下一句'), mine.textContent!.includes('已送達'), tab('對話').getAttribute('aria-selected')]).toEqual([true, true, 'true']);
    const b = bodyOf(hits, '/phone/say');
    expect([b.get('root'), b.get('id'), b.get('text'), b.has('nonce')]).toEqual([ROOT, 's1', '下一句', false]);
    expect(hits.some((h) => h.url.includes('/phone/attach'))).toBe(false);
  });

  it('a refused line says why inside the reply box, above the composer, and leaves no 已送達', async () => {
    stub({ '/station/phone.json': json(view()), '/phone/say': plain('a message is at most 4000 characters', 400) });
    mount();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const alert = await screen.findByRole('alert');
    const bar = document.querySelector('[data-block="m-reply"]')!;
    expect([alert.textContent!.includes('超過 4000 個字'), bar.contains(alert)]).toEqual([true, true]);
    expect(alert.compareDocumentPosition(bar.querySelector('form')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('[data-block="m-chat"] [data-action="say"]')).toBeNull();
  });

  it('問判官 sends /fankeel-ask; 全部 skill opens five, and 看 diff switches to Diff and closes the panel', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/say': created });
    mount();
    await ready();
    fireEvent.click(within(quick()).getByRole('button', { name: '問判官' }));
    await waitFor(() => expect(bodyOf(hits, '/phone/say').get('text')).toBe('/fankeel-ask'));
    expect((await screen.findByText('/fankeel-ask')).closest('[data-action="run-skill"]')!.textContent).toContain('已送出');
    fireEvent.click(within(quick()).getByRole('button', { name: /全部 skill/ }));
    const panel = await shown('m-skills');
    expect(within(panel).getAllByRole('button').filter((b) => b.dataset.action === 'run-skill')).toHaveLength(5);
    fireEvent.click(within(panel).getByRole('button', { name: /^看 diff/ }));
    await waitFor(() => expect(document.querySelector('[data-block="m-skills"]')).toBeNull());
    expect(tab('Diff').getAttribute('aria-selected')).toBe('true');
  });

  it('a session with no route keeps only 看 diff; an open gate holds 下一站 back', async () => {
    stub({ '/station/phone.json': json(view({ route: [], stage: '' })) });
    const first = mount();
    await ready();
    fireEvent.click(within(quick()).getByRole('button', { name: /全部 skill/ }));
    const on = within(await shown('m-skills')).getAllByRole('button').filter((b) => b.dataset.action === 'run-skill' && !(b as HTMLButtonElement).disabled);
    expect(on.map((b) => b.textContent)).toEqual(['看 diff切到 Diff 分頁']);
    first.unmount();
    stub({ '/station/phone.json': json(view({ gate: { questions: [], since: T0, until: T0 + 60e3 } })) });
    mount();
    await ready();
    const off = (name: string) => (within(quick()).getByRole('button', { name }) as HTMLButtonElement).disabled;
    expect([off('下一站'), off('問判官')]).toEqual([true, false]);
  });

  it('••• takes two presses to stop, posts the session with no nonce, and Android back closes it', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/station/stop': json({ ok: true }) });
    mount();
    await ready();
    more();
    await shown('m-more');
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(document.querySelector('[data-block="m-more"]')).toBeNull());
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '停止這個 session' }));
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '再按一次停止' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/station/stop')).toBe(true));
    expect([bodyOf(hits, '/station/stop').get('session'), bodyOf(hits, '/station/stop').has('nonce')]).toEqual(['s1', false]);
    expect((await screen.findByRole('status')).textContent).toContain('已送出停止');
  });

  it('交還電腦 is enabled only while attached; a press posts /phone/detach and reads phone.json again', async () => {
    let cur = view({ attached: true });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/phone/detach': plain('detached', 200) });
    mount();
    await ready();
    cur = view();
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '交還電腦' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/detach')).toBe(true));
    const f = bodyOf(hits, '/phone/detach');
    expect([f.get('root'), f.get('id'), f.has('nonce')]).toEqual([ROOT, 's1', false]);
    await waitFor(() => expect(phoneHits(hits)).toBe(2));
    more();
    expect((within(await shown('m-more')).getByRole('button', { name: '交還電腦' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('an ended session says so, and ← still goes back', async () => {
    const back = vi.fn();
    stub({ '/station/phone.json': plain('no such session on this station', 404) });
    mount(back);
    expect(await screen.findByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('another computer: reads, says, lists files and stops through /station/peer/<machine>/, with no nonce', async () => {
    const P = '/station/peer/lab-pc';
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/phone/say']: created, [P + '/station/stop']: json({ ok: true }) });
    render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    await ready();
    expect(changed.calls.at(-1)).toEqual([ROOT, 's9', P]);
    fireEvent.click(tab('TODO'));
    expect(document.querySelector('[data-block="m-task-todo"]')!.getAttribute('data-base')).toBe(P);
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/say')).toBe(true));
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '停止這個 session' }));
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '再按一次停止' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/station/stop')).toBe(true));
    expect([bodyOf(hits, P + '/station/stop').get('session'), bodyOf(hits, P + '/phone/say').has('nonce')]).toEqual(['s9', false]);
    expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
  });
});
```

3. Run it and watch it fail (no tabs, `dispatchesOf`/`paneSwipe` undefined, `data` still required):

```
cd station-ui && npx vitest run src/components/MobileSession.test.tsx
```

4. In `station-ui/src/components/MobileSession.tsx`, replace lines 1-21 (the header comment through `type Row = …`) with the following. `ARM_MS` and `STATE` below them stay as they are:

```tsx
// station-ui/src/components/MobileSession.tsx — /m 的 session 頁（prototype.html m-session）：推進去的一層 ← 任務名 •••；分頁 對話 · 進度 · Diff · 派工 · TODO
// （點、方向鍵或在內容上左右滑換）；底部回覆框不用先接上（lib/phone.js say 先接上再送），帶快捷 問判官 · 下一站 · 全部 skill；••• 放交還電腦、停止、複製 session id。
// 不讀 station-data.js：root、專案、任務都從 /station/phone.json（每 2 秒）來。一層 sheet 一筆 history，手機的返回先關 sheet。不 import Mobile.tsx：它 import 這裡。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronUp, CirclePause, CircleStop, Copy, Ellipsis, Laptop, Moon, Play, Wrench } from 'lucide-react';
import { Composer } from '@/components/MobileMedia';
import { MobileFiles, useChanged } from '@/components/MobileFiles';
import { MobileTodos } from '@/components/MobileTodos';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { getJson, postForm } from '@/lib/fetch';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';

export type Line = { role: 'desktop' | 'phone' | 'assistant' | 'tool' | 'tool-end'; text?: string; tool?: string; label?: string; at?: number };
export type PQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
/** background.json 的一筆（lib/phone.js writeBackground）：還在背景跑的 agent 或指令。 */
export type Bg = { id: string; type: string; status: string; description: string; command: string; since: number };
export type PhoneView = { id: string; root: string; task: string; project?: string; stage: string; route: string[]; state: string; attached: boolean; chat: Line[]; background?: Bg[]; gate: { questions: PQuestion[]; since: number; until: number; plain?: string[]; report?: string | null } | null; at?: number };
export type Item = { kind: 'say'; who: 'user' | 'ai'; text: string; key: number } | { kind: 'tools'; tools: { tool: string; label: string }[]; key: number };
```

5. In `station-ui/src/components/MobileSession.tsx`, replace `sayWhy` (its doc comment and body). A send no longer needs 接上遠端 first, so the 409 line stops pointing at that button:

```tsx
/** /phone/say、/phone/detach 被拒的原因：斷線說「電腦」，沒接上（lib/phone.js say 自己接不上時）說再送一次，其餘照 phoneWhy 的表。 */
export function sayWhy(status: number, why: string) {
  if (status === 0) return '送不到電腦：確認電腦醒著，再送一次。';
  if (why === 'the phone has not attached this session') return '沒送出：電腦沒讓這支手機接上這個 session，再送一次。';
  return sayRefusal(status, why);
}
```

6. In `station-ui/src/components/MobileSession.tsx`, delete `usePeerChanged` and its doc comment (from `/** 別台電腦的 session 改過的檔` through the function's closing `}`). `useChanged(root, id, base)` from Task 1 reads both kinds of session. Then replace `function Back` with the following, preceded by the new helpers and panes:

```tsx
export const TABS = ['對話', '進度', 'Diff', '派工', 'TODO'];
type Skill = { name: string; cmd: string };
/** 叫 fankeel 做事（prototype SKILLS）：cmd 送進 /phone/say，這一回合結束時 session 讀到；看 diff 的 cmd 空著，是切到 Diff 分頁。 */
export const SKILLS: Skill[] = [
  { name: '暫停', cmd: '/fankeel pause' }, { name: '下一站', cmd: '/fankeel next' }, { name: '問判官', cmd: '/fankeel-ask' },
  { name: '看 diff', cmd: '' }, { name: '從 TODO 開任務', cmd: '/fankeel start' },
];
const QUICK = ['問判官', '下一站'].map((n) => SKILLS.find((k) => k.name === n)!);
export type Disp = { label: string; bg: boolean };
/** 派工分頁：phone.json 的對話（最後 50 則）裡的 Agent／Task 呼叫，再加上還在背景跑的（background.json）。 */
export function dispatchesOf(chat: Line[], bg: Bg[]): Disp[] {
  const sent = chat.filter((l) => l.role === 'tool' && (l.tool === 'Agent' || l.tool === 'Task')).map((l) => ({ label: l.label || String(l.tool), bg: false }));
  return [...sent, ...bg.map((b) => ({ label: b.description || b.command || b.id, bg: true }))];
}
const EDGE = 24;
/** 分頁之間左右滑：離螢幕邊 24px 內起手的不算（那是 Android 的手勢返回，design §1），橫移 60px 以上、直移 40px 以內才換；+1 下一頁、-1 上一頁。 */
export function paneSwipe(x0: number, dx: number, dy: number, width: number): -1 | 0 | 1 {
  if (x0 <= EDGE || x0 >= width - EDGE || Math.abs(dx) < 60 || Math.abs(dy) > 40) return 0;
  return dx < 0 ? 1 : -1;
}

type Layer = 'more' | 'skills' | 'gate';
/** 一層 sheet 一筆 history entry：手機的返回（popstate）先關 sheet，再回上一頁；按鈕關的也退掉自己那筆。換一層不再多推一筆。 */
function useLayer() {
  const [layer, setLayer] = useState<Layer | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    const on = () => { pushed.current = false; setLayer(null); };
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const open = (l: Layer) => {
    if (!pushed.current) { window.history.pushState({ mLayer: l }, ''); pushed.current = true; }
    setLayer(l);
  };
  const close = () => {
    setLayer(null);
    if (pushed.current) { pushed.current = false; window.history.back(); }
  };
  return { layer, open, close };
}

/** 底部升起的 sheet（vaul Drawer，和 Mobile.tsx 的額度、遠端同一套）：往下拉、點外面或返回都收起。 */
function Sheet({ block, title, hint, onClose, children }: { block: string; title: string; hint: string; onClose(): void; children: ReactNode }) {
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block={block} className="m-sheet">
        <DrawerHeader className="m-sheet-head text-start"><DrawerTitle className="sd-h2 m-sheet-h">{title}</DrawerTitle><DrawerDescription className="sr-only">{hint}</DrawerDescription></DrawerHeader>
        <div className="m-sheet-body flex flex-col gap-2 p-3">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

/** 進度分頁（prototype progressPane）：now 放在最上面（現在這題）；站點一列一站，完成／這一站／還沒到。 */
function Progress({ v, now }: { v: PhoneView | null; now?: ReactNode }) {
  if (!v) return <p className="p-4 text-muted-foreground">讀取中…</p>;
  const route = v.route ?? [];
  const at = route.indexOf(v.stage);
  return (
    <>
      {now}
      {route.length ? (
        <section aria-labelledby="mp-route">
          <h2 id="mp-route" className="sd-h2 px-3 pt-3">站點</h2>
          <ol data-block="m-route">{route.map((r, k) => (
            <li key={r} data-d={k < at ? 'done' : k === at ? 'cur' : 'next'} className="flex min-h-11 items-center justify-between gap-2 border-b px-3">
              <span className={k <= at ? 'font-medium' : 'text-muted-foreground'}>{r}</span>
              <span className="text-xs text-muted-foreground">{k < at ? '完成' : k === at ? (v.gate ? '等你回答' : '這一站') : '還沒到'}</span>
            </li>
          ))}</ol>
        </section>
      ) : <p className="p-4 text-muted-foreground">一般 session，沒有站點也沒有關卡。</p>}
    </>
  );
}

function Dispatch({ list }: { list: Disp[] }) {
  if (!list.length) return <div className="p-4"><p className="font-medium">沒有派工</p><p className="text-muted-foreground">這個 session 還沒派 agent 出去；它派工時會列在這裡。想找人看一下，可以從 skill 面板叫「問判官」。</p></div>;
  return (
    <>
      <ul data-block="m-dispatch">{list.map((d, i) => (
        <li key={i} className="flex min-h-11 items-center justify-between gap-2 border-b px-3"><span dir="auto" className="min-w-0 [overflow-wrap:anywhere]">{d.label}</span><span className="shrink-0 text-xs text-muted-foreground">{d.bg ? '背景跑著' : '派出'}</span></li>
      ))}</ul>
      <p className="p-3 text-xs text-muted-foreground">只列最近 50 則對話裡的派工；完整的到電腦上看。</p>
    </>
  );
}

function Back({ onBack }: { onBack(): void }) {
  return <button type="button" className="m-icon-btn" data-action="back" aria-label="返回" title="返回" onClick={onBack}><ChevronLeft aria-hidden="true" /></button>;
}
```

7. Rework `SessionPage` in `station-ui/src/components/MobileSession.tsx` in five edits. Everything between the edits stays as it is: the hold effects, `answer` apart from one line, `undo`, and the `refused` / `unpaired` / `unlinked` branches.

   a. Replace from `/** machine：別台電腦的 session` through `const [files, setFiles] = useState(false);` with:

```tsx
/** machine：別台電腦的 session（#/s/<id>?m=<machine>）；沒給就是這台的。 */
type Props = { id: string; machine?: string; back(): void };
type Echo = { key: number; text: string; skill?: string };
/** 換 session 就整頁重來：上一個的對話、root、按到一半的停止都不帶到新的 id。 */
export function MobileSession(p: Props) {
  return <SessionPage key={p.id + '@' + (p.machine ?? '')} {...p} />;
}

function SessionPage({ id, machine, back }: Props) {
  const base = machine ? '/station/peer/' + encodeURIComponent(machine) : '';
  const phone = usePhone(id, base);
  const v = phone.view;
  // 這台與別台一樣：專案就是 phone.json 的 root，改過的檔經 base 讀（別台的走 /station/peer/<machine>/）。
  const root = v?.root ?? '';
  const changed = useChanged(root, id, base);
  const layers = useLayer();
  const [pane, setPane] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [echo, setEcho] = useState<Echo[]>([]);
```

   b. In `station-ui/src/components/MobileSession.tsx`, replace the three lines from `const log = useRef<HTMLOListElement>(null);` through the scroll effect (`… [items.length, files]);`) with:

```tsx
  const log = useRef<HTMLOListElement>(null);
  const chat = v?.chat ?? [];
  const items = itemsOf(chat);
  // 送出的那句留在對話底、標「已送達」，直到 phone.json 的對話自己帶回同一句。
  const mine = echo.filter((e) => !chat.some((l) => l.role === 'phone' && l.text === e.text));
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items.length, mine.length, pane]);
```

   c. In `station-ui/src/components/MobileSession.tsx`, replace from `// This station's nonce stays here` through the end of `const say = async …` (the `mine`/`nonce`/`root`/`task` lines and `say`) with the following. `root` is now declared at the top:

```tsx
  const task = v?.task || '未命名的任務';
  const say = async (text: string, skill?: string) => {
    setSaid(null);
    const r = await postForm(base + '/phone/say', { root, id, text });
    if (!r.ok) { setSaid(sayWhy(r.status, r.why)); return false; }
    setEcho((e) => [...e, { key: e.length, text, skill }]);
    setPane(0);
    return true;
  };
```

   d. In `answer` in `station-ui/src/components/MobileSession.tsx`, the `sendHeld` call drops the nonce:

```tsx
    sendHeld({ gate: { id, root }, answers, short }, {
```

   e. In `station-ui/src/components/MobileSession.tsx`, replace from `const attach = async () => {` through the end of the `if (phone.status === 'gone') { … }` branch with:

```tsx
  /** 交還電腦（station-113）：POST /phone/detach，別台電腦的經 base 轉過去；收下就馬上再讀 phone.json，attached 變回 false。 */
  const detach = async () => {
    layers.close();
    setSaid(null);
    const r = await postForm(base + '/phone/detach', { root, id });
    if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
  };
  const stop = async () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    layers.close();
    // Another computer's session stops on that computer, with this station's token for it.
    const r = await postForm(base + '/station/stop', { session: id });
    if (r.ok) { setStopping({ from: v }); phone.retry(); } else setSaid(stopWhy(r.status, reasonOf(r.why)));
  };
  /** 這顆 skill 現在不能按的原因；能按是空字串。 */
  const offOf = (k: Skill) => (!v ? '還在讀對話' : k.cmd && !(v.route ?? []).length ? '一般 session，沒有 route' : k.name === '下一站' && v.gate ? '先回答關卡' : '');
  const run = (k: Skill) => { layers.close(); if (k.cmd) void say(k.cmd, k.name); else setPane(2); };
  if (phone.status === 'gone') {
    return (
      <div data-block="m-session" className="flex h-dvh flex-col">
        <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
          <div className="min-w-0 flex-1"><h1>這個 session 已經結束了</h1></div></header>
      </div>
    );
  }
```

8. Replace from `const route = v?.route ?? [];` to the end of `station-ui/src/components/MobileSession.tsx` with the fence below. The old chat log moves into `chatLog`, the first entry of `panes`, with three changes: its `className`, its `還沒有對話` condition (`&& !mine.length`), and the echo of what this phone sent after `{items.map(…)}`. Its `fail` item and `items.map` are the old ones, copied unchanged.

In `station-ui/src/components/MobileSession.tsx`:

```tsx
  const route = v?.route ?? [];
  const st = STATE[v?.gate ? 'gate' : v?.state === 'idle' ? 'idle' : 'run'];
  const pos = posOf(v?.stage ?? '', route);
  const disp = dispatchesOf(chat, v?.background ?? []);
  const counts = [0, v?.gate ? 1 : 0, changed.files?.length ?? 0, disp.length, 0];
  const go = (k: number) => { const n = Math.max(0, Math.min(TABS.length - 1, k)); setPane(n); document.getElementById('mt-' + n)?.focus(); };
  const chatLog = (
    <ol ref={log} data-block="m-chat" role="log" tabIndex={0} aria-label={'和「' + task + '」的對話'} className="flex h-full flex-col gap-2 overflow-auto p-3">
      {phone.status === 'wait' && <li className="text-muted-foreground">讀取中…</li>}
      {phone.status === 'fail' && (
        <li role="alert" className="flex flex-col items-start gap-2"><p className="font-medium">{machine ? '讀不到對話：連不到 ' + machine + '，那台電腦睡著了，或它的 station 關了。' : '讀不到對話：電腦沒回應。'}</p>{v && <p className="text-muted-foreground">上面停在上次讀到的樣子；底下還是可以說話。</p>}<Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={phone.retry}>重新讀取對話</Button></li>
      )}
      {v && !items.length && !mine.length && <li className="text-muted-foreground">還沒有對話</li>}
      {items.map((it) => (it.kind === 'tools'
        ? <li key={it.key} className="text-xs text-muted-foreground"><details><summary className="flex min-h-11 cursor-pointer items-center gap-1" aria-label={it.tools.length + ' 個工具：' + toolSum(it.tools.map((t) => t.tool)) + '。點開看每一個'}><Wrench className="size-4" aria-hidden="true" /><span>{toolSum(it.tools.map((t) => t.tool))}</span></summary>
            <ol className="ps-5">{it.tools.map((t, i) => <li key={i} dir="auto" className="[overflow-wrap:anywhere]">{t.tool} {t.label}</li>)}</ol></details></li>
        : <li key={it.key} data-who={it.who} className={it.who === 'user' ? 'max-w-[85%] self-end rounded-lg bg-muted px-3 py-2' : 'px-1'}><span className="sr-only">{it.who === 'user' ? '你：' : 'Claude：'}</span><p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{it.text}</p></li>))}
      {mine.map((e) => (
        <li key={'e' + e.key} data-who="user" data-action={e.skill ? 'run-skill' : 'say'} className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2">
          <p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{e.skill ? <>已送出 <code>{e.text}</code> · {e.skill}</> : e.text}</p>
          <small className="text-xs text-muted-foreground">你 · 手機 · 已送達，這一回合結束時它會讀到</small>
        </li>
      ))}
    </ol>
  );
  const panes: ReactNode[] = [
    chatLog,
    <Progress v={v} />,
    root ? <MobileFiles embedded changed={changed} project={root} task={task} onBack={() => setPane(0)} /> : <p className="p-4 text-muted-foreground">讀到這個 session 的對話之後，才列得出它改過的檔。</p>,
    <Dispatch list={disp} />,
    // 這個任務的 TODO（group E）：經 base 讀那台的 /station/todos.json，用 session id 篩（index 共用介面 MobileTodos task）。
    root ? <MobileTodos base={base} root={root} task={id} empty="這個任務沒有 TODO" /> : <p className="p-4 text-muted-foreground">讀取中…</p>,
  ];
  return (
    <div data-block="m-session" className="flex h-dvh flex-col">
      <header data-block="m-session-head" className="m-top" aria-busy={!v || undefined}>
        <Back onBack={back} />
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 [overflow-wrap:anywhere]" dir="auto" title={task}>{task}</h1>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {v?.project && <span className="min-w-0 truncate" dir="auto">{v.project}</span>}
            {machine && <span className="min-w-0 truncate" title={'在 ' + machine + ' 上'}>{machine}</span>}
            <span>{route.length ? pos : '一般 session'}</span>
            <span className="inline-flex size-6 items-center justify-center" role="img" aria-label={pos + '，' + st.word} title={st.word}><st.Icon className="size-4" aria-hidden="true" /></span>
          </span>
        </div>
        <Button type="button" variant="ghost" className="m-icon-btn" data-action="more" aria-label="更多：交還電腦、停止、複製 session id" aria-haspopup="dialog" aria-expanded={layers.layer === 'more'} onClick={() => layers.open('more')}><Ellipsis aria-hidden="true" /></Button>
      </header>
      <div role="tablist" data-block="m-panes-nav" aria-label="session 分頁；在內容上左右滑也能換" className="flex shrink-0 gap-1 overflow-x-auto border-b px-2">
        {TABS.map((t, k) => (
          <button key={t} type="button" role="tab" id={'mt-' + k} aria-selected={k === pane} aria-controls={'mp-' + k} tabIndex={k === pane ? 0 : -1}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 border-b-2 border-transparent px-3 aria-selected:border-current aria-selected:font-medium"
            onClick={() => setPane(k)} onKeyDown={(e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); go(k + (e.key === 'ArrowRight' ? 1 : -1)); }}>
            {t}{counts[k] > 0 && <span data-hot={k === 1 || undefined} className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{counts[k]}</span>}
          </button>
        ))}
      </div>
      <div data-block="m-panes" data-action="swipe-pane" className="min-h-0 flex-1"
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; }}
        onTouchEnd={(e) => {
          const s = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          const d = s && t ? paneSwipe(s.x, t.clientX - s.x, t.clientY - s.y, window.innerWidth) : 0;
          if (d) setPane((p) => Math.max(0, Math.min(TABS.length - 1, p + d)));
        }}>
        {panes.map((node, k) => <section key={TABS[k]} id={'mp-' + k} role="tabpanel" aria-labelledby={'mt-' + k} hidden={k !== pane} className="h-full overflow-auto">{node}</section>)}
      </div>
      {/* The reply box draws the one rule above it; the Composer's own border-t would be a second one. */}
      <div data-block="m-reply" data-state={said ? 'error' : undefined} className="shrink-0 border-t [&>form]:border-t-0">
        {v?.gate && <GatePin key={v.gate.since} id={id} gate={v.gate} held={held} now={now} there={there} error={gateErr} local={!machine} onAnswer={answer} onUndo={undo} />}
        <div data-block="m-skill-quick" role="group" aria-label="叫 fankeel 做事" className="flex gap-2 px-2 pt-2">
          {QUICK.map((k) => <Button key={k.name} type="button" variant="outline" className="m-btn" data-action="run-skill" data-cmd={k.cmd} disabled={Boolean(offOf(k))} title={offOf(k) || k.cmd} onClick={() => run(k)}>{k.name}</Button>)}
          <Button type="button" variant="outline" className="m-btn" data-action="skills" aria-haspopup="dialog" aria-expanded={layers.layer === 'skills'} onClick={() => layers.open('skills')}>全部 skill<ChevronUp aria-hidden="true" /></Button>
        </div>
        {said && <p className="m-field-err px-3 pt-2" role="alert">{said}</p>}
        {/* With its gate gone there is nothing above to carry the refusal. */}
        {gateErr && !v?.gate && <p className="m-field-err px-3 pt-2" role="alert">{gateErr}</p>}
        {stopping && <p className="px-3 pt-2 text-[13px] text-muted-foreground" role="status">已送出停止，等它停下來…</p>}
        <p className="px-3 pt-2 text-xs text-muted-foreground">回這個 session，不用先接上；這一回合結束時它會讀到</p>
        {/* One Composer for both: a swapped key would remount it and drop the draft. */}
        <Composer sessionId={id} root={root} base={base || undefined}
          onSend={v?.gate && v.gate.questions.length === 1 && !held && leftSecs(v.gate.until, there) > 0 ? (text) => answer({ [v.gate!.questions[0].question]: text }, shortOf(text)) : (text) => say(text)} />
      </div>
      {layers.layer === 'skills' && (
        <Sheet block="m-skills" title="叫 fankeel 做事" hint="點一顆就送到這個 session，這一回合結束時它會讀到" onClose={layers.close}>
          <div className="grid grid-cols-2 gap-2">{SKILLS.map((k) => { const why = offOf(k); return (
            <button key={k.name} type="button" className="m-btn flex flex-col items-start" data-action="run-skill" data-cmd={k.cmd || undefined} disabled={Boolean(why)} onClick={() => run(k)}>
              <span>{k.name}</span><small className="text-xs text-muted-foreground">{why || k.cmd || '切到 Diff 分頁'}</small></button>); })}</div>
        </Sheet>
      )}
      {layers.layer === 'more' && (
        <Sheet block="m-more" title="更多" hint="交還電腦、停止、複製 session id" onClose={layers.close}>
          <Button type="button" variant="outline" className="m-btn justify-start" data-action="detach" aria-label="交還電腦" disabled={!v?.attached} onClick={() => void detach()}><Laptop aria-hidden="true" />交還電腦<small className="ms-auto text-xs text-muted-foreground">{v?.attached ? '之後的回合回到電腦' : '手機沒接著，不用交還'}</small></Button>
          <Button type="button" variant={armed ? 'destructive' : 'outline'} className="m-btn justify-start" data-action="stop" data-armed={armed || undefined} disabled={Boolean(stopping)} onClick={() => void stop()}><CircleStop aria-hidden="true" />{stopping ? '正在停止…' : armed ? '再按一次停止' : '停止這個 session'}</Button>
          <Button type="button" variant="outline" className="m-btn justify-start" data-action="copy-id" onClick={() => { void navigator.clipboard?.writeText(id); layers.close(); }}><Copy aria-hidden="true" />複製 session id</Button>
        </Sheet>
      )}
    </div>
  );
}
```


9. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/MobileSession.test.tsx
```

If a Drawer's content is still in the DOM after `layers.close()`, the conditional render is not unmounting it: check that `layer` is `null` before you look at vaul. If `npm run check` complains about anything other than `Mobile.tsx:434` `data=` (C's), fix it here.

10. Commit:

```
git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx
git commit -m "feat(station-ui): /m session page — tabs, reply with quick skills, ••• sheet; no station-data"
```

## Task 3: Gate peek bar and the answer sheet drawing MobileAsk

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — `GatePin` becomes `GatePeek` + `GateSheet`; the sheet rises once per gate; 進度 › 現在這題
- Read: `station-ui/src/components/MobileAsk.tsx` — `MobileAsk(p: { questions; plain; report; compact?; disabled?; onSend })` (group B)
- Read: `station-ui/src/lib/answer.js` — `optionsOf`, `sendHeld`, `HOLD_MS`
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: `MobileAsk(p: { questions: PQuestion[]; plain: string[]; report: string | null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void })` (group B, index 共用介面). `/station/phone.json` `gate.report: string | null` (group A, index 共用介面); `gate.plain: string[]` is already served (`lib/mobile.js:326`). From Task 2: `useLayer()` → `{ layer, open(l: 'more' | 'skills' | 'gate'), close() }`, `Sheet({ block, title, hint, onClose, children })`, `Progress({ v, now?: ReactNode })`, `PhoneView['gate']` with `plain?` and `report?`, and the test helpers `tab`, `shown`, `stub`, `json`, `created`, `bodyOf`, `tick`, `view`, `mount`, `ROOT`, `T0`.
- Produces: `shortOfAnswers(qs: PQuestion[], answers: Record<string, string>): string` (exported). No other names.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the code; transcription plus tests.

1. Check that `station-ui/src/components/MobileAsk.tsx` exports `MobileAsk` with the props above. If the shape differs, stop and report rather than adapting this page to it.

2. Write the failing tests. In `station-ui/src/components/MobileSession.test.tsx`, which already imports `HOLD_MS` from the answer module (line 5; Task 2's script leaves it in place), add this mock after the MobileFiles mock in `station-ui/src/components/MobileSession.test.tsx`:

```tsx
// One button per option of the first question; a press answers every later question with its first option.
vi.mock('@/components/MobileAsk', () => ({
  MobileAsk: (p: { questions: { question: string; options: { label: string }[] }[]; plain: string[]; report: string | null; onSend(a: Record<string, string>): void }) => (
    <div data-block="m-ask" data-plain={p.plain.join('|')} data-report={p.report ?? ''}>
      {(p.questions[0]?.options ?? []).map((o) => <button key={o.label} type="button" onClick={() => p.onSend(Object.fromEntries(p.questions.map((q, i) => [q.question, i ? q.options[0].label : o.label])))}>{'選 ' + o.label}</button>)}
    </div>
  ),
}));
```

and append at the end of `station-ui/src/components/MobileSession.test.tsx`:

```tsx
const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';
const GATE = { questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計' }, { label: 'Go to Plan (Recommended)' }] }], since: T0 - 60e3, until: T0 + 98e3, plain: ['做了什麼：設計寫好了'], report: '## 報告\n內容' };
const GATE2 = { questions: [{ question: 'Q1？', options: [{ label: 'a1' }, { label: 'a2' }] }, { question: 'Q2？', options: [{ label: 'b1' }, { label: 'b2' }] }], since: T0 - 60e3, until: T0 + 98e3 };
const answers = (hits: Hit[]) => hits.filter((h) => h.url.endsWith('/answer')).map((h) => JSON.parse(new URLSearchParams(h.init!.body as URLSearchParams).get('answers')!));
const peek = () => document.querySelector('[data-block="m-gate-peek"]') as HTMLElement;
const sheet = () => document.querySelector('[data-block="m-gate-sheet"]');
const GO = { name: '選 Go to Plan (Recommended)' };

describe('MobileSession gate sheet', () => {
  it('a gate raises its sheet with plain and report; a pick is held 5 s in the peek, then posted with no nonce', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    const go = await screen.findByRole('button', GO);
    const ask = document.querySelector('[data-block="m-ask"]')!;
    expect([ask.getAttribute('data-plain'), ask.getAttribute('data-report')]).toEqual(['做了什麼：設計寫好了', '## 報告\n內容']);
    expect(screen.getByRole('link', { name: '看完整報告' }).getAttribute('href')).toBe('/f/s1/gate');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    expect(sheet()).toBeNull();
    expect([peek().getAttribute('data-state'), peek().textContent!.includes('已送出「Go to Plan」')]).toEqual(['sent', true]);
    expect(answers(hits)).toEqual([]);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    const b = bodyOf(hits, '/answer');
    expect(JSON.parse(b.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect([b.get('id'), b.get('root'), b.get('nonce')]).toEqual(['s1', ROOT, '']);
  });

  it('復原答案 inside the hold posts nothing and brings 回答這題 back without raising the sheet again', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    const go = await screen.findByRole('button', GO);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect([answers(hits), sheet()]).toEqual([[], null]);
    expect(within(peek()).getByRole('button', { name: /回答這題/ })).toBeTruthy();
  });

  it('稍後再答 and Android back fold the sheet to the peek; 回答這題 and 進度 › 回答這題 open it again', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })) });
    mount();
    await screen.findByRole('button', GO);
    fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(peek().textContent).toContain(Q);
    fireEvent.click(within(peek()).getByRole('button', { name: /回答這題/ }));
    await screen.findByRole('button', GO);
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(sheet()).toBeNull());
    fireEvent.click(tab('進度'));
    fireEvent.click(within(await shown('m-gate-now')).getByRole('button', { name: '回答這題' }));
    expect(await screen.findByRole('button', GO)).toBeTruthy();
  });

  it('a two-question gate says 2 題 and sends both answers in one /answer', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE2 })), '/answer': created });
    mount();
    await tick();
    expect(peek().textContent).toContain('2 題');
    fireEvent.click(screen.getByRole('button', { name: '選 a2' }));
    expect(peek().textContent).toContain('已送出「2 個答案」');
    await tick(HOLD_MS + 10);
    expect(answers(hits)).toEqual([{ 'Q1？': 'a2', 'Q2？': 'b1' }]);
  });

  it('a held answer whose gate goes away is not sent, and says so', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    cur = view();
    await tick(2000);
    expect(screen.getByRole('alert').textContent).toContain('已經在終端答了');
    await tick(HOLD_MS);
    expect(answers(hits)).toEqual([]);
  });

  it('a gate past its time is handed back to the terminal: no sheet, and the composer says a line', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: { ...GATE, until: T0 - 1000 } })), '/phone/say': created });
    mount();
    await waitFor(() => expect(peek()?.getAttribute('data-state')).toBe('gone'));
    expect(sheet()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
  });

  it('on a one-question gate the composer sends its words as the answer', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    await screen.findByRole('button', GO);
    fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
    await waitFor(() => expect(sheet()).toBeNull());
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(answers(hits)).toEqual([{ [Q]: '下一句' }]);
    expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
  });

  it('another computer\'s gate is answered through /station/peer/<machine>/answer and links no /f/ report; offline, it folds to 開機後才能答', async () => {
    const P = '/station/peer/lab-pc';
    let up = true;
    const hits = stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9', gate: GATE }))() : new Response('cannot reach lab-pc', { status: 502 })), [P + '/answer']: created });
    const first = render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    const go = await screen.findByRole('button', GO);
    expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(bodyOf(hits, P + '/answer').get('id')).toBe('s9');
    expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
    first.unmount();
    vi.useRealTimers();
    render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    await screen.findByRole('button', GO);
    up = false;
    await waitFor(() => expect(sheet()).toBeNull(), { timeout: 3000 });
    expect(peek().textContent).toContain('開機後才能答');
  });
});
```

3. Run it and watch it fail (no `m-gate-peek`, no sheet, `MobileAsk` not drawn):

```
cd station-ui && npx vitest run src/components/MobileSession.test.tsx
```

4. Write the implementation. In `station-ui/src/components/MobileSession.tsx`, add the import under the `MobileFiles` import:

```tsx
import { MobileAsk } from '@/components/MobileAsk';
```

5. In `station-ui/src/components/MobileSession.tsx`, replace `GatePin` and its doc comment (from `/** gate 釘在底部` through the function's closing `}`) with:

```tsx
/** 「已送出」上的字：一題是那個答案（去掉 (Recommended)、切到 20 個字），幾題是「N 個答案」。 */
export function shortOfAnswers(qs: PQuestion[], answers: Record<string, string>) {
  if (qs.length !== 1) return qs.length + ' 個答案';
  const a = answers[qs[0].question] ?? '';
  const o = optionsOf(qs[0]).find((x) => x.label === a);
  return shortOf(o ? o.short : a);
}

/** 回覆框上方的 gate 列（prototype m-gate-peek）：題目一行、剩幾秒、「回答這題」開 sheet；扣著的答案在這裡倒數與復原；過期的交回終端。 */
function GatePeek({ gate, held, now, there, error, off, onOpen, onUndo }: { gate: NonNullable<PhoneView['gate']>; held: Held | null; now: number; there: number; error: string | null; off: boolean; onOpen(): void; onUndo(): void }) {
  const box = 'flex flex-col gap-2 border-b p-3';
  if (held) {
    const secs = Math.ceil((held.at + HOLD_MS - Math.max(now, held.at)) / 1000);
    const can = held.phase === 'held' && secs > 0;
    return (
      <div data-block="m-gate-peek" data-state="sent" className={box}>
        <p role="status" dir="auto">已送出「{held.short}」{can ? <> · <span className="tabular-nums">{secs}</span> 秒內可以復原</> : held.phase === 'sent' ? ' · session 收到了' : ' · 來不及復原，答案已經在送了'}</p>
        {can && <div><button type="button" className="m-btn" data-action="undo" onClick={onUndo}>復原答案</button></div>}
      </div>
    );
  }
  const left = leftSecs(gate.until, there);
  if (left <= 0) return <div data-block="m-gate-peek" data-state="gone" className={box}><p>hook 已把這題交回終端，要在電腦上答。</p></div>;
  const n = gate.questions.length;
  return (
    <div data-block="m-gate-peek" className={box}>
      <p className="flex items-center gap-2"><CirclePause className="size-4 shrink-0" aria-hidden="true" /><span dir="auto" className="min-w-0 flex-1 truncate">{gate.questions[0]?.question ?? '等你回答'}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{(n > 1 ? n + ' 題 · ' : '') + '還有 ' + left + ' 秒'}</span></p>
      {off ? <p className="text-xs text-muted-foreground">那台電腦連不上，開機後才能答</p>
        : <Button type="button" className="m-btn" data-action="open-gate" disabled={!n} onClick={onOpen}>{n > 1 ? '回答 ' + n + ' 題' : '回答這題'}<ChevronUp aria-hidden="true" /></Button>}
      {error && <p className="m-field-err" role="alert">{error}</p>}
    </div>
  );
}

/** 回答的 sheet（prototype m-gate-sheet）：MobileAsk 畫 plain、報告大綱、一題一頁與送出；送出就收起，扣著的答案在 GatePeek 倒數。 */
function GateSheet({ id, task, gate, local, onSend, onClose }: { id: string; task: string; gate: NonNullable<PhoneView['gate']>; local: boolean; onSend(answers: Record<string, string>): void; onClose(): void }) {
  const n = gate.questions.length;
  return (
    <Sheet block="m-gate-sheet" title={'回答「' + task + '」' + (n > 1 ? '的 ' + n + ' 題' : '')} hint="選好就送出；送出後 5 秒內可以在回覆框上方復原" onClose={onClose}>
      <Button type="button" variant="outline" className="m-btn self-end" data-action="close-gate" onClick={onClose}>稍後再答</Button>
      <div className="max-h-[70dvh] min-h-0 overflow-auto">
        <MobileAsk questions={gate.questions} plain={gate.plain ?? []} report={gate.report ?? null} onSend={onSend} />
      </div>
      {/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): another computer's report is read on that computer. */}
      {local && <a className="sd-link inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}
    </Sheet>
  );
}
```

6. In `SessionPage` (`station-ui/src/components/MobileSession.tsx`), add right after the line `useEffect(() => () => { const s = sending.current; if (s?.cancel()) s.done(false); }, []);`:

```tsx
  // 別台電腦連不上時，它的 gate 只能等開機後再答（design §1：an off machine shows no answer buttons）。
  const off = Boolean(machine) && phone.status === 'fail';
  const canAsk = Boolean(v?.gate?.questions.length) && !held && !off && leftSecs(v?.gate?.until ?? 0, there) > 0;
  // 每個新 gate 自己升起一次（design F1：點列進來時 sheet 已升起）；稍後再答之後留在回覆框上方的 gate 列。答不了了就收起。
  const rose = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!canAsk) { if (layers.layer === 'gate') layers.close(); return; }
    if (rose.current === since) return;
    rose.current = since;
    layers.open('gate');
  }, [since, canAsk]);
```

7. In `station-ui/src/components/MobileSession.tsx`, replace the `GatePin` line inside `m-reply` with:

```tsx
        {v?.gate && <GatePeek key={v.gate.since} gate={v.gate} held={held} now={now} there={there} error={gateErr} off={off} onOpen={() => layers.open('gate')} onUndo={undo} />}
```

In `station-ui/src/components/MobileSession.tsx`, replace the panes entry `<Progress v={v} />,` with:

```tsx
    <Progress v={v} now={v?.gate && v.gate.questions.length ? (
      <section data-block="m-gate-now" aria-labelledby="mp-now" className="flex flex-col gap-2 border-b p-3">
        <h2 id="mp-now" className="sd-h2">現在這題</h2>
        <p dir="auto" className="[overflow-wrap:anywhere]">{v.gate.questions[0].question}{v.gate.questions.length > 1 ? '（共 ' + v.gate.questions.length + ' 題）' : ''}</p>
        {canAsk ? <Button type="button" className="m-btn self-start" data-action="open-gate" onClick={() => layers.open('gate')}>回答這題</Button>
          : <span className="text-xs text-muted-foreground">{off ? '開機後才能答' : held ? '答案已送出' : '這題已交回終端'}</span>}
      </section>
    ) : null} />,
```

And add the sheet after the `{layers.layer === 'more' && (…)}` block, before the page's closing div, in `station-ui/src/components/MobileSession.tsx`:

```tsx
      {layers.layer === 'gate' && canAsk && v?.gate && <GateSheet id={id} task={task} gate={v.gate} local={!machine} onClose={layers.close} onSend={(a) => { layers.close(); void answer(a, shortOfAnswers(v.gate!.questions, a)); }} />}
```

8. Run it and watch it pass, Task 2's tests included:

```
cd station-ui && npx vitest run src/components/MobileSession.test.tsx
```

9. Commit:

```
git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx
git commit -m "feat(station-ui): /m session gate peek and answer sheet drawing MobileAsk"
```

## Coverage

| promise | task |
|---|---|
| Session page is pushed: `← 任務名 •••`; tabs 對話 · 進度 · Diff · 派工 · TODO; reply box at the bottom with a quick row 問判官 · 下一站 · 全部 skill; ••• holds 交還電腦 and 停止. | Task 2 (head, tabs, reply, quick row, skills sheet, ••• sheet); Task 1 (Diff tab list); Task 3 (gate peek 「回答這題」 and sheet). The TODO tab is group E's `MobileTodos` for this root and task, through `base` (Task 2) |
| Peers: every write goes through `/station/peer/<machine>/…` (the `lib/peers.js:173` allow-list already holds `/answer`, `/phone/say`, `/phone/attach`, `/station/stop`). | Task 2 for the session page's say, detach, stop and changed-files read; Task 3 for its `/answer` (`sendHeld` with `fetchImpl: fetch(base + u)`). The allow-list itself is group A's |
| Nothing opens from a screen edge (Android gesture nav = back). Back closes one level at a time through history entries. | Task 2 for the session page's own layers: `paneSwipe` ignores touches within 24px of an edge, and `useLayer` pushes one history entry per sheet. The shell's levels are group C's |
| The file view opened from the Diff tab is one level: Android back closes it to the file list, and it takes no edge swipe (design §1). | Task 1 (`FileView` pushes one history entry, `popstate` closes it, ← pops its own entry; `useEdgeSwipe` dropped from both of its sections) |
