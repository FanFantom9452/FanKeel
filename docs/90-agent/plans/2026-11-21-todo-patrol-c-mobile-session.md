---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 C mobile-session Implementation Plan

**Goal:** 手機上別台電腦的 session 頁出現停止與改過的檔，兩者經配對代理轉到那台電腦；接上遠端之後多一顆「交還電腦」鈕呼叫既有的 `POST /phone/detach`。
**Architecture:** 三個 task。Task 1 只改 `lib/peers.js` 的 `FORWARD` 表，讓 `scripts/station.js:1258-1283` 既有的 `/station/peer/<machine>/` 路由也轉送 `POST /station/stop` 與 `GET /station/files/{tree,read,diff,download}`，加一個新測試檔。Task 2 讓 `MobileSession.tsx` 對 peer 也畫停止與改過的檔：停止貼到 `base + '/station/stop'`，改過的檔用 `fetchTree` 帶一個加前綴的 `fetchImpl` 讀那台的 changes。Task 3 在已接上時加「交還電腦」鈕。`scripts/station.js` 歸 group B，這組不改它。
**Tech Stack:** Node `node:test`（`tests/*.test.js`，CommonJS，4 格縮排，`engines.node >=22.13`）；station-ui 是 React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、lucide-react 1.72.0、@testing-library/react 16.3.3（`station-ui/package.json`），2 格縮排。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 驗收是兩條 TODO 檔的「完成條件：」。`docs/90-agent/todo/station-111.md`：「測試涵蓋 peer 的 stop、改動檔、gate 轉送都通，且手機 peer session 畫面出現停止與檔案控制。」`docs/90-agent/todo/station-113.md`：「station-ui 測試斷言已接上的 session 出現 交還電腦 並呼叫 detach，拿掉該控制時測試轉紅。」
- 不重建 `assets/station-v2/`：那是 group F 的檔（index `## 共用介面`），F 在 C 之後跑 `npm --prefix station-ui run build`。
- `scripts/station.js` 歸 group B：這組只讀它。peer 路由（`scripts/station.js:1258-1283`）把路徑交給 `peers.forward`，放不放行完全看 `lib/peers.js:168-171` 的 `FORWARD`；detach 端點已在 `scripts/station.js:1356-1371`，成功回 `200 text/plain` `detached\n`。
- 那台電腦收到轉送時是 tailnet 的 paired device（這台 station 的 token）：`formOf()` 在 `device` 存在時不查 nonce（`scripts/station.js:698`），所以轉給 peer 的 POST 不帶這台的 nonce（`MobileSession.tsx:206-208` 的 `mine`／`nonce` 規則）。`lib/remote.js:32` 的 `LOCAL` 只列 `/station/files/write`，所以 `tree`／`read`／`diff`／`download` 與 `/station/stop` 在那台都是 device 路由。
- 44px 的圖示鈕彼此隔 8px：底列是 `gap-2`、每顆是 `m-icon-btn`（`station-ui/src/components/MobileSession.test.tsx:541-549` 斷言）。新鈕照這兩條。
- 不加依賴：`Laptop` 已在 lucide-react 1.72.0（`station-ui/node_modules/lucide-react/dist/lucide-react.d.ts:12938`）。
- 新測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`：「a new file has to be staged (`git add`) before `tests/source.test.js` can see it」）。
- 實作者只跑自己的測試指令，不跑整套：`node --test tests/peers-forward-files.test.js tests/peers-forward.test.js`、`npm --prefix station-ui test -- src/components/MobileSession.test.tsx`，以及 `npm --prefix station-ui run check`（`tsc --noEmit`）。
- 每條 TODO 在它最後一個 task 結束時於 `F:/ymlab/fankeel` 下關掉：`node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`。station-111 在 Task 2 關，station-113 在 Task 3 關。
- 沒有 `CLAUDE.md`（`CONTRIBUTING.md:8`）；commit 訊息照 repo 慣例 `<type>: <中文說明>`（`git log`：`docs: …`、`chore: …`），結尾加 `Co-Authored-By` 那行。

## Risks

- phone.json 不帶 pkey：`lib/mobile.js:57` 的 `base()` 只給 `root` 與 `project`（名字），而 `/station/files/tree` 要的是 pkey（`scripts/station.js:792`，`root` 或 `root + '/' + <專案路徑>`，`lib/station.js:975-979`） — Task 2 — peer 的改過的檔用 `v.root` 當 project；session 不在子專案時兩者相同。子專案的 session 會讀到 root 那一格（找不到就 404，畫成讀不到）。補 pkey 要改 `lib/mobile.js`，不在這組，寫在 notes。
- 在 peer 的改過的檔清單裡點開一個檔，`MobileFiles.tsx` 的 `FileView` 用的 `fetchRead`、`downloadHref` 與延後載入的 `FileViewer` 都打這台的 `/station/files/*`，不帶 base — Task 2 — 這三個檔不在任何一組的 owns，這組不改；Task 1 先把 `read`／`diff`／`download` 放行，之後一組只要把 base 穿進去。寫在 notes。
- 「看完整報告」的 `/f/<id>/gate` 只是轉到桌機外殼的 redirect（`scripts/station.js:965-966`），沒有東西可轉送 — Task 2 — peer 的 gate 用 phone.json 的題目與已轉送的 `POST /answer` 回答（`lib/peers.js:170`），Task 1 的測試把 `/answer` 的轉送一起斷言；完整報告的連結對 peer 繼續不畫。寫在 notes。
- 轉送的 download 只回 `content-type`，丟掉 `content-disposition`（`lib/peers.js:195`） — Task 1 — 這組的介面不下載 peer 的檔，不改 `forward()` 的回傳形狀；寫在 notes。
- `phone.detach` 在 session 正在跑一回合時的語意沒查 — Task 3 — 先跑 `rg -n "detach" lib/phone.js lib/mobile.js scripts/station.js`，確認 `detach(root, id)` 只是拿掉附著；若它會中斷回合，鈕的 aria-label 改說清楚再寫。

## Task 1: 代理轉送放行 stop 與改過的檔（station-111 伺服器那半）

**Files:**
- Modify: `lib/peers.js` — `FORWARD`（`:167-171`）加 `POST /station/stop` 與 `GET /station/files/tree|read|diff|download`，註解改寫
- Read: `scripts/station.js` — `:1258-1283` 的 peer 路由與 `:1393-1415` 的 `/station/stop`；`:783-828` 的 files 路由，不改
- Read: `lib/remote.js` — `:32` 的 `LOCAL`，確認 files/write 在那台也是本機限定
- Read: `tests/peers-forward.test.js` — 照它的 `cfg()` 與 stub `send` 寫法
- Test: `tests/peers-forward-files.test.js`

**Interfaces:**
- Consumes: none
- Produces: `FORWARD.POST` 含 `'/station/stop'`；`FORWARD.GET` 含 `'/station/files/tree'`、`'/station/files/read'`、`'/station/files/diff'`、`'/station/files/download'`；`peers.forward(configDir, name, method, pathAndQuery, headers, body, send) → Promise<{ status: number, type: string, body: Buffer | string }>` 形狀不變。手機因此能打 `POST /station/peer/<machine>/station/stop`（form `session=<id>`）與 `GET /station/peer/<machine>/station/files/tree?project=<root>&mode=changes&scope=session:<id>`。

**Dispatch:** implementer, sonnet — 一張表加四個名字與一個新測試檔。

1. Write the failing test. Create `tests/peers-forward-files.test.js`:

   In `tests/peers-forward-files.test.js`, the whole file:

   ```js
   'use strict';
   // station-111: the phone's session page on another computer — its stop, its changed-files reads
   // and its gate answer — passes on through lib/peers.js forward with this station's token for that
   // computer. The file write and the search stay on this station.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const peers = require('../lib/peers.js');
   const tmp = require('./tmp.js');

   const LAB = 'lab.t.ts.net';
   const TOKEN = 'T'.repeat(43);
   function cfg() {
       const dir = tmp('fankeel-peers-files-');
       fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(dir, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: LAB, name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
       return dir;
   }
   const answering = (calls, status, type, text) => async (o) => {
       calls.push(o);
       return { status, headers: { 'content-type': type }, body: Buffer.from(text) };
   };
   const FORM = { 'content-type': 'application/x-www-form-urlencoded', cookie: 'fk_device=PHONE' };

   test('forward: POST /station/stop goes to that computer with its token and Origin, and its JSON comes back', async () => {
       const calls = [];
       const got = await peers.forward(cfg(), 'lab', 'POST', '/station/stop', FORM, Buffer.from('session=s9'), answering(calls, 200, 'application/json; charset=utf-8', '{"ok":true}'));
       assert.deepEqual([got.status, got.type, String(got.body)], [200, 'application/json; charset=utf-8', '{"ok":true}']);
       assert.equal(calls.length, 1);
       assert.equal(calls[0].method, 'POST');
       assert.equal(calls[0].url, 'https://' + LAB + '/station/stop');
       assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
       assert.equal(calls[0].headers.origin, 'https://' + LAB);
       assert.equal(calls[0].headers['content-type'], 'application/x-www-form-urlencoded');
       assert.equal(String(calls[0].body), 'session=s9');
   });

   test('forward: a stop that computer refuses comes back with its own status and reason', async () => {
       const calls = [];
       const why = '{"ok":false,"reason":"that session is not running: no live process"}';
       const got = await peers.forward(cfg(), 'lab', 'POST', '/station/stop', FORM, Buffer.from('session=s9'), answering(calls, 409, 'application/json; charset=utf-8', why));
       assert.deepEqual([got.status, String(got.body)], [409, why]);
   });

   test('forward: the changed-files tree, read, diff and download pass on with their whole query', async () => {
       const calls = [];
       const q = '?project=' + encodeURIComponent('F:\\ymlab\\lab') + '&path=lib%2Fa.js&mode=changes&scope=session%3As9';
       const ops = ['tree', 'read', 'diff', 'download'];
       for (const op of ops) {
           const got = await peers.forward(cfg(), 'lab', 'GET', '/station/files/' + op + q, {}, null, answering(calls, 200, 'application/json; charset=utf-8', '{"entries":[]}'));
           assert.equal(got.status, 200, op);
       }
       assert.deepEqual(calls.map((c) => c.url), ops.map((op) => 'https://' + LAB + '/station/files/' + op + q));
       for (const c of calls) {
           assert.equal(c.method, 'GET');
           assert.equal(c.headers.cookie, 'fk_device=' + TOKEN);
           assert.equal(c.headers.origin, undefined, 'a GET carries no Origin');
           assert.equal(c.body, undefined);
       }
   });

   test('forward: the gate answer (POST /answer) passes on, so a gate on that computer is answered from the phone', async () => {
       const calls = [];
       const body = Buffer.from('id=s9&root=F%3A%5Cymlab%5Clab&answers=%7B%7D');
       const got = await peers.forward(cfg(), 'lab', 'POST', '/answer', FORM, body, answering(calls, 201, 'text/plain; charset=utf-8', 'answered\n'));
       assert.equal(got.status, 201);
       assert.equal(calls[0].url, 'https://' + LAB + '/answer');
       assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN);
       assert.equal(String(calls[0].body), String(body));
   });

   test('forward: the file write, the search, and a GET of /station/stop stay on this station', async () => {
       let sent = 0;
       const send = async () => { sent++; return { status: 200, headers: {}, body: Buffer.from('') }; };
       for (const [m, p] of [['POST', '/station/files/write'], ['GET', '/station/files/search?project=x&q=a'], ['GET', '/station/stop'], ['POST', '/station/files/tree']]) {
           const got = await peers.forward(cfg(), 'lab', m, p, FORM, Buffer.from(''), send);
           assert.equal(got.status, 404, m + ' ' + p);
           assert.match(String(got.body), /not passed on to another computer/);
       }
       assert.equal(sent, 0);
   });
   ```

2. Run it and watch it fail:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/peers-forward-files.test.js
   ```

   Expected: the stop and the files tests fail with `404` (`not passed on to another computer: POST /station/stop`); the `/answer` and the stays-here tests pass.

3. Write the minimal implementation. In `lib/peers.js`, replace the comment and table at `:167-171`:

   In `lib/peers.js`, replace from `// The phone's own session routes, the only ones passed on to another computer (Task 3).` through the closing `};` of `FORWARD` with:

   ```js
   // The phone's own session routes, the only ones passed on to another computer (Task 3), and,
   // since station-111, the session page's stop and its changed-files reads. The file write is
   // LOCAL on that computer too (lib/remote.js), and the search is no phone screen's, so neither is here.
   const FORWARD = {
       GET: new Set(['/station/phone.json', '/station/unreg.json', '/phone/img',
           '/station/files/tree', '/station/files/read', '/station/files/diff', '/station/files/download']),
       POST: new Set(['/answer', '/phone/attach', '/phone/detach', '/phone/say', '/phone/upload', '/station/stop']),
   };
   ```

4. Run it and watch it pass, together with the older forward test:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/peers-forward-files.test.js tests/peers-forward.test.js
   ```

   Expected: every test passes. `tests/peers-forward.test.js:40` still sees `POST /station/remote/revoke`, `GET /station/station-data.js`, `GET /station/mobile.json` and `POST /station/phone.json` refused.

5. Commit:

   ```sh
   cd F:/ymlab/fankeel && git add lib/peers.js tests/peers-forward-files.test.js && git commit -m "fix: 手機 peer 轉送停止與改過的檔（station-111 伺服器端）" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: 手機 peer session 畫出停止與改過的檔（station-111 介面那半）

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — 新的 `usePeerChanged`；`project` 與 `changed` 對 peer 改讀那台；`stop()` 貼到 `base + '/station/stop'`；底列拿掉兩個 `!machine &&`
- Read: `station-ui/src/components/MobileFiles.tsx` — `useChanged` 與 `Changed` 型別（`:10`、`:24-42`），照它的形狀寫 peer 版，不改
- Read: `station-ui/src/lib/files.ts` — `fetchTree(q, fetchImpl?)`（`:27-28`）與 `TreeEntry`（`:8`）
- Read: `station-ui/src/lib/fetch.ts` — `getJson`／`postForm` 的 `Got`，不丟例外
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: Task 1 的轉送：`POST /station/peer/<machine>/station/stop`（form `session`）回那台 `/station/stop` 的 JSON；`GET /station/peer/<machine>/station/files/tree?project=<root>&mode=changes&scope=session:<id>` 回 `{ entries: TreeEntry[] }`。
- Produces: 模組內的 `usePeerChanged(base: string, project: string, session: string): Changed`（不 export）；peer session 頁的 `data-action="stop"` 與 `data-action="files"` 兩顆鈕。

**Dispatch:** implementer, sonnet — 計畫給了全部的碼；照抄加測試。

1. Write the failing tests. In `station-ui/src/components/MobileSession.test.tsx`, in `describe('MobileSession on another computer', ...)`, replace the first test's name and its bar assertion. Replace:

   In `station-ui/src/components/MobileSession.test.tsx`, the line starting `it('reads, says, attaches and answers through /station/peer/<machine>/ without this station\'s nonce; stop, files and the /f/ report are not drawn'` and the line `expect([bar.querySelector('[data-action="stop"]'), bar.querySelector('[data-action="files"]'), screen.queryByRole('link', { name: '看完整報告' })]).toEqual([null, null, null]);` become:

   ```tsx
     it('reads, says, attaches and answers through /station/peer/<machine>/ without this station\'s nonce; stop and files are drawn, the /f/ report is not', async () => {
       const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9', gate: GATE })), [P + '/phone/attach']: created, [P + '/answer']: created });
       peer();
       const go = await screen.findByRole('button', GO);
       expect(hits[0].url).toBe(P + '/station/phone.json?id=s9');
       expect(document.querySelector('[data-block="m-session-head"]')!.textContent).toContain('lab-pc');
       const bar = document.querySelector('[data-block="m-session-bar"]')!;
       expect([Boolean(bar.querySelector('[data-action="stop"]')), Boolean(bar.querySelector('[data-action="files"]')), screen.queryByRole('link', { name: '看完整報告' })]).toEqual([true, true, null]);
   ```

   (The rest of that test, from `fireEvent.click(screen.getByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' }));` to its closing `});`, stays as it is.)

   Then, in `station-ui/src/components/MobileSession.test.tsx`, add these two tests at the end of the same `describe('MobileSession on another computer', ...)`, after `it('a peer session that really ended (its own 404) still reads 已經結束', ...)`:

   ```tsx
     it('停止 goes to the other computer\'s /station/stop with the session and without this station\'s nonce', async () => {
       const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/stop']: json({ ok: true }) });
       peer();
       await screen.findByText('兩處一起改。');
       fireEvent.click(screen.getByRole('button', { name: IDLE }));
       expect(hits.some((h) => h.url === P + '/station/stop')).toBe(false);
       fireEvent.click(screen.getByRole('button', { name: ARMED }));
       await waitFor(() => expect(hits.some((h) => h.url === P + '/station/stop')).toBe(true));
       const b = bodyOf(hits, P + '/station/stop');
       expect([b.get('session'), b.get('nonce')]).toEqual(['s9', null]);
       expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
       expect(await screen.findByRole('status')).toBeTruthy();
     });

     it('改過的檔 counts the other computer\'s changes for this session through its /station/files/tree, and opens the list', async () => {
       const entry = (path: string, kind: 'file' | 'dir') => ({ path, kind, status: kind === 'file' ? 'M' : null, add: kind === 'file' ? 1 : null, del: kind === 'file' ? 0 : null, claimedBy: null });
       const tree = { entries: [entry('lib', 'dir'), entry('lib/a.js', 'file'), entry('lib/b.js', 'file'), entry('lib/c.js', 'file')] };
       const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/files/tree']: json(tree) });
       peer();
       // 3, not the mocked useChanged's 2: the count is the other computer's, read through the prefix.
       const b = await screen.findByRole('button', { name: '改過的檔：3 個' });
       const asked = hits.find((h) => h.url.startsWith(P + '/station/files/tree'))!;
       const q = new URL(asked.url, 'http://x').searchParams;
       expect([q.get('project'), q.get('mode'), q.get('scope')]).toEqual([ROOT, 'changes', 'session:s9']);
       expect(hits.some((h) => h.url.startsWith('/station/files/'))).toBe(false);
       fireEvent.click(b);
       expect(document.querySelector('[data-block="m-files"]')!.getAttribute('data-project')).toBe(ROOT);
     });
   ```

2. Run them and watch them fail:

   ```sh
   cd F:/ymlab/fankeel && npm --prefix station-ui test -- src/components/MobileSession.test.tsx
   ```

   Expected: the three peer tests above fail — no `stop` or `files` button is drawn for a `machine`.

3. Write the implementation. In `station-ui/src/components/MobileSession.tsx`, replace the import line `import { MobileFiles, useChanged } from '@/components/MobileFiles';` with:

   In `station-ui/src/components/MobileSession.tsx`, the imports:

   ```tsx
   import { MobileFiles, useChanged } from '@/components/MobileFiles';
   import type { Changed } from '@/components/MobileFiles';
   import { fetchTree } from '@/lib/files';
   import type { TreeEntry } from '@/lib/files';
   ```

4. In `station-ui/src/components/MobileSession.tsx`, right after the closing `}` of `function usePhone(...)`, add:

   In `station-ui/src/components/MobileSession.tsx`, after `usePhone`:

   ```tsx
   /** 別台電腦的 session 改過的檔：和 MobileFiles 的 useChanged 同一個 changes 查詢（scope session:<id>），經 base（/station/peer/<machine>）轉送
    *  （lib/peers.js FORWARD）。base 或 project 空的就不讀：這台的 session 由 useChanged 讀。project 是那台的 root：phone.json 沒帶 pkey。 */
   function usePeerChanged(base: string, project: string, session: string): Changed {
     const key = base + '\n' + project + '\n' + session;
     const [got, setGot] = useState<{ key: string; files: TreeEntry[] | null; error: boolean } | null>(null);
     const [round, setRound] = useState(0);
     useEffect(() => {
       if (!base || !project) return undefined;
       let live = true;
       void fetchTree({ project, mode: 'changes', scope: 'session:' + session }, (u, i) => fetch(base + String(u), i)).then((r) => {
         if (!live) return;
         setGot(r.ok ? { key, files: r.data.entries.filter((e) => e.kind === 'file'), error: false } : { key, files: null, error: true });
       });
       return () => { live = false; };
     }, [base, project, session, key, round]);
     const mine = got && got.key === key ? got : null;
     return { session, files: mine ? mine.files : null, error: mine ? mine.error : false, retry: () => setRound((n) => n + 1) };
   }
   ```

5. In `station-ui/src/components/MobileSession.tsx`, inside `SessionPage`, replace the four lines from `// station-data is this computer's: another one's session has no row, so no project and no changed files here.` through `const changed = useChanged(project, id);` with:

   In `station-ui/src/components/MobileSession.tsx`, `SessionPage`'s project and changed files:

   ```tsx
     // station-data is this computer's: another one's session has no row, so its project is the root its phone.json names
     // and its changed files come through /station/peer/<machine>/ (usePeerChanged). Both hooks run every time; one reads.
     const row = machine ? null : ((data?.sessions ?? []) as unknown as Row[]).find((s) => s.id === id) ?? null;
     const project = machine ? (v?.root ?? '') : row?.pkey ?? '';
     const localChanged = useChanged(machine ? '' : project, id);
     const peerChanged = usePeerChanged(base, machine ? project : '', id);
     const changed = machine ? peerChanged : localChanged;
   ```

