---
status: current
task: task-20261119T031644
---

# station 手機 /m 現在頁 Implementation Plan — J1 mobile-now

**Goal:** 把 /m 收成「現在」「完成」兩個可左右滑的分頁：gate 卡在最上面、session 列一列一個，點進去都是 J2 的 `MobileSession`；額度收進頂列一個量表鈕、點開底部面板。
**Architecture:** 只動 `Mobile.tsx`、`Mobile.css`、`Mobile.test.tsx`。`Mobile` 讀 `location.hash`：`#/done` 是完成、`#/s/<id>` 與 `#/s/<id>/gate`（`lib/render.js:299` 印的手機 gate 連結）掛 J2 的 `MobileSession`、其餘都是現在。原本在 /m 首頁的回 gate sheet、總覽、輸入框、停止都搬到 session 頁（J2），這裡拿掉；配對與遠端對話清單收進頂列「遠端與配對」面板（missing-features.md 第 19 列）。畫面照 `.fankeel/build/2026-11-19-m-redesign/mockup.html` 的 `screen-now`、`screen-calm`、`screen-quota`、`screen-states`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict: true`）、lucide-react 1.72.0、vitest 5.1.0 + @testing-library/react、Vaul Drawer（`station-ui/src/components/ui/drawer.tsx`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

跨組的未定事項寫在 [2026-11-19-station-redesign-j1-mobile-now-notes.md](2026-11-19-station-redesign-j1-mobile-now-notes.md)。

## Global Constraints

- 不加相依套件；`station-ui/package.json` 屬 G 組（index）。lucide 圖示只用 1.72.0 已有的：`ChevronRight`、`CircleAlert`、`CircleCheck`、`CircleDashed`、`CirclePause`、`CirclePlay`、`Clock`、`Flag`、`Gauge`、`House`、`Moon`、`QrCode`、`RotateCw`、`Smartphone`、`Sun`、`Timer`、`X`。
- `.m-phone` 與 `.m-sheet` 最寬 412px（`Mobile.test.tsx:581-585`）。
- 點擊目標至少 44px；`.m-tab`、`.m-row` 至少 56px（`Mobile.test.tsx:586-590`）；兩個疊著的 44px 輸入之間要 8px（`lib/probes/a11y.js:12` 的 `GAP`）。
- `Mobile.css` 沒有一條選擇器以 `.sd-` 開頭（`Mobile.test.tsx:608-612`）；共用的 `sd-` 類一律掛在 `:is(.m-phone, .m-sheet)` 下。
- 間距只用 4/8/16/24/32（`Mobile.css:1`；沒有 12，J1 新加的 gap 與 padding 一律取 8 或 16），外框圓角 10、裡面 6（mockup.html:11）。字級的 12px 不是間距，不受這條管。
- 按鈕用圖示加 `aria-label`，少放字；每張卡一行主文字（design.md r-0086 原話）。畫面上的字一律繁體中文。
- vitest 把 `.css` import 變空，CSS 規則從磁碟讀（`Mobile.test.tsx:29-30`）。
- `/station/mobile.json` 照舊每 5000 ms 讀一次；`App.tsx:177` 照舊用 `data`、`load`、`now`、`reload` 掛 `Mobile`（App 屬 D 組，不動）。
- 實作者只跑自己的測試：`cd station-ui && npx vitest run src/components/Mobile.test.tsx`，再 `npm run check`（`tsc --noEmit`）；不跑整套。
- 不刪 `Mobile.tsx` 現有的 export（`panelOf`、`Panel` 例外）：J2 先建，可能 import 它們。

## Risks

- J2 的 `MobileSession.tsx`／`MobileFiles.tsx` import 了 `./Mobile` 或 `@/components/Mobile` 的東西 — Task 1 — 第一步先 grep 兩檔的 import，列出的名字一個都不刪、不改簽名。
- `Mobile` ↔ `MobileSession` 互相 import 成環 — Task 1 — 若 `MobileSession.tsx` 在模組最上層（不是函式裡）用到 `Mobile.tsx` 的值，載入時會是 `undefined`；第一步一起看，有的話在 notes 檔記下、改成在函式裡用。測試裡 `MobileSession` 是 mock，抓不到這個，`npm run check` 與 verify 的實機才抓得到。
- `hrefOf` 簽名與 index 寫的不同 — Task 1、Task 2 — 先開 `station-ui/src/lib/route.ts` 看 D 落地後的 `hrefOf`；若仍是 `(page, ...parts)`，Task 2 的 `hrefOf('review', undefined, 'spend')` 改成 `hrefOf('review', 'spend')`。
- 「遠端與配對」面板裡按「掃 QR」，`ScanQr` 的 `fixed inset-0` 在 Vaul 有 transform 的 DrawerContent 裡只會蓋滿面板而不是整個螢幕 — Task 1 — 測試裡 ScanQr 是 mock 抓不到；verify 用實機看，面板 92dvh 高時可以接受。
- jsdom 設 `location.hash` 後 `hashchange` 是非同步發的 — Task 1 — 測試用 `findByRole` 等，不用同步斷言。
- J2 落地的 `data-block` 名字或屬性和 J2 計畫寫的不同 — Task 2 — 第 8 步前先 `grep -n "data-block=\|data-who\|data-armed\|data-d=" station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileFiles.tsx`，CSS 選擇器照實際的名字寫。J2 用 Tailwind 工具類；Tailwind v4 的工具類在 `@layer` 裡，`Mobile.css` 沒包 layer 的規則會蓋過它們 —— 這正是要的（mockup 的樣子），但只蓋第 8 步列出的屬性。
- 現有 `Mobile.test.tsx` 的行號是 cd81a774d 的；J1 之前若有人動過它，Task 1 第 7 步的行號會錯 — Task 1 — 先 `git diff cd81a774d -- station-ui/src/components/Mobile.test.tsx`，有差就照 describe 與 it 的名字刪，不照行號。

## Task 1: 兩個分頁、gate 卡與 session 列連進 session 頁、遠端與配對面板

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 分頁只剩現在／完成並可左右滑；`#/s/<id>` 掛 `MobileSession`；新的 gate 卡、session 列、撞檔與停了收成一行；遠端與配對面板；拿掉回 gate sheet、總覽、輸入框、停止、KPI 磚與三張分段卡
- Modify: `station-ui/src/components/Mobile.css` — 兩欄分頁列、gate 卡、session 列、route 點點、讀取中灰塊、面板；拿掉 KPI 與分段卡的規則
- Read: `station-ui/src/components/MobileSession.tsx` — J2 的 `MobileSession(p: { id, data, back })`，看它 import 了 `Mobile.tsx` 的哪些名字
- Read: `station-ui/src/components/MobileFiles.tsx` — 同上，看 import
- Read: `station-ui/src/components/MobileMedia.tsx` — `ScanQr`（配對掃 QR）照用，不改
- Read: `station-ui/src/lib/route.ts` — D 組的 `hrefOf`、`StationData`
- Read: `station-ui/src/components/ui/drawer.tsx` — 底部面板
- Read: `station-ui/src/lib/model.js` — `stoppedOf`、`isWaiting`、`usd`
- Read: `station-ui/src/lib/format.ts` — `dur`、`median`
- Read: `.fankeel/build/2026-11-19-m-redesign/mockup.html` — `screen-now`、`screen-calm`、`screen-states` 的 m-gates、m-sessions
- Test: `station-ui/src/components/Mobile.test.tsx`

**Interfaces:**
- Consumes: `MobileSession(p: { id: string, data: StationData, back(): void })`（J2，`station-ui/src/components/MobileSession.tsx`）；`hrefOf(page: PageKey, id?: string, tab?: string): string`（D，`station-ui/src/lib/route.ts`）
- Produces: `export type Tab = 'home' | 'done' | 'session'`；`tabOf(hash: string): Tab`；`sessionOf(hash: string): string | null`（`#/s/<id>` 與 `#/s/<id>/gate` 都解出 `<id>`）；`sessionHref(id: string): string`（`'#/s/' + encodeURIComponent(id)`）；`dotsOf(route: string[], stage: string): Array<'done' | 'cur' | 'next'>`；`whereOf(route: string[], stage: string): string`；`SWIPE_PX = 64`；`swipeOf(dx: number, dy: number): 'next' | 'prev' | null`；`stateOf(r: MRow): 'gate' | 'run' | 'idle' | 'stuck'`；元件內部 `Sessions`、`Gates`、`RemoteSheet`；CSS 類 `.m-sk`、`.m-sheet-h`、`.msx-*`、`.mg-*`

**Flows:** F1, F2, F4, F5

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 先看 J2 用了什麼：

```
cd F:/ymlab/fankeel && grep -n "from '\(\./Mobile\|@/components/Mobile\)'" station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileFiles.tsx
grep -n "export function hrefOf" -A3 station-ui/src/lib/route.ts
```

   列出的名字在下面各步都不刪、不改簽名。`hrefOf` 若不是 `(page, id?, tab?)`，照 Risks 處理。

2. 寫會失敗的測試。在 `station-ui/src/components/Mobile.test.tsx` 第 9 行的 import 換成下面兩行，並在第 27 行（`MobileMedia` 的 `vi.mock` 結束）之後加 `MobileSession` 的替身：

   In `station-ui/src/components/Mobile.test.tsx`, line 9 becomes:

```tsx
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, dotsOf, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, progressOf, quotaLeft, sayRefusal, sessionHref, sessionOf, stageMedians, stopSession, stopWhy, swipeOf, tabOf, whereOf } from './Mobile';
import { hrefOf } from '@/lib/route';
```

   In `station-ui/src/components/Mobile.test.tsx`, after the `vi.mock('@/components/MobileMedia', …)` block (line 27), add:

