---
status: current
task: task-20261119T031644
---

# station 版面重新設計 J2 手機 session 頁與看檔 Implementation Plan

**Goal:** 手機 /m 有一個完整的 session 頁（返回、任務、route 點點、對話、gate 釘底、接遠端、改過的檔、按兩次停止、含麥克風的說一句話），「改過的檔」整頁換成清單，點檔全螢幕唯讀看內容／改動並可下載。
**Architecture:** 兩個新元件：`MobileFiles.tsx`（清單 `MobileFiles`、看檔 `FileView`、讀檔數的 `useChanged`）只靠 C 組的 `station-ui/src/lib/files.ts` 與 G 組的 `FileViewer readOnly`——後者一律經 D 組的 `await loadLazy('editor')` 拿，從不靜態 import `FileViewer.tsx`，CodeMirror 才不會進 /m 內嵌的 `app.js`；`MobileSession.tsx` 每 2 秒讀 `/station/phone.json?id=`，畫對話與底部動作列，gate 用 `@/lib/answer.js` 的 `sendHeld` 送（5 秒內可復原）。兩者都不 import `Mobile.tsx`（J1 組正在改它）；J1 只用 `MobileSession` 這一個名字。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、@testing-library/react 16.3.3、jsdom 31.0.0、lucide-react 1.72.0（`station-ui/package.json`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- 不加任何依賴（`CONTRIBUTING.md:41`：no new dependency）；`station-ui/package.json` 屬 G 組，本組不碰。
- 版本照 `station-ui/package.json`：React 19.3.1、vitest 5.1.0、@testing-library/react 16.3.3、jsdom 31.0.0、lucide-react 1.72.0；圖示只用 lucide-react 已有的名字。
- 寫法照 `station-ui/src/components/Mobile.tsx`：兩格縮排、單引號、分號、`@/` 指 `station-ui/src/`、檔頭一行中文註解說這檔畫哪張 mockup。
- 每個測試只跑自己的檔：在 `station-ui/` 下 `npx vitest run src/components/<檔>.test.tsx`；完成前 `npx tsc --noEmit`。全套由 parent 跑。
- vitest 把 `.css` import 換成空的（`station-ui/src/components/Mobile.test.tsx:29`）；本組不擁有任何 CSS 檔，版面只用 Tailwind 工具類與 `Mobile.css` 已有的類（`m-top`、`m-icon-btn`、`m-btn`、`m-row`、`m-field-err`、`sd-link`），`Mobile.css` 屬 J1 組。
- fetch 的假法照 `station-ui/src/components/Mobile.test.tsx:45-55`（`vi.stubGlobal('fetch', …)`、依 url 前綴回 `Response`）；`postForm` 的 body 是 `URLSearchParams`（`station-ui/src/lib/fetch.ts:60`）。
- 手機只能看不能改（spec §4 第五點）：本組畫面沒有任何編輯入口，`FileViewer` 一律帶 `readOnly`；`POST /station/files/write` 對配對手機一律 403（index `## 共用介面`）。
- `FileViewer` 只經 `loadLazy('editor')`（`station-ui/src/lib/lazy.ts`，D 組）拿到，`editor` 模組是 `{ FileViewer }`；本組任何檔都不得 `import … from '@/components/FileViewer'`，CodeMirror 必須留在 `editor.js`，不進 `app.js`（index `## 共用介面`「延後載入的 bundle」、`loadLazy`）。
- 讀檔大小上限 `FILE_MAX` = 2 MB，超過時 `/station/files/read` 回 `tooBig: true, text: null`（index `## 共用介面`）。
- 按鈕用圖示加 `aria-label`、少放字；每列一行主文字（`.fankeel/build/task-20261119T031644/design.md:29`）。點擊區至少 44px（`MobileMedia.tsx` 的 `size-11`）。
- 停止要按兩次（spec §7 第一點）；自由輸入都有麥克風：用 `station-ui/src/components/MobileMedia.tsx` 的 `Composer`（它的 `onSend` 回 `void | Promise<boolean>`）。

## Risks

- `station-ui/src/lib/files.ts`（C 組）的五個函式都不丟例外，回 `Promise<Got<T>>`（index `## 共用介面` 的 `files.ts`／`fetchTree`／`fetchRead` 列，`docs/90-agent/plans/2026-11-19-station-redesign-c-server.md:827-831`）— Task 1 — `useChanged` 與 `FileView` 一律 `r.ok ? r.data : setError(true)`，不寫 reject 分支；`Entry`／`Read` 直接用 C 匯出的 `TreeEntry`／`FileText`；測試的假 `fetchTree`／`fetchRead` 回 `{ ok: true, data }` 或 `{ ok: false, status: 0, why: 'network' }`。
- `FileViewer`（G 組）的 `scope` 預設 `worktree`（index `## 共用介面` 的 `FileViewer` 列），不傳就看到工作區對 HEAD，不是「這個 session 改的」— Task 1 — session id 跟著 `Changed.session` 傳到 `FileView`，一律畫 `scope={'session:' + session}`；測試斷言看檔時 `data-scope` 是 `session:s1`。`nonce` 不傳（唯讀，不寫檔）。
- `loadLazy('editor')` 在 G 組的 `station-ui/src/lazy/editor.tsx` 還不在時會失敗 — Task 1 — `viewerOf` 失敗時清掉快取、畫「讀不到這個檔」加重新讀取，不留一個永遠失敗的 Promise；測試用 `vi.mock('@/lib/lazy')`，不碰真的 bundle。
- `FileView` 先打一次 `fetchRead` 判斷二進位／太大，`FileViewer` 自己又讀一次內容 — Task 1 — 讀 `FileViewer.tsx`：若它接受預先讀好的內容或自己畫二進位／太大，改傳它；否則留著兩次讀（2 MB 上限內），已寫進 notes。
- `phone.json` 的 `chat` 每列形狀：說話是 `{ role, text, at }`，工具是 `{ role: 'tool', id, tool, label, at }`、結束是 `{ role: 'tool-end', id, ok, at }`（`hooks/budget.js:57`、`:61`，`lib/mobile.js:249`）— Task 2 — `itemsOf` 依這三種寫；其他 role 不會出現（`lib/phone.js:20` 的 `ROLES`）。
- station-data 的 session 帶 `pkey`（`lib/station.js:991`），`files/*` 的 `project` 參數吃它 — Task 2 — `data` 是 null 或找不到這個 session 時沒有 `pkey`，「改過的檔」鈕停用而不是打錯的 project。
- 多選題（`multiSelect`）在 gate 釘條上當單選送一個 label — Task 3 — 要完整多選回答，釘條下方的「看完整報告」連到 `/f/<id>/gate`（與 `Mobile.tsx:190` 同一條）。

## Task 1: 改過的檔清單與全螢幕唯讀看檔

**Files:**
- Modify: `station-ui/src/components/MobileFiles.tsx` — 新檔：`useChanged`、`MobileFiles`（清單）、`FileView`（看檔與看不了的檔）、`nameOf`／`dirOf`／`sizeWords`、`useEdgeSwipe`
- Read: `station-ui/src/lib/files.ts` — `fetchTree`、`fetchRead`、`downloadHref` 的參數與回傳（C 組）
- Read: `station-ui/src/lib/lazy.ts` — `loadLazy(name: 'editor'|'review'): Promise<LazyModule>`（D 組）
- Read: `station-ui/src/components/FileViewer.tsx` — `<FileViewer project path mode scope readOnly />` 的 props（G 組）；只讀 props，不 import；`nonce` 不傳
- Read: `.fankeel/build/2026-11-19-m-redesign/mockup-D6.html` — `m-files`、`m-file-view`、`m-file-blocked` 三塊與 loading／empty／error 變體
- Test: `station-ui/src/components/MobileFiles.test.tsx`

