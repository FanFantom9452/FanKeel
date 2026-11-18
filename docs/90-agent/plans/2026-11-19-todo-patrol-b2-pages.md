---
status: design-intent
---

# TODO 全表盤點 B2 三個頁面 Implementation Plan

**Goal:** Now、Mobile、Session 三頁改用 B1 的 `format.ts`（`dur`、`median`、`toneOf`），手機額度色調照桌面 20/50，停止被拒的英文 reason 與 403 換成繁體中文說明。
**Architecture:** 三頁刪掉自己的時長、median 與色調寫法，改從 `@/lib/format` import（B1 產出，形狀在 index 的 `## 共用介面`）。停止鈕的原因翻譯只寫一份：`Mobile.tsx` 匯出 `stopWhy(status, reason)`，放在既有的 `sayRefusal` 旁邊，`Session.tsx` 從 `@/components/Mobile` import 它（App.tsx:10、:14 本來就兩個都載入）。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md) — 本組的條目是 TODO `docs/90-agent/todo/station-104.md`、`station-106.md`、`station-107.md`（Now、Session、Mobile 那半）；design.md 的 file table 是 A 組的。
**Planned at:** 13ff4537a

## Global Constraints

- TypeScript `"strict": true`（`station-ui/tsconfig.json:8`）；`@/*` 對到 `./src/*`（`station-ui/tsconfig.json:16`）。每個 task 結束前 `npx tsc --noEmit` 在 `station-ui/` 要過。
- 不加任何依賴：`station-ui/package.json` 的 devDependencies 全部釘死版本，這組只動元件與它們的測試。
- 測試：`station-ui/` 下 `npx vitest run <檔>`，只跑自己的測試檔；整套由 parent 跑。vitest 把 `.css` import 變空（`station-ui/src/components/Mobile.test.tsx:29`），樣式不在這組測。
- `station-ui/src/lib/format.ts` 是 B1 的（index `## 共用介面`）：只讀，不改；它的 `dur` 照搬 `station-ui/src/lib/live.ts:32`（`Math.floor`，「不到 1 分」「N 分」「N 時 M 分」「N 天 M 時」），`median` 空陣列回 `null`，`toneOf(left)`：`null` → `undefined`、`< 20` → `'bad'`、`< 50` → `'warn'`、其餘 `'ok'`。
- `assets/station-v2/` 是 `npm run build` 的輸出（`station-ui/package.json:5`），不手改，也不在這組重建。
- 畫面上的字用繁體中文；程式碼、commit 訊息照原樣（英文 conventional commit，例如 `fix(station-ui): …`）。
- 照檔案現有的寫法：單行箭頭函式、`'` 字串、兩格縮排、元件內不另開 helper 檔。

## Risks

- B1 的 `format.ts` 還沒落地或形狀不同 — Task 1、2、3 — 每個 task 第一步先讀 `station-ui/src/lib/format.ts`，確認匯出 `dur`、`median`、`toneOf` 與 `## 共用介面` 一致；不一致就停下回報，不在元件裡補寫。
- `dur` 用 `Math.floor` 且「N 時 M 分」不省略 0 分，`Session.tsx:28` 的 `spanLabel` 用 `Math.round` 且省略 0 分 — Task 3 — 換掉後 Session 的「0 分」變「不到 1 分」、「1 時」變「1 時 0 分」；Task 3 先跑 `Session.test.tsx` 看現有斷言（`:69` 的 `54 分 / 10 分`、`:405` 的 `19 分`）都還成立，這是 TODO station-107「顯示格式統一」要的結果。
- `Session.tsx` 從 `@/components/Mobile` import 會讓 `Session.test.tsx` 載入 `Mobile.tsx` 整個模組 — Task 2 — `Mobile.tsx` 與 `MobileMedia.tsx` 頂層只有 import 與常數、沒有副作用；Task 2 跑完 `Session.test.tsx` 全綠才算數。
- `/station/stop` 的 reason 字串若之後在 `scripts/station.js:1313-1327` 改字 — Task 2 — `stopWhy` 認不得的一律回通用中文句，不顯示英文；測試列出現在全部六種 reason。