```tsx
// J2's session page; here only which id it was handed and its back.
vi.mock('@/components/MobileSession', () => ({
  MobileSession: (p: { id: string; back(): void }) => <div data-block="m-session" data-id={p.id}><button type="button" onClick={p.back}>返回現在</button></div>,
}));
```

3. 在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile helpers', …)` 裡，第 79 行（`tabOf` 那行）換掉，並在第 83 行那個 `it` 結束後加一個 `it`：

   In `station-ui/src/components/Mobile.test.tsx`, line 79 becomes:

```tsx
    expect(['', '#/', '#/ask', '#/rc', '#/quota', '#/progress', '#/pair/AB12CD34', '#/done', '#/s/abc', '#/s/a%2Fb', '#/s/abc/gate', '#/s/abc/x'].map(tabOf)).toEqual(['home', 'home', 'home', 'home', 'home', 'home', 'home', 'done', 'session', 'session', 'session', 'home']);
    expect([sessionOf('#/s/a%2Fb'), sessionOf('#/s/a%2Fb/gate'), sessionOf('#/s/abc/x'), sessionOf('#/done'), sessionHref('a/b')]).toEqual(['a/b', 'a/b', null, null, '#/s/a%2Fb']);
```

   In `station-ui/src/components/Mobile.test.tsx`, after the first `it` of `describe('Mobile helpers')`, add:

```tsx
  it('route dots, where-words and swipes', () => {
    expect(dotsOf(['a', 'b', 'c'], 'b')).toEqual(['done', 'cur', 'next']);
    expect(dotsOf(['a', 'b'], 'zz')).toEqual(['next', 'next']);
    expect([whereOf(['a', 'b', 'c'], 'c'), whereOf([], 'build')]).toEqual(['c 第 3 站，共 3 站', 'build']);
    expect([swipeOf(-64, 0), swipeOf(63, 0), swipeOf(100, 51), swipeOf(120, 10)]).toEqual(['next', null, null, 'prev']);
  });
```

4. 在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile helpers')` 之後（第 84 行之後）加新的 describe：

```tsx
describe('Mobile — 現在／完成（2026-11-19 m-redesign）', () => {
  const rich = () => render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
  it('gate cards come first, each a link into its session saying where it is and how long is left', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    const link = await screen.findByRole('link', { name: /^打開「TODO 全表盤點」的對話/ });
    expect(link.getAttribute('href')).toBe('#/s/' + GATE.id);
    expect(link.getAttribute('aria-label')).toBe('打開「TODO 全表盤點」的對話：' + Q + '（design 第 2 站，共 3 站，還 98 秒 可以從手機答）');
    expect([...link.querySelectorAll('.msx-dots > span')].map((d) => d.getAttribute('data-d'))).toEqual(['done', 'cur', 'next']);
    expect(document.querySelector('[data-block="m-gates"] .mg-count')!.textContent).toBe('1 個 session 在等你');
    expect(document.querySelector('main > [data-block]')!.getAttribute('data-block')).toBe('m-gates');
    expect(screen.getByRole('link', { name: '現在：1 個在等你' }).getAttribute('aria-current')).toBe('page');
    expect(document.querySelectorAll('[data-block="m-tabbar"] a')).toHaveLength(2);
  });
  it('a gate past its time reads 交回終端 on the card and still opens the session', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 - 1000 }] })) });
    mount();
    await screen.findByText('交回終端');
    const link = document.querySelector('[data-block="m-gates"] a.mg-card')!;
    expect(link.getAttribute('aria-label')).toContain('已交回終端，要在電腦上答');
    expect(link.getAttribute('href')).toBe('#/s/' + GATE.id);
  });
  it('with 11 waiting gates 3 cards show; 再顯示 8 張 opens the rest and 收起 folds them', async () => {
    const gates = Array.from({ length: 11 }, (_, i) => ({ ...GATE, id: 'g' + i, task: '關卡' + i }));
    stub({ '/station/mobile.json': json(model({ gates })) });
    mount();
    await screen.findAllByText(Q);
    const cards = () => document.querySelectorAll('[data-block="m-gates"] a.mg-card');
    expect(cards()).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: '再顯示 8 張' }));
    expect(cards()).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: '收起' }));
    expect(cards()).toHaveLength(3);
  });
  it('session rows: one link each into the session page, a state icon, route dots; past eight they fold', async () => {
    const stuck = { since: T0, minutes: 5, preanswered: [], stopped: { kind: 'verify', command: 'npm test' } };
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', i === 0 ? 'idle' : 'running', { route: ['build', 'verify'], away: i === 1 ? stuck : null }));
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: many })) });
    mount();
    await inSessions().findByText('第 0 個');
    const links = () => [...document.querySelectorAll('[data-block="m-sessions"] a.msx-row')];
    expect(links()).toHaveLength(8);
    expect([links()[0].getAttribute('href'), links()[0].getAttribute('aria-label')]).toEqual(['#/s/s0', '第 0 個：停下來，build 第 1 站，共 2 站，1 分前有動靜。點開看對話']);
    expect([...document.querySelectorAll('[data-block="m-sessions"] .msx-item')].slice(0, 3).map((li) => li.getAttribute('data-state'))).toEqual(['idle', 'stuck', 'run']);
    fireEvent.click(screen.getByRole('button', { name: '再顯示 1 個' }));
    expect(links()).toHaveLength(9);
    expect(screen.getByRole('button', { name: '只看前 8 個' }).getAttribute('aria-expanded')).toBe('true');
  });
  it('#/s/<id> draws MobileSession for that id with no tab bar; its back returns to 現在', async () => {
    stub({ '/station/mobile.json': json(model()) });
    rich();
    await inGates().findByText(Q);
    await hash('#/s/' + GATE.id);
    expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-id')).toBe(GATE.id);
    expect(document.querySelector('[data-block="m-tabbar"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    await screen.findByRole('heading', { level: 1, name: '現在' });
    expect(window.location.hash).toBe('#/');
  });
  it('with no station-data yet the session page says 讀取中… and links back', async () => {
    stub({ '/station/mobile.json': json(model()) });
    window.location.hash = '#/s/' + GATE.id;
    mount();
    expect(screen.getByRole('status').textContent).toBe('讀取中…');
    expect(screen.getByRole('link', { name: '回到現在' }).getAttribute('href')).toBe('#/');
  });
  it('a sideways swipe moves 現在 → 完成 and back; a short or mostly vertical one does not', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    await inGates().findByText(Q);
    const main = document.querySelector('main')!;
    const swipe = (dx: number, dy: number) => {
      fireEvent.touchStart(main, { touches: [{ clientX: 200, clientY: 300 }] });
      fireEvent.touchEnd(main, { changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
    };
    swipe(-40, 0);
    swipe(-120, 80);
    expect(window.location.hash).toBe('');
    swipe(-120, 10);
    await screen.findByRole('heading', { level: 1, name: '完成' });
    swipe(120, 0);
    await screen.findByRole('heading', { level: 1, name: '現在' });
  });
  it('撞檔 and 停了沒收 fold into one line; opened, it names the file, who is on it, and links the desktop 工作 page', async () => {
    stub({ '/station/mobile.json': json(model()) });
    rich();
    await inGates().findByText(Q);
    const fold = document.querySelector('[data-block="m-blocked"]') as HTMLDetailsElement;
    expect([fold.open, fold.querySelector('summary')!.textContent]).toEqual([false, '1 個檔撞了 · 1 個停了沒收']);
    expect(fold.textContent).toMatch(/lib\/station\.js[\s\S]*設計、發版 都在改[\s\S]*1 個 session 停了沒收/);
    expect(within(fold).getByRole('link', { name: '到桌機 工作 清掉' }).getAttribute('href')).toBe('/?full=1' + hrefOf('work'));
  });
  it('遠端與配對 opens a sheet with the RC sessions, live first, and the pairing section; 關閉 closes it', async () => {
    stub({ '/station/mobile.json': json(model({ rc: { live: [{ id: 'r1', task: '連著的', name: '', machine: 'sh-pro6000' }], ended: [{ id: 'r2', task: '', name: '舊的', machine: 'sh-pro6000' }] } })) });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: '遠端與配對' }));
    await screen.findByText('連著的');
    const sheet = document.querySelector('[data-block="m-remote-sheet"]') as HTMLElement;
    expect(sheet.querySelector('[data-block="m-rc"]')!.textContent).toMatch(/連著的[\s\S]*連著[\s\S]*舊的[\s\S]*已結束/);
    expect(sheet.querySelector('[data-block="m-pair"]')).not.toBeNull();
    fireEvent.click(within(sheet).getByRole('button', { name: '關閉' }));
    expect(document.querySelector('[data-block="m-remote-sheet"]')).toBeNull();
  });
  it('while the first read is out: busy skeletons, and neither list claims to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    mount();
    const gates = document.querySelector('[data-block="m-gates"]')!;
    expect([gates.getAttribute('aria-busy'), gates.querySelectorAll('.m-sk').length]).toEqual(['true', 2]);
    expect(screen.queryByText('沒有人在等你')).toBeNull();
    expect(document.querySelector('[data-block="m-sessions"]')!.textContent).not.toContain('沒有 session 開著');
  });
  it('nothing waiting and nothing open: 沒有人在等你, 沒有 session 開著, and no count on 現在', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [] })) });
    mount();
    await screen.findByText('沒有人在等你');
    expect(screen.getByText('沒有 session 開著。')).toBeTruthy();
    expect(screen.getByRole('link', { name: '現在' }).querySelector('.m-tab-n')).toBeNull();
  });
});
```

5. 在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile — 412px frame, 44px targets, focus rings')` 裡：第 584 行的 `repeat\(4,` 改成 `repeat\(2,`、測試名的 `four columns` 改成 `two columns`；第 589 行的 `['.m-tab', '.m-row']` 改成 `['.m-tab', '.m-row', '.msx-row']`；第 633-648 行那個 `it` 換成：

   In `station-ui/src/components/Mobile.test.tsx`, lines 633-648 become:

