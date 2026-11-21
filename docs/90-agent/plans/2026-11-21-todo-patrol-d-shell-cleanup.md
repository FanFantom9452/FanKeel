---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 D：station 外殼清理 Implementation Plan

**Goal:** 工作頁有真的清掉控制、舊網址都落到畫好的頁、舊頁死碼拿出 bundle，station.md 只寫還在的東西。
**Architecture:** 三個 task 依序做：Task 1 在 `Work.tsx` 加 `/clear-stale` 與 `/clear` force 兩顆鈕、沒註冊的分頁落回任務卡；Task 2 讓 `SpendTab` 讀舊 quota 網址、`App` 把 `#/docs/prose` 畫成 Docs 的寫作風格卡；Task 3 拿掉 `App.tsx` 的 LEGACY 表與 Fallback 舊分支、刪四個舊頁元件，`App.test.tsx` 改測真的註冊頁，最後改 station.md。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0（jsdom）、vite 8.3.8、sonner 2.0.8、lucide-react 1.72.0（`station-ui/package.json:11-43`）。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 不加任何依賴；`station-ui/package.json` 的 devDependencies 都釘死版本（`station-ui/package.json:11-43`）。
- 不重建 `assets/station-v2/`：那是 F 組的事（index `## 共用介面` 的 `assets/station-v2/` 列）。`App.test.tsx` 的 `the committed app.js carries every flow action` 讀的是已提交的 app.js，本組的動作名在 F 重建前已經在裡面（`expand-gate`、`answer`、`clear-stale`、`reply`、`pair-phone`、`open-gate`）。
- 型別檢查：`npm --prefix station-ui run check`（`tsc --noEmit`，`station-ui/package.json:8`）。測試：`npm --prefix station-ui test -- <檔>`；派出去的實作者只跑自己 task 的測試檔，不跑整套。
- vitest 沒設 `clearMocks`（`station-ui/vite.config.ts:106-110`，`src/vitest-setup.ts` 也沒有）：測試裡斷言 mock 呼叫前先 `mockClear()`。
- 每個 station-ui 原始檔第一行是 `// station-ui/src/<路徑> — <用途>` 的中文註解；畫面字與註解都是繁體中文。
- 清掉之前先扣 `HOLD_MS`（5000，`station-ui/src/lib/answer.js:6`），toast 上給「復原」，和「現在」的清掉一樣（`station-ui/src/components/Now.tsx:222-246`）。
- 「fresh」是 12 小時：`lib/registry.js:24` 的 `STALE_MS = 12 * 60 * 60 * 1000`，伺服器照它拒絕不帶 `force` 的清掉。
- `station-ui/src/components/Now.test.tsx:228` 斷言「現在」被拒時那句話原文，所以 `Now.tsx:215-217` 的字不改，只改它上面那行註解。
- 根目錄的規則：每個 export 都要有人 import（`CONTRIBUTING.md:24`）。本計畫新增的 export（`staleByRoot`、`viewOf`）都由測試 import。
- 每個 task 最後用 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`（在 `F:/ymlab/fankeel` 下跑）關它那條 TODO。
- commit 訊息照 repo 慣例 `<type>: <摘要>`（例：`3dfa3bc99 docs: task-20261120T223132 survey conclusion`），結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- `PageTaps.test.ts` 從磁碟讀 `Sessions.css` 與 `Projects.css`（`station-ui/src/components/PageTaps.test.ts:24,35`），而這個測試檔不在本組的 owns — Task 3 — 所以 Task 3 不刪這兩個 CSS，只刪 `List.css`。兩個 CSS 失去 importer 後也不進 bundle；之後怎麼刪寫在 notes。
- Task 3 的 REACH 列改成測真的註冊頁，每列的動作名都是從原始碼讀來的（`Now.tsx:189` 的 `expand-gate`、Task 1 加的 `answer` 與 `clear-stale`、`Weekly.tsx:364` 的 `reply`、`Mobile` 的 `open-gate`），但在 `serve()` 假資料下會不會畫出來沒有實跑過 — Task 3 — 先只跑 `App.test.tsx`；哪一列紅，就讀那一頁在那份假資料下的 render，找出它畫出的動作。
- Task 1、2 改了 `App.tsx` 與 `Work.tsx` 的行數，station.md 引用的 `App.tsx:68`、`:100`、`:151`、`:226` 與 `Work.tsx:269`、`:321`、`:350` 會位移 — Task 3 — Task 3 跑 docs-check，照它報的每一行改行號。
- render.json 的 `f-plan` 格網址 `/f/<id>/plan` 會被轉成 `#/s/<id>/plan`（`scripts/station.js:965-966`）；Task 1 之後這個網址畫的是任務卡，但截圖要等 F 重建、重拍 — Task 2 — Task 2 只用測試證明網址不再落到佔位字。

## Task 1: 工作頁的清掉控制，沒做好的分頁落回任務卡

**Files:**
- Modify: `station-ui/src/components/Work.tsx` — 加 `staleByRoot`、`ClearStale`、`ForceClear`；未註冊的分頁落回任務卡；任務卡的「回答」加 `data-action="answer"`
- Modify: `station-ui/src/components/Now.tsx` — 只改 :214 那行註解，指向工作頁的「仍然清掉」
- Test: `station-ui/src/components/Work.test.tsx`
- Read: `station-ui/src/lib/outcome.ts` — `rowOutcome`、`staleOutcome`、`whyWord` 與 `Outcome` 型別（:5-26）
- Read: `station-ui/src/lib/answer.js` — `hold(send, ms, timers)` 回 `{ cancel(): boolean }`（:36-52）、`HOLD_MS`
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields)` 回 `Promise<Got<string>>`（:54）
- Read: `station-ui/src/lib/sessions.ts` — `Sess`（:8）、`lastOf`
- Read: `station-ui/src/lib/worktabs.ts` — `workTab(key)` 回 `WorkTab | null`（:20）
- Read: `station-ui/src/lib/route.ts` — `parseRoute`，測試用

**Interfaces:**
- Consumes: none
- Produces: `staleByRoot(all: Sess[], now: number): Map<string, Sess[]>`（`Work.tsx` 匯出）；畫面上的 `data-action="clear-stale"`（Sessions 欄頭）、`data-action="clear-row"`（stale session 的任務卡）、`data-action="answer"`（任務卡的回答鈕）。Task 3 的 REACH 列用後兩者以外的 `answer` 與 `clear-stale`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。在 `station-ui/src/components/Work.test.tsx`，把第 13 行的 import 換成下面第一行，在它下面加兩行 import，再在檔尾加這個 describe：

```tsx
import { Work, historyOf, lastDays, shareOf, staleByRoot } from './Work';
import { postForm } from '@/lib/fetch';
import { HOLD_MS } from '@/lib/answer.js';
import { parseRoute } from '@/lib/route';