## Task 1: Now 改用 format.ts 的 dur、median、toneOf

**Files:**
- Modify: `station-ui/src/components/Now.tsx` — import 改從 `@/lib/format` 拿 `dur`、`median`、`toneOf`；刪掉 `:41` 自己的 `toneOf`
- Read: `station-ui/src/lib/format.ts` — `dur`、`median`、`toneOf` 的形狀（B1）
- Read: `station-ui/src/components/Dash.tsx` — `KpiTile` 把 `tone` 寫在 `data-tone`、`aria-label={label}`（`:46-48`）
- Test: `station-ui/src/components/Now.test.tsx`

**Interfaces:**
- Consumes: `dur(t: number): string`、`median(xs: number[]): number | null`、`toneOf(left: number | null): 'ok' | 'warn' | 'bad' | undefined`，都從 `@/lib/format`（B1，index `## 共用介面`）
- Produces: none

**Flows:** none — 畫面輸出不變，只換來源。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 讀 `station-ui/src/lib/format.ts`，確認三個匯出與 Global Constraints 寫的一致。

2. Write the failing test. 在 `station-ui/src/components/Now.test.tsx` 的 `describe('Now — KPI 四磚', …)` 裡、`'5h and 7d read the account in use…'` 那個 `it` 後面加：

```tsx
  it('5h and 7d tiles take the desktop tone: 62% left is ok, 35% warn, 15% and 10% bad', () => {
    const tones = (c: HTMLElement) => ['5h 額度', '7d 額度'].map((l) => block(c, 'now-kpi').querySelector(`[aria-label="${l}"]`)!.getAttribute('data-tone'));
    const a = draw([S({ account: 'k1' })], { quota: QUOTA });
    expect(tones(a.container)).toEqual(['ok', 'warn']);
    a.unmount();
    const low = { accounts: [{ ...QUOTA.accounts[0], windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 85 }] }], forecast: { pct: 90, resets: at(21, 9), out: at(19, 22) } }] };
    expect(tones(draw([S({ account: 'k1' })], { quota: low }).container)).toEqual(['bad', 'bad']);
  });
```

   Mobile 的同一組輸入（62／35、15／10）在 Task 3 鎖住，兩邊數字一樣，TODO station-104 的「同一組剩餘比例，手機與桌面得到相同色調」由這兩個測試一起證明。

3. Run it:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx
```

   Now 本來就是 20/50，這個測試在改之前就會綠——它是鎖，不是紅燈；紅燈在 Task 3 的 Mobile。

4. Write the implementation. 在 `station-ui/src/components/Now.tsx`，把 `:11` 與 `:14` 兩行 import：

```tsx
import { clock, costOf, dur, lastOf, ms, places, usdText } from '@/lib/live';
import { median } from '@/lib/sessions';
```

   在 `station-ui/src/components/Now.tsx` 換成（`:14` 那行整行刪掉，`dur`、`median` 改從 format 拿）：

```tsx
import { clock, costOf, lastOf, ms, places, usdText } from '@/lib/live';
import { dur, median, toneOf } from '@/lib/format';
```

   新的 @/lib/format 那行放在原 `:11` 的下一行；`import { isWaiting } from '@/lib/model.js';` 與 `hrefOf` 那兩行不動。

5. 同檔 `station-ui/src/components/Now.tsx`，刪掉 `:41` 整行：

```tsx
const toneOf = (left: number | null): 'ok' | 'warn' | 'bad' | undefined => (left === null ? undefined : left < 20 ? 'bad' : left < 50 ? 'warn' : 'ok');
```

   `:99`、`:101` 的 `tone={toneOf(use ? use.left5 : null)}`、`tone={toneOf(use ? use.left7 : null)}` 不用改，名字一樣；`:198` 的 `median(xs) ?? 0` 也不用改。

6. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx && npx tsc --noEmit
```