```tsx
  it('every control on 現在 and in the remote sheet carries a class that makes it a 44px target', async () => {
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', 'running'));
    stub({ '/station/mobile.json': json(model({ tasks: many, gates: Array.from({ length: 4 }, (_, i) => ({ ...GATE, id: 'g' + i })) })) });
    render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findAllByText(Q);
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    await screen.findByRole('textbox', { name: '8 位配對碼' });
    const tap = ['m-btn', 'm-icon-btn', 'm-tab', 'sd-link', 'm-own', 'm-fold-h', 'mg-card', 'msx-row', 'mqb'];
    const controls = [...document.querySelectorAll('button, a[href], textarea, input, summary')];
    expect(controls.length).toBeGreaterThan(15);
    expect(controls.filter((el) => !tap.some((c) => el.classList.contains(c))).map((el) => el.outerHTML.slice(0, 80))).toEqual([]);
  });
```

6. 在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile — Composer and pairing')` 開頭（第 793 行的 `beforeEach` 換掉）放 `openRemote`，並把下面三個 `it` 換掉：

   In `station-ui/src/components/Mobile.test.tsx`, line 793 becomes:

```tsx
  const openRemote = async () => { mount(); fireEvent.click(await screen.findByRole('button', { name: '遠端與配對' })); };
```

   In `station-ui/src/components/Mobile.test.tsx`, the `it` at lines 939-955 becomes:

```tsx
  it('after a pairing URL paired, leaving 現在 and coming back never posts the spent code again', async () => {
    let paired = false;
    const hits = stub({
      '/station/mobile.json': () => (paired ? json(model())() : text('pair this phone first', 401)()),
      '/station/remote/pair': () => { paired = true; return json({ device: { id: 'd1' } }, 201)(); },
    });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    await hash('#/done');
    await hash('#/');
    await inGates().findByText(Q);
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
    expect(pairBlock()).toBeNull();
  });
```

   In `station-ui/src/components/Mobile.test.tsx`, the `it` at lines 1006-1015 becomes:

```tsx
  it('現在 on a 401 offers the pairing section right under the gates, and again after 完成 and back', async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    await screen.findByText('這支手機還沒配對，或配對失效了。');
    expect([...document.querySelectorAll('main > [data-block]')].slice(0, 2).map((b) => b.getAttribute('data-block'))).toEqual(['m-gates', 'm-pair']);
    await hash('#/done');
    await hash('#/');
    expect(within(pairBlock()).getByRole('button', { name: '掃桌機測站上的 QR' })).toBeTruthy();
  });
```

   In `station-ui/src/components/Mobile.test.tsx`, the `it` at lines 536-543 becomes:

```tsx
  it('an empty 完成 says so; the remote sheet with no RC sessions says so', async () => {
    stub({ '/station/mobile.json': json(model({ done: [] })) });
    window.location.hash = '#/done';
    mount();
    await screen.findByText('48 小時內沒有完成的');
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    expect(await screen.findByText('沒有開過 Remote Control 的 session')).toBeTruthy();
  });
```

   In `station-ui/src/components/Mobile.test.tsx`, the two `it`s at lines 500-527 become:

```tsx
  it('完成 while the first read is out: 讀取中…, and it does not claim to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    window.location.hash = '#/done';
    mount();
    const done = document.querySelector('[data-block="m-done"]')!;
    expect(done.textContent).toContain('讀取中…');
    expect(done.textContent).not.toMatch(/沒有完成的|0 筆/);
  });
  it('完成 on a 500 says when, on a 401 says to pair, and does not claim to be empty', async () => {
    stub({ '/station/mobile.json': text('boom', 500) });
    window.location.hash = '#/done';
    const { unmount } = mount();
    expect((await screen.findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-done"]')!.textContent).not.toMatch(/沒有完成的|0 筆/);
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('這支手機還沒配對');
  });
```

7. 刪掉舊 /m 首頁的測試。**從檔尾往上刪**，行號才不會跑掉（行號是 cd81a774d 的；對不上時照括號裡的名字刪）：

```text
1139-1228  describe('Mobile 現在 — first screen and the three tabs') 整段
1115-1136  it('停止 asks once more, …')
1016-1035  it('overview folds and pairing controls are 44px targets …')
 994-1005  it('phone.json is read only on 首頁: …')
 961       await hash('#/ask');  →  改成  await hash('#/done');
 794-862   it('the composer posts /phone/say …') 到 it('a refused send shows only the reason …')，共五個 it
 865-866, 874-875, 887-888, 898-899, 909-910, 970-971, 981-982
           每一對  window.location.hash = '#/rc';  與下一行  mount();  換成一行  await openRemote();
           （這幾行在刪 794-862 之前的行號；照順序做就要先做這一條再刪 794-862）
 722-790   describe('Mobile 總覽') 裡 'helpers: device names …' 之後的每個 it
 679-706   describe('Mobile 總覽') 裡 FIELDS 那個 it 之後、'helpers: window pace …' 之前的三個 it
 674       beforeEach(() => { window.location.hash = '#/progress'; });
 673       describe 名改成 'Mobile helpers — overview fields, pace, kilo, clash, pairing code, refusals'
 666-668   const order / field / ov
 544-560   it('a hashchange switches the tab, its title and the sections')
 494       '重新連線'  →  '重新連到電腦'
 491       expect(card()).toBeTruthy();  →  expect(document.querySelector('[data-gate="' + GATE.id + '"]')).toBeTruthy();
 398-469   'lists open sessions under 進度 …' 到 'while the first read is out: busy …'，七個 it；432-435（.m-card-opts 換兩行）留著
  86-395   describe('Mobile — F10 手機回 gate') 整段
  58-67    const sheet / card / pass / bodyOf / openSheet / sendGoToPlan
   6       import { HOLD_MS } from '@/lib/answer.js';
```

   正確的順序：先做 865-982 那七對 `#/rc` 的替換與 961，再從 1139 往上依表刪。改完 `grep -n "#/rc'\|#/ask'\|#/progress'\|phone.json\|openSheet\|sendGoToPlan\|card()" station-ui/src/components/Mobile.test.tsx` 應該只剩第 3 步 `tabOf` 那行的 `'#/ask'`、`'#/rc'`、`'#/progress'`，以及 'an already-paired phone opening a pairing URL' 裡沒用到的 `'/station/phone.json'` stub。