**Interfaces:**
- Consumes: `fetchTree(q: { project: string, mode: 'changes', scope: string }) → Promise<Got<{ entries: TreeEntry[] }>>`、`fetchRead(q: { project: string, path: string }) → Promise<Got<FileText>>`、`downloadHref(project: string, path: string): string`、型別 `TreeEntry`、`FileText`（`station-ui/src/lib/files.ts`，C 組；`Got<T>` 見 `station-ui/src/lib/fetch.ts:3`）；`loadLazy('editor') → Promise<{ FileViewer }>`（`station-ui/src/lib/lazy.ts`，D 組），其中 `FileViewer(p: { project: string, path: string, mode: 'content' | 'diff', scope?: string, readOnly?: boolean, nonce?: string })`（G 組；本組傳 `scope` 與 `readOnly`，不傳 `nonce`）
- Produces: `type Changed = { session: string, files: TreeEntry[] | null, error: boolean, retry(): void }`、`useChanged(project: string, session: string): Changed`、`MobileFiles(p: { changed: Changed, project: string, task: string, onBack(): void })`、`FileView(p: { project: string, session: string, entry: TreeEntry, onBack(): void })`、`nameOf(path) / dirOf(path) / sizeWords(bytes): string`，全部從 `@/components/MobileFiles` 匯出

**Flows:** F6

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   In `station-ui/src/components/MobileFiles.test.tsx`, write:

   ```tsx
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';

   const files = vi.hoisted(() => ({
     fetchTree: vi.fn(),
     fetchRead: vi.fn(),
     downloadHref: (p: string, f: string) => '/station/files/download?project=' + encodeURIComponent(p) + '&path=' + encodeURIComponent(f),
   }));
   vi.mock('@/lib/files', () => files);
   const lazy = vi.hoisted(() => ({ loadLazy: vi.fn() }));
   vi.mock('@/lib/lazy', () => lazy);
   lazy.loadLazy.mockResolvedValue({
     FileViewer: (p: { path: string; mode: string; scope?: string; readOnly?: boolean }) => <div data-testid="viewer" data-path={p.path} data-mode={p.mode} data-scope={p.scope} data-readonly={String(Boolean(p.readOnly))} />,
   });
   import { MobileFiles, dirOf, nameOf, sizeWords, useChanged } from './MobileFiles';

   const P = 'F:\\ymlab\\fankeel';
   const entry = (path: string, more: object = {}) => ({ path, kind: 'file', status: 'M', add: 3, del: 1, claimedBy: null, ...more });
   const TREE = { entries: [entry('lib/remote.js', { add: 111, del: 39 }), { path: 'lib', kind: 'dir', status: null, add: null, del: null, claimedBy: null }, entry('assets/pane/chip.png', { add: null, del: null }), entry('lib/old.js', { status: 'D', add: 0, del: 40 })] };
   const read = (more: object = {}) => ({ ok: true, data: { path: 'lib/remote.js', size: 4200, binary: false, tooBig: false, text: 'x', claimedBy: null, ...more } });
   const tree = (entries: object[] = TREE.entries) => ({ ok: true, data: { entries } });
   function Page({ onBack = () => {} }: { onBack?(): void }) {
     const changed = useChanged(P, 's1');
     return <MobileFiles changed={changed} project={P} task="Pane 遠端 chip 被拒時顯示原因" onBack={onBack} />;
   }
   const list = () => document.querySelector('[data-block="m-files"]') as HTMLElement;

   afterEach(() => { files.fetchTree.mockReset(); files.fetchRead.mockReset(); });

   describe('MobileFiles helpers', () => {
     it('name, folder, size words', () => {
       expect([nameOf('lib/remote.js'), dirOf('lib/remote.js'), dirOf('README.md')]).toEqual(['remote.js', 'lib/', '']);
       expect([sizeWords(900), sizeWords(18 * 1024), sizeWords(1.2 * 1048576)]).toEqual(['900 B', '18 KB', '1.2 MB']);
     });
   });

   describe('MobileFiles', () => {
     it('lists only the files of this session, with + and −, and asks for scope session:<id>', async () => {
       files.fetchTree.mockResolvedValue(tree());
       render(<Page />);
       expect(await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' })).toBeTruthy();
       expect(files.fetchTree).toHaveBeenCalledWith({ project: P, mode: 'changes', scope: 'session:s1' });
       expect(list().querySelectorAll('[data-action="open-file"]').length).toBe(3);
       expect(list().querySelector('[data-count]')!.textContent).toContain('3');
       expect(screen.getByRole('heading', { level: 1, name: '改過的檔' })).toBeTruthy();
     });

     it('opens a file full screen, read only, switches to 改動, downloads, and comes back to the same list', async () => {
       files.fetchTree.mockResolvedValue(tree());
       files.fetchRead.mockResolvedValue(read());
       render(<Page />);
       fireEvent.click(await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' }));
       const v = await screen.findByTestId('viewer');
       expect([v.dataset.path, v.dataset.mode, v.dataset.scope, v.dataset.readonly]).toEqual(['lib/remote.js', 'content', 'session:s1', 'true']);
       expect(screen.queryByRole('button', { name: /編輯/ })).toBeNull();
       expect(lazy.loadLazy).toHaveBeenCalledWith('editor');
       fireEvent.click(screen.getByRole('button', { name: '看改動' }));
       expect(screen.getByTestId('viewer').dataset.mode).toBe('diff');
       expect(screen.getByTestId('viewer').dataset.scope).toBe('session:s1');
       const dl = screen.getByRole('link', { name: '下載 remote.js' });
       expect([dl.getAttribute('href'), dl.getAttribute('download')]).toEqual([files.downloadHref(P, 'lib/remote.js'), 'remote.js']);
       fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
       expect(screen.queryByTestId('viewer')).toBeNull();
       expect(list().hasAttribute('inert')).toBe(false);
     });

     it('a binary file gets only a download, a deleted file opens on 改動', async () => {
       files.fetchTree.mockResolvedValue(tree());
       files.fetchRead.mockResolvedValue(read({ path: 'assets/pane/chip.png', size: 18 * 1024, binary: true, text: null }));
       render(<Page />);
       fireEvent.click(await screen.findByRole('button', { name: '打開 assets/pane/chip.png' }));
       const blocked = await waitFor(() => document.querySelector('[data-block="m-file-blocked"]') as HTMLElement);
       expect(blocked.dataset.variant).toBe('binary');
       expect(screen.queryByTestId('viewer')).toBeNull();
       expect(screen.getByRole('link', { name: '下載 · 18 KB' }).getAttribute('download')).toBe('chip.png');
       fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
       files.fetchRead.mockResolvedValue(read({ path: 'lib/old.js' }));
       fireEvent.click(screen.getByRole('button', { name: '打開 lib/old.js：+0 −40' }));
       expect((await screen.findByTestId('viewer')).dataset.mode).toBe('diff');
     });

     it('empty and unreachable lists say so; 重新讀取 asks again', async () => {
       files.fetchTree.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' }).mockResolvedValueOnce(tree([]));
       render(<Page />);
       expect((await screen.findByRole('alert')).textContent).toContain('讀不到改過的檔');
       fireEvent.click(screen.getByRole('button', { name: '重新讀取' }));
       expect(await screen.findByText('還沒改任何檔')).toBeTruthy();
       expect(files.fetchTree).toHaveBeenCalledTimes(2);
     });

     it('a swipe from the left edge goes back', async () => {
       const onBack = vi.fn();
       files.fetchTree.mockResolvedValue(tree());
       render(<Page onBack={onBack} />);
       await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' });
       act(() => {
         fireEvent.touchStart(list(), { touches: [{ clientX: 8, clientY: 300 }] });
         fireEvent.touchEnd(list(), { changedTouches: [{ clientX: 140, clientY: 310 }] });
       });
       expect(onBack).toHaveBeenCalledTimes(1);
     });
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/components/MobileFiles.test.tsx` — fails because the MobileFiles module does not exist yet.

