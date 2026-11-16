---
status: design-intent
last_verified: 2026-11-17
---

# J1 settings — station v2 設定頁 Implementation Plan

**Goal:** 用 React 重寫 `#/settings`：配對手機、已配對的手機、手機等多久、另一台電腦、介面語言都是改了就存；專案設定那一段放 J2 的 `ProfileSetup`。功能對齊舊版 `remote-card.js` 與 `settings-page.js` 的機器設定，畫面照 mockup-F9.html。
**Architecture:** `station-ui/src/lib/settings.ts` 放純函式：機器層的現值、`phone.hold` 的驗證、手機遠端與 peer 的資料形狀、剛配好那支手機的判定，和機器層一鍵一值的 `POST /profile`。`Settings.tsx` 是 A 組 `PageProps` 的頁元件，由上而下是「手機 /m」、J2 的 `ProfileSetup`、「介面語言」三段，只透過 A 組的 `fetch.ts` 呼叫 `scripts/station.js:979-1150` 與 `:1348` 的現有端點，伺服端一行不改。prose 編輯器不放在這頁（Gate 決定第一條，H 組在 F7 做）。「詳細設定」23 題的連結不放：v2 沒有可連的頁，索引「目前沒有組的功能」已記下這個缺口。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、Tailwind 4.3.5、lucide-react 1.72.0、`@/components/ui/button`（shadcn）
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 沒有 `CLAUDE.md`；慣例寫在 `CONTRIBUTING.md`。`lib/` 是純函式，可以直接拿來測。不加新依賴：`CONTRIBUTING.md` 的 Issue first 那節說，新依賴要先開 issue。`station-ui/package.json` 的 devDependencies 全部釘死版本，本組一個都不加。
- 指令只有三個（`station-ui/package.json`）：`npm run check` 跑 `tsc --noEmit`，`npm test` 跑 `vitest run`，`npm run build` 跑 `vite build`。本組做完時 `npm run check` 和 `npm test` 都要綠。`npm run build` 只有 W 組能跑，它寫的是 `assets/station-v2/`，本組不能跑。
- A 組做完後 vitest 收 `src/**/*.test.{ts,tsx}`（索引共用介面 `station-ui/vite.config.ts` 列），環境 jsdom，setup 檔 `./src/vitest-setup.ts`。單檔測試的跑法是 `cd station-ui && npx vitest run <file>`。
- `tsconfig.json`：`strict: true`、`allowJs: true`、路徑別名 `@/*` → `./src/*`、`jsx: react-jsx`。`.js` 模組（`@/lib/model.js`）用 JSDoc 型別，import 時帶 `.js` 副檔名。
- 介面文字一律繁體中文，照 mockup 的字句寫。間距只用 4/8/16/24/32/48（mockup-F9.html:9）。顏色只用 app.css 的 token，加上 A 組 `index.css` 補的 `--sd-ok`、`--sd-muted-ink`、`--sd-warn`。這頁的樣式全部放在 `station-ui/src/components/Settings.css`，由 `Settings.tsx` import，不改 `index.css`（索引共用介面 `station-ui/src/index.css` 列）。
- 每個 POST 都要帶 `nonce`。值是 station-data.js 的 `nonce`（`lib/station.js:1252`），由 A 組的 `StationData.nonce` 帶進來。`scripts/station.js:587` 不收沒有 nonce 的表單。
- `POST /profile`（`scripts/station.js:1348-1385`）：本組只寫 `scope=machine`，一次一對 `key`/`value`，值是空字串就是 unset；一對不重複，所以用 A 組的 `postForm`。專案層與成對重複的寫法是 J2 的事。
- `phone.hold` 是 1 到 1800 的秒數，內建 1800（`lib/profile.js:51`）。`ui.lang` 只收 `zh` 和 `en`（`lib/profile.js:120`）。`station.remote` 是 `true` 或 `false`（`lib/profile.js:63`）。這三個鍵只寫在機器層（`assets/station/settings-page.js:160` 的 `MACHINE`）。
- `GET /station/remote` 回 `{ on, active, url, dnsName, warning, code, until, pairUrl, devices: [{ id, name, paired, seen }] }`（`scripts/station.js:979-992`，`lib/remote.js:147`）。配對成功時伺服端會清掉 code，下一次讀到的是新 code（`lib/remote.js:120`）。`POST /station/remote/revoke` 解除後沒有辦法還原（`scripts/station.js:1007-1011`）。
- 專案設定那一段只放 J2 的 `ProfileSetup(props: { data: StationData | null; nonce?: string; reload(): void })`（索引共用介面 `ProfileSetup.tsx` 列），本組不寫專案設定的任何邏輯。
- 每個 Dispatch 行都是 `implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)`。
- 每頁的 vitest 要斷言 flow 表那一格的 `data-action` 在畫面上，按下之後畫面變成 done when 那一格（索引共用介面「頁元件」列）。F9 的 done when 是：顯示「已配對」，`data-action="pair"`。

## Risks

- A 組的 `route.ts`、`fetch.ts` 這組開工時還沒寫好，或者形狀和索引寫的不一樣。這條影響 Task 1–2。每個 Task 開工前先打開那兩個檔，對 `PageProps`、`StationData`、`parseRoute`、`Got`、`getJson`、`postForm` 的簽名；和索引 `## 共用介面` 不一致就停手回報。
- J2 的 `ProfileSetup.tsx` 還沒寫好，或匯出的 props 不是 `{ data; nonce?; reload }`。這條影響 Task 2。Task 2 第一步先打開 `station-ui/src/components/ProfileSetup.tsx` 對簽名；檔案不在或不一致就停手回報。Settings 的測試用 `vi.mock` 換掉它，所以 J2 的內部行為不影響本組測試。
- 頁內錨點 `#st-phone`、`#st-profile`、`#st-lang` 會被 hash 路由當成一個新路由，`parseRoute` 解成 home。這條影響 Task 2：錨點一律 `preventDefault` 再 `scrollIntoView`，不讓 hash 變動；`#st-profile` 的 id 放在本組包住 `ProfileSetup` 的那個元素上，不依賴 J2 的 id。
- lucide-react 1.72.0 的圖示名稱要逐個確認：`Check`、`CircleCheck`、`Clock`、`Copy`、`Monitor`、`RefreshCw`、`Smartphone`、`ChevronRight`。寫 plan 時 `station-ui/node_modules` 還不存在，無法查。這條影響 Task 2：先跑 `cd station-ui && npm ci`，再到 `node_modules/lucide-react/dist/lucide-react.d.ts` 找這些名字；有一個找不到就換成同一個圖形的現名。
- 用 fake timers 時，async 的 fetch mock 和 `waitFor` 可能卡住不動。這條影響 Task 2：一律用 `vi.useFakeTimers({ shouldAdvanceTime: true })`，推時間用 `await act(() => vi.advanceTimersByTimeAsync(ms))`。
- 「已配對」是用輪詢偵測的：QR 顯示期間每 3 秒讀一次 `GET /station/remote`，裝置清單裡多出一個沒見過的 id，就是剛配好的那支手機。不另開推播端點。這條影響 Task 2。

## Task 1: settings.ts — 機器設定的現值與寫入、手機與 peer 的形狀