8. 跑測試，看它失敗（`dotsOf`、`sessionOf` 等還不存在）：

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx
```

9. 寫 `Mobile.tsx`。第 1-21 行（檔頭說明與 import）換成：

   In `station-ui/src/components/Mobile.tsx`, lines 1-21 become:

```tsx
// station-ui/src/components/Mobile.tsx — /m 手機頁（.fankeel/build/2026-11-19-m-redesign/mockup.html）：只有「現在」「完成」兩個分頁，可以左右滑。
// 現在：gate 卡在最上面、撞檔與停了收成一行、開著的 session 一列一個；點卡或點列進 #/s/<id>，畫 J2 的 MobileSession（對話、回 gate、
// 說一句話、停止都在那一頁）。清單每 5 秒讀 /station/mobile.json；props.data 是 App 讀的 station-data.js，沒配對時是 null。
// 配對與遠端對話清單收在頂列的「遠端與配對」面板（missing-features.md 第 19 列）。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, TouchEvent } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, CircleDashed, CirclePause, CirclePlay, Flag, House, Moon, QrCode, Smartphone, Sun, Timer, X } from 'lucide-react';
import { MobileSession } from '@/components/MobileSession';
import { ScanQr } from '@/components/MobileMedia';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { getJson, postForm } from '@/lib/fetch';
import { codeIn } from '@/lib/scan';
import overviewFields from '../../../lib/overview-fields.json';
import { clock } from '@/lib/live';
import { dur, median } from '@/lib/format';
import { isWaiting, stoppedOf, usd } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { StationData } from '@/lib/route';
import './Mobile.css';
```

10. 在 `station-ui/src/components/Mobile.tsx` 第 31 行的 `Tab` 型別換掉；第 73-85 行（`stateOf` 到 `STATE_WORD`）換成下面這段：

   In `station-ui/src/components/Mobile.tsx`, line 31 becomes:

```tsx
export type Tab = 'home' | 'done' | 'session';
```

   In `station-ui/src/components/Mobile.tsx`, lines 73-85 become:

```tsx
type St = 'gate' | 'run' | 'idle' | 'stuck';
/** 卡住：離開中被停在某個指令，或 away 說它卡住了。 */
export const stateOf = (r: MRow): St => (r.gate || r.state === 'gate' ? 'gate' : r.away?.stuck || r.away?.stopped ? 'stuck' : r.state === 'idle' ? 'idle' : 'run');
/** #/done 是完成；#/s/<id> 與 #/s/<id>/gate（lib/render.js:299 印給手機的 gate 連結）都是那個 session 的頁；其餘（含舊的 #/ask、#/rc、#/quota、#/progress、#/pair/<碼>）都是現在。 */
const SESSION_HASH = /^#\/s\/([^/]+)(?:\/gate)?$/;
export const tabOf = (hash: string): Tab => (hash === '#/done' ? 'done' : SESSION_HASH.test(hash) ? 'session' : 'home');
export const sessionOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m ? decodeURIComponent(m[1]) : null; };
export const sessionHref = (id: string) => '#/s/' + encodeURIComponent(id);
const TABS: { key: 'home' | 'done'; label: string; href: string; Icon: typeof House }[] = [
  { key: 'home', label: '現在', href: '#/', Icon: House }, { key: 'done', label: '完成', href: '#/done', Icon: CircleCheck },
];
const STATE_WORD: Record<St, string> = { gate: '等你', run: '在跑', idle: '停下來', stuck: '卡住' };
const ST_ICON: Record<St, typeof House> = { gate: CirclePause, run: CirclePlay, idle: CircleDashed, stuck: Flag };
/** route 上每一站：走過的 done、現在這站 cur、還沒到的 next；stage 不在 route 上時全部是 next。 */
export const dotsOf = (route: string[], stage: string): Array<'done' | 'cur' | 'next'> => {
  const at = route.indexOf(stage);
  return route.map((_, i) => (at < 0 || i > at ? 'next' : i === at ? 'cur' : 'done'));
};
export const whereOf = (route: string[], stage: string) => {
  const at = route.indexOf(stage);
  return at < 0 ? stage || '—' : stage + ' 第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站';
};
function Dots({ route, stage }: { route: string[]; stage: string }) {
  return <span className="msx-dots" aria-hidden="true">{dotsOf(route, stage).map((d, i) => <span key={i} data-d={d} />)}</span>;
}
function StateIcon({ st }: { st: St }) {
  const Icon = ST_ICON[st];
  return <span className="msx-st" data-state={st} title={STATE_WORD[st]}><Icon aria-hidden="true" /></span>;
}
/** 左右滑換分頁（design.md 版面原則：分頁之間可以左右滑）：橫向至少 SWIPE_PX，且至少是直向的兩倍才算。 */
export const SWIPE_PX = 64;
export const swipeOf = (dx: number, dy: number): 'next' | 'prev' | null => (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy) ? null : dx < 0 ? 'next' : 'prev');
```

11. 在 `station-ui/src/components/Mobile.tsx` 第 91-97 行的 `ReadProblem` 換成：

```tsx
function ReadProblem({ poll }: { poll: Poll<MobileModel> }) {
  if (!poll.error) return null;
  const host = poll.data ? poll.data.host : 'station';
  return poll.error.status === 401
    ? <Problem why="這支手機還沒配對，或配對失效了。" next="在「現在」或右上角的「遠端與配對」掃桌機 設定 › 手機遠端 的 QR，或打 8 位配對碼；配對好這頁會自己接上。" act="重新連到電腦" onRetry={poll.retry} />
    : <Problem why={'連不到電腦：' + host + ' 上次回應在 ' + hhmm(poll.at) + '。'} next={'電腦睡著了，或 station 關了；醒來後這頁會自己接上，卡片照 ' + hhmm(poll.at) + ' 的樣子留著。'} act="重新連到電腦" onRetry={poll.retry} />;
}
```

12. 在 `station-ui/src/components/Mobile.tsx` 第 99-316 行（`GateCard`、`GateSheet`、`Card`、`FIRST_CARDS`、`Gates`、`Sessions`、`ROUTE_POS`、`SPENT`、`NowHead`、`NowTabs`、`Blocked`、`QuotaCard`、`ProgressCard`）整段換成：

```tsx
function GateCard({ g, now }: { g: MGate; now: number }) {
  const left = leftOf(g.until, now);
  const n = g.questions.length;
  const said = g.questions[0]?.question ?? '這個關卡沒有問題可答';
  const when = left > 0 ? '還 ' + leftWords(left) + ' 可以從手機答' : '已交回終端，要在電腦上答';
  return (
    <li><a className="sd-gate m-card mg-card" href={sessionHref(g.id)} data-action="open-session" data-gate={g.id}
      aria-label={'打開「' + g.task + '」的對話：' + said + '（' + whereOf(g.route, g.stage) + (n > 1 ? '，' + n + ' 題' : '') + '，' + when + '）'}>
      <span className="mg-top"><StateIcon st="gate" /><span className="mg-task" dir="auto">{g.task}</span>
        <span className="mg-left">{left > 0 ? <Timer aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}<span className="tabular-nums">{left > 0 ? leftWords(left) : '交回終端'}</span></span></span>
      <span className="m-card-q mg-q" dir="auto">{said}</span>
      <span className="mg-foot"><Dots route={g.route} stage={g.stage} /><span className="mg-stage">{g.stage}</span>{n > 1 && <span className="mg-n">{n} 題</span>}<ChevronRight className="ic-flip mg-go" aria-hidden="true" /></span>
    </a></li>
  );
}

const FIRST_CARDS = 3;
/** 現在最上面：等你的 gate 卡，點了進那個 session 的頁回答（mockup m-gates）。 */
function Gates({ poll, now }: { poll: Poll<MobileModel>; now: number }) {
  const [all, setAll] = useState(false);
  const gates = poll.data ? poll.data.gates : [];
  const head = poll.loading ? <h2 id="mg-h" className="sr-only">等你：讀取中…</h2>
    : !poll.data ? <h2 id="mg-h" className="sr-only">等你</h2>
    : gates.length ? <h2 id="mg-h" className="mg-count">{gates.length} 個 session 在等你</h2>
    : <h2 id="mg-h" className="mg-none"><CircleCheck aria-hidden="true" />沒有人在等你</h2>;
  return (
    <section data-block="m-gates" className="m-sec" aria-labelledby="mg-h" aria-busy={poll.loading || undefined}>
      {head}
      <ReadProblem poll={poll} />
      {poll.loading && <><span className="m-sk m-sk-q" /><span className="m-sk m-sk-card" /></>}
      {gates.length > 0 && <ul className="mg-list">{(all ? gates : gates.slice(0, FIRST_CARDS)).map((g) => <GateCard key={g.id} g={g} now={now} />)}</ul>}
      {gates.length > FIRST_CARDS && <Button variant="outline" className="m-btn m-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : '再顯示 ' + (gates.length - FIRST_CARDS) + ' 張'}</Button>}
    </section>
  );
}

const MAX_ROWS = 8;
/** 開著的 session：一列一個連結，整列點進 session 頁；不原地展開、沒有 ⋮（mockup m-sessions）。 */
function Sessions({ poll, rows, now }: { poll: Poll<MobileModel>; rows: MRow[]; now: number }) {
  const [all, setAll] = useState(false);
  return (
    <section data-block="m-sessions" className="m-sec" aria-labelledby="ms-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="ms-h" className="sd-h2">開著的 session</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{rows.length} 個</span>}</div>
      {poll.loading && <><span className="m-sk" /><span className="m-sk m-sk-short" /><span className="m-sk" /></>}
      {poll.data && rows.length === 0 && <><p className="sd-p">沒有 session 開著。</p><p className="sd-p text-muted-foreground">在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p></>}
      {rows.length > 0 && <ul className="msx-list">{(all ? rows : rows.slice(0, MAX_ROWS)).map((r) => {
        const st = stateOf(r);
        const name = r.task || '未命名的任務';
        const ago = r.updated === null ? '' : '，' + dur(now - r.updated) + '前有動靜';
        return <li key={r.id} className="msx-item" data-state={st}><a className="msx-row" href={sessionHref(r.id)} data-action="open-session" aria-label={name + '：' + STATE_WORD[st] + '，' + whereOf(r.route, r.stage) + ago + '。點開看對話'}>
          <StateIcon st={st} /><span className="msx-main"><span className="ms-name" dir="auto">{name}</span><Dots route={r.route} stage={r.stage} /></span><ChevronRight className="ic-flip msx-go" aria-hidden="true" />
        </a></li>;
      })}</ul>}
      {rows.length > MAX_ROWS && <Button variant="outline" className="m-btn msx-more" data-action="all-sessions" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '只看前 ' + MAX_ROWS + ' 個' : '再顯示 ' + (rows.length - MAX_ROWS) + ' 個'}</Button>}
    </section>
  );
}

/** 撞檔與停了沒收收成一行（missing-features.md 第 1、2、19 列）；點開看哪些檔、誰在改，停了的到桌機 工作 清掉。 */
function Blocked({ clashes, stale }: { clashes: { file: string; tasks: string[] }[]; stale: { count: number; last: string | null } }) {
  if (!clashes.length && !stale.count) return null;
  const said = [clashes.length ? clashes.length + ' 個檔撞了' : '', stale.count ? stale.count + ' 個停了沒收' : ''].filter(Boolean).join(' · ');
  return (
    <details data-block="m-blocked" className="m-fold m-blocked">
      <summary className="m-fold-h" data-action="blocked"><Flag className="m-bad-ink" aria-hidden="true" /><span className="m-fold-n">{said}</span><ChevronRight className="m-fold-i" aria-hidden="true" /></summary>
      <ul className="m-rows m-fold-b">
        {clashes.map((c) => <li key={c.file} className="m-row" data-kind="clash"><code className="m-row-name sd-code" title={c.file}>{c.file}</code><span className="m-row-2" dir="auto">{c.tasks.join('、')} 都在改</span></li>)}
        {stale.count > 0 && <li className="m-row" data-kind="stop"><span className="m-row-name">{stale.count} 個 session 停了沒收</span><span className="m-row-2">最久的 {stale.last ?? '—'} · <a className="sd-link" href={'/?full=1' + hrefOf('work')}>到桌機 工作 清掉</a></span></li>}
      </ul>
    </details>
  );
}
```

13. 在 `station-ui/src/components/Mobile.tsx` 刪掉這幾段（都只有被刪掉的元件在用）：第 360-361 行 `FIVE_MS`、`SEVEN_MS`；第 365-367 行 `signed`、`clamp`、`money`；第 485-601 行 `Stop`、`Meter`、`Meters`、`Counts`、`Fold`、`Overview`。`RcList`（318-332）、`DoneList`（334-347）、`FIELDS`、`MPhone`、`Extra`、`paceOf`、`kilo`、`clashOf`、`deviceName`、`SAY`、`sayRefusal`、`stopWhy`、`stageMedians`、`progressOf`、`quotaLeft`、`kpisOf`、`clashesOf`、`outWords`、`stopSession`、`Pair` 都留著。

14. 在 `station-ui/src/components/Mobile.tsx` 的 `Pair` 之後、`Mobile` 之前加遠端與配對面板，並把第 649-801 行的 `Mobile` 換成下面這個：

```tsx
/** 頂列「遠端與配對」：遠端對話清單與配對這支手機，收在底部面板（missing-features.md 第 19 列）。 */
function RemoteSheet({ poll, onClose, onPaired }: { poll: Poll<MobileModel>; onClose(): void; onPaired(): void }) {
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block="m-remote-sheet" className="m-sheet max-h-[92dvh]">
        <DrawerHeader className="m-sheet-head text-start">
          <div className="m-sheet-top"><Smartphone aria-hidden="true" /><DrawerTitle className="sd-h2 m-sheet-h">遠端與配對</DrawerTitle>
            <Button variant="outline" className="m-icon-btn" data-action="close-sheet" aria-label="關閉" onClick={onClose}><X aria-hidden="true" /></Button></div>
          <DrawerDescription className="sr-only">每台電腦上開過 Remote Control 的 session，與配對這支手機</DrawerDescription>
        </DrawerHeader>
        <div className="m-sheet-body m-remote"><RcList poll={poll} /><Pair auto={null} onPaired={onPaired} /></div>
      </DrawerContent>
    </Drawer>
  );
}