3. Write the minimal implementation.

   In `station-ui/src/components/MobileFiles.tsx`, write:

   ```tsx
   // station-ui/src/components/MobileFiles.tsx — /m 一個 session 改過的檔（mockup-D6.html m-files、m-file-view、m-file-blocked）：整頁清單 →
   // 全螢幕唯讀看檔（內容／改動、行號由 FileViewer 畫、下載）；看不了的檔（二進位、超過 2 MB）只給下載。手機只能看，沒有編輯。
   import { useEffect, useRef, useState } from 'react';
   import type { ReactNode, TouchEvent } from 'react';
   import { ChevronLeft, Download, FileCode, FileDiff, FileImage, Files, Lock } from 'lucide-react';
   import { downloadHref, fetchRead, fetchTree } from '@/lib/files';
   import type { FileText, TreeEntry } from '@/lib/files';
   import { loadLazy } from '@/lib/lazy';

   type Entry = TreeEntry;
   type Read = FileText;
   export type Changed = { session: string; files: Entry[] | null; error: boolean; retry(): void };
   type Viewer = (p: { project: string; path: string; mode: 'content' | 'diff'; scope?: string; readOnly?: boolean }) => ReactNode;
   let editor: Promise<Viewer> | null = null;
   /** FileViewer 只從延後載入的 editor.js 拿（CodeMirror 不進 app.js）；載不到就清掉快取，下次重試。 */
   const viewerOf = () => (editor ??= loadLazy('editor').then((m) => (m as unknown as { FileViewer: Viewer }).FileViewer, (e: unknown) => { editor = null; throw e; }));
   const EDGE = 24;
   const SWIPE = 80;
   const LOCKED = '只能看；要改，回電腦開 station 的「檔案」頁';
   const SAFE = 'pb-[max(0.75rem,env(safe-area-inset-bottom))]';

   export const nameOf = (p: string) => p.slice(p.lastIndexOf('/') + 1);
   export const dirOf = (p: string) => p.slice(0, p.lastIndexOf('/') + 1);
   export const sizeWords = (n: number) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB');

   /** 這個 session 改過的檔（changes 模式、scope session:<id>）；資料夾不算檔數。project 是 station-data 的 pkey，空的就不讀。 */
   export function useChanged(project: string, session: string): Changed {
     const [files, setFiles] = useState<Entry[] | null>(null);
     const [error, setError] = useState(false);
     const [round, setRound] = useState(0);
     useEffect(() => {
       if (!project) return undefined;
       let live = true;
       setError(false);
       // files.ts 不丟例外：失敗是 ok: false 的 Got（fetch.ts:3）。
       void fetchTree({ project, mode: 'changes', scope: 'session:' + session }).then((r) => {
         if (!live) return;
         if (r.ok) setFiles(r.data.entries.filter((e) => e.kind === 'file'));
         else setError(true);
       });
       return () => { live = false; };
     }, [project, session, round]);
     return { session, files, error, retry: () => setRound((n) => n + 1) };
   }

   /** 從左邊緣（24px 內）往右滑 80px 以上、上下沒怎麼動：回上一層（mockup-D6「從左邊緣往右滑回」）。 */
   export function useEdgeSwipe(back: () => void) {
     const from = useRef<{ x: number; y: number } | null>(null);
     return {
       onTouchStart: (e: TouchEvent) => { const t = e.touches[0]; from.current = t && t.clientX <= EDGE ? { x: t.clientX, y: t.clientY } : null; },
       onTouchEnd: (e: TouchEvent) => {
         const f = from.current;
         const t = e.changedTouches[0];
         from.current = null;
         if (f && t && t.clientX - f.x >= SWIPE && Math.abs(t.clientY - f.y) < SWIPE) back();
       },
     };
   }

   function Top({ label, title, sub, id, onBack }: { label: string; title: string; sub?: string; id?: string; onBack(): void }) {
     return (
       <header className="m-top pt-[max(0.5rem,env(safe-area-inset-top))]">
         <button type="button" className="m-icon-btn" data-action="back" aria-label={label} title={label} onClick={onBack}><ChevronLeft aria-hidden="true" /></button>
         <div className="min-w-0 flex-1">
           <h1 id={id} className="truncate" dir="auto" title={title}>{title}</h1>
           {sub && <span className="block truncate text-xs text-muted-foreground" dir="auto" title={sub}>{sub}</span>}
         </div>
       </header>
     );
   }

   function Problem({ why, act, onRetry }: { why: string; act: string; onRetry(): void }) {
     return <div className="flex flex-col items-start gap-2 p-4" role="alert"><p className="font-medium">{why}</p><button type="button" className="m-btn" data-action="retry" onClick={onRetry}>{act}</button></div>;
   }

   const Locked = () => <span className="inline-flex size-11 items-center justify-center" title={LOCKED}><Lock aria-hidden="true" /><span className="sr-only">{LOCKED}</span></span>;

   /** 看一個檔：先讀 meta 判斷二進位／太大；看得了的交給 FileViewer（唯讀、改動只看這個 session），刪掉的檔直接看改動。 */
   export function FileView({ project, session, entry, onBack }: { project: string; session: string; entry: Entry; onBack(): void }) {
     const { path } = entry;
     const [meta, setMeta] = useState<Read | null>(null);
     const [error, setError] = useState(false);
     const [round, setRound] = useState(0);
     const [mode, setMode] = useState<'content' | 'diff'>(entry.status === 'D' ? 'diff' : 'content');
     const [View, setView] = useState<Viewer | null>(null);
     useEffect(() => {
       let live = true;
       setMeta(null);
       setError(false);
       void fetchRead({ project, path }).then((r) => { if (!live) return; if (r.ok) setMeta(r.data); else setError(true); });
       viewerOf().then((V) => { if (live) setView(() => V); }, () => { if (live) setError(true); });
       return () => { live = false; };
     }, [project, path, round]);
     const swipe = useEdgeSwipe(onBack);
     const name = nameOf(path);
     const href = downloadHref(project, path);
     const frame = 'fixed inset-0 z-20 flex flex-col bg-background';
     const top = <Top label="返回改過的檔" title={name} sub={dirOf(path)} onBack={onBack} />;
     if (meta && entry.status !== 'D' && (meta.binary || meta.tooBig)) {
       return (
         <section data-block="m-file-blocked" data-variant={meta.binary ? 'binary' : 'too-big'} className={frame} aria-labelledby="fb-h" {...swipe}>
           {top}
           <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
             {meta.binary ? <FileImage className="size-12" aria-hidden="true" /> : <FileCode className="size-12" aria-hidden="true" />}
             <p id="fb-h" className="font-medium">{meta.binary ? '二進位檔，下載後用相簿打開' : '超過 2 MB，下載後用「檔案」app 打開'}</p>
             <Locked />
           </div>
           <div className={'p-3 ' + SAFE}>
             <a className="m-btn flex w-full items-center justify-center gap-2" href={href} download={name} data-action="download" aria-describedby="fb-n"><Download aria-hidden="true" />下載 · {sizeWords(meta.size)}</a>
             <p className="sr-only" id="fb-n">存到手機的「下載項目」；只會下載，不會改電腦上的檔。</p>
           </div>
         </section>
       );
     }
     let body: ReactNode;
     if (error) body = <Problem why="讀不到這個檔：電腦沒回應。" act="重新讀取" onRetry={() => setRound((n) => n + 1)} />;
     else if (!meta || !View) body = <p className="p-4 text-muted-foreground" aria-busy="true">讀取中…</p>;
     else if (meta.size === 0 && mode === 'content') body = <p className="p-4 text-muted-foreground">這個檔是空的</p>;
     else body = <View project={project} path={path} mode={mode} scope={'session:' + session} readOnly />;
     const tool = 'inline-flex size-11 items-center justify-center rounded-md aria-pressed:bg-muted';
     return (
       <section data-block="m-file-view" data-mode={mode} className={frame} aria-label={'看檔：' + path} {...swipe}>
         {top}
         <div className="min-h-0 flex-1 overflow-auto" tabIndex={0} aria-label="檔案內容，可捲動">{body}</div>
         <nav className={'flex items-center justify-around border-t pt-1 ' + SAFE} aria-label="看檔工具">
           <button type="button" className={tool} data-action="mode-content" aria-pressed={mode === 'content'} aria-label="看內容" title="內容" onClick={() => setMode('content')}><FileCode aria-hidden="true" /></button>
           <button type="button" className={tool} data-action="mode-diff" aria-pressed={mode === 'diff'} aria-label="看改動" title="改動" onClick={() => setMode('diff')}><FileDiff aria-hidden="true" /></button>
           <Locked />
           <a className={tool} href={href} download={name} data-action="download" aria-label={'下載 ' + name} title="下載"><Download aria-hidden="true" /></a>
         </nav>
       </section>
     );
   }

   /** 改過的檔整頁：一列一個檔（檔名一行、資料夾灰字、+/−）；看檔蓋在上面，清單留著，回來停在原來的位置。 */
   export function MobileFiles({ changed, project, task, onBack }: { changed: Changed; project: string; task: string; onBack(): void }) {
     const [open, setOpen] = useState<Entry | null>(null);
     const swipe = useEdgeSwipe(onBack);
     const list = changed.files;
     const add = (list ?? []).reduce((n, e) => n + (e.add ?? 0), 0);
     const del = (list ?? []).reduce((n, e) => n + (e.del ?? 0), 0);
     const state = changed.error && !list ? 'error' : !list ? 'loading' : list.length ? undefined : 'empty';
     return (
       <>
         <section data-block="m-files" data-state={state} className="flex min-h-dvh flex-col" aria-labelledby="mf-h" aria-busy={state === 'loading' || undefined} inert={open !== null} {...swipe}>
           <Top id="mf-h" label="返回 session 頁" title="改過的檔" sub={task} onBack={onBack} />
           {state === 'error' && <Problem why="讀不到改過的檔：電腦沒回應。" act="重新讀取" onRetry={changed.retry} />}
           {state === 'loading' && <p className="p-4 text-muted-foreground">讀取中…</p>}
           {state === 'empty' && <div className="flex flex-col items-center gap-2 p-8 text-center"><Files className="size-10" aria-hidden="true" /><p className="font-medium">還沒改任何檔</p><p className="text-muted-foreground">改了或新增檔案就會列在這裡</p></div>}
           {list && list.length > 0 && <>
             <p className="flex items-center gap-2 px-4 py-2 tabular-nums" data-count><Files className="size-4" aria-hidden="true" /><b>{list.length}</b><span className="sr-only"> 個檔</span><span className="text-[var(--sd-ok)]">+{add.toLocaleString()}</span><span className="text-[var(--sd-bad)]">−{del.toLocaleString()}</span></p>
             <ul className="m-rows">{list.map((e) => (
               <li key={e.path}>
                 <button type="button" className="m-row flex w-full items-center gap-3 text-start" data-action="open-file" aria-label={'打開 ' + e.path + (e.add === null ? '' : '：+' + e.add + ' −' + (e.del ?? 0))} onClick={() => setOpen(e)}>
                   {e.add === null ? <FileImage className="size-5 shrink-0" aria-hidden="true" /> : <FileCode className="size-5 shrink-0" aria-hidden="true" />}
                   <span className="min-w-0 flex-1"><span className="block truncate" dir="auto">{nameOf(e.path)}</span><span className="block text-xs text-muted-foreground [overflow-wrap:anywhere]" dir="auto">{dirOf(e.path)}</span></span>
                   {e.add !== null && <span className="shrink-0 text-xs tabular-nums" aria-hidden="true"><span className="text-[var(--sd-ok)]">+{e.add}</span> <span className="text-[var(--sd-bad)]">−{e.del ?? 0}</span></span>}
                 </button>
               </li>
             ))}</ul>
           </>}
         </section>
         {open && <FileView key={open.path} project={project} session={changed.session} entry={open} onBack={() => setOpen(null)} />}
       </>
     );
   }
   ```