7. Commit:

```
git add station-ui/src/components/Now.tsx station-ui/src/components/Now.test.tsx
git commit -m "refactor(station-ui): Now takes dur, median and toneOf from lib/format"
```

## Task 2: 停止鈕被拒時說中文，403 說明原因

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — `sayRefusal` 後面加匯出 `stopWhy`；`stopSession`（`:475-482`）改用它
- Modify: `station-ui/src/components/Session.tsx` — `StopControl.confirm`（`:124-131`）的拒絕原因改用 `stopWhy`
- Read: `scripts/station.js` — `/station/stop` 回的 reason（`:1313-1327`）與 nonce 不對的 403（`:669`）
- Read: `station-ui/src/lib/fetch.ts` — `postForm` 斷線回 `status: 0`、非 2xx 回第一行文字當 `why`（`:15-19`）
- Test: `station-ui/src/components/Mobile.test.tsx`
- Test: `station-ui/src/components/Session.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `export function stopWhy(status: number, reason: string): string`，在 `station-ui/src/components/Mobile.tsx`；`Session.tsx` 以 `import { stopWhy } from '@/components/Mobile';` 使用

**Flows:** none — design.md 沒有 flow 表；畫的是 Mobile `m-stop` 與 Session `session-stop` 的錯誤字。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `station-ui/src/components/Mobile.test.tsx`，`:9` 的 import 加上 `stopWhy`：

```tsx
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, durOf, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, panelOf, progressOf, quotaLeft, sayRefusal, stageMedians, stopSession, stopWhy, tabOf } from './Mobile';
```

2. 同檔 `station-ui/src/components/Mobile.test.tsx`，把 `:1080-1089` 的 `it('stopSession posts session and nonce; a 409 says why, a 403 says to reload', …)` 整個換成下面兩個 `it`：

```tsx
  it('stopSession posts session and nonce; a refusal comes back in Chinese, a 403 says why and to reload', async () => {
    const hits = stub({ '/station/stop': text(JSON.stringify({ ok: false, reason: 'that session is not running: its entry is down' }), 409) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: false, why: '這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。' });
    const body = new URLSearchParams(hits[0].init!.body as string);
    expect([body.get('session'), body.get('nonce')]).toEqual(['s1', 'n0']);
    stub({ '/station/stop': text('wrong nonce: open the page this server printed and try again', 403) });
    expect(await stopSession('s1', undefined)).toEqual({ ok: false, why: '測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。' });
    stub({ '/station/stop': json({ ok: true }) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: true });
  });
  it('stopWhy: every reason /station/stop sends reads in Chinese; an unknown one is never shown raw', () => {
    const reasons: [number, string][] = [
      [409, 'no such session on this page'], [409, 'that session is not running: no live process'], [409, 'that process is the station itself'],
      [409, 'could not end process 4242'], [500, 'process 4242 ended but its entry could not be marked stopped'],
      [403, 'wrong nonce: open the page this server printed and try again'], [0, 'network'], [418, 'something new'],
    ];
    for (const [status, why] of reasons) {
      const said = stopWhy(status, why);
      expect(said).not.toContain(why);
      expect(said).toMatch(/[\u4e00-\u9fff]/);
    }
    expect(stopWhy(418, 'something new')).toBe('測站沒停下它（418）。重新整理再試一次；一直這樣，到那個終端自己結束它。');
  });
```

3. 同檔 `station-ui/src/components/Mobile.test.tsx`，`:1094` 與 `:1102` 兩行換掉（409 的 reason 改成伺服器真的會回的字，畫面上看到的是中文）：

```tsx
      '/station/stop': () => (code === 200 ? json({ ok: true })() : text(JSON.stringify({ ok: false, reason: 'that session is not running: its entry is down' }), code)()),