6. In `station-ui/src/components/MobileSession.tsx`, in `const stop = async () => {`, replace the line `const r = await postForm('/station/stop', { session: id, nonce: data?.nonce ?? '' });` with:

   In `station-ui/src/components/MobileSession.tsx`, `stop()`:

   ```tsx
       // Another computer's session stops on that computer, with this station's token for it and no nonce of ours.
       const r = await postForm(base + '/station/stop', { session: id, ...nonce });
   ```

7. In `station-ui/src/components/MobileSession.tsx`, in the `m-session-bar` icon row, replace from the comment `{/* Stop and the changed-files tree are this station's routes; lib/peers.js FORWARD passes neither on to another computer. */}` through the end of the stop button (its closing Button tag and brace) with:

   In `station-ui/src/components/MobileSession.tsx`, the files and stop buttons:

   ```tsx
             {/* Stop and the changed-files tree go to the session's own computer: another one's through /station/peer/<machine>/ (lib/peers.js FORWARD). */}
             <Button variant="outline" className="m-icon-btn" data-action="files" disabled={!project} aria-label={'改過的檔：' + (count ?? '—') + ' 個'} title="改過的檔" onClick={() => { changed.retry(); setFiles(true); }}>
               <Files aria-hidden="true" />{count !== null && <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] text-primary-foreground tabular-nums" aria-hidden="true">{count}</span>}
             </Button>
             <Button variant={armed ? 'destructive' : 'outline'} className={armed ? 'm-btn ms-auto' : 'm-icon-btn ms-auto'} data-action="stop" data-armed={armed || undefined} disabled={Boolean(stopping)} aria-busy={Boolean(stopping) || undefined} aria-label={stopping ? '正在停止「' + task + '」' : armed ? '再按一次停止「' + task + '」' : '停止這個 session：按兩次才停'} title="停止" onClick={() => void stop()}>
               <CircleStop aria-hidden="true" />{armed && <span aria-hidden="true">再按一次停止</span>}
             </Button>
   ```

   Also in `station-ui/src/components/MobileSession.tsx`, the comment above the `看完整報告` link in `GatePin` becomes `{/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): nothing there to pass on, so another computer's gate is answered here and its report read on that computer. */}`; the `{local && ...}` line under it stays.