4. Run it and watch it pass: `cd station-ui && npx vitest run src/components/MobileFiles.test.tsx`, then `npx tsc --noEmit`.

5. Commit: `git add station-ui/src/components/MobileFiles.tsx station-ui/src/components/MobileFiles.test.tsx && git commit -m "feat(station-ui): /m 改過的檔清單與唯讀看檔"`.

## Task 2: session 頁（對話、接遠端、改過的檔、按兩次停止、說一句話）

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — 新檔：`MobileSession`、`itemsOf`、`toolSum`、`posOf`、`sayWhy`、`usePhone`
- Read: `station-ui/src/components/MobileFiles.tsx` — `useChanged`、`MobileFiles`、`Changed`（Task 1）
- Read: `station-ui/src/components/MobileMedia.tsx` — `Composer(props: { sessionId, root, nonce?, onSend(text): void | Promise<boolean> })`
- Read: `station-ui/src/lib/fetch.ts` — `getJson<T>(url) → Promise<Got<T>>`、`postForm(url, fields) → Promise<Got<string>>`
- Read: `station-ui/src/lib/route.ts` — `StationData`（`sessions[]` 帶 `pkey`、`root`、`task`；`nonce?`）
- Read: `.fankeel/build/2026-11-19-m-redesign/mockup.html` — `screen-session`（`m-session-head`、`m-chat`、`m-session-bar` 與 armed、error、empty 變體）
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: `useChanged(project: string, session: string): Changed`、`MobileFiles(p: { changed: Changed, project: string, task: string, onBack(): void })`（Task 1）
- Produces: `MobileSession(p: { id: string, data: StationData, back(): void })`（index `## 共用介面`，J1 用）；`type Line = { role: 'desktop' | 'phone' | 'assistant' | 'tool' | 'tool-end', text?: string, tool?: string, label?: string, at?: number }`、`type PhoneView`、`itemsOf(chat: Line[]): Item[]`、`toolSum(tools: string[]): string`、`posOf(stage: string, route: string[]): string`、`sayWhy(status: number, why: string): string`