**Files:**
- Modify: `station-ui/src/lib/settings.ts` — 新檔：`machineOf`/`mval`、`holdOk`、`newDevice`、`peersOf`、`clock`、`saveMachine` 與型別
- Read: `assets/station/settings-page.js` — `MACHINE`（:160），原檔不改
- Read: `lib/mobile.js` — `/station/mobile.json` 的 `machines` 列（:140-147），用來讀 peer
- Read: `station-ui/src/lib/route.ts` — A 組的 `StationData`
- Read: `station-ui/src/lib/fetch.ts` — A 組的 `Got<T>`、`postForm`
- Test: `station-ui/src/lib/settings.test.ts`

**Interfaces:**
- Consumes: `StationData`（`@/lib/route`）；`Got<T>`、`postForm(url, fields, fetchImpl?)`（`@/lib/fetch`）
- Produces: `machineOf(data: StationData | null): Record<string, unknown>`、`mval(m: Record<string, unknown>, k: string): string`、`holdOk(v: string): boolean`、`type MachineKey = 'phone.hold' | 'ui.lang' | 'station.remote'`、`saveMachine(k: MachineKey, v: string, nonce: string, fetchImpl?: typeof fetch): Promise<Got<string>>`、`type Device = { id: string; name: string; paired: number; seen: number }`、`type Remote`、`newDevice(before: Device[], after: Device[]): Device | null`、`type Peer = { name: string; dnsName: string; paired: boolean }`、`peersOf(mobile: unknown): Peer[]`、`clock(ms: number | null): string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 寫會失敗的測試。在 `station-ui/src/lib/settings.test.ts` 寫：

   ```ts
   // station-ui/src/lib/settings.test.ts — F9 設定頁的純函式：機器層現值、phone.hold、手機與 peer、機器層 POST /profile。
   import { describe, expect, it, vi } from 'vitest';
   import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from './settings';

   describe('settings', () => {
     it('reads the machine values as strings; nothing loaded is an empty machine', () => {
       const m = machineOf({ sessions: [], profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh', tags: ['a', 'b'] } } } });
       expect([mval(m, 'phone.hold'), mval(m, 'ui.lang'), mval(m, 'tags'), mval(m, 'station.remote')]).toEqual(['600', 'zh', 'a,b', '']);
       expect(machineOf(null)).toEqual({});
     });
     it('phone.hold takes whole seconds from 1 to 1800', () => {
       expect(['1', '1800', '0', '1801', '9.5', ''].map(holdOk)).toEqual([true, true, false, false, false, false]);
     });
     it('the new device is the one not seen before; peers leave out this machine', () => {
       const d = (id: string, paired: number) => ({ id, name: id, paired, seen: paired });
       expect(newDevice([d('a', 1)], [d('a', 1), d('b', 2)])?.id).toBe('b');
       expect(newDevice([d('a', 1)], [d('a', 1)])).toBeNull();
       expect(peersOf({ machines: [{ me: true, name: 'desk', url: null }, { name: 'lab-pc', url: 'https://Lab-PC.tail1234.ts.net/m', state: 'unpaired' }, { name: 'nas', url: 'https://nas.tail1234.ts.net/m', state: 'on' }] }))
         .toEqual([{ name: 'lab-pc', dnsName: 'lab-pc.tail1234.ts.net', paired: false }, { name: 'nas', dnsName: 'nas.tail1234.ts.net', paired: true }]);
       expect(peersOf(null)).toEqual([]);
     });
     it('clock shows hours and minutes, a dash when there is no time', () => {
       expect([clock(new Date(2026, 10, 17, 9, 5).getTime()), clock(null)]).toEqual(['09:05', '—']);
     });
     it('saveMachine posts one key/value on the machine scope with the nonce, and says why a refusal failed', async () => {
       const ok = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'written\n' }) as Response);
       expect(await saveMachine('phone.hold', '900', 'n1', ok)).toEqual({ ok: true, data: 'written\n' });
       const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
       const body = init.body as URLSearchParams;
       expect([url, init.method, body.get('nonce'), body.get('scope'), body.get('project'), body.getAll('key'), body.getAll('value')])
         .toEqual(['/profile', 'POST', 'n1', 'machine', null, ['phone.hold'], ['900']]);
       const no = vi.fn(async () => ({ ok: false, status: 400, text: async () => 'not a profile key/value: ui.lang=fr\nmore' }) as Response);
       expect(await saveMachine('ui.lang', 'fr', 'n1', no)).toEqual({ ok: false, status: 400, why: 'not a profile key/value: ui.lang=fr' });
     });
   });
   ```

2. 跑一次，確認它失敗（`./settings` 還不存在）：

   ```
   cd station-ui && npx vitest run src/lib/settings.test.ts
   ```

3. 寫實作。在 `station-ui/src/lib/settings.ts` 寫：

   ```ts
   // station-ui/src/lib/settings.ts — F9 設定頁的手機 /m 與機器設定（mockup-F9.html）。專案設定在 J2 的
   // ProfileSetup，這裡只有機器層的三個鍵（assets/station/settings-page.js:160 的 MACHINE）。
   import { postForm } from '@/lib/fetch';
   import type { Got } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';

   type Box = { values?: Record<string, unknown> };
   /** station-data.js 的 profiles.machine（lib/station.js:1173）：這台機器合併後的值。 */
   export function machineOf(data: StationData | null): Record<string, unknown> {
     const p = data?.profiles as { machine?: Box } | undefined;
     return p?.machine?.values ?? {};
   }
   export function mval(m: Record<string, unknown>, k: string): string {
     const v = m[k];
     return v == null ? '' : Array.isArray(v) ? v.join(',') : String(v);
   }
   export const holdOk = (v: string): boolean => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1800;

   export type MachineKey = 'phone.hold' | 'ui.lang' | 'station.remote';
   /** 機器層一鍵一值的 POST /profile（scripts/station.js:1348）；空字串是 unset。 */
   export function saveMachine(k: MachineKey, v: string, nonce: string, fetchImpl?: typeof fetch): Promise<Got<string>> {
     return postForm('/profile', { nonce, scope: 'machine', key: k, value: v }, fetchImpl);
   }

   export type Device = { id: string; name: string; paired: number; seen: number };
   export type Remote = { on: boolean; active: boolean; url: string | null; dnsName: string | null; warning: string | null; code: string | null; until: number | null; pairUrl: string | null; devices: Device[] };
   /** 剛配好的那支：after 裡 before 沒有的，配對時間最新的一支。 */
   export function newDevice(before: Device[], after: Device[]): Device | null {
     const had = new Set(before.map((d) => d.id));
     return after.filter((d) => !had.has(d.id)).sort((a, b) => b.paired - a.paired)[0] ?? null;
   }
   export type Peer = { name: string; dnsName: string; paired: boolean };
   type Machine = { me?: boolean; name?: string; url?: unknown; state?: string };
   /** /station/mobile.json 的 machines（lib/mobile.js:140）：這台以外的每一台；dnsName 從 url 讀。 */
   export function peersOf(mobile: unknown): Peer[] {
     const ms = (mobile as { machines?: Machine[] } | null)?.machines;
     return (Array.isArray(ms) ? ms : []).flatMap((m) => {
       if (!m || m.me || typeof m.url !== 'string') return [];
       try {
         const dns = new URL(m.url).hostname.toLowerCase();
         return [{ name: String(m.name || dns.split('.')[0]), dnsName: dns, paired: m.state !== 'unpaired' }];
       } catch {
         return [];
       }
     });
   }
   export function clock(ms: number | null): string {
     if (ms == null || !Number.isFinite(ms)) return '—';
     const d = new Date(ms);
     return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
   }
   ```

4. 再跑一次，確認通過；接著跑型別檢查：

   ```
   cd station-ui && npx vitest run src/lib/settings.test.ts && npm run check
   ```

5. Commit：`feat(station-ui): settings.ts — F9 機器設定與手機配對的純函式`

## Task 2: Settings.tsx — 頁面、手機 /m（開關、配對 QR、已配對的手機、等多久、另一台電腦）、專案設定段、介面語言

**Flows:** F9

**Files:**
- Modify: `station-ui/src/components/Settings.tsx` — 新檔：`Settings` 頁元件，手機 /m 段、J2 的 `ProfileSetup` 段、介面語言段
- Modify: `station-ui/src/components/Settings.css` — 新檔：頁面骨架與手機、語言兩段的樣式
- Read: `station-ui/src/lib/settings.ts` — Task 1 的 `machineOf`、`mval`、`holdOk`、`newDevice`、`peersOf`、`clock`、`saveMachine` 與型別
- Read: `station-ui/src/components/ProfileSetup.tsx` — J2 的 `ProfileSetup`，只對簽名
- Read: `station-ui/src/lib/route.ts` — A 組的 `PageProps`、`parseRoute`
- Read: `station-ui/src/lib/fetch.ts` — A 組的 `getJson`、`postForm`
- Read: `station-ui/src/lib/model.js` — `dayOf`、`agoLabel`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`，variant 有 `default` 與 `outline`，size 有 `sm`
- Read: `assets/station/remote-card.js` — 舊手機遠端卡的狀態與字句（:117-134、:174-197），原檔不改
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F9.html` — `settings-phone`、`phone-qr`、`phone-devices`、`phone-hold`、`phone-peers`、`settings-lang` 幾個區塊（:599-661）與它的行為（:1085-1180）
- Read: `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` — 確認圖示名存在（station-ui 在 e9a7cd3e7 沒有 node_modules，先 `npm ci`）
- Test: `station-ui/src/components/Settings.test.tsx`

**Interfaces:**
- Consumes: `PageProps`、`parseRoute`、`StationData`（`@/lib/route`）；`getJson<T>(url)`、`postForm(url, fields)`（`@/lib/fetch`）；`ProfileSetup(props: { data: StationData | null; nonce?: string; reload(): void })`（`@/components/ProfileSetup`，J2）；Task 1 的 `machineOf`、`mval`、`holdOk`、`newDevice`、`peersOf`、`clock`、`saveMachine`、`type MachineKey`、`type Device`、`type Peer`、`type Remote`
- Produces: `export function Settings(props: PageProps): JSX.Element`（`station-ui/src/components/Settings.tsx`，索引「頁元件」列，W 組 import）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 打開 `station-ui/src/components/ProfileSetup.tsx`，確認它匯出 `ProfileSetup`，props 是 `{ data: StationData | null; nonce?: string; reload(): void }`；不是就停手回報（Risks 第二條）。

2. 寫會失敗的測試。在 `station-ui/src/components/Settings.test.tsx` 寫：

   ```tsx
   // station-ui/src/components/Settings.test.tsx — F9 設定頁：配對手機到「已配對」、解除配對有 8 秒可復原、
   // 機器的設定改了就存、另一台電腦用代碼配對、這頁沒有 prose 編輯器、專案設定段交給 J2 的 ProfileSetup。
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import { Settings } from './Settings';
   import { parseRoute } from '@/lib/route';
   import type { PageProps } from '@/lib/route';

   // J2 的 ProfileSetup 換成替身：本組只斷言它拿到 data、nonce、reload，並放在手機段與語言段之間。
   vi.mock('@/components/ProfileSetup', async () => {
     const { createElement: h } = await import('react');
     return {
       ProfileSetup: (p: { data: { nonce?: string } | null; nonce?: string; reload(): void }) =>
         h('div', { 'data-block': 'profile-stub' }, h('span', null, 'nonce=' + p.nonce + ' data=' + (p.data?.nonce ?? 'none')), h('button', { type: 'button', onClick: p.reload }, 'stub-reload')),
     };
   });

   const LOAD = { loading: false, hasData: true, error: null, readAt: 1 };
   const DATA = { sessions: [], nonce: 'n1', profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh' } }, projects: {} } };
   const DEV = (id: string, name: string) => ({ id, name, paired: new Date(2026, 10, 2).getTime(), seen: Date.now() });
   const REMOTE = { on: true, active: true, url: 'https://desk.tail1234.ts.net/', dnsName: 'desk.tail1234.ts.net', warning: null, code: 'K7Q4MZ2P', until: Date.now() + 600000, pairUrl: null, devices: [DEV('a', 'iPhone')] };
   const NOPEERS = { '/station/mobile.json': [{ body: { machines: [] } }] };
   type Reply = { status?: number; body: unknown };
   let calls: { url: string; body: URLSearchParams | null }[] = [];
   function serve(table: Record<string, Reply[]>) {
     calls = [];
     vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
       calls.push({ url: String(url), body: (init?.body as URLSearchParams) ?? null });
       const q = table[String(url).split('?')[0]] ?? [{ status: 404, body: 'no such route' }];
       const r = q.length > 1 ? q.shift()! : q[0];
       const text = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
       return { ok: (r.status ?? 200) < 300, status: r.status ?? 200, text: async () => text, json: async () => JSON.parse(text) } as Response;
     }));
   }
   const draw = (over: Partial<PageProps> = {}) => render(<Settings data={DATA} load={LOAD} now={Date.now()} route={parseRoute('#/settings')} go={vi.fn()} reload={vi.fn()} openGate={vi.fn()} {...over} />);
   afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

   describe('Settings', () => {
     it('F9: a phone that pairs while the QR waits turns the card to 已配對, and data-action="pair" mints a fresh QR', async () => {
       vi.useFakeTimers({ shouldAdvanceTime: true });
       const both = [DEV('a', 'iPhone'), DEV('b', 'Pixel 9')];
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }, { body: { ...REMOTE, code: 'W3HN8RTA', devices: both } }, { body: { ...REMOTE, code: 'R2VQ7KHM', devices: both } }],
         '/station/remote/code': [{ status: 201, body: { code: 'R2VQ7KHM', until: 1 } }] });
       const { container } = draw();
       await screen.findByText('K7Q4MZ2P');
       expect(container.querySelector('[data-block="phone-qr"] img')?.getAttribute('src')).toBe('/station/remote/qr.svg?c=K7Q4MZ2P');
       await act(() => vi.advanceTimersByTimeAsync(3000));
       expect(await screen.findByText('Pixel 9 已配對，可以在手機開 /m')).toBeTruthy();
       expect(container.querySelector('[data-block="phone-qr"]')!.textContent).toContain('已配對');
       fireEvent.click(container.querySelector('[data-action="pair"]')!);
       expect(await screen.findByText('R2VQ7KHM')).toBeTruthy();
       expect(calls.find((c) => c.url === '/station/remote/code')?.body?.get('nonce')).toBe('n1');
     });
     it('解除配對 waits 8 s with 復原: undo sends nothing, letting it run posts revoke with the id', async () => {
       vi.useFakeTimers({ shouldAdvanceTime: true });
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/remote/revoke': [{ body: 'revoked\n' }] });
       const { container } = draw();
       fireEvent.click(await screen.findByRole('button', { name: '解除配對「iPhone」（配對於 2026-11-02）' }));
       expect(screen.getByText(/8 秒內可以復原/)).toBeTruthy();
       fireEvent.click(container.querySelector('[data-action="undo-revoke"]')!);
       await act(() => vi.advanceTimersByTimeAsync(8000));
       expect(calls.some((c) => c.url === '/station/remote/revoke')).toBe(false);
       fireEvent.click(screen.getByRole('button', { name: /解除配對「iPhone」/ }));
       await act(() => vi.advanceTimersByTimeAsync(8000));
       expect(calls.find((c) => c.url === '/station/remote/revoke')?.body?.get('id')).toBe('a');
     });
     it('the remote switch writes station.remote on this machine at once, with no dialog', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, on: false, active: false, code: null, devices: [] } }, { body: REMOTE }], '/profile': [{ body: 'written\n' }] });
       const { container } = draw();
       await screen.findByText('只在這台電腦看得到（127.0.0.1）');
       fireEvent.click(container.querySelector('[data-action="remote-switch"]')!);
       await screen.findByText('K7Q4MZ2P');
       const post = calls.find((c) => c.url === '/profile')!.body!;
       expect([post.get('scope'), post.getAll('key'), post.getAll('value'), post.get('nonce')]).toEqual(['machine', ['station.remote'], ['true'], 'n1']);
       expect(container.querySelector('dialog, [role="dialog"]')).toBeNull();
     });
     it('phone.hold and ui.lang are saved the moment they change; seconds outside 1–1800 are not', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ body: 'written\n' }] });
       draw();
       fireEvent.click(screen.getByLabelText('English'));
       await screen.findByText('已存進這台機器：English');
       fireEvent.click(screen.getByLabelText('自訂秒數'));
       const secs = screen.getByLabelText('秒數');
       fireEvent.change(secs, { target: { value: '4000' } });
       fireEvent.blur(secs);
       expect(screen.getByText('要 1 到 1800 之間的整數秒；1800 秒就是 30 分鐘。')).toBeTruthy();
       fireEvent.change(secs, { target: { value: '900' } });
       fireEvent.blur(secs);
       await screen.findByText('已存進這台機器：900 秒');
       expect(calls.filter((c) => c.url === '/profile').map((c) => c.body!.get('key') + '=' + c.body!.get('value'))).toEqual(['ui.lang=en', 'phone.hold=900']);
     });
     it('another computer pairs by its code through /station/peers/pair; a refused code says what to do next', async () => {
       serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ body: { machines: [{ me: true, name: 'desk', url: null }, { name: 'lab-pc', url: 'https://lab-pc.tail1234.ts.net/m', state: 'unpaired' }] } }],
         '/station/peers/pair': [{ status: 403, body: 'wrong pairing code\n' }, { status: 201, body: { name: 'lab-pc' } }] });
       const { container } = draw();
       fireEvent.change(await screen.findByLabelText('lab-pc 手機遠端卡上的代碼'), { target: { value: 'k7q4mz2b' } });
       fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
       await screen.findByText(/代碼不對或已過期/);
       fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
       await waitFor(() => expect(container.querySelector('[data-block="phone-peers"] [data-paired]')).not.toBeNull());
       expect(calls.filter((c) => c.url === '/station/peers/pair').map((c) => c.body!.get('dnsName') + ' ' + c.body!.get('code'))).toEqual(['lab-pc.tail1234.ts.net K7Q4MZ2B', 'lab-pc.tail1234.ts.net K7Q4MZ2B']);
     });
     it('the project section is J2 ProfileSetup with data, nonce and reload, between the phone and the language sections', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
       const reload = vi.fn();
       const { container } = draw({ reload });
       expect(screen.getByText('nonce=n1 data=n1')).toBeTruthy();
       fireEvent.click(screen.getByRole('button', { name: 'stub-reload' }));
       expect(reload).toHaveBeenCalledTimes(1);
       const order = [...container.querySelectorAll('[data-block="settings-phone"], [data-block="profile-stub"], [data-block="settings-lang"]')].map((e) => e.getAttribute('data-block'));
       expect(order).toEqual(['settings-phone', 'profile-stub', 'settings-lang']);
       expect(container.querySelector('a[href^="#/settings/"]')).toBeNull();
     });
     it('a station that cannot be read says so with a retry, and the page holds no prose editor (that is the docs page)', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ status: 500, body: 'boom\n' }, { body: REMOTE }] });
       const { container } = draw();
       fireEvent.click(await screen.findByRole('button', { name: '再讀一次手機遠端' }));
       await screen.findByText('K7Q4MZ2P');
       expect(container.querySelector('textarea')).toBeNull();
       expect(container.textContent).not.toContain('prose.md');
       expect(calls.some((c) => c.url.startsWith('/station/prose'))).toBe(false);
     });
   });
   ```

3. 跑一次，確認它失敗（`./Settings` 還不存在）：

   ```
   cd station-ui && npx vitest run src/components/Settings.test.tsx
   ```

4. 寫頁元件。在 `station-ui/src/components/Settings.tsx` 寫：

   ```tsx
   // station-ui/src/components/Settings.tsx — F9 設定頁（mockup-F9.html）。手機 /m（手機遠端開關、配對 QR、
   // 已配對的手機、每回合等多久、另一台電腦）和介面語言存在這台機器，改了就存。專案設定是 J2 的 ProfileSetup。
   // prose 編輯器不在這頁，在 F7 文件頁的 prose 分頁（design 的 Gate 決定第一條）。
   import { useCallback, useEffect, useRef, useState } from 'react';
   import type { MouseEvent, ReactNode } from 'react';
   import { Check, ChevronRight, CircleCheck, Clock, Copy, Monitor, RefreshCw, Smartphone } from 'lucide-react';
   import { Button } from '@/components/ui/button';
   import { ProfileSetup } from '@/components/ProfileSetup';
   import { getJson, postForm } from '@/lib/fetch';
   import { agoLabel, dayOf } from '@/lib/model.js';
   import type { PageProps } from '@/lib/route';
   import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from '@/lib/settings';
   import type { Device, MachineKey, Peer, Remote } from '@/lib/settings';
   import './Settings.css';

   const UNDO_MS = 8000;
   const POLL_MS = 3000;
   type Say = { ok: boolean; text: string };
   type Save = (k: MachineKey, v: string, label: string) => void;

   /** 機器層的一個鍵改了就存；held 是剛存的值，poll 追上前先顯示它。 */
   function useMachineSave(nonce: string) {
     const [say, setSay] = useState<Record<string, Say>>({});
     const [held, setHeld] = useState<Record<string, string>>({});
     const save = useCallback<Save>(async (k, v, label) => {
       setHeld((h) => ({ ...h, [k]: v }));
       const got = await saveMachine(k, v, nonce);
       setSay((s) => ({ ...s, [k]: got.ok ? { ok: true, text: '已存進這台機器：' + label } : { ok: false, text: '沒存進去：' + got.why } }));
     }, [nonce]);
     return { say, held, save };
   }
   function Saved({ say }: { say?: Say }) {
     return (
       <p className={say && !say.ok ? 'st-err' : 'st-saved'} role="status">
         {say?.ok ? <Check className="size-4" aria-hidden="true" /> : null}
         {say ? <span>{say.text}</span> : null}
       </p>
     );
   }
   const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
     e.preventDefault();
     document.getElementById(id)?.scrollIntoView({ block: 'start' });
   };

   type Card = { r: Remote | null; why: string | null; done: Device | null; busy: string; copied: string; pair(): void; copy(url: string): void; retry(): void };
   function PairCard({ r, why, done, busy, copied, pair, copy, retry }: Card) {
     if (!r && why) {
       return (
         <div data-block="phone-qr" data-state="error" data-off="" className="st-pair" role="alert">
           <div className="st-off"><p>讀不到手機遠端的狀態：{why}</p><p className="st-help">確認 station serve 還在跑，再讀一次。</p>
             <Button variant="outline" size="sm" data-action="retry" onClick={retry}>再讀一次手機遠端</Button></div>
         </div>
       );
     }
     if (!r) return <div data-block="phone-qr" data-state="loading" className="st-pair" aria-busy="true"><div className="st-qr st-sk" /><span className="sr-only">讀取手機遠端的狀態</span></div>;
     if (!r.on || !r.active) {
       return (
         <div data-block="phone-qr" data-off="" className="st-pair">
           <div className="st-off">
             <p className="st-pair-h">{r.on ? 'Tailscale 沒有替監控站開門' : '只在這台電腦看得到（127.0.0.1）'}</p>
             {r.on && r.warning ? <p className="st-help">{r.warning}</p> : null}
             <p className="st-help">打開上面的手機遠端之前要先完成：</p>
             <ul className="st-need"><li>這台電腦與手機都裝好 Tailscale，並登入同一個帳號。</li><li>在 tailnet 的 admin console 打開 MagicDNS 與 HTTPS 憑證。</li></ul>
           </div>
         </div>
       );
     }
     const again = <Button variant="outline" size="sm" data-action="pair" disabled={busy === 'pair'} aria-busy={busy === 'pair' || undefined} onClick={pair}><RefreshCw aria-hidden="true" />{done ? '再配一支手機' : '換一個 QR'}</Button>;
     if (done) {
       return (
         <div data-block="phone-qr" className="st-pair">
           <div className="st-qr st-qr-done" role="img" aria-label={'已配對 ' + done.name}><CircleCheck className="st-done-ic" aria-hidden="true" /><b>已配對</b><span dir="auto">{done.name}</span></div>
           <div className="st-pair-body">
             <div className="st-pair-meta" role="status"><span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />已配對</span><span className="text-muted-foreground"><span className="tabular-nums">{clock(done.paired)}</span> 配好；這個 QR 已經用掉</span></div>
             <h3 className="st-pair-h" dir="auto">{done.name + ' 已配對，可以在手機開 /m'}</h3>
             <p className="st-help">手機的監控站列表會出現這台電腦。要再配一支，按下面的鈕產生新的 QR。</p>
             <div className="st-pair-foot">{again}<span className="st-note text-muted-foreground">新的 QR 一樣 10 分鐘內有效。</span></div>
           </div>
         </div>
       );
     }
     const code = r.code ?? '';
     return (
       <div data-block="phone-qr" className="st-pair" aria-label="配對手機">
         <div className="st-qr" role="img" aria-label={'配對 QR，代碼 ' + code}><img src={'/station/remote/qr.svg?c=' + encodeURIComponent(code)} alt="" /></div>
         <div className="st-pair-body">
           <div className="st-pair-meta" role="status"><span className="st-badge st-badge-wait"><Clock className="size-4" aria-hidden="true" />等手機掃描</span><span className="text-muted-foreground">10 分鐘內有效，到 <span className="tabular-nums">{clock(r.until)}</span> 失效</span></div>
           <h3 className="st-pair-h">用手機的相機掃這個 QR</h3>
           <ol className="st-steps"><li>手機和這台電腦登入同一個 Tailscale 帳號。</li><li>掃左邊的 QR；相機掃不到時，在手機打開下面的網址，輸入配對代碼。</li><li>手機顯示「已配對」，右邊的清單會多一支。</li></ol>
           <dl className="st-kv">
             <div><dt>配對代碼</dt><dd><span className="st-code">{code}</span></dd></div>
             <div><dt>手機網址</dt><dd><code className="st-url">{r.url}</code><Button variant="outline" size="sm" data-action="copy-url" onClick={() => copy(r.url ?? '')}><Copy aria-hidden="true" /><span>{copied || '複製網址'}</span></Button></dd></div>
           </dl>
           <div className="st-pair-foot">{again}<span className="st-note text-muted-foreground">換了之後，舊的 QR 立刻失效。</span></div>
         </div>
       </div>
     );
   }

   function Devices({ list, gone, now, revoke, undo }: { list: Device[] | null; gone: string[]; now: number; revoke(id: string): void; undo(id: string): void }) {
     return (
       <div data-block="phone-devices" className="st-devs">
         <h3 className="st-h4">已配對的手機 <span className="text-muted-foreground tabular-nums">{list ? list.length + ' 支' : ''}</span></h3>
         {!list ? <div data-state="loading" aria-busy="true" className="st-sk st-sk-row" /> : !list.length ? (
           <div data-state="empty" className="st-empty"><p>還沒有配對的手機。</p><p className="text-muted-foreground">用手機掃左邊的 QR，配好的手機會列在這裡，之後隨時能解除。</p></div>
         ) : (
           <ul className="st-dev-list">{list.map((d) => (
             <li key={d.id} className="st-dev">
               <Smartphone className="size-4 st-dev-ic" aria-hidden="true" />
               <span className="st-dev-text"><span className="st-dev-name" dir="auto">{d.name}</span>
                 <span className="st-dev-meta">配對於 <span className="tabular-nums">{dayOf(d.paired)}</span> · 最後連線 <span className="tabular-nums">{agoLabel(now - d.seen) ?? '—'}</span></span></span>
               {gone.includes(d.id) ? (
                 <span className="st-dev-gone" role="status"><span>已解除配對 <bdi>{d.name}</bdi>，8 秒內可以復原</span>
                   <Button variant="outline" size="sm" data-action="undo-revoke" onClick={() => undo(d.id)}>復原配對 <bdi>{d.name}</bdi></Button></span>
               ) : (
                 <Button variant="outline" size="sm" className="st-dev-btn" data-action="revoke" aria-label={'解除配對「' + d.name + '」（配對於 ' + dayOf(d.paired) + '）'} onClick={() => revoke(d.id)}>
                   <span>解除配對「<bdi>{d.name}</bdi>」</span></Button>
               )}
             </li>))}</ul>
         )}
       </div>
     );
   }

   function Hold({ value, say, save }: { value: string; say?: Say; save: Save }) {
     const [custom, setCustom] = useState(false);
     const [secs, setSecs] = useState<string | null>(null);
     const mine = value !== '' && value !== '600';
     const isCustom = custom || mine;
     const typed = secs ?? (mine ? value : '');
     const bad = isCustom && typed !== '' && !holdOk(typed);
     const pick = (v: string, label: string) => { setCustom(false); setSecs(null); save('phone.hold', v, label); };
     return (
       <fieldset data-block="phone-hold" className="st-field">
         <legend className="st-legend">手機接上 session 時，每回合等你多久</legend>
         <p className="st-help" id="hold-help">每回合結束後，等手機的下一句最多這麼久；逾時就把 session 交還電腦。改了就存進這台機器。</p>
         <div className="st-chips" aria-describedby="hold-help">
           <label className="st-chip"><input type="radio" name="hold" value="" checked={!isCustom && value === ''} onChange={() => pick('', '30 分鐘')} />30 分鐘<span className="text-muted-foreground">（預設）</span></label>
           <label className="st-chip"><input type="radio" name="hold" value="600" checked={!isCustom && value === '600'} onChange={() => pick('600', '10 分鐘')} />10 分鐘</label>
           <label className="st-chip"><input type="radio" name="hold" value="custom" checked={isCustom} onChange={() => setCustom(true)} />自訂秒數</label>
           {isCustom ? (
             <span className="st-custom"><label className="st-label" htmlFor="hold-secs">秒數</label>
               <input id="hold-secs" className="st-input" inputMode="numeric" placeholder="例：900" value={typed} aria-invalid={bad || undefined} aria-describedby="hold-secs-help"
                 onChange={(e) => setSecs(e.target.value.trim())} onBlur={() => { if (holdOk(typed) && typed !== value) save('phone.hold', typed, typed + ' 秒'); }} />
               <span id="hold-secs-help" className={bad ? 'st-err' : 'st-note text-muted-foreground'}>{bad ? '要 1 到 1800 之間的整數秒；1800 秒就是 30 分鐘。' : '1 到 1800'}</span></span>
           ) : null}
         </div>
         <Saved say={say} />
       </fieldset>
     );
   }

   function Peers({ nonce }: { nonce: string }) {
     const [rows, setRows] = useState<Peer[] | null>(null);
     const [why, setWhy] = useState('');
     const [codes, setCodes] = useState<Record<string, string>>({});
     const [st, setSt] = useState<Record<string, { busy?: boolean; why?: string; ok?: boolean }>>({});
     const read = useCallback(async () => {
       const got = await getJson<unknown>('/station/mobile.json');
       if (got.ok) { setRows(peersOf(got.data)); setWhy(''); } else setWhy(got.why);
     }, []);
     useEffect(() => { void read(); }, [read]);
     const pair = async (p: Peer) => {
       setSt((s) => ({ ...s, [p.dnsName]: { busy: true } }));
       const got = await postForm('/station/peers/pair', { nonce, dnsName: p.dnsName, code: (codes[p.dnsName] ?? '').trim().toUpperCase() });
       setSt((s) => ({ ...s, [p.dnsName]: got.ok ? { ok: true } : { why: got.why } }));
     };
     return (
       <details data-block="phone-peers" className="st-peers">
         <summary><ChevronRight className="size-4 st-peers-chev" aria-hidden="true" /><span>連另一台電腦的監控站</span>
           <span className="st-peers-sub text-muted-foreground">讓這台的手機頁也列出那台的 session · tailnet 上 <span className="tabular-nums">{rows ? rows.length : '—'}</span> 台</span></summary>
         {why ? (
           <div data-state="error" role="alert" className="st-peers-state"><p>讀不到 tailnet 上的監控站：{why}</p>
             <Button variant="outline" size="sm" data-action="retry" onClick={() => void read()}>再讀一次 tailnet 的監控站</Button></div>
         ) : !rows ? <div data-state="loading" aria-busy="true" className="st-peers-state"><span className="sr-only">讀取中</span></div>
           : !rows.length ? <p data-state="empty" className="st-help st-pad">tailnet 上沒有別台開著監控站的電腦。那台打開手機遠端後，會列在這裡。</p>
           : (
             <ul className="st-peer-list">{rows.map((p, i) => {
               const s = st[p.dnsName] ?? {};
               const id = 'peer-' + i;
               return (
                 <li key={p.dnsName} className="st-peer"><Monitor className="size-4 st-dev-ic" aria-hidden="true" />
                   <span className="st-dev-text"><span className="st-dev-name" dir="auto">{p.name}</span><code className="st-peer-dns">{p.dnsName}</code></span>
                   {p.paired || s.ok ? <span className="st-badge st-badge-ok st-peer-end" data-paired=""><CircleCheck className="size-4" aria-hidden="true" />已配對</span> : (
                     <div className="st-peer-form st-peer-end"><label className="st-label" htmlFor={id}>{p.name} 手機遠端卡上的代碼</label>
                       <div className="st-peer-row">
                         <input id={id} className="st-input" maxLength={8} autoComplete="off" spellCheck={false} placeholder="例：K7Q4MZ2P" readOnly={s.busy} value={codes[p.dnsName] ?? ''}
                           aria-invalid={s.why ? true : undefined} aria-describedby={s.why ? id + '-err' : undefined} onChange={(e) => setCodes((c) => ({ ...c, [p.dnsName]: e.target.value }))} />
                         <Button variant="outline" size="sm" data-action="peer-pair" disabled={s.busy} aria-busy={s.busy || undefined} onClick={() => void pair(p)}>{s.busy ? '配對中⋯' : '配對這台電腦'}</Button></div>
                       {s.why ? <p id={id + '-err'} className="st-err">代碼不對或已過期（{s.why}）。到 {p.name} 的手機遠端卡按「換一個 QR」，輸入新的代碼。</p> : null}</div>
                   )}
                 </li>
               );
             })}</ul>
           )}
       </details>
     );
   }

   function Phone({ nonce, now, hold }: { nonce: string; now: number; hold: ReactNode }) {
     const [r, setR] = useState<Remote | null>(null);
     const [why, setWhy] = useState<string | null>(null);
     const [said, setSaid] = useState('');
     const [base, setBase] = useState<Device[] | null>(null);
     const [done, setDone] = useState<Device | null>(null);
     const [busy, setBusy] = useState('');
     const [copied, setCopied] = useState('');
     const [gone, setGone] = useState<string[]>([]);
     const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
     const nonceRef = useRef(nonce);
     nonceRef.current = nonce;
     const read = useCallback(async () => {
       const got = await getJson<Remote>('/station/remote');
       if (!got.ok) { setWhy(got.why); return null; }
       setWhy(null);
       setR(got.data);
       return got.data;
     }, []);
     const fresh = useCallback(async () => {
       const got = await read();
       if (got) { setBase(got.devices); setDone(null); }
     }, [read]);
     useEffect(() => { void fresh(); }, [fresh]);
     // 等手機掃描時每 3 秒再讀一次；多出一支沒見過的就是剛配好的那支（GET /station/remote 的 devices）。
     useEffect(() => {
       if (!r?.on || !r.active || !base || done) return;
       const t = setInterval(async () => {
         const got = await read();
         const d = got ? newDevice(base, got.devices) : null;
         if (d) setDone(d);
       }, POLL_MS);
       return () => clearInterval(t);
     }, [r?.on, r?.active, base, done, read]);
     // 解除配對在伺服端收不回來，所以 8 秒的復原是晚送；離開這頁時還在等的照樣送出。
     useEffect(() => () => {
       for (const [id, t] of timers.current) {
         clearTimeout(t);
         void postForm('/station/remote/revoke', { nonce: nonceRef.current, id });
       }
     }, []);
     const toggle = async (on: boolean) => {
       setBusy('switch');
       const got = await saveMachine('station.remote', on ? 'true' : 'false', nonce);
       setSaid(got.ok ? '' : '手機遠端沒改成：' + got.why);
       await fresh();
       setBusy('');
     };
     const pair = async () => {
       setBusy('pair');
       const got = await postForm('/station/remote/code', { nonce });
       setSaid(got.ok ? '' : '沒換成新的 QR：' + got.why);
       await fresh();
       setBusy('');
     };
     const copy = async (url: string) => {
       try {
         await navigator.clipboard.writeText(url);
         setCopied('已複製');
       } catch {
         setCopied('沒複製到，請手動選取網址');
       }
     };
     const revoke = (id: string) => {
       setGone((g) => [...g, id]);
       timers.current.set(id, setTimeout(async () => {
         timers.current.delete(id);
         const got = await postForm('/station/remote/revoke', { nonce: nonceRef.current, id });
         setSaid(got.ok ? '' : '沒解除配對：' + got.why);
         setGone((g) => g.filter((x) => x !== id));
         await read();
       }, UNDO_MS));
     };
     const undo = (id: string) => {
       clearTimeout(timers.current.get(id));
       timers.current.delete(id);
       setGone((g) => g.filter((x) => x !== id));
     };
     const on = Boolean(r?.on);
     return (
       <section data-block="settings-phone" id="st-phone" className="st-sec" aria-labelledby="st-phone-h">
         <div className="st-sec-head">
           <div className="st-sec-title">
             <h2 id="st-phone-h" className="st-h2">手機 /m</h2>
             <p className="st-help">手機遠端開著時，同一個 tailnet 裡的手機能打開監控站的手機頁，在外面看總覽、回 gate。</p>
           </div>
           <div className="st-remote">
             {r?.on && r.active ? <span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />Tailscale 已連上</span> : null}
             <label className="st-switch"><span>手機遠端</span>
               <input type="checkbox" role="switch" data-action="remote-switch" checked={on} disabled={!r || busy === 'switch'} aria-busy={busy === 'switch' || undefined} onChange={(e) => void toggle(e.target.checked)} />
               <span className="st-switch-word" aria-hidden="true">{on ? '開' : '關'}</span></label>
           </div>
         </div>
         {said ? <p className="st-err" role="alert">{said}</p> : null}
         <div className="st-phone-grid">
           <PairCard r={r} why={why} done={done} busy={busy} copied={copied} pair={() => void pair()} copy={(u) => void copy(u)} retry={() => void fresh()} />
           <Devices list={r ? r.devices : null} gone={gone} now={now} revoke={revoke} undo={undo} />
         </div>
         {hold}
         {r?.on && r.active ? <Peers nonce={nonce} /> : null}
       </section>
     );
   }

   const LANGS = [['zh', '中文'], ['en', 'English'], ['', '不設：站頁照瀏覽器，面板中文']] as const;
   function Lang({ value, say, save }: { value: string; say?: Say; save: Save }) {
     return (
       <section data-block="settings-lang" id="st-lang" className="st-sec" aria-labelledby="st-lang-h">
         <fieldset className="st-field">
           <legend className="st-legend-h"><h2 id="st-lang-h" className="st-h2">介面語言</h2></legend>
           <p className="st-help" id="lang-help">監控站、面板都照這裡；跟右上角的語言是同一個設定。改了就存進這台機器，面板下一次更新換過去。</p>
           <div className="st-chips" aria-describedby="lang-help">
             {LANGS.map(([v, label]) => (
               <label key={v} className="st-chip"><input type="radio" name="uilang" value={v} checked={value === v} onChange={() => save('ui.lang', v, label)} />{label}</label>
             ))}
           </div>
           <Saved say={say} />
         </fieldset>
       </section>
     );
   }

   export function Settings({ data, now, reload }: PageProps) {
     const m = machineOf(data);
     const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
     const { say, held, save } = useMachineSave(nonce);
     const machine = (k: MachineKey) => held[k] ?? mval(m, k);
     return (
       <div data-block="settings-page" className="st-page">
         <header data-block="settings-head" className="st-head">
           <h1 className="st-h1">設定</h1>
           <p className="st-help">手機配對和介面語言存在這台機器，改了就生效；專案設定寫進各專案的 <code>.fankeel/profile.json</code>，按寫入才會動。</p>
           <nav aria-label="設定的段落" className="st-jump">
             <a href="#st-phone" onClick={(e) => jump(e, 'st-phone')}>手機 /m</a>
             <a href="#st-profile" onClick={(e) => jump(e, 'st-profile')}>專案設定</a>
             <a href="#st-lang" onClick={(e) => jump(e, 'st-lang')}>介面語言</a>
           </nav>
         </header>
         <Phone nonce={nonce} now={now} hold={<Hold value={machine('phone.hold')} say={say['phone.hold']} save={save} />} />
         <div id="st-profile" className="st-sec">
           <ProfileSetup data={data} nonce={nonce || undefined} reload={reload} />
         </div>
         <Lang value={machine('ui.lang')} say={say['ui.lang']} save={save} />
       </div>
     );
   }
   ```

5. 寫樣式。在 `station-ui/src/components/Settings.css` 寫（照 mockup-F9.html 的 `.st-*` 規則，間距只用表上的值）：

   ```css
   /* station-ui/src/components/Settings.css — F9 設定頁（mockup-F9.html 的 .st-* 規則）；顏色只用 token，間距 4/8/16/24/32/48。 */
   .st-page { --st-edge: color-mix(in oklch, var(--foreground) 24%, transparent); display: flex; flex-direction: column; gap: 48px; max-inline-size: 72rem; }
   .st-head, .st-devs, .st-pair-body, .st-off, .st-field, .st-sec-title, .st-dev-text, .st-peer-form, .st-empty, .st-kv { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; margin: 0; }
   .st-sec { display: flex; flex-direction: column; gap: 24px; min-inline-size: 0; }
   .st-sec + .st-sec { padding-block-start: 48px; border-block-start: 1px solid var(--border); }
   .st-h1 { margin: 0; font-size: 20px; font-weight: 600; }
   .st-h2, .st-pair-h { margin: 0; font-size: 16px; font-weight: 600; overflow-wrap: anywhere; }
   .st-pair-h { font-size: 18px; }
   .st-h4, .st-legend, .st-legend-h, .st-label { margin: 0; padding: 0; font-size: 14px; font-weight: 600; }
   .st-help, .st-err, .st-saved, .st-note, .st-dev-meta, .st-peer-dns, .st-peers-sub, .st-kv dt { margin: 0; max-inline-size: 65ch; font-size: 13px; line-height: 1.7; color: var(--muted-foreground); }
   .st-err { display: flex; align-items: center; gap: 4px; color: var(--destructive); }
   .st-saved { display: flex; align-items: center; gap: 4px; min-block-size: 20px; }
   .st-saved svg, .st-done-ic { color: var(--sd-ok); }
   .st-jump, .st-remote, .st-pair-meta, .st-pair-foot, .st-dev-gone, .st-chips, .st-custom, .st-peer-row, .st-sec-head, .st-kv dd { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin: 0; min-inline-size: 0; }
   .st-sec-head { justify-content: space-between; align-items: flex-start; }
   .st-jump a { min-block-size: 24px; font-size: 13px; color: var(--muted-foreground); text-underline-offset: 4px; }
   .st-switch { display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; font-weight: 500; cursor: pointer; }
   .st-switch input { appearance: none; position: relative; inline-size: 40px; block-size: 24px; margin: 0; border: 1px solid var(--st-edge); border-radius: 999px; background: var(--muted); }
   .st-switch input::after { content: ""; position: absolute; inset-block-start: 3px; inset-inline-start: 3px; inline-size: 16px; block-size: 16px; border-radius: 999px; background: var(--foreground); }
   .st-switch input:checked { background: var(--primary); border-color: var(--primary); }
   .st-switch input:checked::after { background: var(--primary-foreground); transform: translateX(16px); }
   .st-switch input:focus-visible, .st-chip:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
   .st-badge { display: inline-flex; align-items: center; gap: 4px; border-radius: 6px; padding-inline: 8px; font-size: 12px; font-weight: 500; line-height: 24px; white-space: nowrap; box-shadow: inset 0 0 0 1px var(--st-edge); }
   .st-badge-ok { color: var(--sd-ok); box-shadow: inset 0 0 0 1px currentColor; }
   .st-phone-grid { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; gap: 32px; align-items: start; }
   .st-pair { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 32px; padding: 24px; background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: 10px; }
   .st-pair[data-off] { grid-template-columns: minmax(0, 1fr); }
   .st-qr { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 8px; inline-size: 224px; block-size: 224px; background: oklch(0.985 0 0); text-align: center; }
   .st-qr img { display: block; inline-size: 100%; block-size: 100%; }
   .st-qr-done { color: var(--foreground); background: color-mix(in oklch, var(--sd-ok) 10%, var(--card)); }
   .st-done-ic { inline-size: 48px; block-size: 48px; }
   .st-sk { background: var(--muted); }
   .st-sk-row { block-size: 44px; }
   .st-steps, .st-need { margin: 0; padding-inline-start: 24px; line-height: 1.7; max-inline-size: 60ch; }
   .st-kv > div { display: grid; grid-template-columns: 5rem minmax(0, 1fr); gap: 16px; align-items: center; }
   .st-code { font-family: var(--font-mono); font-size: 24px; font-weight: 600; letter-spacing: 0.08em; }
   .st-url, .st-input { font-family: var(--font-mono); font-size: 13px; overflow-wrap: anywhere; }
   .st-pair-foot { padding-block-start: 16px; border-block-start: 1px solid var(--border); }
   .st-dev-list, .st-peer-list { margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
   .st-dev, .st-peer { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 4px 8px; padding-block: 8px; border-block-end: 1px solid var(--border); }
   .st-dev { grid-template-columns: auto minmax(0, 1fr); }
   .st-dev > .st-dev-btn, .st-dev > .st-dev-gone { grid-column: 2; justify-self: start; max-inline-size: 100%; white-space: normal; block-size: auto; }
   .st-dev-ic { margin-block-start: 4px; color: var(--muted-foreground); }
   .st-dev-name { font-weight: 500; overflow-wrap: anywhere; }
   .st-empty, .st-pad, .st-peers-state { padding-block: 16px; }
   .st-field { padding: 0; border: 0; }
   .st-chip { display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; padding-inline: 16px; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; }
   .st-chip input { margin: 0; inline-size: 16px; block-size: 16px; accent-color: var(--primary); flex-shrink: 0; }
   .st-chip:has(input:checked) { border-color: var(--st-edge); background: var(--muted); font-weight: 500; }
   .st-input { box-sizing: border-box; block-size: 32px; inline-size: 9rem; padding-inline: 8px; border: 1px solid var(--st-edge); border-radius: 6px; background: var(--background); color: var(--foreground); }
   .st-input[aria-invalid="true"] { border-color: var(--destructive); }
   .st-peers { border-block: 1px solid var(--border); }
   .st-peers > summary { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; min-block-size: 44px; font-weight: 500; cursor: pointer; list-style: none; }
   .st-peers[open] .st-peers-chev { transform: rotate(90deg); }
   .st-peer-end { justify-self: end; }
   @media (max-width: 1100px) {
     .st-phone-grid, .st-pair, .st-peer { grid-template-columns: minmax(0, 1fr); }
     .st-qr { inline-size: min(224px, 100%); block-size: auto; aspect-ratio: 1; }
     .st-peer-end { justify-self: start; }
   }
   ```

6. 再跑一次，確認通過；接著跑型別檢查和整套測試：

   ```
   cd station-ui && npx vitest run src/components/Settings.test.tsx && npm run check && npm test
   ```

7. Commit：`feat(station-ui): Settings 頁 — 手機 /m 配對、已配對的手機 8 秒復原、改了就存的機器設定、專案設定段`

## Coverage

| promise | task |
|---|---|
| F9 guest 配對手機，3 步，nav → settings，settings (new)，largest block 配對 QR；done when：顯示「已配對」，`data-action="pair"` | Task 2（`phone-qr`：QR、輪詢到新的那支手機時改成「已配對」、`data-action="pair"` 換一個 QR，測試 `F9: a phone that pairs…`）；同一頁的專案設定段是 J2 的 `ProfileSetup`，Task 2 只放它（測試 `the project section is J2 ProfileSetup…`） |
| prose 編輯器放 F7 文件頁的 prose 分頁；設定頁不放。 | Task 2 的設定頁半：頁上沒有 textarea、沒有 prose.md、不呼叫 `/station/prose`，測試 `…the page holds no prose editor…`；F7 的那一半是 H 組的事 |
| mockups.md F9：拿掉開 Remote 的對話框 | Task 2（`remote-switch` 改了直接 `POST /profile`，測試 `…with no dialog`） |
| mockups.md F9：解除配對改成 8 秒內可以復原 | Task 2（`revoke` 先等 8 秒再送，期間按 `undo-revoke` 就不送，測試 `解除配對 waits 8 s…`） |
| mockups.md F9：phone.hold、ui.lang 改了就存，專案設定才走「寫入 N 項改動」 | Task 2（`phone-hold`、`settings-lang` 改了就存）；「寫入 N 項改動」是 J2 |
| mockups.md F9：peers/pair 也放到桌機 | Task 2（`phone-peers`、`peer-pair`） |
| mockups.md F9：23 題細項只是連結 | struck — v2 沒有可連的詳細設定頁，連結不放（測試斷言頁上沒有 `#/settings/…` 連結）；缺口已記在索引「與 mockup 和舊頁不一致、目前沒有組的功能」，由 plan gate 決定 |