```

   同檔 `station-ui/src/components/Mobile.test.tsx` 的 `:1102`：

```tsx
    expect((await within(stop()).findByRole('alert')).textContent).toBe('這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。');
```

4. 在 `station-ui/src/components/Session.test.tsx`，`describe('Session stop (F2)', …)` 裡把 `:149-158` 的 `it('a refused stop keeps the card open and says why', …)` 與 `:159-167` 的 `it('a stop the network never delivers says station serve did not answer', …)` 換成下面三個 `it`：

```tsx
  it('a refused stop keeps the card open and says why in Chinese, never the English reason', async () => {
    stopStatus = 409;
    stopBody = { ok: false, reason: 'that session is not running: no live process' };
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('沒停下來：這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。');
    expect(alert.textContent).not.toContain('not running');
    expect(screen.getByRole('dialog')).not.toBeNull();
  });
  it('a 403 says the page is out of date and to reload, not just the status code', async () => {
    stopStatus = 403;
    stopBody = 'wrong nonce: open the page this server printed and try again' as unknown as object;
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('沒停下來：測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。');
    expect(alert.textContent).not.toContain('wrong nonce');
  });
  it('a stop the network never delivers says station serve cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, o?: RequestInit) => (url === '/station/stop' ? Promise.reject(new TypeError('Failed to fetch')) : net(url, o))));
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('送不到 station serve');
    expect(screen.getByRole('dialog')).not.toBeNull();
  });
```

5. Run them and watch them fail（`stopWhy` 不存在，Session 還顯示英文與「回 403」）:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx src/components/Session.test.tsx
```

6. Write the implementation. 在 `station-ui/src/components/Mobile.tsx`，`sayRefusal`（`:390-394`）的結尾 `}` 後面加：

```tsx
/** /station/stop（scripts/station.js:1307-1328）用英文回的原因，換成發生什麼、為什麼、下一步；認不得的寫通用句，不把英文原樣搬上畫面。 */
export function stopWhy(status: number, reason: string): string {
  if (status === 0) return '送不到 station serve：確認電腦醒著、station 還開著，再按一次。';
  if (status === 403) return '測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。';
  if (reason === 'no such session on this page') return '測站這一頁找不到這個 session，可能已經結束。重新整理看它還在不在。';
  if (/^that session is not running/.test(reason)) return '這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。';
  if (reason === 'that process is the station itself') return '這個 session 的程序就是 station 本身，停了測站也會關，所以沒停。到那個終端自己結束它。';
  if (/^could not end process \d+$/.test(reason)) return '測站結束不了這個 session 的程序，可能權限不夠。到那個終端按 Ctrl+C 或關掉視窗。';
  if (/ended but its entry could not be marked stopped$/.test(reason)) return '程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 Sessions 清掉。';
  return '測站沒停下它（' + status + '）。重新整理再試一次；一直這樣，到那個終端自己結束它。';
}
```

7. 同檔 `station-ui/src/components/Mobile.tsx`，把 `:474-482` 的註解與 `stopSession` 換成：

```tsx
/** POST /station/stop（N 組）：200 是停了；其餘（409 帶 reason、403 是 nonce 不對、0 是斷線）都由 stopWhy 說成中文。 */
export async function stopSession(id: string, nonce: string | undefined): Promise<{ ok: true } | { ok: false; why: string }> {
  const r = await postForm('/station/stop', { session: id, nonce: nonce ?? '' });
  if (r.ok) return { ok: true };
  let reason = r.why;
  try { reason = (JSON.parse(r.why) as { reason?: string }).reason ?? r.why; } catch { /* 純文字的回應照原樣 */ }
  return { ok: false, why: stopWhy(r.status, reason) };
}
```

8. 在 `station-ui/src/components/Session.tsx`，`:13` 的 `import { hrefOf, type PageProps } from '@/lib/route';` 下一行加：

```tsx
import { stopWhy } from '@/components/Mobile';
```