**Flows:** F4

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   In `station-ui/src/components/MobileSession.test.tsx`, write:

   ```tsx
   import { fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import type { StationData } from '@/lib/route';
   import { MobileSession, itemsOf, posOf, sayWhy, toolSum } from './MobileSession';
   import type { Line } from './MobileSession';

   vi.mock('@/components/MobileMedia', () => ({
     Composer: (p: { sessionId: string; onSend(text: string): unknown }) => <form data-block="m-detail-att" data-session={p.sessionId}><button type="button" onClick={() => void p.onSend('下一句')}>送出下一句</button></form>,
   }));
   vi.mock('@/components/MobileFiles', () => ({
     useChanged: () => ({ files: [{ path: 'lib/a.js' }, { path: 'lib/b.js' }], error: false, retry: () => {} }),
     MobileFiles: (p: { project: string; onBack(): void }) => <section data-block="m-files" data-project={p.project}><button type="button" onClick={p.onBack}>回 session</button></section>,
   }));

   const T0 = Date.now();
   const ROOT = 'F:\\ymlab\\fankeel';
   const TASK = 'lib/handoff.js 計畫檔名';
   const CHAT: Line[] = [
     { role: 'desktop', text: 'group handoff 的檔名要帶計畫 stem', at: T0 }, { role: 'assistant', text: '好，先看 fileFor。', at: T0 },
     { role: 'tool', tool: 'Read', label: 'lib/handoff.js', at: T0 }, { role: 'tool-end', at: T0 }, { role: 'tool', tool: 'Read', label: 'lib/render.js', at: T0 },
     { role: 'tool', tool: 'Grep', label: 'handoffPath', at: T0 }, { role: 'assistant', text: '兩處一起改。', at: T0 },
   ];
   export const view = (more: object = {}) => ({ id: 's1', root: ROOT, task: TASK, stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'running', attached: false, gate: null, chat: CHAT, ...more });
   export const DATA = { sessions: [{ id: 's1', pkey: ROOT, root: ROOT, task: TASK }], nonce: 'n1' } as unknown as StationData;
   type Hit = { url: string; init?: RequestInit };
   export function stub(routes: Record<string, () => Response>) {
     const hits: Hit[] = [];
     vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
       hits.push({ url, init });
       const key = Object.keys(routes).find((k) => url.startsWith(k));
       return key ? routes[key]() : new Response('no route', { status: 404 });
     }));
     return hits;
   }
   export const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
   export const bodyOf = (hits: Hit[], url: string) => new URLSearchParams(hits.find((h) => h.url === url)!.init!.body as URLSearchParams);
   const mount = (back = () => {}) => render(<MobileSession id="s1" data={DATA} back={back} />);

   afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

   describe('MobileSession helpers', () => {
     it('groups tools, sums their names, says the position and the refusal', () => {
       expect(itemsOf(CHAT).map((i) => i.kind)).toEqual(['say', 'say', 'tools', 'say']);
       expect(toolSum(['Read', 'Read', 'Grep'])).toBe('Read ×2 · Grep');
       expect([posOf('build', view().route), posOf('', [])]).toEqual(['build 4/7', '—']);
       expect(sayWhy(0, 'network')).toContain('送不到電腦');
       expect(sayWhy(409, 'the phone has not attached this session')).toContain('接上遠端');
     });
   });

   describe('MobileSession', () => {
     it('draws the head and the chat; 改過的檔 swaps the page and comes back', async () => {
       stub({ '/station/phone.json': json(view()) });
       mount();
       expect(await screen.findByText('兩處一起改。')).toBeTruthy();
       expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TASK);
       expect(screen.getByText('build 4/7')).toBeTruthy();
       expect(screen.getByRole('log').getAttribute('aria-label')).toBe('和「' + TASK + '」的對話');
       expect(screen.getByText('Read ×2 · Grep')).toBeTruthy();
       fireEvent.click(screen.getByRole('button', { name: '改過的檔：2 個' }));
       expect(document.querySelector('[data-block="m-files"]')!.getAttribute('data-project')).toBe(ROOT);
       fireEvent.click(screen.getByRole('button', { name: '回 session' }));
       expect(screen.getByRole('log')).toBeTruthy();
     });

     it('停止 needs a second press, then posts the session and the nonce', async () => {
       const hits = stub({ '/station/phone.json': json(view()), '/station/stop': () => new Response('{}', { status: 200 }) });
       mount();
       await screen.findByText('兩處一起改。');
       fireEvent.click(screen.getByRole('button', { name: '停止這個 session：按兩次才停' }));
       expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
       fireEvent.click(screen.getByRole('button', { name: '再按一次停止「' + TASK + '」' }));
       await waitFor(() => expect(hits.some((h) => h.url === '/station/stop')).toBe(true));
       expect([bodyOf(hits, '/station/stop').get('session'), bodyOf(hits, '/station/stop').get('nonce')]).toEqual(['s1', 'n1']);
     });

     it('says a line through /phone/say and shows why a refused one stayed', async () => {
       const hits = stub({ '/station/phone.json': json(view()), '/phone/say': () => new Response('the phone has not attached this session', { status: 409 }) });
       mount();
       await screen.findByText('兩處一起改。');
       fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
       expect((await screen.findByRole('alert')).textContent).toContain('接上遠端');
       const b = bodyOf(hits, '/phone/say');
       expect([b.get('root'), b.get('id'), b.get('text'), b.get('nonce')]).toEqual([ROOT, 's1', '下一句', 'n1']);
     });

     it('接上遠端 posts /phone/attach', async () => {
       const hits = stub({ '/station/phone.json': json(view()), '/phone/attach': () => new Response('ok', { status: 200 }) });
       mount();
       await screen.findByText('兩處一起改。');
       fireEvent.click(screen.getByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' }));
       await waitFor(() => expect(hits.some((h) => h.url === '/phone/attach')).toBe(true));
       expect(bodyOf(hits, '/phone/attach').get('id')).toBe('s1');
     });

     it('an ended session says so, links to 完成, and back still works', async () => {
       const back = vi.fn();
       stub({ '/station/phone.json': () => new Response('no such session on this station', { status: 404 }) });
       mount(back);
       expect(await screen.findByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
       expect(screen.getByRole('link', { name: '在「完成」看它做了什麼' }).getAttribute('href')).toBe('#/done');
       fireEvent.click(screen.getByRole('button', { name: '回到現在' }));
       expect(back).toHaveBeenCalledTimes(1);
     });
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/components/MobileSession.test.tsx` — fails because the MobileSession module does not exist yet.