export function Mobile({ data, load, now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const tab = tabOf(hash);
  const sid = sessionOf(hash);
  const go = (h: string) => { window.location.hash = h; };
  // session 頁的資料由 MobileSession 自己讀；回到現在時 usePoll 還留著上一次的清單，不會閃讀取中。
  const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);
  const [remote, setRemote] = useState(false);
  // 網址帶的配對碼只在 mobile.json 回 401 時送一次（舊 /m，assets/station/mobile.js:2071），送過就丟；pairOk 讓「配對好了」留到離開現在為止。
  const [pairCode, setPairCode] = useState(() => codeIn(window.location.hash));
  const [pairOk, setPairOk] = useState(false);
  useEffect(() => setPairOk(false), [tab]);
  const unpaired = list.error?.status === 401;
  const paired = () => {
    if (tabOf(window.location.hash) === 'home') setPairOk(true);
    if (/^#\/pair\//.test(window.location.hash)) go('#/');
    list.retry();
    reload();
  };
  const m = list.data;
  const rows = m ? [...m.stopped, ...m.tasks] : [];
  const waiting = m ? m.gates.length : 0;
  const clashes = clashesOf(data);
  const stale: { count: number; last: string | null } = data ? stoppedOf(data.sessions, now) : { count: 0, last: null };
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onStart = (e: TouchEvent) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; };
  const onEnd = (e: TouchEvent) => {
    const s = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    const to = s && t ? swipeOf(t.clientX - s.x, t.clientY - s.y) : null;
    if (to === 'next' && tab === 'home') go('#/done');
    if (to === 'prev' && tab === 'done') go('#/');
  };
  if (tab === 'session' && sid) return (
    <div className="m-frame">
      {data ? <MobileSession id={sid} data={data} back={() => go('#/')} /> : (
        <div data-block="m-phone" className="m-phone"><main className="m-main">
          <p className="sd-p text-muted-foreground" role="status">{load.error ? '讀不到這個 session：電腦連不上，或這支手機還沒配對。' : '讀取中…'}</p>
          <a className="sd-link" href="#/">回到現在</a>
        </main></div>
      )}
    </div>
  );
  return (
    <div className="m-frame">
      <div data-block="m-phone" className="m-phone">
        <header data-block="m-topbar" className="m-top">
          <h1>{tab === 'done' ? '完成' : '現在'}</h1>
          <span className="m-live" role="status">{list.error ? <><span className="m-live-dot" data-off="" aria-hidden="true" />連不到電腦</> : <><span className="m-live-dot" aria-hidden="true" />電腦連著</>}</span>
          <Button variant="ghost" className="m-icon-btn" data-action="remote" aria-label="遠端與配對" title="遠端與配對" onClick={() => setRemote(true)}><Smartphone aria-hidden="true" /></Button>
          <Button variant="ghost" className="m-icon-btn" data-action="theme" aria-label="切換深淺色" onClick={() => document.documentElement.classList.toggle('dark')}><Sun className="m-theme-light" aria-hidden="true" /><Moon className="m-theme-dark" aria-hidden="true" /></Button>
        </header>
        <main className="m-main m-swipe" onTouchStart={onStart} onTouchEnd={onEnd}>
          {tab === 'home' && <>
            <Gates poll={list} now={now} />
            {(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
            <Blocked clashes={clashes} stale={stale} />
            <Sessions poll={list} rows={rows} now={now} />
          </>}
          {tab === 'done' && <DoneList poll={list} />}
        </main>
        <nav data-block="m-tabbar" className="m-tabs" aria-label="分頁">
          {TABS.map(({ key, label, href, Icon }) => <a key={key} className="m-tab" href={href} data-action={'tab-' + key} aria-current={tab === key ? 'page' : undefined} aria-label={key === 'home' && waiting ? '現在：' + waiting + ' 個在等你' : undefined}>
            <Icon aria-hidden="true" />{label}{key === 'home' && waiting > 0 && <span className="m-tab-n" aria-hidden="true">{waiting}</span>}</a>)}
        </nav>
        {remote && <RemoteSheet poll={list} onClose={() => setRemote(false)} onPaired={() => { list.retry(); reload(); }} />}
      </div>
    </div>
  );
}
```

   `QrCode` 給 `Pair` 用、`postForm` 給 `Pair` 與 `stopSession` 用、`usd` 給 `DoneList` 與 `kpisOf` 用，都還在用。

15. 寫 CSS。`station-ui/src/components/Mobile.css` 第 15 行的 `repeat(4, minmax(0, 1fr))` 改成 `repeat(2, minmax(0, 1fr))`；刪掉第 112-122 行（「現在（mockup.html screen-phone）：KPI 磚…」那段註解到 `button.m-row[data-over] .m-row-name`）；在第 123 行 `@media (prefers-reduced-motion: reduce)` 之前加：

   In `station-ui/src/components/Mobile.css`, before the `prefers-reduced-motion` rule, add:

```css
/* 現在（2026-11-19-m-redesign/mockup.html）：兩個分頁可以左右滑；gate 卡整張是連到 session 頁的連結；session 列一列一個連結，不展開 */
.m-main.m-swipe { touch-action: pan-y; }
.m-tab .m-tab-n { inset-inline-start: calc(50% + 8px); }
.mg-count { margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600; overflow-wrap: anywhere; }
.mg-none { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 16px; line-height: 1.4; font-weight: 600; }
.mg-none svg { inline-size: 20px; block-size: 20px; color: var(--sd-ok); }
.mg-list { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; }
a.mg-card { gap: 8px; color: inherit; text-decoration: none; touch-action: manipulation; user-select: none; }
a.mg-card:active { transform: scale(0.98); transition: transform 120ms ease-out; }
.mg-top, .mg-foot { display: flex; align-items: flex-start; gap: 8px; min-inline-size: 0; }
.mg-foot { align-items: center; }
.mg-task { flex: 1; min-inline-size: 0; font-size: 13px; line-height: 24px; color: var(--muted-foreground); overflow-wrap: anywhere; }
.mg-left { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; padding-block: 4px; font-size: 12px; line-height: 1.3; color: var(--muted-foreground); white-space: nowrap; }
.mg-left svg { inline-size: 14px; block-size: 14px; }
.m-card-q.mg-q { -webkit-line-clamp: 3; line-clamp: 3; }
.mg-stage { font-family: var(--font-mono); font-size: 12px; line-height: 1.5; color: var(--muted-foreground); }
.mg-n { padding-inline: 4px; border-radius: 6px; background: var(--muted); font-size: 12px; line-height: 20px; white-space: nowrap; }
.mg-go, .msx-go { inline-size: 20px; block-size: 20px; flex-shrink: 0; color: var(--muted-foreground); }
.mg-go { margin-inline-start: auto; }
.ic-flip:dir(rtl) { transform: scaleX(-1); }
.msx-list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
.msx-item { padding-block: 4px; border-block-end: 1px solid var(--border); min-inline-size: 0; }
.msx-row { display: flex; align-items: center; gap: 8px; min-block-size: 56px; padding: 8px 4px; border-radius: 6px; color: inherit; text-decoration: none; touch-action: manipulation; user-select: none; }
.msx-row:active { transform: scale(0.97); transition: transform 120ms ease-out; }
@media (hover: hover) and (pointer: fine) { .msx-row:hover { background: var(--muted); } a.mg-card:hover { background: color-mix(in oklch, var(--foreground) 6%, var(--card)); } }
.msx-st { display: inline-grid; place-items: center; flex-shrink: 0; inline-size: 24px; block-size: 24px; border-radius: 6px; }
.msx-st svg { inline-size: 20px; block-size: 20px; }
.msx-st[data-state="gate"] { background: var(--primary); color: var(--primary-foreground); }
.msx-st[data-state="gate"] svg { inline-size: 16px; block-size: 16px; }
.msx-st[data-state="run"] { color: var(--sd-ok); }
.msx-st[data-state="stuck"] { color: var(--destructive); }
.msx-st[data-state="idle"] { color: var(--muted-foreground); }
.msx-main { flex: 1; display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.ms-name { font-size: 14px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.msx-dots { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; min-block-size: 16px; }
.msx-dots > span { inline-size: 8px; block-size: 8px; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--muted-foreground); }
.msx-dots > [data-d="done"] { background: var(--muted-foreground); box-shadow: none; }
.msx-dots > [data-d="cur"] { inline-size: 16px; background: var(--foreground); box-shadow: none; }
[data-state="stuck"] .msx-dots > [data-d="cur"] { background: var(--destructive); }
:is([data-state="gate"], .mg-card) .msx-dots > [data-d="cur"] { background: var(--primary); }
.msx-more { inline-size: 100%; }
/* 讀取中：最後的版面、灰塊代替值，不轉圈（mockup screen-states） */
.m-sk { display: block; block-size: 16px; border-radius: 6px; background: var(--muted); }
.m-sk-short { inline-size: 70%; } .m-sk-q { block-size: 24px; inline-size: 60%; } .m-sk-card { block-size: 136px; border-radius: 10px; }
.m-sheet-h { flex: 1; min-inline-size: 0; }
.m-remote { display: flex; flex-direction: column; gap: 32px; }
```

16. 跑測試看它過，再跑型別檢查：

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx && npm run check
```

17. Commit：

```
cd F:/ymlab/fankeel && git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx && git commit -m "station-ui: /m 只剩現在與完成，gate 卡與 session 列點進 session 頁"
```

## Task 2: 頂列額度鈕與額度面板、離開中那一行、列間距與 305px 換行、session 頁與看檔的樣式

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — `quotaLeft` 多回重置時刻；`paintOf`、`usedOf`、`resetWords`、`awayWords`；頂列 `QuotaButton`、底部 `QuotaSheet`；session 列多一行離開中摘要
- Modify: `station-ui/src/components/Mobile.css` — `.mqb`、`.mqs-*`；`.m-rows` 列間距 16px；`.m-away-sum` 換行；J2 的 session 頁與看檔各區塊（照 `data-block` 掛）的樣式
- Read: `docs/90-agent/plans/2026-11-19-station-redesign-j2-mobile-session.md` — J2 畫的 `data-block` 名字與它掛的屬性（`data-who`、`data-d`、`data-action="stop"` 加 `data-armed`、`aria-pressed`、`data-mode`、`data-variant`）
- Read: `station-ui/src/components/MobileSession.tsx` — 確認上面那些名字真的落地成這樣
- Read: `station-ui/src/components/MobileFiles.tsx` — 同上
- Read: `station-ui/src/lib/route.ts` — `hrefOf('review', …)` 的形狀
- Read: `station-ui/src/lib/format.ts` — `dur`
- Read: `station-ui/src/lib/poll.js` — `Load` 是 `{ loading, hasData, error: { why, next } | null, readAt }`
- Read: `lib/quota.js` — `forecast` 帶 `resets`（7 天重置時刻）、`windows[].end`（5 小時窗結束）
- Read: `.fankeel/build/2026-11-19-m-redesign/mockup.html` — `screen-quota`、`screen-states` 的 m-quota 與 m-quota-sheet
- Test: `station-ui/src/components/Mobile.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `Sessions`、`Mobile` 頂列、`.m-sk`、`.m-sheet-h`；`hrefOf(page, id?, tab?)`（D）；J2 的區塊 `data-block="m-session" | "m-session-head" | "m-chat" | "m-session-bar" | "m-gate-pin" | "m-files" | "m-file-view" | "m-file-blocked"`（J2 計畫；`MobileSession.tsx`、`MobileFiles.tsx` 本身沒有 CSS）
- Produces: `Left` 多 `reset5: number | null`、`reset7: number | null`；`paintOf(used: number | null): 'none' | 'ok' | 'warn' | 'over'`；`usedOf(left: number | null): number | null`；`resetWords(at: number | null, now: number, week: boolean): string`；`awayWords(a: MAway): string`

**Flows:** F3

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 寫會失敗的測試。在 `station-ui/src/components/Mobile.test.tsx` 第 9 行的 import 尾巴（`whereOf` 之後）加上 `awayWords, paintOf, resetWords, usedOf`，第 2 行之後加 `import { dur } from '@/lib/format';`，檔尾加：

   In `station-ui/src/components/Mobile.test.tsx`, at the end of the file, add:

```tsx
describe('Mobile 額度 — 頂列量表與面板（mockup m-quota、m-quota-sheet）', () => {
  const page = (data: StationData | null, load = LOAD) => render(<Mobile data={data} load={load} now={T0} reload={() => {}} />);
  const btn = () => document.querySelector('[data-block="m-topbar"] [data-block="m-quota"]') as HTMLElement;
  const sheet = () => document.querySelector('[data-block="m-quota-sheet"]') as HTMLElement;
  it('helpers: paint lines at 80 and 95, used from left, reset words', () => {
    expect([null, 0, 79, 80, 94, 95].map(paintOf)).toEqual(['none', 'ok', 'ok', 'warn', 'warn', 'over']);
    expect([usedOf(62), usedOf(null)]).toEqual([38, null]);
    const noon = new Date(2026, 10, 18, 12, 0).getTime();
    expect([resetWords(noon + 2 * H, noon, false), resetWords(new Date(2026, 10, 20, 9, 0).getTime(), noon, true), resetWords(null, noon, true)]).toEqual([dur(2 * H) + '後重置', '週五 09:00 重置', '重置時間未知']);
    expect(awayWords({ since: T0, minutes: 37, preanswered: ['survey'], stopped: { kind: 'verify', command: 'npm test' }, stuck: { why: 'lint', run: null, more: 2 } })).toBe('離開中 37 分 · 代答 1 站 · 停在 verify：npm test · 卡住：lint（另 2 個）');
  });
  it('the top bar gauge reads the account in use: 5h used as the number, painted by the higher of 5h and 7d', async () => {
    stub({ '/station/mobile.json': json(model()) });
    page(STN);
    await inGates().findByText(Q);
    expect([btn().textContent, btn().getAttribute('data-paint'), btn().getAttribute('aria-label')]).toEqual(['38%', 'ok', '額度：5 小時用了 38%，7 天用了 65%。點開看何時重置']);
  });
  it('tapping it opens the sheet: each account, 5 小時 and 7 天, what is left, when it resets, when it runs out', async () => {
    stub({ '/station/mobile.json': json(model()) });
    page(STN);
    await inGates().findByText(Q);
    fireEvent.click(btn());
    const text = sheet().textContent!;
    expect(text).toMatch(/帳號 1[\s\S]*使用中[\s\S]*5 小時[\s\S]*用了 38%/);
    expect(text).toContain('剩 62% · ' + dur(2 * H) + '後重置 · 照現在速度' + outWords(T0 + 3 * H, T0));
    expect(text).toMatch(/7 天[\s\S]*用了 65%[\s\S]*剩 35% · 重置時間未知 · 照現在速度/);
    expect(text).toMatch(/帳號 2[\s\S]*剩 100% · 重置時間未知 · 照現在速度重置前用不完/);
    expect(within(sheet()).getByRole('link', { name: '到桌機 回顧 › 花費 看各帳號' }).getAttribute('href')).toBe('/?full=1' + hrefOf('review', undefined, 'spend'));
    fireEvent.click(within(sheet()).getByRole('button', { name: '關閉' }));
    expect(sheet()).toBeNull();
  });
  it('over 95% the gauge turns over and carries an alert mark', async () => {
    const [a, b] = (STN as unknown as { quota: { accounts: object[] } }).quota.accounts;
    const hot = { ...STN, quota: { accounts: [{ ...a, windows: [{ end: T0 + 2 * H, steps: [{ v: 97 }] }] }, b] } } as unknown as StationData;
    stub({ '/station/mobile.json': json(model()) });
    page(hot);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-paint'), btn().querySelector('.mqb-alert')]).toEqual(['over', expect.anything()]);
  });
  it('loading, empty and error: a busy placeholder, a dash that opens 還沒有讀數, an alert that opens 重新讀取額度', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const first = page(null, { ...LOAD, loading: true });
    expect([btn().getAttribute('data-state'), btn().getAttribute('aria-busy')]).toEqual(['loading', 'true']);
    first.unmount();
    const second = page({ sessions: [] } as unknown as StationData);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-state'), btn().textContent]).toEqual(['empty', '–']);
    fireEvent.click(btn());
    expect(sheet().textContent).toContain('還沒有讀數。');
    second.unmount();
    const reload = vi.fn();
    render(<Mobile data={null} load={{ ...LOAD, error: { why: 'boom', next: 'x' } }} now={T0} reload={reload} />);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-state'), btn().getAttribute('aria-label')]).toEqual(['error', '額度讀不到，點開看原因']);
    fireEvent.click(btn());
    fireEvent.click(within(sheet()).getByRole('button', { name: '重新讀取額度' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('a session away from the desk carries one more line saying what happened while away', async () => {
    const away = { since: T0, minutes: 37, preanswered: ['survey'], stopped: { kind: 'verify', command: 'npm-run-a-very-long-command-name-with-no-spaces-at-all' } };
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [row('a1', '離開中的', 'running', { away })] })) });
    mount();
    const line = await screen.findByText(/^離開中 37 分/);
    expect([line.className, line.closest('a')!.getAttribute('aria-label')]).toEqual(['m-away-sum', expect.stringContaining('離開中 37 分 · 代答 1 站 · 停在 verify：npm-run-a-very-long')]);
  });
  it('rows sit 16px apart, the away line wraps at 305px instead of overflowing, the gauge is a 44px target', () => {
    const rule = (sel: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
    expect(rule('.m-rows')).toMatch(/(?<![-\w])gap:\s*16px/);
    expect(rule('.m-rows')).not.toMatch(/(?<![-\w])gap:\s*4px/);
    expect(rule('.m-away-sum')).toMatch(/overflow-wrap:\s*anywhere/);
    expect(rule('.m-away-sum')).toMatch(/min-inline-size:\s*0/);
    expect(rule('.mqb')).toMatch(/min-inline-size:\s*44px;[\s\S]*block-size:\s*44px/);
  });
  it('J2 ships no CSS: its session page and file screens are styled here by data-block (mockup screen-session, mockup-D6)', () => {
    const sels = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()));
    for (const b of ['m-session', 'm-session-head', 'm-chat', 'm-session-bar', 'm-gate-pin', 'm-files', 'm-file-view', 'm-file-blocked']) expect(sels.some((x) => x.includes('[data-block="' + b + '"]')), b).toBe(true);
    const body = (needle: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(needle)).map((m) => m[2]).join(';');
    expect(body('[data-block="m-session"]')).toMatch(/max-inline-size:\s*412px/);
    expect(body('[data-action="stop"][data-armed]')).toMatch(/background:\s*var\(--destructive\)/);
    expect(body('[data-action="stop"][data-armed]')).toMatch(/min-block-size:\s*44px/);
    expect(body('[data-who="user"]')).toMatch(/align-self:\s*flex-end/);
    expect(body('[data-block="m-gate-pin"]')).toMatch(/overflow-y:\s*auto/);
    expect(body('[data-block="m-session-head"] [data-d="cur"]')).toMatch(/inline-size:\s*16px/);
    expect(sels.filter((x) => /^\.sd-/.test(x))).toEqual([]);
  });
});
```

2. 跑測試，看它失敗：

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx
```

3. 在 `station-ui/src/components/Mobile.tsx` 的 lucide import 加上 `Clock`、`Gauge`、`RotateCw`（照字母序），並改 `quotaLeft` 用到的兩個型別與它的 `map`：

   In `station-ui/src/components/Mobile.tsx`, the `QAcc` and `Left` types become:

```tsx
type QAcc = { key: string; windows?: { end: number; steps?: { v: number }[] }[]; forecast?: { at?: number; pct: number | null; out: number | null; resets?: number | null } | null; out5?: number | null };
export type Left = { key: string; name: string; inUse: boolean; left5: number | null; left7: number | null; out5: number | null; out7: number | null; reset5: number | null; reset7: number | null };
```

   In `station-ui/src/components/Mobile.tsx`, inside `quotaLeft`, the returned object becomes:

```tsx
    return { key: a.key, name: '帳號 ' + (i + 1), inUse: a.key === live?.account, left5: remain(used5), left7: remain(a.forecast?.pct), out5: a.out5 ?? null, out7: a.forecast?.out ?? null,
      reset5: w && w.end > now ? w.end : null, reset7: a.forecast?.resets ?? null };
```

4. 在 `station-ui/src/components/Mobile.tsx` 的 `outWords` 之後加額度的小工具與兩個元件：

```tsx
/** 用掉的百分比塗色：95 以上 over、80 以上 warn（與 Pane 的量表同一條線）。 */
export const paintOf = (used: number | null) => (used === null ? 'none' : used >= 95 ? 'over' : used >= 80 ? 'warn' : 'ok');
export const usedOf = (left: number | null) => (left === null ? null : 100 - left);
/** 重置時刻：5 小時窗寫「還多久後重置」，7 天寫「週X HH:MM 重置」。 */
export const resetWords = (at: number | null, now: number, week: boolean) =>
  at === null ? '重置時間未知' : week ? '週' + WEEK[new Date(at).getDay()] + ' ' + clock(at) + ' 重置' : dur(Math.max(0, at - now)) + '後重置';
/** 離開中的 session 在列上多一行：離開多久、代答幾站、停在哪個指令、卡在哪（舊總覽的 away 欄）。 */
export const awayWords = (a: MAway) => ['離開中 ' + a.minutes + ' 分', '代答 ' + a.preanswered.length + ' 站',
  a.stopped ? '停在 ' + a.stopped.kind + '：' + a.stopped.command : '', a.stuck ? '卡住：' + a.stuck.why + (a.stuck.more ? '（另 ' + a.stuck.more + ' 個）' : '') : ''].filter(Boolean).join(' · ');

/** 頂列的額度鈕（mockup m-quota）：數字是使用中帳號 5 小時用掉的；塗色看 5h 與 7d 較高的那個。 */
function QuotaButton({ acc, load, has, onOpen }: { acc: Left | null; load: Load; has: boolean; onOpen(): void }) {
  if (load.loading && !has) return <span data-block="m-quota" className="mqb" data-state="loading" aria-busy="true" aria-label="額度讀取中"><span className="m-sk m-sk-ib" /></span>;
  if (load.error) return <button type="button" data-block="m-quota" className="mqb" data-state="error" data-paint="over" data-action="quota" aria-label="額度讀不到，點開看原因" title="額度" onClick={onOpen}><Gauge aria-hidden="true" /><span className="mqb-alert"><CircleAlert aria-hidden="true" /></span></button>;
  const u5 = usedOf(acc?.left5 ?? null);
  const u7 = usedOf(acc?.left7 ?? null);
  if (u5 === null) return <button type="button" data-block="m-quota" className="mqb" data-state="empty" data-action="quota" aria-label="額度：還沒有讀數，點開看原因" title="額度" onClick={onOpen}><Gauge aria-hidden="true" /><span className="mqb-v">–</span></button>;
  const p = paintOf(Math.max(u5, u7 ?? 0));
  return (
    <button type="button" data-block="m-quota" className="mqb" data-paint={p} data-action="quota" aria-label={'額度：5 小時用了 ' + u5 + '%，7 天用了 ' + (u7 ?? '—') + '%。點開看何時重置'} title="額度" onClick={onOpen}>
      <Gauge aria-hidden="true" /><span className="mqb-v tabular-nums">{u5}%</span>{p === 'over' && <span className="mqb-alert"><CircleAlert aria-hidden="true" /></span>}
    </button>
  );
}
function QuotaWin({ name, used, reset, out }: { name: string; used: number | null; reset: string; out: string | null }) {
  const p = paintOf(used);
  return (
    <div className="mqs-win">
      <p className="mqs-row"><span className="mqs-name">{name}</span><span className="mqs-v tabular-nums" data-paint={p}>{p === 'over' && <CircleAlert aria-hidden="true" />}{used === null ? '—' : '用了 ' + used + '%'}</span></p>
      <span className="m-meter mqs-meter" data-paint={p}><span className="m-meter-bar" aria-hidden="true"><span className="m-meter-fill" style={{ inlineSize: Math.min(100, used ?? 0) + '%' }} /></span></span>
      <p className="mqs-sub"><Clock aria-hidden="true" /><span>{used === null ? '還沒有讀數' : '剩 ' + (100 - used) + '% · ' + reset + (out ? ' · ' + out : '')}</span></p>
    </div>
  );
}
/** 額度面板（mockup m-quota-sheet）：每個帳號的 5 小時與 7 天，剩多少、何時重置、照現在速度何時用完。 */
function QuotaSheet({ rows, load, now, onClose, onRetry }: { rows: Left[]; load: Load; now: number; onClose(): void; onRetry(): void }) {
  const state = load.error ? 'error' : rows.length ? undefined : load.loading ? 'loading' : 'empty';
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block="m-quota-sheet" data-state={state} className="m-sheet max-h-[92dvh]">
        <DrawerHeader className="m-sheet-head text-start">
          <div className="m-sheet-top"><Gauge className="mqs-ic" aria-hidden="true" /><DrawerTitle className="sd-h2 m-sheet-h">額度</DrawerTitle>
            <Button variant="outline" className="m-icon-btn" data-action="close-sheet" aria-label="關閉" onClick={onClose}><X aria-hidden="true" /></Button></div>
          <DrawerDescription className="sr-only">每個帳號 5 小時與 7 天的額度、何時重置</DrawerDescription>
        </DrawerHeader>
        <div className="m-sheet-body mqs" aria-busy={state === 'loading' || undefined}>
          {state === 'error' && <div className="m-problem" role="alert"><p className="sd-p font-medium">額度讀不到：上次讀到是 {hhmm(load.readAt)}。</p><p className="sd-p text-muted-foreground">數字可能已經變了；電腦醒著時再讀一次。</p>
            <Button variant="outline" className="m-btn" data-action="retry" onClick={onRetry}><RotateCw aria-hidden="true" />重新讀取額度</Button></div>}
          {state === 'loading' && <><span className="m-sk m-sk-q" /><span className="m-sk" /><span className="m-sk m-sk-short" /></>}
          {state === 'empty' && <><p className="sd-p">還沒有讀數。</p><p className="sd-p text-muted-foreground">電腦上的 session 跑過一輪，這裡就有 5 小時與 7 天的數字。</p></>}
          {rows.map((a) => (
            <section key={a.key} className="mqs-acc-b" aria-label={a.name}>
              <p className="mqs-acc">{a.name}{a.inUse && <span className="m-state" data-state="run">使用中</span>}</p>
              <QuotaWin name="5 小時" used={usedOf(a.left5)} reset={resetWords(a.reset5, now, false)} out={a.out5 === null ? '照現在速度重置前用不完' : '照現在速度' + outWords(a.out5, now)} />
              <QuotaWin name="7 天" used={usedOf(a.left7)} reset={resetWords(a.reset7, now, true)} out={a.out7 === null ? null : '照現在速度' + outWords(a.out7, now)} />
            </section>
          ))}
          {rows.length > 0 && <a className="sd-link" href={'/?full=1' + hrefOf('review', undefined, 'spend')}>到桌機 回顧 › 花費 看各帳號</a>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
```

5. 在 `station-ui/src/components/Mobile.tsx` 的 `Sessions` 裡，`const ago = …` 之後加 `away`，`aria-label` 與 `msx-main` 換成帶離開中那一行的版本：

   In `station-ui/src/components/Mobile.tsx`, inside `Sessions`' row map, after `const ago = …`, add:

```tsx
        const away = r.away ? '，' + awayWords(r.away) : '';
```

   In `station-ui/src/components/Mobile.tsx`, inside `Sessions`, the row's `<li>` becomes:

```tsx
        return <li key={r.id} className="msx-item" data-state={st}><a className="msx-row" href={sessionHref(r.id)} data-action="open-session" aria-label={name + '：' + STATE_WORD[st] + '，' + whereOf(r.route, r.stage) + ago + away + '。點開看對話'}>
          <StateIcon st={st} /><span className="msx-main"><span className="ms-name" dir="auto">{name}</span><Dots route={r.route} stage={r.stage} />{r.away && <span className="m-away-sum" dir="auto">{awayWords(r.away)}</span>}</span><ChevronRight className="ic-flip msx-go" aria-hidden="true" />
        </a></li>;
```

6. 在 `station-ui/src/components/Mobile.tsx` 的 `Mobile` 裡掛上額度：`const [remote, setRemote] = useState(false);` 之後加 `quota` 狀態與帳號；頂列在「遠端與配對」鈕之前放 `QuotaButton`；`{remote && <RemoteSheet …/>}` 之後放 `QuotaSheet`：

   In `station-ui/src/components/Mobile.tsx`, after `const [remote, setRemote] = useState(false);`, add:

```tsx
  const [quota, setQuota] = useState(false);
  const accounts = quotaLeft(data, now);
```

   In `station-ui/src/components/Mobile.tsx`, in the header, before the `data-action="remote"` button, add:

```tsx
          <QuotaButton acc={accounts[0] ?? null} load={load} has={data !== null} onOpen={() => setQuota(true)} />
```

   In `station-ui/src/components/Mobile.tsx`, after `{remote && <RemoteSheet … />}`, add:

```tsx
        {quota && <QuotaSheet rows={accounts} load={load} now={now} onClose={() => setQuota(false)} onRetry={reload} />}
```

7. 寫 CSS。`station-ui/src/components/Mobile.css` 第 28 行尾巴的 `.m-rows { gap: 4px; }` 刪掉（同一行前面 `.m-cards, .m-rows { … gap: 16px; … }` 留著，列間距就是 16px）；在 Task 1 加的 `.m-remote` 那行之後加：

   In `station-ui/src/components/Mobile.css`, after the `.m-remote` rule, add:

```css
/* 離開中那一行：指令常是一長串沒有空白的字，305px 寬時要能在任何地方斷行 */
.m-away-sum { display: block; min-inline-size: 0; overflow-wrap: anywhere; line-height: 1.5; }
/* 額度（mockup m-quota、m-quota-sheet）：頂列一個量表鈕，點開底部面板看每個帳號的 5 小時與 7 天 */
.mqb { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-inline-size: 44px; block-size: 44px; padding-inline: 8px; flex-shrink: 0; border: 0; border-radius: 6px; background: transparent; color: var(--foreground); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; touch-action: manipulation; user-select: none; }
.mqb svg { inline-size: 20px; block-size: 20px; } .mqb .mqb-alert svg { inline-size: 16px; block-size: 16px; }
.mqb:active { transform: scale(0.97); transition: transform 120ms ease-out; }
.mqb-v { min-inline-size: 3ch; text-align: start; } .mqb-alert { display: inline-flex; }
.mqb[data-paint="warn"] { color: var(--m-warn); } .mqb[data-paint="over"] { color: var(--destructive); } .mqb[data-state="empty"] { color: var(--muted-foreground); }
.m-sk-ib { inline-size: 48px; block-size: 24px; }
.mqs { display: flex; flex-direction: column; gap: 24px; } .mqs-ic { color: var(--muted-foreground); }
.mqs-acc-b { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.mqs-win { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.mqs-acc { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 13px; font-weight: 600; line-height: 1.4; }
.mqs-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0; }
.mqs-name { font-size: 14px; font-weight: 500; }
.mqs-v { display: inline-flex; align-items: center; gap: 4px; font-size: 16px; font-weight: 600; white-space: nowrap; }
.mqs-v svg, .mqs-sub svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; }
.mqs-v[data-paint="warn"] { color: var(--m-warn); } .mqs-v[data-paint="over"] { color: var(--destructive); }
.m-meter.mqs-meter { grid-template-columns: minmax(0, 1fr); }
.mqs-sub { display: flex; align-items: flex-start; gap: 8px; margin: 0; font-size: 13px; line-height: 1.7; color: var(--muted-foreground); overflow-wrap: anywhere; }
.mqs-sub > svg { margin-block-start: 4px; } .mqs-sub > span { min-inline-size: 0; }
```

8. J2 的 session 頁與看檔沒有自己的 CSS（J2 計畫的 Global Constraints 與它 notes 第 5 條），細部樣式照 mockup.html 的 `screen-session`、`screen-session-gate` 與 mockup-D6 掛在 `data-block` 上。先照 Risks 的 grep 對一次名字，再在 `station-ui/src/components/Mobile.css` 的 `.mqs-sub` 那兩行之後加：

   In `station-ui/src/components/Mobile.css`, after the `.mqs-sub` rules, add:

```css
/* session 頁與看檔（J2 的 MobileSession、MobileFiles 沒有 CSS 檔；mockup.html screen-session、screen-session-gate，mockup-D6）。只蓋 mockup 定了的屬性，版面其餘是 J2 的 Tailwind 類 */
:is([data-block="m-session"], [data-block="m-files"], [data-block="m-file-view"], [data-block="m-file-blocked"]) { inline-size: 100%; max-inline-size: 412px; margin-inline: auto; background: var(--background); color: var(--foreground); font-size: 14px; line-height: 1.7; }
:is([data-block="m-session"], [data-block="m-files"], [data-block="m-file-view"], [data-block="m-file-blocked"]) :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
[data-block="m-session-head"] { gap: 8px; min-block-size: 60px; padding-inline: 4px 16px; }
[data-block="m-session-head"] h1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; overflow-wrap: normal; }
[data-block="m-session-head"] [data-d] { inline-size: 8px; block-size: 8px; border-radius: 999px; background: transparent; opacity: 1; box-shadow: inset 0 0 0 1px var(--muted-foreground); }
[data-block="m-session-head"] [data-d="done"] { background: var(--muted-foreground); box-shadow: none; }
[data-block="m-session-head"] [data-d="cur"] { inline-size: 16px; background: var(--foreground); box-shadow: none; }
[data-block="m-chat"] { gap: 8px; padding: 16px; overscroll-behavior: contain; margin: 0; list-style: none; }
[data-block="m-chat"] > :first-child { margin-block-start: auto; }
[data-block="m-chat"] [data-who] { max-inline-size: 85%; min-inline-size: 0; padding: 8px 16px; border-radius: 10px; }
[data-block="m-chat"] [data-who="user"] { align-self: flex-end; border-end-end-radius: 4px; background: color-mix(in oklch, var(--foreground) 14%, var(--background)); }
[data-block="m-chat"] [data-who="ai"] { align-self: flex-start; border-end-start-radius: 4px; background: color-mix(in oklch, var(--foreground) 6%, var(--background)); }
[data-block="m-session-bar"] { flex-shrink: 0; display: flex; flex-direction: column; gap: 8px; padding-block-end: max(8px, env(safe-area-inset-bottom)); background: var(--background); }
[data-block="m-session-bar"] [data-action="stop"]:not([data-armed]) { color: var(--muted-foreground); }
[data-block="m-session-bar"] [data-action="stop"][data-armed] { min-block-size: 44px; padding-inline: 16px; border: 0; border-radius: 6px; background: var(--destructive); color: var(--background); font-weight: 600; }
@media (pointer: coarse) { [data-block="m-session-bar"] .m-icon-btn { inline-size: 48px; block-size: 48px; } }
[data-block="m-gate-pin"] { flex-shrink: 0; display: flex; flex-direction: column; gap: 16px; max-block-size: 64dvh; overflow-y: auto; overscroll-behavior: contain; padding: 16px; border-block-start: 1px solid var(--border); border-radius: 10px 10px 0 0; background: var(--card); color: var(--card-foreground); }
[data-block="m-gate-pin"] .m-btn[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--foreground); font-weight: 600; }
[data-block="m-gate-pin"] legend, [data-block="m-gate-pin"] .m-btn { overflow-wrap: anywhere; white-space: normal; block-size: auto; }
[data-block="m-files"] .m-row { min-block-size: 56px; }
[data-block="m-file-view"] [aria-pressed="true"] { background: var(--muted); color: var(--foreground); }
[data-block="m-file-view"] nav, [data-block="m-file-blocked"] > div:last-child { padding-block-end: max(8px, env(safe-area-inset-bottom)); }
[data-block="m-file-blocked"][data-variant] svg { color: var(--muted-foreground); }
```

9. 跑測試看它過，再跑型別檢查：

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx && npm run check
```

10. Commit：

```
cd F:/ymlab/fankeel && git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx && git commit -m "station-ui: /m 額度收進頂列量表與面板，列間距 16px，離開中那一行 305px 換行，session 頁與看檔的樣式"
```

## Coverage

| promise | task |
|---|---|
| 分頁只剩「現在」「完成」；gate 卡在現在最上面，點卡進該 session 的聊天；session 列點進完整 session 頁；額度移到頁頂一條點開；自由輸入都有麥克風；停止要按兩次。 | Task 1（兩個分頁、gate 卡置頂連進 `#/s/<id>`、session 列連進 `MobileSession`）、Task 2（頂列額度鈕點開面板；session 頁停止第二下的紅鈕樣式 `[data-action="stop"][data-armed]`）；「自由輸入都有麥克風」「停止要按兩次」的行為畫在 session 頁，是 J2 `MobileSession` 的，J1 的 /m 現在頁不再有自由輸入或停止鈕 — 見 notes 第 1 條 |
| `.m-rows` 列間距 16px；`.m-away-sum` 在 305px 寬時換行不破版。 | Task 2 |