9. 同檔 `station-ui/src/components/Session.tsx`，`StopControl.confirm` 的 `:130` 那行：

```tsx
    setSt({ kind: 'refused', why: body?.reason ?? (r ? '回 ' + r.status : 'station serve 沒有回應') });
```

   在 `station-ui/src/components/Session.tsx` 換成：

```tsx
    setSt({ kind: 'refused', why: stopWhy(r ? r.status : 0, body?.reason ?? '') });
```

   `:141` 的 `沒停下來：{st.why}` 不動。

10. Run them and watch them pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx src/components/Session.test.tsx && npx tsc --noEmit
```

11. Commit:

```
git add station-ui/src/components/Mobile.tsx station-ui/src/components/Session.tsx station-ui/src/components/Mobile.test.tsx station-ui/src/components/Session.test.tsx
git commit -m "fix(station-ui): stop refusals and 403 read in Chinese on /m and session detail"
```

## Task 3: Mobile 與 Session 改用 format.ts，手機額度色調照桌面

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 刪 `durOf`（`:59-66`）、`toneOf`（`:249`）、`mid`（`:409`），改用 `@/lib/format` 的 `dur`、`median`、`toneOf`
- Modify: `station-ui/src/components/Session.tsx` — 刪 `spanLabel`（`:28-34`）、`medianOf`（`:37-42`），改用 `dur`、`median`
- Read: `station-ui/src/lib/format.ts` — `dur`、`median`、`toneOf` 的形狀（B1）
- Read: `station-ui/src/components/Dash.tsx` — `KpiTile` 的 `data-tone`、`aria-label`（`:46-48`）
- Test: `station-ui/src/components/Mobile.test.tsx`
- Test: `station-ui/src/components/Session.test.tsx`

**Interfaces:**
- Consumes: `dur(t: number): string`、`median(xs: number[]): number | null`、`toneOf(left: number | null): 'ok' | 'warn' | 'bad' | undefined`，從 `@/lib/format`（B1，index `## 共用介面`）
- Produces: none — `Mobile.tsx` 不再匯出 `durOf`

**Flows:** none — design.md 沒有 flow 表；改的是 /m 首屏 5h／7d 磚的色調與 Session 的時長字。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 讀 `station-ui/src/lib/format.ts`，確認三個匯出與 Global Constraints 寫的一致。下面的行號是 13ff4537a 的；Task 2 先落地，`Mobile.tsx` 在 `:394` 後多了 `stopWhy`（約 12 行），`Session.tsx` 在 `:13` 後多一行 import，`Mobile.test.tsx` 在 `:1080` 一帶多了一個 `it`——`:394` 以後、`:13` 以後、`:1080` 以後的行號照內容找，不照數字。

2. Write the failing test. 在 `station-ui/src/components/Mobile.test.tsx`，`describe('Mobile 現在 — first screen and the three tabs', …)` 裡、`it('first screen: four KPI tiles, …')`（`:1121-1136`）後面加：

```tsx
  it('5h and 7d tiles take the desktop tone: 62% left is ok, 35% warn, 15% and 10% bad', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const tones = () => ['5h 額度', '7d 額度'].map((l) => document.querySelector(`[data-block="now-kpi"] [aria-label="${l}"]`)!.getAttribute('data-tone'));
    const first = render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findByText(Q);
    expect(tones()).toEqual(['ok', 'warn']);
    first.unmount();
    const [a, b] = (STN as unknown as { quota: { accounts: object[] } }).quota.accounts;
    const low = { ...STN, quota: { accounts: [{ ...a, windows: [{ end: T0 + 2 * H, steps: [{ v: 85 }] }], forecast: { at: T0, pct: 90, out: T0 + H } }, b] } } as unknown as StationData;
    render(<Mobile data={low} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findByText(Q);
    expect(tones()).toEqual(['bad', 'bad']);
  });
```

   數字與 Task 1 的 Now 測試一樣（62／35 → ok／warn，15／10 → bad／bad）。