3. Write the minimal implementation.

   In `station-ui/src/components/MobileSession.tsx`, write:

   ```tsx
   // station-ui/src/components/MobileSession.tsx — /m 的 session 頁（mockup.html screen-session）：頂部返回、任務、route 點點；中間對話
   // （/station/phone.json 每 2 秒）；底下一排圖示：接上遠端、改過的檔（角上檔數）、停止（按兩次）；說一句話用 MobileMedia 的 Composer（含麥克風）。
   // 「改過的檔」整頁換成 MobileFiles。不 import Mobile.tsx：它 import 這裡。
   import { useEffect, useRef, useState } from 'react';
   import { ChevronLeft, CirclePause, CircleStop, Files, Moon, Play, Smartphone, Wrench } from 'lucide-react';
   import { Composer } from '@/components/MobileMedia';
   import { MobileFiles, useChanged } from '@/components/MobileFiles';
   import { getJson, postForm } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';

   export type Line = { role: 'desktop' | 'phone' | 'assistant' | 'tool' | 'tool-end'; text?: string; tool?: string; label?: string; at?: number };
   export type PQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
   export type PhoneView = { id: string; root: string; task: string; stage: string; route: string[]; state: string; attached: boolean; chat: Line[]; gate: { questions: PQuestion[]; since: number; until: number } | null };
   export type Item = { kind: 'say'; who: 'user' | 'ai'; text: string; key: number } | { kind: 'tools'; tools: { tool: string; label: string }[]; key: number };
   type Row = { id: string; root?: string; pkey?: string; task?: string | null };
   const ARM_MS = 4000;
   const STATE = { gate: { word: '等你', Icon: CirclePause }, run: { word: '在跑', Icon: Play }, idle: { word: '停下來', Icon: Moon } };

   /** 對話列：連著的 tool 收成一列（tool-end 不畫、不打斷）；desktop 與 phone 都是「你」。 */
   export function itemsOf(chat: Line[]): Item[] {
     const out: Item[] = [];
     chat.forEach((l, i) => {
       if (l.role === 'tool-end') return;
       if (l.role === 'tool') {
         const t = { tool: l.tool || '?', label: l.label || '' };
         const last = out[out.length - 1];
         if (last && last.kind === 'tools') last.tools.push(t);
         else out.push({ kind: 'tools', tools: [t], key: i });
         return;
       }
       out.push({ kind: 'say', who: l.role === 'assistant' ? 'ai' : 'user', text: String(l.text ?? ''), key: i });
     });
     return out;
   }
   /** 「Read ×2 · Grep」：同名的工具合起來。 */
   export function toolSum(tools: string[]) {
     const by = new Map<string, number>();
     for (const t of tools) by.set(t, (by.get(t) ?? 0) + 1);
     return [...by].map(([t, n]) => (n > 1 ? t + ' ×' + n : t)).join(' · ');
   }
   export const posOf = (stage: string, route: string[]) => (route.length && stage ? stage + ' ' + (route.indexOf(stage) + 1) + '/' + route.length : stage || '—');
   /** /phone/say、/phone/attach 被拒的原因：發生什麼與下一步；認不得的照狀態碼說。 */
   export function sayWhy(status: number, why: string) {
     if (status === 0) return '送不到電腦：確認電腦醒著，再送一次。';
     if (why === 'the phone has not attached this session') return '這支手機還沒接上這個 session，所以沒送出。先按「接上遠端」再送。';
     if (why === 'a message is already waiting for this turn to end') return '上一則還在等這一輪結束，所以這則沒收下。等它送進去再送。';
     return '電腦沒收下（' + status + '）：' + why;
   }
   const stopWhy = (status: number, why: string) => {
     let reason = why;
     try { reason = (JSON.parse(why) as { reason?: string }).reason ?? why; } catch { /* 純文字照原樣 */ }
     return status === 0 ? '送不到電腦：確認電腦醒著，再按一次。' : '沒停下它（' + status + '）：' + reason;
   };

   /** 這個 session 的 phone.json，每 2 秒；讀不到時留著上一次的。status 是最後一次的狀態碼，null 是還沒回過。 */
   function usePhone(id: string) {
     const [got, setGot] = useState<{ view: PhoneView | null; status: number | null }>({ view: null, status: null });
     const [round, setRound] = useState(0);
     useEffect(() => {
       let live = true;
       const once = async () => {
         const r = await getJson<PhoneView>('/station/phone.json?id=' + encodeURIComponent(id));
         if (live) setGot((p) => (r.ok ? { view: r.data, status: 200 } : { view: p.view, status: r.status }));
       };
       void once();
       const t = window.setInterval(() => void once(), 2000);
       return () => { live = false; window.clearInterval(t); };
     }, [id, round]);
     return { ...got, retry: () => setRound((n) => n + 1) };
   }

   function Back({ onBack }: { onBack(): void }) {
     return <button type="button" className="m-icon-btn" data-action="back" aria-label="回到現在" title="回到現在" onClick={onBack}><ChevronLeft aria-hidden="true" /></button>;
   }

   export function MobileSession({ id, data, back }: { id: string; data: StationData; back(): void }) {
     const phone = usePhone(id);
     const v = phone.view;
     const row = ((data?.sessions ?? []) as unknown as Row[]).find((s) => s.id === id) ?? null;
     const project = row?.pkey ?? '';
     const changed = useChanged(project, id);
     const [files, setFiles] = useState(false);
     const [armed, setArmed] = useState(false);
     const [said, setSaid] = useState<string | null>(null);
     const log = useRef<HTMLOListElement>(null);
     const items = itemsOf(v?.chat ?? []);
     useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items.length, files]);
     useEffect(() => {
       if (!armed) return undefined;
       const t = window.setTimeout(() => setArmed(false), ARM_MS);
       return () => window.clearTimeout(t);
     }, [armed]);
     const nonce: Record<string, string> = data?.nonce ? { nonce: data.nonce } : {};
     const root = v?.root ?? row?.root ?? '';
     const task = v?.task || row?.task || '未命名的任務';
     const say = async (text: string) => {
       setSaid(null);
       const r = await postForm('/phone/say', { root, id, text, ...nonce });
       if (!r.ok) setSaid(sayWhy(r.status, r.why));
       return r.ok;
     };
     const attach = async () => {
       setSaid(null);
       const r = await postForm('/phone/attach', { root, id, ...nonce });
       if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
     };
     const stop = async () => {
       if (!armed) return setArmed(true);
       setArmed(false);
       const r = await postForm('/station/stop', { session: id, nonce: data?.nonce ?? '' });
       if (r.ok) phone.retry(); else setSaid(stopWhy(r.status, r.why));
     };
     if (files) return <MobileFiles changed={changed} project={project} task={task} onBack={() => setFiles(false)} />;
     if (!v && phone.status === 404) {
       return (
         <div data-block="m-session" className="flex h-dvh flex-col">
           <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
             <div className="min-w-0 flex-1"><h1>這個 session 已經結束了</h1><a className="sd-link" href="#/done">在「完成」看它做了什麼</a></div></header>
         </div>
       );
     }
     const route = v?.route ?? [];
     const at = route.indexOf(v?.stage ?? '');
     const st = STATE[v?.gate ? 'gate' : v?.state === 'idle' ? 'idle' : 'run'];
     const count = changed.files ? changed.files.length : null;
     return (
       <div data-block="m-session" className="flex h-dvh flex-col">
         <header data-block="m-session-head" className="m-top pt-[max(0.5rem,env(safe-area-inset-top))]" aria-busy={!v || undefined}>
           <Back onBack={back} />
           <div className="min-w-0 flex-1">
             <h1 className="truncate" dir="auto" title={task}>{task}</h1>
             <span className="flex items-center gap-2 text-xs text-muted-foreground">
               <span className="flex gap-0.5" aria-hidden="true">{route.map((r, i) => <span key={r} data-d={i < at ? 'done' : i === at ? 'cur' : 'next'} className={'size-1.5 rounded-full bg-current' + (i > at ? ' opacity-30' : '')} />)}</span>
               <span>{posOf(v?.stage ?? '', route)}</span>
             </span>
           </div>
           <span className="inline-flex size-11 items-center justify-center" role="img" aria-label={posOf(v?.stage ?? '', route) + '，' + st.word} title={st.word}><st.Icon aria-hidden="true" /></span>
         </header>
         <ol ref={log} data-block="m-chat" role="log" tabIndex={0} aria-label={'和「' + task + '」的對話'} className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-3">
           {!v && phone.status === null && <li className="text-muted-foreground">讀取中…</li>}
           {phone.status !== null && phone.status !== 200 && (
             <li role="alert" className="flex flex-col items-start gap-2"><p className="font-medium">讀不到對話：電腦沒回應。</p>{v && <p className="text-muted-foreground">上面停在上次讀到的樣子；底下還是可以說話。</p>}<button type="button" className="m-btn" data-action="retry" onClick={phone.retry}>重新讀取對話</button></li>
           )}
           {v && !items.length && <li className="text-muted-foreground">還沒有對話</li>}
           {items.map((it) => (it.kind === 'tools'
             ? <li key={it.key} className="text-xs text-muted-foreground"><details><summary className="flex min-h-11 cursor-pointer items-center gap-1" aria-label={it.tools.length + ' 個工具：' + toolSum(it.tools.map((t) => t.tool)) + '。點開看每一個'}><Wrench className="size-4" aria-hidden="true" /><span>{toolSum(it.tools.map((t) => t.tool))}</span></summary>
                 <ol className="ps-5">{it.tools.map((t, i) => <li key={i} dir="auto" className="[overflow-wrap:anywhere]">{t.tool} {t.label}</li>)}</ol></details></li>
             : <li key={it.key} data-who={it.who} className={it.who === 'user' ? 'max-w-[85%] self-end rounded-lg bg-muted px-3 py-2' : 'px-1'}><span className="sr-only">{it.who === 'user' ? '你：' : 'Claude：'}</span><p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{it.text}</p></li>))}
         </ol>
         <div data-block="m-session-bar" data-state={armed ? 'armed' : said ? 'error' : undefined} className="border-t">
           <div className="flex items-center gap-1 px-2 pt-1">
             <button type="button" className="m-icon-btn" data-action="remote" aria-pressed={Boolean(v?.attached)} disabled={!v || v.attached} aria-label={v?.attached ? '手機已接上這個 session' : '接上遠端：下一回合結束時改由手機接手'} title="接上遠端" onClick={() => void attach()}><Smartphone aria-hidden="true" /></button>
             <button type="button" className="m-icon-btn relative" data-action="files" disabled={!project} aria-label={'改過的檔：' + (count ?? '—') + ' 個'} title="改過的檔" onClick={() => { changed.retry(); setFiles(true); }}>
               <Files aria-hidden="true" />{count !== null && <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] text-primary-foreground tabular-nums" aria-hidden="true">{count}</span>}
             </button>
             <button type="button" className={armed ? 'm-btn ms-auto inline-flex items-center gap-1 text-[var(--sd-bad)]' : 'm-icon-btn ms-auto'} data-action="stop" data-armed={armed || undefined} aria-label={armed ? '再按一次停止「' + task + '」' : '停止這個 session：按兩次才停'} title="停止" onClick={() => void stop()}>
               <CircleStop aria-hidden="true" />{armed && <span aria-hidden="true">再按一次停止</span>}
             </button>
           </div>
           <Composer key={id} sessionId={id} root={root} nonce={data?.nonce} onSend={say} />
           {said && <p className="m-field-err px-3 pb-2" role="alert">{said}</p>}
         </div>
       </div>
     );
   }
   ```