// 工作頁的兩顆清掉鈕（todo station-ui-20）與舊網址的分頁（todo station-ui-18）。
describe('Work clear controls and old tabs', () => {
  const STALE = { id: 'cccc3333', root: 'F:/ws', pkey: 'fankeel', task: '舊任務', stage: 'build', route: A.route, updated: NOW - 30 * 3600e3, state: 'stale' };
  const FRESH = { ...STALE, id: 'dddd4444', task: '剛停的', updated: NOW - 3600e3 };
  function withStale(extra: object[], hash: { id?: string; tab?: string } = {}): PageProps {
    const p = props(hash);
    const d = p.data as unknown as { sessions: object[] };
    p.data = { ...d, serve: true, sessions: [...d.sessions, ...extra] } as unknown as PageProps['data'];
    return p;
  }
  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  beforeEach(() => {
    vi.mocked(postForm).mockClear();
    vi.mocked(postForm).mockResolvedValue({ ok: true, data: '{"cleared":1,"refused":[]}' } as never);
  });

  it('staleByRoot keeps only sessions stale for 12 hours or more, grouped by registry', () => {
    const other = { ...STALE, id: 'eeee5555', root: 'G:/ws' };
    const got = staleByRoot([A, B, STALE, FRESH, other] as never, NOW);
    expect([...got].map(([root, l]) => [root, l.map((s) => s.id)])).toEqual([['F:/ws', ['cccc3333']], ['G:/ws', ['eeee5555']]]);
  });

  it('清掉 N 個 holds five seconds, then posts /clear-stale once per registry with the nonce', async () => {
    vi.useFakeTimers();
    try {
      const p = withStale([STALE, FRESH]);
      const { container } = render(<Work {...p} />);
      const btn = container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement;
      expect(btn.textContent).toContain('清掉 1 個');
      fireEvent.click(btn);
      await pass(HOLD_MS - 1);
      expect(postForm).not.toHaveBeenCalled();
      await pass(1);
      await pass(0);
      expect(vi.mocked(postForm).mock.calls).toEqual([['/clear-stale', { root: 'F:/ws', nonce: 'n' }]]);
      expect(p.reload).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('仍然清掉 on a stopped session\'s task card posts /clear with force after the hold', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Work {...withStale([FRESH], { id: 'dddd4444' })} />);
      fireEvent.click(container.querySelector('[data-block="task-card"] [data-action="clear-row"]')!);
      await pass(HOLD_MS);
      await pass(0);
      expect(vi.mocked(postForm).mock.calls).toEqual([['/clear', { root: 'F:/ws', id: 'dddd4444', nonce: 'n', force: '1' }]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws neither clear control when nothing has stopped, and disables them off a station', () => {
    const { container, unmount } = render(<Work {...withStale([], { id: 'aaaa1111' })} />);
    expect(container.querySelector('[data-action="clear-stale"]')).toBeNull();
    expect(container.querySelector('[data-action="clear-row"]')).toBeNull();
    expect(container.querySelector('[data-block="card-wait"] [data-action="answer"]')).not.toBeNull();
    unmount();
    const off = withStale([STALE], { id: 'cccc3333' });
    (off.data as unknown as { serve: boolean }).serve = false;
    const again = render(<Work {...off} />);
    expect((again.container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement).disabled).toBe(true);
    expect((again.container.querySelector('[data-action="clear-row"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it.each(['#/s/aaaa1111/cost', '#/s/aaaa1111/plan', '#/work/aaaa1111/nope'])('%s opens the task card, never the placeholder', (hash) => {
    const r = parseRoute(hash);
    const { container } = render(<Work {...props({ id: r.id, tab: r.tab })} />);
    expect(container.textContent).not.toContain('這個分頁還沒有做好。');
    expect(container.querySelector('[data-block="task-card"]')).not.toBeNull();
  });
});
```

2. 跑它，看它紅：

```
npm --prefix station-ui test -- src/components/Work.test.tsx
```

`staleByRoot` 不存在，型別與測試都失敗。

3. 寫實作。在 `station-ui/src/components/Work.tsx`，第 6 行的 lucide import 加上 `Trash2`，第 8 行換成第二行，並在 `import { Button } ...`（第 18 行）上面加三行 import：

```tsx
import { ChevronDown, ChevronUp, Copy, FileDiff, FolderOpen, ListTodo, PanelRight, Trash2, X } from 'lucide-react';
import { getText, postForm, type Got } from '@/lib/fetch';
import { toast } from 'sonner';
import { HOLD_MS, hold } from '@/lib/answer.js';
import { rowOutcome, staleOutcome, whyWord } from '@/lib/outcome';
```

4. 在 `station-ui/src/components/Work.tsx` 的 `todosOf` 函式（第 80-85 行）後面，加：

```tsx
// 清掉（todo station-ui-20）：「現在」被拒時叫人到這裡按「仍然清掉」（Now.tsx 的 clearWord）。
const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS：12 小時內有動作的 stale，station 不清，要 force
const LOST = '連不上 station serve；確認它還在跑再試一次';
const timers = { setTimeout: (f: () => void, t: number) => window.setTimeout(f, t), clearTimeout: (t: number) => window.clearTimeout(t) };
const nonceOf = (p: PageProps) => (typeof p.data?.nonce === 'string' ? p.data.nonce : '');
/** 停了 12 小時以上、station 會清的 stale session，依 registry（root）分組。 */
export function staleByRoot(all: Sess[], now: number): Map<string, Sess[]> {
  const out = new Map<string, Sess[]>();
  for (const s of all) if (s.state === 'stale' && s.root && now - lastOf(s) >= FRESH_MS) out.set(s.root, [...(out.get(s.root) ?? []), s]);
  return out;
}
/** 先扣 HOLD_MS，toast 上可復原；時間到才 send。send 回 null 是全清掉，字串是第一個沒清掉的原因；done 在送完或復原後跑。 */
function held(what: string, send: () => Promise<string | null>, done: () => void) {
  const h = hold(async () => {
    const why = await send();
    if (why === null) toast.success(what + '：清掉了', { description: '工作頁的 Sessions 清單裡仍查得到它。' });
    else toast.error(what + '：沒有全部清掉', { description: why });
    done();
  }, HOLD_MS, timers);
  toast(what, { description: HOLD_MS / 1000 + ' 秒內可以復原', duration: HOLD_MS, action: { label: '復原', onClick: () => { if (h.cancel()) done(); } } });
}
function ClearStale({ p, all }: { p: PageProps; all: Sess[] }) {
  const [busy, setBusy] = useState(false);
  const groups = staleByRoot(all, p.now);
  const n = [...groups.values()].reduce((k, l) => k + l.length, 0);
  if (!n) return null;
  const off = p.data?.serve !== true;
  const go = () => {
    setBusy(true);
    held('要清掉 ' + n + ' 個停了的 session', async () => {
      let why: string | null = null;
      for (const root of groups.keys()) {
        const out = staleOutcome(await postForm('/clear-stale', { root, nonce: nonceOf(p) }));
        if (!out) return LOST;
        const first = [...out.values()][0];
        if (first !== undefined && why === null) why = whyWord(first);
      }
      return why;
    }, () => { setBusy(false); p.reload(); });
  };
  return (
    <button type="button" className="wk-desk" data-action="clear-stale" disabled={busy || off} aria-busy={busy || undefined}
      title={off ? '這頁不是 station serve 給的，不能清；用 task.js clear' : '清掉停了 12 小時以上的 ' + n + ' 個 session'} onClick={go}>
      <Trash2 aria-hidden="true" />{busy ? '清除中…' : '清掉 ' + n + ' 個'}
    </button>
  );
}
function ForceClear({ s, p }: { s: Sess; p: PageProps }) {
  const [busy, setBusy] = useState(false);
  if (s.state !== 'stale' || !s.root) return null;
  const root = s.root;
  const off = p.data?.serve !== true;
  const go = () => {
    setBusy(true);
    held('要清掉「' + (s.task ?? s.id.slice(0, 8)) + '」', async () => {
      const r = rowOutcome(await postForm('/clear', { root, id: s.id, nonce: nonceOf(p), force: '1' }));
      return r.ok ? null : r.lost ? LOST : r.why;
    }, () => { setBusy(false); p.reload(); });
  };
  return (
    <button type="button" className="wk-desk" data-action="clear-row" disabled={busy || off} aria-busy={busy || undefined}
      title="這個 session 停了：確認它的 Claude Code 已經關了再按" onClick={go}>
      <Trash2 aria-hidden="true" />{busy ? '清除中…' : '仍然清掉'}
    </button>
  );
}
```

5. 在 `station-ui/src/components/Work.tsx` 的 `Left` 裡，nav 結束與 Sessions 的 PanelMenu 之間（第 162-163 行）加一行，讓欄頭變成：

```tsx
        </nav>
        <ClearStale p={p} all={all} />
        <PanelMenu id="sessions" label="Sessions" />
```

6. 在 `station-ui/src/components/Work.tsx` 的 `TaskCard`，第 261 行 `<span role="status" ...>` 前面加 `<ForceClear s={s} p={p} />`；第 264 行的回答鈕加上 `data-action="answer"`。兩處改完是：

```tsx
        <ForceClear s={s} p={p} />
        <span role="status" aria-live="polite" className="wk-said">{said}</span>
      </header>
      <div data-block="card-wait" className="wk-wait" data-need={need}>
        {need === 'wait' ? <>卡在 {s.stage}，等你回答 <Button size="sm" data-action="answer" onClick={() => p.openGate(s.id)}>回答</Button> <Button variant="outline" size="sm" asChild><a href={hrefOf('work', s.id, 'gate')}>展開</a></Button></> : <>{s.stage ?? '—'} · {NEED_WORD[need]}</>}
```

7. 在 `station-ui/src/components/Work.tsx` 的 `Work`，把第 290 行 `const tab = p.route.tab ?? 'card';` 換成下面前三行；把第 306 行換成第四行；把第 317 行換成最後一行：

```tsx
  const asked = p.route.tab ?? 'card';
  // 舊網址的 cost、plan 這類分頁（#/s/<id>/plan、/f/<id>/plan）沒有對應的工作分頁：落到任務卡，不畫佔位字（todo station-ui-18）。
  const tab = asked === 'card' || workTab(asked) ? asked : 'card';
  const reg = tab === 'card' ? null : workTab(tab);
    body = reg ? reg.render(sel as Session, p) : <TaskCard s={sel} p={p} all={all} files={files} openFiles={openFiles} />;
```

8. 在 `station-ui/src/components/Now.tsx`，只把第 214 行的註解換成這行（第 215-217 行的字不動，`Now.test.tsx:228` 斷言它）：

```tsx
// 「仍然清掉」在工作頁：選到那個停了的 session，任務卡上有這顆鈕（Work.tsx 的 ForceClear）；「現在」沒有它。
```

9. 跑它，看它綠，再跑型別檢查：

```
npm --prefix station-ui test -- src/components/Work.test.tsx
npm --prefix station-ui run check
```

10. 關 TODO，commit：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-20
git add station-ui/src/components/Work.tsx station-ui/src/components/Work.test.tsx station-ui/src/components/Now.tsx docs/90-agent/todo
git commit -m "feat: 工作頁加清掉停了的與仍然清掉，未知分頁落回任務卡"
```

## Task 2: 舊 quota 網址打開用量與額度，#/docs/prose 畫寫作風格卡

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — 加 `viewOf`，`SpendTab` 用它選起始檢視
- Modify: `station-ui/src/App.tsx` — `#/docs/prose` 畫 `Docs`
- Test: `station-ui/src/App.test.tsx`
- Read: `station-ui/src/lib/route.ts` — `parseRoute` 把 `#/spend/quota7` 的字留在 `parts`（:63），`#/docs/prose` 給 `tab: 'prose'`、`parts: ['prose']`（:53-57、:82-87）
- Read: `station-ui/src/components/Docs.tsx` — `onProse = route.parts[0] === 'prose'`（:191）畫寫作風格卡
- Read: `station-ui/src/components/Work.tsx` — Task 1 已讓 `#/s/<id>/cost`、`/plan` 落回任務卡；本 task 關的 station-ui-18 靠它

**Interfaces:**
- Consumes: Task 1 的未知分頁落回任務卡（`Work.tsx`，沒有新名字）
- Produces: `viewOf(route: { query: URLSearchParams; parts: string[] }): View`（`Spend.tsx` 匯出，`View` 是 `'comp' | 'day' | 'use'`）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。在 `station-ui/src/App.test.tsx` 第 9 行下面加 import；在 `偏好 › 關於 shows the footer facts from station-data.js, not —` 那個 `it` 後面加 prose 那條；在檔尾加 quota 那條：

```tsx
import { viewOf } from '@/components/Spend';

  it('#/docs/prose draws Docs with prose in parts (its 寫作風格 card), not the files page', async () => {
    h.pages.set('files', (p: Record<string, unknown>) => { h.props.set('files', p); return null; });
    try {
      await at('/#/docs/prose');
      expect(page('docs')!.route.parts).toEqual(['prose']);
      expect(h.props.has('files')).toBe(false);
      expect(h.props.get('shell')?.current).toBe('files');
    } finally {
      h.pages.clear();
    }
  });

// 舊 #/spend/quota7、#/spend/quota5h 打開 花費 › 用量與額度（todo station-ui-18）；?view= 照舊優先。
it.each([['#/spend/quota7', 'use'], ['#/spend/quota5h', 'use'], ['#/review/spend?view=day', 'day'], ['#/spend', 'comp']])('%j opens 花費 on the %s view', (hash, view) => {
  expect(viewOf(parseRoute(hash))).toBe(view);
});
```

2. 跑它，看它紅：

```
npm --prefix station-ui test -- src/App.test.tsx
```

3. 寫實作。在 `station-ui/src/components/Spend.tsx`，第 233 行 `const VIEWS ...` 下面加：

```tsx
/** 起始檢視：?view= 優先；舊 #/spend/quota7、#/spend/quota5h 的字留在 route.parts（route.ts 的 review），打開用量與額度。 */
export function viewOf(route: { query: URLSearchParams; parts: string[] }): View {
  const want = route.query.get('view');
  if (VIEWS.some(([k]) => k === want)) return want as View;
  return route.parts[0] === 'quota7' || route.parts[0] === 'quota5h' ? 'use' : 'comp';
}
```

4. 在 `station-ui/src/components/Spend.tsx` 的 `SpendTab`，把第 305-306 行（`const want = ...` 只在第 306 行用）換成：

```tsx
  const [view, setView] = useState<View>(() => viewOf(route));
```

5. 在 `station-ui/src/App.tsx`，把第 221-232 行（`const Page = ...` 到 `<Fallback {...props} />` 後的 `);`）換成：

```tsx
  const Page = route.page === 'prefs' ? null : pageOf(route.page);
  // 舊 #/docs/prose 是文件頁的寫作風格卡：檔案頁不讀 prose，所以這裡直接畫 Docs（它看 route.parts[0] === 'prose'）。
  const prose = route.page === 'files' && route.tab === 'prose';
  const body =
    route.page === 'prefs' ? (
      <div className="p-4 md:p-8">
        <PrefsNav tab={route.tab} theme={theme} onTheme={toggleTheme} />
        {route.tab === 'about' ? <About load={load} host={host} footer={footerOf(data)} /> : <Settings {...props} />}
      </div>
    ) : prose ? (
      <div className="p-4 md:p-8"><Docs {...props} /></div>
    ) : Page ? (
      <Page {...props} />
    ) : (
      <Fallback {...props} />
    );
```

6. 跑它，看它綠，再跑型別檢查：

```
npm --prefix station-ui test -- src/App.test.tsx
npm --prefix station-ui run check
```

7. 關 TODO（工作分頁那半在 Task 1；render.json 的 `f-plan` 網址不用改，它轉到 `#/s/<id>/plan`，現在畫任務卡，F 組重拍時拍到），commit：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-18
git add station-ui/src/components/Spend.tsx station-ui/src/App.tsx station-ui/src/App.test.tsx docs/90-agent/todo
git commit -m "fix: 舊 quota 網址打開用量與額度，#/docs/prose 畫寫作風格卡"
```

## Task 3: 拿掉舊頁與 LEGACY 表，station.md 只寫還在的東西

**Files:**
- Modify: `station-ui/src/App.tsx` — 刪 LEGACY 表與 Fallback 舊分支、五個舊頁 import，改檔頭註解
- Modify: `docs/90-agent/reference/station.md:160-1225` — 刪 Sessions、專案、停了沒收卡的段落，`settings-phone` 改成現有區塊，改寫被前兩個 task 改掉的事實與位移的行號
- Test: `station-ui/src/App.test.tsx`
- Delete: `station-ui/src/components/Sessions.tsx`
- Delete: `station-ui/src/components/Sessions.test.tsx`
- Delete: `station-ui/src/components/Projects.tsx`
- Delete: `station-ui/src/components/Projects.test.tsx`
- Delete: `station-ui/src/components/Project.tsx`
- Delete: `station-ui/src/components/Project.test.tsx`
- Delete: `station-ui/src/components/List.tsx`
- Delete: `station-ui/src/components/List.test.tsx`
- Delete: `station-ui/src/components/List.css`
- Read: `station-ui/src/components/Work.tsx` — Task 1 的 `clear-stale`、`answer`、`staleByRoot`、`ForceClear`、`todosOf`，REACH 列與 station.md 引用它們
- Read: `station-ui/src/lib/outcome.ts` — station.md 引用的 `whyWord`（:5）
- Read: `station-ui/src/components/Now.tsx` — `expand-gate`（:189）、`registerPage('now', …)`
- Read: `station-ui/src/components/Review.tsx` — `Review`、週報分頁（:532-539）
- Read: `station-ui/src/components/Weekly.tsx` — `reply`（:364）
- Read: `station-ui/src/components/GatePage.tsx` — `data-block="gate-page"`
- Read: `station-ui/src/components/PageTaps.test.ts` — 它讀 `Sessions.css`、`Projects.css`，所以這兩個不刪
- Read: `station-ui/src/components/Settings.tsx` — 現有區塊 `settings-pair`、`settings-devices`、`settings-phone-more`（:382）、`settings-lang`（:367）
- Read: `F:/ymlab/fankeel-dist/scripts/docs-check.js` — station.md 的 `file:line` 檢查

**Interfaces:**
- Consumes: `data-action="answer"`、`data-action="clear-stale"`（Task 1，`Work.tsx`）；`staleByRoot`、`ForceClear`、`todosOf`、`nonceOf`（Task 1，station.md 引用）；`viewOf`、`const prose = route.page === 'files' && route.tab === 'prose';`（Task 2，station.md 引用）
- Produces: none

**Dispatch:** implementer, sonnet, high — REACH 從包起來的舊頁換成真的註冊頁，紅的那一列要追進那一頁在假資料下怎麼畫，不是照抄就會綠。
**Blocked:** delete — role fankeel-implementer（要刪的檔都列在 Delete:，交棒選項一併核准後照跑）

1. 先確認沒有別人 import 要刪的檔（只該列出這幾個檔彼此與 `App.tsx`、`App.test.tsx`）：

```
cd F:/ymlab/fankeel && grep -rnE "components/(Sessions|Projects|Project|List)['\"]|from '\./(Sessions|Projects|Project|List)'" station-ui/src
```

2. 改測試。在 `station-ui/src/App.test.tsx`：第 1 行的 import 拿掉 `screen`；第 9 行換成下面第一行，它下面加 `Review` 的 import；刪掉 `vi.mock('@/components/Now' ...`、`Session`、`GatePage`、`Sessions`、`Projects` 五行 mock（第 38-42 行，留 Docs、Settings、Mobile、Shell、Palette）；在 `vi.mock('@/components/Mobile' ...)` 下面加 `probe`：

```tsx
import type { PageKey, Route } from '@/lib/route';
import { Review } from '@/components/Review';

// 頁由各檔 registerPage 掛上（這裡 mock 成 h.registered）；probe 換上只記下 App 傳的 props、不畫東西的頁。
const probe = (...keys: string[]) => {
  for (const k of keys) h.pages.set(k, (p: Record<string, unknown>) => { h.props.set(k, p); return null; });
};
```

3. 在 `station-ui/src/App.test.tsx` 的 `App hold, undo and refusal`：`afterEach` 裡 `vi.useRealTimers();` 下面加 `h.pages.clear();`；`ready()` 換成：

```tsx
  async function ready() {
    h.props.clear();
    probe('now');
    render(<App />);
    await pass(0);
    expect(cards()).toContain('任務甲');
  }
```

4. 在 `station-ui/src/App.test.tsx` 的 `App routes location.hash to a page inside the Shell`：`afterEach` 裡加 `h.pages.clear();`；把從 `// [hash, the page the Shell marks, the old page that draws it` 到 `a registered page draws instead of the old page, with no 尚未完成 strip` 那個 `it` 結束（第 216-251 行）換成：

```tsx
  // [hash, the page the Shell marks]：舊網址也都落在四頁之一，舊頁元件已經拿掉（todo station-ui-19）。
  const ROUTES: [string, PageKey][] = [
    ['', 'now'], ['#/', 'now'], ['#/live', 'now'], ['#/nope', 'now'],
    ['#/s/aaaaaaaa-1', 'work'], ['#/work/aaaaaaaa-1/chat', 'work'], ['#/s/aaaaaaaa-1/gate', 'work'], ['#/work/aaaaaaaa-1/gate', 'work'],
    ['#/sessions', 'work'], ['#/work', 'work'], ['#/projects/fankeel', 'work'], ['#/work?left=todo', 'work'],
    ['#/docs', 'files'], ['#/files?path=docs%2Fa.md', 'files'], ['#/weekly/2026-11-14', 'review'], ['#/review/weekly', 'review'],
  ];
  const KEYS = ['docs', 'settings', 'mobile'];
  const WORD: Record<string, string> = { now: '現在', work: '工作', files: '檔案', review: '回顧' };

  it.each(ROUTES)('%j is %s in the Shell, and with nothing registered only the 尚未完成 strip draws', async (hash, key) => {
    await at('/' + hash);
    expect(h.props.get('shell')?.current).toBe(key);
    expect(document.querySelector('[data-block="page-pending"]')?.textContent).toBe('「' + WORD[key] + '」新版尚未完成。');
    for (const k of KEYS) expect(h.props.has(k)).toBe(false);
  });

  it.each(ROUTES)('%j hands the registered %s page the parsed route, the data and go, reload, openGate', async (hash, key) => {
    probe(key);
    await at('/' + hash);
    const p = page(key)!;
    const want = parseRoute(hash);
    expect([p.route.page, p.route.parts, p.route.query.toString()]).toEqual([key, want.parts, want.query.toString()]);
    expect(p.data?.sessions).toHaveLength(2);
    for (const f of ['go', 'reload', 'openGate'] as const) expect(typeof p[f]).toBe('function');
    expect(document.querySelector('[data-block="page-pending"]')).toBeNull();
  });
```

5. 在 `station-ui/src/App.test.tsx` 的同一個 describe 裡，把 `the old #/weekly/<until> hands Docs ...` 與 `a hashchange moves to the next page ...` 兩個 `it` 換成下面兩個；`openGate from a page ...` 與 `reload from a page ...` 兩個 `it` 的第一行各加 `probe('now');`：

```tsx
  it('the old #/weekly/<until> hands 回顧 the weekly tab and that issue in the query', async () => {
    probe('review');
    await at('/#/weekly/2026-11-14');
    const q = page('review')!.route.query;
    expect([q.get('tab'), q.get('until')]).toEqual(['weekly', '2026-11-14']);
  });

  it('a hashchange moves to the next page, and go() is what a page uses to get there', async () => {
    probe('now', 'work');
    await at('/' + hrefOf('now'));
    expect(page('now')).toBeDefined();
    hop('#/sessions');
    await pass(0);
    expect(page('work')).toBeDefined();
    act(() => page('work')!.go('#/spend'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await pass(0);
    expect(location.hash).toBe('#/spend');
    expect(h.props.get('shell')?.current).toBe('review');
  });
```

6. 在 `station-ui/src/App.test.tsx`，把從 `// page: the h.props key that must be the one drawing it.` 到 `every flow action is reachable through App` 那個 describe 結束（第 465-507 行）換成：

```tsx
// shell：Shell 標的頁；null 是 /m，Mobile 自己畫、不包 Shell。
type Reach = { flow: string; url: string; shell: PageKey | null; action: string };
// F4（比較）、F5（專案頁的 TODO）、F7（文件頁搜尋）隨舊頁拿掉（todo station-ui-19）；⌘K 的文件組由上面 ⌘K 那條測。
const REACH: Reach[] = [
  { flow: 'F1', url: '/' + hrefOf('now'), shell: 'now', action: 'expand-gate' },
  { flow: 'F2', url: '/' + hrefOf('session', 'aaaaaaaa-1'), shell: 'work', action: 'answer' },
  { flow: 'F3', url: '/' + hrefOf('work'), shell: 'work', action: 'clear-stale' },
  { flow: 'F8', url: '/' + hrefOf('review', undefined, 'weekly'), shell: 'review', action: 'reply' },
  { flow: 'F9', url: '/' + hrefOf('settings'), shell: 'prefs', action: 'pair-phone' },
  { flow: 'F10', url: '/m', shell: null, action: 'open-gate' },
];

describe('every flow action is reachable through App', () => {
  beforeEach(() => {
    h.real = true;
    h.props.clear();
    // 真的頁：Now、Work、Files 各自 registerPage；回顧是 App 掛的外殼，review.js 換成真的 Review。
    for (const [k, r] of h.registered) h.pages.set(k, r);
    h.lazy = { mod: { Review }, error: null };
    const t = Date.now();
    vi.stubGlobal('fetch', async (url: string) => serve(String(url), t));
  });
  afterEach(() => {
    h.real = false;
    h.pages.clear();
    h.lazy = { mod: null, error: null };
    vi.unstubAllGlobals();
    history.replaceState(null, '', '/');
  });

  it.each(REACH)('$flow: [data-action="$action"] on $url', async ({ url, shell, action }) => {
    history.replaceState(null, '', url);
    render(<App />);
    await waitFor(() => expect(document.querySelector('[data-action="' + action + '"]')).not.toBeNull());
    if (shell) expect(h.props.get('shell')?.current).toBe(shell);
    else expect(h.props.has('mobile')).toBe(true);
  });

  it('F11: #/s/<id>/gate draws the gate page inside 工作', async () => {
    history.replaceState(null, '', '/' + hrefOf('gate', 'aaaaaaaa-1'));
    render(<App />);
    await waitFor(() => expect(document.querySelector('[data-block="gate-page"]')).not.toBeNull());
    expect(h.props.get('shell')?.current).toBe('work');
  });
});
```

7. 跑它，看它紅（`App.tsx` 還畫舊頁，沒註冊時條上寫「先用舊頁。」）：

```
npm --prefix station-ui test -- src/App.test.tsx
```

8. 寫實作。在 `station-ui/src/App.tsx`，把第 1-56 行（檔頭註解、import 到 `Fallback` 結束）換成下面這段；第 57 行起（`// 回顧的圖表在 review.js` 以下）不動：

```tsx
// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選四分頁加偏好（spec §1），全包在 V4 外框 Shell 裡。
// 頁元件由各組在 Now.tsx、Work.tsx、Files.tsx 頂層 registerPage（lib/pages.ts）；下面的 glob 把這三個檔載進來。回顧由這裡註冊成 review.js 的外殼。
// 沒註冊的頁只畫「尚未完成」條（舊頁已拿掉，todo station-ui-19）；#/docs/prose 畫 Docs 的寫作風格卡；偏好一律是 Settings，偏好 › 關於 是舊頁腳。/m 畫 Mobile，不包 Shell。
// 頁裡的 openGate、鈴鐺與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer；扣住的關卡記在 GateDrawer 的 store，「現在」讀同一份。
import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import { Docs } from '@/components/Docs';
import { GateDrawer, GateToaster, HeldToast, heldKey, holdGate, releaseGate, useHeld } from '@/components/GateDrawer';
import { Mobile } from '@/components/Mobile';
import { Palette } from '@/components/Palette';
import { Settings } from '@/components/Settings';
import { About, PrefsNav, Shell } from '@/components/Shell';
import type { ProjectOpt } from '@/components/Shell';
import { HOLD_MS, sendHeld } from '@/lib/answer.js';
import { useLazy } from '@/lib/lazy';
import { footerOf, gateOf, isWaiting, runningOf, waitingOf } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { pageOf, registerPage } from '@/lib/pages';
import { docQuery, paletteGroups } from '@/lib/palette.js';
import type { DocHit, PaletteItem } from '@/lib/palette.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';
import { hrefOf, parseRoute, withQuery } from '@/lib/route';
import type { PageKey, PageProps, StationData } from '@/lib/route';

// eager：build 時變成靜態 import（app.js 不含 import(）；各檔頂層的 registerPage 在 App 第一次畫之前跑完。
import.meta.glob(['./components/Now.tsx', './components/Work.tsx', './components/Files.tsx'], { eager: true });

const LABEL: Record<PageKey, string> = { now: '現在', work: '工作', files: '檔案', review: '回顧', prefs: '偏好' };

function Fallback({ note, detail, ...p }: PageProps & { note?: string; detail?: string }) {
  return (
    <div className="p-4 md:p-8">
      <p data-block="page-pending" title={detail} className="mb-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">
        「{LABEL[p.route.page]}」新版尚未完成。{note}
      </p>
    </div>
  );
}
```

9. 刪舊頁（`Sessions.css`、`Projects.css` 不刪：`PageTaps.test.ts` 還讀它們）：

```
cd F:/ymlab/fankeel && git rm station-ui/src/components/Sessions.tsx station-ui/src/components/Sessions.test.tsx station-ui/src/components/Projects.tsx station-ui/src/components/Projects.test.tsx station-ui/src/components/Project.tsx station-ui/src/components/Project.test.tsx station-ui/src/components/List.tsx station-ui/src/components/List.test.tsx station-ui/src/components/List.css
```

10. 跑它，看它綠，再跑型別檢查（REACH 哪一列紅就照 Risks 第二條追）：

```
npm --prefix station-ui test -- src/App.test.tsx
npm --prefix station-ui run check
```

11. 改 station.md。在 `docs/90-agent/reference/station.md` 的 `## States`，把 `A stale row counts as fresh for twelve hours after its last update` 開頭、`clearWord);`).` 結尾那段（第 164-177 行）換成：

```md
A stale row counts as fresh for twelve hours after its last update, the
`lib/registry.js:24`, `const STALE_MS = 12 * 60 * 60 * 1000;` the server clears by, and 工作 keeps the same number
(`station-ui/src/components/Work.tsx`, `const FRESH_MS = 12 * 3600e3;`). 現在's 清掉 N 個 posts `/clear` without `force`, so a fresh row is refused there
(`station-ui/src/components/Now.tsx:232`, `const r = rowOutcome(await postForm('/clear', { root: s.root, id: s.id, nonce }), clearWord);`),
and the refusal sends the user to 工作: a stale session's task card carries 仍然清掉, which posts `force=1`
(`station-ui/src/components/Work.tsx`, `function ForceClear({ s, p }: { s: Sess; p: PageProps }) {`). The server's
refusal for a row it still counts as running or fresh comes back as the reason `whyWord` writes
(`station-ui/src/lib/outcome.ts:5`, `export function whyWord(reason: string) {`).
```

12. 在 `docs/90-agent/reference/station.md` 的 What each row holds 一節，把以「The old page's sessionHeadHtml became Head」開頭、以「<Missing />}」與「).」結尾的那段（第 230-235 行）換成下面這段，並刪掉緊接、以「Beside the cost cell of the old 全部 sessions list」開頭的整段（第 237-251 行，quotaParts 已沒有畫它的頁）：

```md
The old page's `sessionHeadHtml` became `Head` (`station-ui/src/components/Session.tsx:144`, `function Head({ s, steps, stoppedAt, nonce, onStopped }`),
which adds the two as well (`station-ui/src/components/Session.tsx:190`, `const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);`), on the session page no route draws
(see Filtering, and the two views, below). An unpriced model is not a zero: the task card draws a dash when there is nothing to add
(`station-ui/src/components/Work.tsx`, `{usd(costOf(s)) ?? '—'}`).
```

13. 在 `docs/90-agent/reference/station.md` 的同一節，把以「#/spend/quota7 and」開頭、以「so they open on 組成; the stepped 7d and 5h charts are not drawn.」結尾的那句（第 260-263 行）換成第一段；把「and the clear button sends that same field as root」那句的括號（第 268 行，引 List.tsx:120 的那個）換成第二段的括號：

```md
`#/spend/quota7` and `#/spend/quota5h` still parse to this tab with the word kept in `parts`
(`station-ui/src/lib/route.ts:63`, `return to('review', null, tab === 'spend' && SPEND_TABS.has(more[0]) ? [more[0]] : [], undefined, tab);`),
and `viewOf` opens them on 用量與額度 (`station-ui/src/components/Spend.tsx`, `export function viewOf(route: { query: URLSearchParams; parts: string[] }): View {`); the stepped 7d and 5h charts are not drawn.

(`station-ui/src/components/Work.tsx`, `postForm('/clear', { root, id: s.id, nonce: nonceOf(p), force: '1' })`) rather than a DOM
```

14. 在 `docs/90-agent/reference/station.md` 的 Filtering, and the two views 一節：把以「A parsed route also names the old page in legacy」開頭、到 Fallback 引文結束的那句（第 720-721 行）換成第一段；同一處「so the Sessions, 專案 and session pages described below are drawn by no route, and 文件 only as 回顧's 文件健康 tab」換成第二段；以「**Sessions** was the #/sessions page」開頭、以「card have no v2 counterpart.」結尾的兩段（第 746-770 行，含 Clearing 那段）換成第三段：

```md
A page with no component registered draws only a 新版尚未完成 strip
(`station-ui/src/App.tsx`, `function Fallback({ note, detail, ...p }: PageProps & { note?: string; detail?: string }) {`); `legacy` stays on the parsed route for the old components that still read `parts`. 現在, 工作 and 檔案 register theirs

so the session page described below is drawn by no route, and 文件 only as 回顧's 文件健康 tab and at `#/docs/prose`

**Sessions**, the old `#/sessions` page, and its 停了沒收 card are gone; `#/sessions` opens 工作, and clearing from the shell is two buttons there.
The Sessions column's head carries 清掉 N 個 while any registry holds a session stale for twelve hours or more
(`station-ui/src/components/Work.tsx`, `export function staleByRoot(all: Sess[], now: number): Map<string, Sess[]> {`), and posts `/clear-stale` once per registry;
a stale session's task card carries 仍然清掉, which posts `/clear` with `force`. Both hold the post for five seconds with 復原 on a toast, then reload the data;
a page not served by a station, where `data.serve` is not true, has both disabled. The old 清單's search box, filters, 比較, sort columns and `list-registry` card have no v2 counterpart.
```

15. 在 `docs/90-agent/reference/station.md` 的同一節：第 824 行那句的「open on 組成 (see What each row holds, above)」改成「open 用量與額度 (see What each row holds, above)」；以「**專案** was the #/projects page」開頭、以 gapOf 引文結尾的那段（第 839-858 行）換成第一段；以「#/docs and #/docs/prose now open 檔案」開頭、到「the component is drawn only as 回顧's 文件健康 tab,」的那兩行（第 861-862 行）換成第二段：

```md
**專案**, the old `#/projects` page, is gone; `#/projects/<pkey>` and `#/p/<pkey>` open 工作's TODO column for that project
(`station-ui/src/lib/route.ts:47`, `const todo = () => {`), whose entries open in `TodoPanel`. An open entry whose description
carries 現在：, 缺什麼： and 不補會怎樣： shows them as three `todo-gap` lines
(`station-ui/src/components/TodoPanel.tsx:130`, `<dl data-block="todo-gap" className="pp-gap">`; the markers come from `lib/todo.js:440`, `function gapOf(description) {`).

`#/docs` opens 檔案 with `mode=doc` (`station-ui/src/lib/route.ts:82`, `case 'docs': {`); `#/docs/prose` parses to 檔案 too, and `App` draws `Docs` there instead, on its 寫作風格 card
(`station-ui/src/App.tsx`, `const prose = route.page === 'files' && route.tab === 'prose';`). Otherwise the component is drawn as 回顧's 文件健康 tab,
```

16. 在 `docs/90-agent/reference/station.md`：以「The old Sessions page's card posts it once per registry for a batch」開頭、以「so no drawn page sends /clear-stale.」結尾的那兩行（第 972-973 行）換成第一段；以「The 專案 page reads each project's」開頭、以 todoListsOf 引文結尾的那兩行（第 982-983 行）換成第二段；第 1079 行開頭的「寫作風格, the Prose editor of the old 文件 page, which no route reaches now (see 文件, above),」換成第三段；第 1222 行的「with settings-phone, settings-lang and a project section.」換成第四段（原文那幾個名字帶反引號）：

```md
工作's 清掉 N 個 posts it once per registry (`station-ui/src/components/Work.tsx`, `postForm('/clear-stale', { root, nonce: nonceOf(p) })`); 現在 posts `/clear` per row.

工作's TODO column reads each project's `todos` rows off the data file, the first list per project key (`station-ui/src/components/Work.tsx`, `function todosOf(data: StationData | null): TodoList[] {`).

寫作風格, the `Prose` editor on 文件's 寫作風格 card, which `#/docs/prose` draws (see 文件, above),

with `settings-pair`, `settings-devices`, `settings-phone-more`, `settings-lang` and a project section.
```

16b. 舊 Session 頁的其餘說法也改成現況（docs-21 點名的「舊 Session 頁分頁」）：`Session.tsx` 沒刪，工作頁的任務卡借它三個分頁畫（`Work.tsx`）。在 `docs/90-agent/reference/station.md`：第 312-313 行（任務卡 tab、「no route draws that page now」）、第 324 行（`stepViews` 在「a page no route draws now」）、第 358-360 行（舊五分頁 `Session` 頁「is drawn by no route」、花費與任務卡分頁「are not drawn」）、第 723 行步驟 14 留下的「so the session page described below is drawn by no route」，每一處改成一句現況：哪個分頁現在由工作頁任務卡畫（引 `Work.tsx` 的那一行），沒有畫的那個分頁就整句刪掉。改完這條要印不出東西：

```
grep -nE "no route draws|drawn by no route|are not drawn" docs/90-agent/reference/station.md
```

17. 跑 docs-check，station.md 那幾行要乾淨。它報的每一個 `station-ui/src/App.tsx:<n>` 或 `Work.tsx:<n>`（Task 1、2 讓 `App.tsx:68`、`:100`、`:151`、`:226` 與 `Work.tsx:269`、`:321`、`:350` 位移），用 `grep -n` 找出那句引文現在的行號，改掉數字；再確認舊元件名一個都不剩：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/docs-check.js --role reference | grep "station.md"
grep -nE "Sessions\.tsx|Projects\.tsx|Project\.tsx|List\.tsx|settings-phone[^-]" docs/90-agent/reference/station.md
```

18. 關 docs-21（station-ui-19 先不關：它要做成的未用 export 在本組不擁有的檔，見 notes），commit：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done docs-21
git add -u station-ui/src docs/90-agent/reference/station.md docs/90-agent/todo
git commit -m "refactor: 拿掉 station 舊頁與 LEGACY 表，station.md 只寫還在的區塊"
```

## Coverage

| promise | task |
|---|---|
| station-ui-19 station 舊頁｜死碼進 bundle — station-ui/src/App.tsx:35 的 LEGACY 表仍把舊頁打包進去 — do now | Task 3（LEGACY 表、Fallback 舊分支、Sessions、Projects、Project、List 與測試、List.css）；`Sessions.css`、`Projects.css` 與 Mobile.tsx、lib/spend.ts、lib/layout.ts 的未用 export 在本組 owns 之外，見 notes，所以這條不關 |
| station-ui-18 station 舊網址｜落到空頁 — station-ui/src/components/Work.tsx:317 仍顯示「這個分頁還沒有做好。」 — do now | Task 1（cost、plan 分頁落回任務卡）、Task 2（quota7、quota5h、docs/prose） |
| station-ui-20 工作頁｜沒有清掉鈕 — station-ui/src/components/Now.tsx:214 說工作頁有「仍然清掉」，Work.tsx 卻沒有這顆鈕 — do now | Task 1 |
| docs-21 station 文件｜寫著已死的區塊 — waiting on 先刪掉舊頁死碼那條（station.md:1222 那一句現在就能先改） | Task 3（步驟 11-17） |