8. Run them and watch them pass, then the type check:

   ```sh
   cd F:/ymlab/fankeel && npm --prefix station-ui test -- src/components/MobileSession.test.tsx && npm --prefix station-ui run check
   ```

   Expected: every test in the file passes (the local `停止 needs a second press, then posts the session and the nonce` test still reads `nonce` `n1`), and `tsc --noEmit` prints nothing.

9. File what station-111 leaves over as one new entry (notes items 1-4: a peer's single-file open in `MobileFiles.tsx`/`lib/files.ts`/`FileViewer.tsx`, the forwarded download's filename, the full `/f/<id>/gate` report on a peer, and phone.json's missing pkey), so the close below hands them on rather than dropping them. Then confirm Task 1's half is in, close the TODO and commit:

   ```sh
   cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js new --label station --title "手機 peer｜單檔與完整報告沒轉送" --description "現在：peer session 的改過檔清單讀得到，點開單一檔卻讀本機。缺什麼：單檔讀取、下載檔名、完整 gate 報告都沒經 peer 轉送，phone.json 沒有 pkey。不補會怎樣：手機看別台機器的 session 時，點檔和看報告都失敗。" --state ready --link docs/90-agent/plans/2026-11-21-todo-patrol-c-mobile-session-notes.md --body "來源：TODO 全表盤點 C 組 Task 2（station-111 剩下的部分，notes 第 1-4 項）。要做成：MobileFiles.tsx、lib/files.ts、FileViewer.tsx 帶 peer 前綴讀單檔；scripts/station.js 的 forward 保留 content-disposition；/f/<id>/gate 的完整報告有能轉送的路由；phone.json 帶 pkey。完成條件：peer session 上點開改過的檔看得到內容、下載有原檔名、看完整報告連得到，各有測試。"
   cd F:/ymlab/fankeel && node --test tests/peers-forward-files.test.js && node F:/ymlab/fankeel-dist/scripts/todo.js done station-111
   git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx && git add -u docs/90-agent/todo && git add docs/90-agent/todo/<the id todo.js new printed>.md && git commit -m "feat: 手機 peer session 有停止與改過的檔（station-111）" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

   If the `node --test` line fails, Task 1 has not landed: stop and report it rather than closing station-111. `git add -u` stages only the tracked TODO file todo.js changed; if todo.js printed a new path (an archive copy), `git add` that one path too. Never `git add docs/90-agent/todo` whole: a neighbour's untracked entries sit there.

## Task 3: 已接上的 session 有「交還電腦」鈕（station-113）

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — import `Laptop`；`detach()`；底列在 `remote` 鈕後面、只在 `v.attached` 時畫的 `data-action="detach"` 鈕
- Read: `scripts/station.js` — `:1356-1371` 的 `POST /phone/detach`（form `root`、`id`，經 `formOf()`；成功 `200` `detached\n`；沒有這個 session 時 `404 no such session on this station`），不改
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: 既有的 `POST /phone/detach`（index `## 共用介面`，`scripts/station.js:1356-1371`）；`lib/peers.js:170` 的 `FORWARD.POST` 已放行，所以 peer 的走 `base + '/phone/detach'`。
- Produces: 已接上時的 `data-action="detach"` 鈕，aria-label `交還電腦：改回由電腦接手這個 session`，title `交還電腦`。

**Dispatch:** implementer, sonnet — 計畫給了全部的碼；照抄加測試。

1. First, check what detach does: run `rg -n "detach" lib/phone.js lib/mobile.js scripts/station.js`. If `detach(root, id)` does more than drop the attachment (for example interrupts a running turn), stop and report it; the aria-label below says only that the computer takes the session back.

2. Write the failing tests. In `station-ui/src/components/MobileSession.test.tsx`, add a new block at the very end of the file:

   ```tsx
   // station-113: once the phone has attached, 交還電腦 hands the session back through POST /phone/detach (scripts/station.js).
   describe('MobileSession 交還電腦', () => {
     const BACK = /交還電腦/;
     const done = () => new Response('detached\n', { status: 200 });

     it('an attached session shows 交還電腦 as a 44px icon button; a press posts /phone/detach with root, id and the nonce, then reads phone.json again', async () => {
       let cur = view({ attached: true });
       const hits = stub({ '/station/phone.json': () => json(cur)(), '/phone/detach': done });
       mount();
       const b = await screen.findByRole('button', { name: BACK });
       expect([b.getAttribute('title'), b.getAttribute('data-action')]).toEqual(['交還電腦', 'detach']);
       expect(b.className.split(' ')).toContain('m-icon-btn');
       expect(b.parentElement!.className.split(' ')).toContain('gap-2');
       cur = view();
       fireEvent.click(b);
       await waitFor(() => expect(hits.some((h) => h.url === '/phone/detach')).toBe(true));
       const f = bodyOf(hits, '/phone/detach');
       expect([f.get('root'), f.get('id'), f.get('nonce')]).toEqual([ROOT, 's1', 'n1']);
       expect(await screen.findByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' })).toBeTruthy();
       expect(screen.queryByRole('button', { name: BACK })).toBeNull();
       expect(phoneHits(hits)).toBe(2);
     });

     it('a session the phone has not attached draws no 交還電腦', async () => {
       stub({ '/station/phone.json': json(view()) });
       mount();
       await screen.findByText('兩處一起改。');
       expect(screen.queryByRole('button', { name: BACK })).toBeNull();
       expect(document.querySelector('[data-action="detach"]')).toBeNull();
     });

     it('a refused 交還電腦 says why under the bar, in Chinese', async () => {
       stub({ '/station/phone.json': json(view({ attached: true })), '/phone/detach': () => new Response('no such session on this station', { status: 404 }) });
       mount();
       fireEvent.click(await screen.findByRole('button', { name: BACK }));
       const a = await screen.findByRole('alert');
       expect(a.textContent).toContain('找不到這個 session');
       expect(document.querySelector('[data-block="m-session-bar"]')!.contains(a)).toBe(true);
     });

     it('on another computer 交還電腦 posts that computer\'s /phone/detach without this station\'s nonce', async () => {
       const P = '/station/peer/lab-pc';
       const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9', attached: true })), [P + '/phone/detach']: done });
       render(<MobileSession id="s9" machine="lab-pc" data={DATA} back={() => {}} />);
       fireEvent.click(await screen.findByRole('button', { name: BACK }));
       await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/detach')).toBe(true));
       const f = bodyOf(hits, P + '/phone/detach');
       expect([f.get('id'), f.get('nonce')]).toEqual(['s9', null]);
       expect(hits.some((h) => h.url === '/phone/detach')).toBe(false);
     });
   });
   ```

3. Run them and watch them fail:

   ```sh
   cd F:/ymlab/fankeel && npm --prefix station-ui test -- src/components/MobileSession.test.tsx
   ```

   Expected: the four `交還電腦` tests fail (no button named 交還電腦) except `a session the phone has not attached draws no 交還電腦`, which passes now and must still pass after.

4. Write the implementation. In `station-ui/src/components/MobileSession.tsx`, the lucide import becomes:

   In `station-ui/src/components/MobileSession.tsx`, the icon import:

   ```tsx
   import { ChevronLeft, CirclePause, CircleStop, Files, Laptop, Moon, Play, Smartphone, Wrench } from 'lucide-react';
   ```

5. In `station-ui/src/components/MobileSession.tsx`, right after the closing `};` of `const attach = async () => { ... };`, add:

   In `station-ui/src/components/MobileSession.tsx`, after `attach`:

   ```tsx
     /** 交還電腦（station-113）：POST /phone/detach，別台電腦的經 base 轉過去；收下就馬上再讀 phone.json，attached 變回 false。 */
     const detach = async () => {
       setSaid(null);
       const r = await postForm(base + '/phone/detach', { root, id, ...nonce });
       if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
     };
   ```

6. In `station-ui/src/components/MobileSession.tsx`, in the icon row, right after the `data-action="remote"` `<Button ...>...</Button>` line, add:

   In `station-ui/src/components/MobileSession.tsx`, after the remote button:

   ```tsx
             {/* Only while attached: the remote button above is aria-disabled then, and this is the way back to the computer. */}
             {v?.attached && <Button variant="outline" className="m-icon-btn" data-action="detach" aria-label="交還電腦：改回由電腦接手這個 session" title="交還電腦" onClick={() => void detach()}><Laptop aria-hidden="true" /></Button>}
   ```

   And in the file's header comment (line 2), `底下一排圖示：接上遠端、改過的檔（角上檔數）、停止（按兩次）` becomes `底下一排圖示：接上遠端（接上後多一顆交還電腦）、改過的檔（角上檔數）、停止（按兩次）`.

7. Run them and watch them pass, then the type check:

   ```sh
   cd F:/ymlab/fankeel && npm --prefix station-ui test -- src/components/MobileSession.test.tsx && npm --prefix station-ui run check
   ```

   Expected: every test in the file passes and `tsc --noEmit` prints nothing. Deleting the `{v?.attached && <Button ... data-action="detach" ...>}` line turns the first, third and fourth `交還電腦` tests red — that is the TODO's 「拿掉該控制時測試轉紅」.

8. Close the TODO and commit:

   ```sh
   cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done station-113
   git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx && git add -u docs/90-agent/todo && git commit -m "feat: 手機 session 接上後有交還電腦鈕（station-113）" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| station-111 手機 peer｜停不了看不到檔 — station-ui/src/components/MobileSession.tsx:327 遠端機器的檔案鈕仍被藏起來 — do now（要改代理轉送、介面和測試，可能不只一個 session） | Task 1（轉送）、Task 2（介面）；peer 上點開單一檔與完整 gate 報告留給下一組，見 notes |
| station-113 手機 session｜缺交還電腦鈕 — MobileSession.tsx:328 附著後沒有交還鈕；伺服器有沒有 detach 端點沒查 — do now | Task 3（端點已在 `scripts/station.js:1356-1371`） |