4. Run it and watch it pass: `cd station-ui && npx vitest run src/components/MobileSession.test.tsx`, then `npx tsc --noEmit`.

5. Commit: `git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx && git commit -m "feat(station-ui): /m session 頁"`.

## Task 3: gate 釘在 session 頁底部（點選項直接送、5 秒內可復原、講的答案）

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — 加 `GatePin`、`leftSecs`、`answer`／`undo`，底部列在 gate 開著時先畫 `GatePin`，單題 gate 的 Composer 改成送答案
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS`、`optionsOf(q) → { n, label, short, description, recommended }[]`、`sendHeld({ gate: { id, root }, answers, short, nonce }, { fetchImpl, notify, setTimeout, clearTimeout })`
- Read: `.fankeel/build/2026-11-19-m-redesign/mockup.html` — `screen-session-gate`、`m-gate-pin` 的 sent 變體（行 340–436）
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: `PhoneView`、`PQuestion`、`MobileSession` 內的 `phone.retry()`、`root`、`nonce`（Task 2）
- Produces: `leftSecs(until: number, now: number): number`，從 `@/components/MobileSession` 匯出；`MobileSession` 的 props 不變

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   In `station-ui/src/components/MobileSession.test.tsx`, change the import line to `import { MobileSession, itemsOf, leftSecs, posOf, sayWhy, toolSum } from './MobileSession';`, add `import { act } from '@testing-library/react';` and `import { HOLD_MS } from '@/lib/answer.js';` under the other imports, then append:

   ```tsx
   const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';
   const GATE = { questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計' }, { label: 'Go to Plan (Recommended)' }] }], since: T0 - 60e3, until: T0 + 98e3 };
   const posted = (hits: { url: string }[]) => hits.some((h) => h.url === '/answer');

   describe('MobileSession gate pin', () => {
     it('seconds left', () => {
       expect([leftSecs(T0 + 98_400, T0), leftSecs(T0 - 5, T0)]).toEqual([98, 0]);
     });

     it('a tapped option is held five seconds, then posted to /answer', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
       render(<MobileSession id="s1" data={DATA} back={() => {}} />);
       const go = await screen.findByRole('button', { name: 'Go to Plan' });
       expect(document.querySelector('[data-block="m-gate-pin"]')!.textContent).toContain(Q);
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       expect(screen.getByRole('status').textContent).toContain('秒內可以復原');
       expect(posted(hits)).toBe(false);
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       const b = bodyOf(hits, '/answer');
       expect(JSON.parse(b.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
       expect([b.get('id'), b.get('root'), b.get('nonce')]).toEqual(['s1', 'F:\\ymlab\\fankeel', 'n1']);
     });

     it('復原答案 inside the hold cancels the post and brings the options back', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
       render(<MobileSession id="s1" data={DATA} back={() => {}} />);
       const go = await screen.findByRole('button', { name: 'Go to Plan' });
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect(posted(hits)).toBe(false);
       expect(screen.getByRole('button', { name: 'Go to Plan' })).toBeTruthy();
     });

     it('on a one-question gate the composer sends its words as the answer, not as a line', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
       render(<MobileSession id="s1" data={DATA} back={() => {}} />);
       await screen.findByRole('button', { name: 'Go to Plan' });
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect(JSON.parse(bodyOf(hits, '/answer').get('answers')!)).toEqual({ [Q]: '下一句' });
       expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
     });

     it('a refused answer reopens the options with the reason', async () => {
       stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('gone', { status: 409 }) });
       render(<MobileSession id="s1" data={DATA} back={() => {}} />);
       const go = await screen.findByRole('button', { name: 'Go to Plan' });
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect(screen.getByRole('alert').textContent).toContain('沒送到');
       expect(screen.getByRole('button', { name: 'Go to Plan' })).toBeTruthy();
     });
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/components/MobileSession.test.tsx` — the gate pin tests fail on the missing `leftSecs` export and the missing `Go to Plan` button.

3. Write the minimal implementation, in three edits.

   In `station-ui/src/components/MobileSession.tsx`, add `import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';` under the getJson and postForm import line, and add above `function Back(`:

   ```tsx
   type Held = { short: string; at: number; phase: 'held' | 'sent'; cancel(): boolean };
   export const leftSecs = (until: number, now: number) => Math.max(0, Math.floor((until - now) / 1000));

   /** gate 釘在底部（mockup.html screen-session-gate）：單題點選項就送（5 秒內可復原）；多題每題選一個再送；過期的交回終端。 */
   function GatePin({ id, gate, held, now, error, onAnswer, onUndo }: { id: string; gate: NonNullable<PhoneView['gate']>; held: Held | null; now: number; error: string | null; onAnswer(answers: Record<string, string>, short: string): void; onUndo(): void }) {
     const [picks, setPicks] = useState<Record<number, string>>({});
     const box = 'max-h-[50dvh] overflow-auto border-b p-3';
     if (held) {
       const secs = Math.ceil((held.at + HOLD_MS - Math.max(now, held.at)) / 1000);
       const can = held.phase === 'held' && secs > 0;
       return (
         <div data-block="m-gate-pin" data-state="sent" className={box}>
           <p role="status" dir="auto">已送出「{held.short}」{can ? <> · <span className="tabular-nums">{secs}</span> 秒內可以復原</> : held.phase === 'sent' ? ' · session 收到了' : ' · 來不及復原，答案已經在送了'}</p>
           {can && <button type="button" className="m-btn mt-2" data-action="undo" onClick={onUndo}>復原答案</button>}
         </div>
       );
     }
     if (leftSecs(gate.until, now) <= 0) return <div data-block="m-gate-pin" data-state="gone" className={box}><p>hook 已把這題交回終端，要在電腦上答。</p></div>;
     const qs = gate.questions;
     const one = qs.length === 1;
     const all = qs.every((_, i) => picks[i]);
     return (
       <div data-block="m-gate-pin" className={box}>
         {qs.map((q, qi) => (
           <fieldset key={q.question} className="mb-2">
             <legend dir="auto" className="mb-1 font-medium">{q.question}</legend>
             <div className="flex flex-col gap-1">{optionsOf(q).map((o) => (
               <button key={o.label} type="button" className="m-btn text-start" data-action={one ? 'send' : 'pick'} aria-pressed={one ? undefined : picks[qi] === o.label}
                 onClick={() => (one ? onAnswer({ [q.question]: o.label }, o.short) : setPicks((p) => ({ ...p, [qi]: o.label })))}>{o.short}</button>
             ))}</div>
           </fieldset>
         ))}
         {!one && <button type="button" className="m-btn" data-action="send" disabled={!all} onClick={() => onAnswer(Object.fromEntries(qs.map((q, i) => [q.question, picks[i]])), qs.length + ' 個答案')}>{all ? '送出 ' + qs.length + ' 個答案' : '每一題都要有答案'}</button>}
         {error && <p className="m-field-err" role="alert">{error}</p>}
         <a className="sd-link mt-2 inline-block" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>
       </div>
     );
   }
   ```

   In `station-ui/src/components/MobileSession.tsx`, inside `MobileSession`, add directly under the `const [said, setSaid] = …` line:

   ```tsx
     const [held, setHeld] = useState<Held | null>(null);
     const [gateErr, setGateErr] = useState<string | null>(null);
     const [now, setNow] = useState(() => Date.now());
     const gateOn = Boolean(phone.view?.gate);
     useEffect(() => {
       if (!gateOn && !held) return undefined;
       const t = window.setInterval(() => setNow(Date.now()), 1000);
       return () => window.clearInterval(t);
     }, [gateOn, Boolean(held)]);
     // 同一個 session 的下一個 gate（since 變了）重新開始；送出後 gate 消失時也收掉。
     useEffect(() => setHeld((h) => (h && h.phase === 'sent' ? null : h)), [phone.view?.gate?.since]);
     const answer = (answers: Record<string, string>, short: string) => {
       setGateErr(null);
       sendHeld({ gate: { id, root: phone.view?.root ?? row?.root ?? '' }, answers, short, nonce: data?.nonce }, {
         fetchImpl: (u: string, i: RequestInit) => fetch(u, i),
         setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
         clearTimeout: (t: number) => window.clearTimeout(t),
         notify(kind: string, d: { cancel?: () => boolean; why?: string; next?: string }) {
           if (kind === 'held') setHeld({ short, at: Date.now(), phase: 'held', cancel: d.cancel ?? (() => false) });
           else if (kind === 'sent') { setHeld((h) => (h ? { ...h, phase: 'sent' } : h)); phone.retry(); }
           else { setHeld(null); setGateErr('沒送到：' + d.why + '。' + d.next); }
         },
       });
     };
     const undo = () => { if (held?.cancel()) setHeld(null); };
   ```

   In `station-ui/src/components/MobileSession.tsx`, replace the line `<Composer key={id} sessionId={id} root={root} nonce={data?.nonce} onSend={say} />` with:

   ```tsx
           {v?.gate && <GatePin key={v.gate.since} id={id} gate={v.gate} held={held} now={now} error={gateErr} onAnswer={answer} onUndo={undo} />}
           {v?.gate && v.gate.questions.length === 1 && !held && leftSecs(v.gate.until, now) > 0
             ? <Composer key={id + ':gate'} sessionId={id} root={root} nonce={data?.nonce} onSend={(text) => { answer({ [v.gate!.questions[0].question]: text }, text.length > 20 ? text.slice(0, 20) + '…' : text); }} />
             : <Composer key={id} sessionId={id} root={root} nonce={data?.nonce} onSend={say} />}
   ```

   `GatePin` goes above the action row as well: move the `{v?.gate && <GatePin … />}` line to be the first child of `<div data-block="m-session-bar" …>`, before `<div className="flex items-center gap-1 px-2 pt-1">`, so the pin sits under the chat and over the icons (mockup.html screen-session-gate).