3. 同檔 `station-ui/src/components/Mobile.test.tsx`，`:9` 的 import 拿掉 `durOf`（Task 2 已加上 `stopWhy`）：

```tsx
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, panelOf, progressOf, quotaLeft, sayRefusal, stageMedians, stopSession, stopWhy, tabOf } from './Mobile';
```

   並刪掉 `station-ui/src/components/Mobile.test.tsx` 的 `:79` 整行（`durOf` 的四個輸出改由 B1 的 `format.test.ts` 鎖住）：

```tsx
    expect([durOf(20e3), durOf(4 * 60e3), durOf(90 * 60e3), durOf(26 * 3600e3)]).toEqual(['不到 1 分', '4 分', '1 時 30 分', '1 天 2 時']);
```

4. 在 `station-ui/src/components/Session.test.tsx`，`describe('Session ask banner and KPI', …)` 裡、`it('four tiles: …')`（`:107-111`）後面加：

```tsx
  it('durations read the same as every other page: a session that just moved is 不到 1 分, not 0 分', () => {
    render(<Session {...props([LIVE])} />);
    const state = document.querySelector('[data-block="session-kpi"] [aria-label="狀態"]')!;
    expect(state.textContent).toContain('不到 1 分');
    expect(state.textContent).not.toContain('0 分');
  });
```