4. Run it and watch it pass: `cd station-ui && npx vitest run src/components/MobileSession.test.tsx`, then `npx tsc --noEmit`.

5. Commit: `git add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx && git commit -m "feat(station-ui): /m session 頁 gate 釘底"`.

## Coverage

| promise | task |
|---|---|
| 左側四種檢視：改動（工作區 vs HEAD、某 session、某 commit）／只看檔案（最近開過）／路徑（目前檔＋上層資料夾）／完整樹；搜尋檔名與內容。 | struck — 桌面檔案頁，G 組（index `§4 (桌面畫面)`）；本組只用 `mode: 'changes'` 的 `session:<id>` 範圍（Task 1） |
| 右側內容：行號、語法上色、內容／diff 切換、上下一處改動。 | struck — 桌面檔案頁，G 組的 `FileViewer`；手機的行號與上色由同一個 `FileViewer readOnly` 畫，經 `loadLazy('editor')` 載入（Task 1） |
| 編輯：「編輯」→ 改 → Ctrl+S 存檔；檔被另一個在跑 session 宣告時存前警告。 | struck — 桌面檔案頁，G 組；手機沒有編輯（Task 1 測試斷言沒有「編輯」鈕） |
| 讀檔只許 git 追蹤的檔、不能有 `..`、有大小上限（比照 `scripts/docs-health.js:80` readDoc）；寫檔路由放進 `lib/remote.js` 的 LOCAL，配對手機一律 403。 | struck — 伺服器規則，C 組（index `§4 (讀寫規則)`）；Task 1 只畫 `tooBig` 與 `binary` 的下載畫面 |
| 手機：session 頁「改過 N 檔」→ 清單 → 全螢幕唯讀看檔（內容／改動、行號、下載）；沒有編輯。 | Task 1（清單、看檔、下載、看不了的檔）、Task 2（session 頁的「改過的檔」鈕與檔數） |
| 分頁只剩「現在」「完成」；gate 卡在現在最上面，點卡進該 session 的聊天；session 列點進完整 session 頁；額度移到頁頂一條點開；自由輸入都有麥克風；停止要按兩次。 | Task 2（完整 session 頁、Composer 的麥克風、按兩次停止）、Task 3（gate 釘底，點 gate 卡進來看得到聊天與 gate）；分頁、gate 卡、session 列、額度條在 `Mobile.tsx`，J1 組 |
| `.m-rows` 列間距 16px；`.m-away-sum` 在 305px 寬時換行不破版。 | struck — `Mobile.css`，J1 組 |