5. Run them and watch them fail（Mobile 的 62% 現在是 `warn`、15% 是 `warn`；Session 寫「0 分」）:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx src/components/Session.test.tsx
```

6. Write the implementation. 在 `station-ui/src/components/Mobile.tsx`，`:16` 的 `import { clock } from '@/lib/live';` 下一行加：

```tsx
import { dur, median, toneOf } from '@/lib/format';
```

7. 同檔 `station-ui/src/components/Mobile.tsx`，刪掉 `:59-66` 整個 `durOf`：

```tsx
export function durOf(ms: number) {
  const m = Math.max(0, Math.round(ms / 60e3));
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  const h = Math.floor((m % 1440) / 60);
  return Math.floor(m / 1440) + ' 天' + (h ? ' ' + h + ' 時' : '');
}
```

   再把檔內四處 `durOf(` 換成 `dur(`：`:132` 的 `{durOf(now - g.since)}`、`:240` 的 `{durOf(now - r.updated)}`、`:251` 的 `SPENT` 裡兩個、`:259` 的 `'最久 ' + durOf(k.oldest)`。換完 `station-ui/src/components/Mobile.tsx` 的 `:251` 是：

```tsx
const SPENT = (r: Progress) => '本站 ' + (r.spent === null ? '—' : dur(r.spent)) + ' / 中位 ' + (r.median === null ? '—' : dur(r.median));
```

8. 同檔 `station-ui/src/components/Mobile.tsx`，刪掉 `:249` 整行：

```tsx
const toneOf = (left: number | null, out: number | null) => (left === null ? undefined : left <= 10 ? 'bad' : out !== null ? 'warn' : 'ok');
```

   `station-ui/src/components/Mobile.tsx` 的 `:260`、`:261` 兩個 `tone=` 改成只帶剩餘比例：

```tsx
      <KpiTile label="5h 額度" value={q?.left5 == null ? '—' : '剩 ' + q.left5 + '%'} sub={q ? outWords(q.out5, now) : unread} tone={toneOf(q?.left5 ?? null)} />
      <KpiTile label="7d 額度" value={q?.left7 == null ? '—' : '剩 ' + q.left7 + '%'} sub={q ? outWords(q.out7, now) : unread} tone={toneOf(q?.left7 ?? null)} />
```

9. 同檔 `station-ui/src/components/Mobile.tsx`，刪掉 `:409` 整行：

```tsx
const mid = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
```

   `station-ui/src/components/Mobile.tsx` 裡 `stageMedians` 的 `:422` 換成（每個 key 至少有一筆，`?? 0` 只為型別）：

```tsx
  return Object.fromEntries(Object.entries(by).map(([k, xs]) => [k, median(xs) ?? 0]));
```

10. 在 `station-ui/src/components/Session.tsx`，`:12` 的 `import { isWaiting, usd, waitedLabel, type Session as Row } from '@/lib/model.js';` 下一行加：

```tsx
import { dur, median } from '@/lib/format';
```

11. 同檔 `station-ui/src/components/Session.tsx`，刪掉 `:28-34` 的 `spanLabel` 與 `:37-42` 的 `medianOf`：

```tsx
function spanLabel(ms: number) {
  const m = Math.round(ms / 60e3);
  const h = Math.floor(m / 60);
  if (m < 60) return m + ' 分';
  if (h < 24) return h + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  return Math.floor(h / 24) + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 時' : '');
}
```

   與 `station-ui/src/components/Session.tsx` 的 `medianOf`：

```tsx
function medianOf(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
```

   `station-ui/src/components/Session.tsx` 裡 `stageMedians` 的 `:52` 換成：

```tsx
  return new Map([...by].map(([k, v]) => [k, median(v) ?? 0]));
```

   再把檔內每個 `spanLabel(` 換成 `dur(`：`:103`（兩個）、`:186`、`:187`、`:206`、`:210`、`:211`（三個）、`:375`。換完 `station-ui/src/components/Session.tsx` 的 `:211` 是：

```tsx
        sub={step && step.med !== null ? '中位 ' + dur(step.med) + (step.over && step.took !== null ? '，多 ' + dur(step.took - step.med) : '') : '這個專案還沒有這站的中位'} />
```

12. 確認手寫的只剩 format.ts 一份（這三個檔裡應該沒有輸出）:

```
cd F:/ymlab/fankeel/station-ui && grep -nE "durOf|spanLabel|medianOf|const mid |const toneOf" src/components/Mobile.tsx src/components/Session.tsx src/components/Now.tsx
```

13. Run them and watch them pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx src/components/Session.test.tsx && npx tsc --noEmit
```

14. Commit:

```
git add station-ui/src/components/Mobile.tsx station-ui/src/components/Session.tsx station-ui/src/components/Mobile.test.tsx station-ui/src/components/Session.test.tsx
git commit -m "refactor(station-ui): Mobile and Session take dur, median and toneOf from lib/format; /m quota tone matches desktop"
```

## Coverage

| promise | task |
|---|---|
| station-104 要做成：先決定以哪一組門檻為準（桌面 20/50 或手機 10 加 out），再抽成共用函式，兩邊都用它。（使用者選桌面 20/50；函式是 B1 的 `toneOf`） | Task 1, Task 3 |
| station-104 完成條件：同一組剩餘比例輸入，手機與桌面 tile 得到相同色調，並有測試鎖住。 | Task 1, Task 3 |
| station-106 要做成：Mobile 與 Session 把 /station/stop 的 reason 對應成繁體中文說明；Session 對 403 顯示拒絕原因而非只寫「回 403」。 | Task 2 |
| station-106 完成條件：兩個元件各有測試，餵英文 reason 與 403 時畫面顯示中文說明，不含原始英文 reason。 | Task 2 |
| station-107 要做成：抽一個共用時長 helper 與一個 median helper，四處與兩處改用它；顯示格式統一（Now、Session、Mobile 那半：Session.tsx:37 medianOf、Now.tsx:190 mediansOf、Mobile.tsx:59 durOf，另加 Session.tsx:28 spanLabel 與 Mobile.tsx:409 mid） | Task 1, Task 3 |
| station-107 完成條件：grep 時長與 median 的手寫實作各只剩一處，station-ui 測試全過（元件這半；lib 那半在 B1，Projects 在 E） | Task 3 |
| design.md file table：scripts/fanout.js、lib/handoff.js、scripts/await.js、agents/fankeel-brain.md、lib/children.js、tests/await-agents-fanout.test.js | struck — group A 的，見 index |
