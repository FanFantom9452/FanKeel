---
status: current
task: task-20261119T031644
---

# station 檔案頁（G files-ui）Implementation Plan

**Goal:** 做出桌面「檔案」頁：左側四種列法＋搜尋，右側用 CodeMirror 6 看內容／diff、編輯、Ctrl+S 存檔，被別的 session 宣告時存前警告；並匯出 `FileViewer` 給手機唯讀看檔。
**Architecture:** `FileViewer.tsx` 一次只抓一個檔（`/station/files/read` 或 `/diff`，經 C 組的 `station-ui/src/lib/files.ts`），它與 CodeMirror 只經 `station-ui/src/lazy/editor.tsx` 進延後載入的 `editor.js`，不進 `app.js`；`Files.tsx` 在打開檔時才 `await loadLazy('editor')` 拿到 `FileViewer`。`Files.tsx` 在模組頂層 `registerPage('files', …)`，每次 render 呼叫 F1 的 `useLayoutSync(data)`；左欄由 F1 的 `usePanel` 決定放哪邊，四種列法的選擇寫回 profile 機器層 `ui.files.mode`（讀 F1 的 `machineUi(data).filesMode`，預設「改動」）；長清單用固定列高的虛擬捲動，內容與 diff 交給 CodeMirror 只畫可見行。狀態走網址 `#/files?project&path&mode&scope&line`，工作頁「到檔案頁」帶 scope 進來（mockup `#f-from-work`）；改動列法另有 commit sha 輸入框，送出即 `scope=commit:<sha>`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、Vite 8.3.8（`build.lib` + `formats: ['iife']`，`station-ui/vite.config.ts:53-59`，D 組改成多 bundle）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、lucide-react 1.72.0；新加 CodeMirror 6：`@codemirror/state` 6.7.6、`@codemirror/view` 6.43.15、`@codemirror/language` 6.13.1、`@codemirror/commands` 6.11.1、`@codemirror/lang-javascript` 6.2.5、`@codemirror/lang-markdown` 6.5.2、`@codemirror/lang-json` 6.0.2、`@codemirror/lang-css` 6.3.1（2026-11-19 `npm view <pkg> version`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

核准的 mockup：`.fankeel/build/2026-11-19-station-desktop/mockup.html`（`#f-content`、`#f-diff`、`#f-from-work`、`#f-edit`、`#f-warn`、`#f-saved`、`#f-search`、`#f-none`、`#f-big`；`#f-mode-tree`／`#f-mode-path`／`#f-mode-flat` 三種列法）。文件＝已算繪檢視：`.fankeel/build/task-20261119T031644/missing-features.md` 第 13 列，`.md` 檔多一個「已算繪」檢視。

## Global Constraints

- `station-ui/package.json` 的依賴一律放 `devDependencies`、版本寫死不加 `^`（現有每一條都是精確版本，`station-ui/package.json:11-36`）；裝套件用 `npm install --save-dev --save-exact`，`package-lock.json` 一起 commit。
- 新加的第三方套件寫進 `NOTICE.md`（「Third-party notices」，每段附授權來源與抓取日期，`NOTICE.md:1-25` 的 Lucide 段是格式）。
- CodeMirror 不進 `app.js`：`FileViewer.tsx` 只由 `station-ui/src/lazy/editor.tsx` import，那個檔最後一行是 `(window.__fkLazy ??= {}).editor = { FileViewer }`；`Files.tsx` 只能 `import type` FileViewer，值一律來自 `await loadLazy('editor')`（共用介面 `loadLazy`、`延後載入的 bundle`）。
- 這個目錄不出貨：`npm run build` 寫 `../assets/station-v2/`（`station-ui/package.json:5`）；重建 bundle 是 L 組的事，這組不跑 build、不碰 `assets/station-v2/`、不改 `vite.config.ts`（D 組的）。
- 測試：`cd station-ui && npx vitest run <file>`；只跑自己的測試檔。vitest 把每個 `.css` import 變空字串，要斷言樣式就 `readFileSync` 讀檔（`station-ui/src/components/Weekly.test.tsx:10-11`）。
- 型別：`npm run check`（`tsc --noEmit`，`strict: true`，`station-ui/tsconfig.json`）要過；import 走 `@/` 別名（`station-ui/vite.config.ts:44`）。
- 點擊區：每個按鈕寬高 ≥ 44px、相鄰 ≥ 8px（`lib/probes/a11y.js:11-12` 的 `TAP = 44`、`GAP = 8`）；檔案樹列高照核准 mockup 的 `.dt-row { min-block-size: 36px }`；鍵盤焦點要有 2px `var(--ring)` 外框（`station-ui/src/components/Weekly.test.tsx:241`）。
- CSS 不能有沒人用的 class：audit 跑 `node scripts/css-dead.js station-ui/src`（`station-ui/src/components/ui/css-dead.test.ts:1-3`）；`Files.css` 每個 class 都要在 `Files.tsx` 或 `FileViewer.tsx` 出現。`Files.css` 由 `Files.tsx` import（在 `app.css` 裡），`FileViewer.tsx` 不 import CSS。
- 讀寫 station 一律回 `Got<T>`、不丟例外（`station-ui/src/lib/fetch.ts:1-3`）；機器層 profile 寫法是 `postForm('/profile', { nonce, scope: 'machine', key, value })`（`station-ui/src/lib/settings.ts:21-23`），`ui.files.mode` 的讀法是 F1 的 `machineUi(data).filesMode`（共用介面 `machineUi`，不認得的值退回 `'changes'`）。每支 POST 都帶 station-data 的 `nonce`，寫檔也是（共用介面 `writeFile` 的 `nonce: string`）。
- 註解、介面文字用繁體中文；按鈕只放圖示時名字放 `aria-label` 與 `title`（mockup `#f-content` 說明：「按鈕都是圖示，名字在滑過或 Tab 到時出現」）。
- 檔案內容不進每 3 秒重抓的 station-data（spec §8）：只在打開一個檔時抓那一個檔。

## Risks

- C 組 `files.ts` 的函式參數與回傳只寫了「各回上面的 JSON 型別」— Task 1、Task 3 — 開工先讀 `station-ui/src/lib/files.ts`：本計畫假設 `fetchRead({ project, path })`、`fetchDiff({ project, path, scope })`、`fetchTree({ project, mode, scope, path })`、`searchFiles({ project, q, kind })`、`writeFile({ nonce, project, path, text, force })` 都回 `Promise<Got<T>>`；不同就照實際簽名改呼叫處，測試裡的 mock 一起改。
- jsdom 沒有排版，CodeMirror 量測會呼叫 `Range.getClientRects` — Task 1 — 真編輯器的煙霧測試先在測試裡補上 `getClientRects`／`getBoundingClientRect` 兩個 stub；其餘測試用 `editor` prop 換成假的建構器。
- `window.__fkLazy` 的型別由 D 組 `station-ui/src/lib/lazy.ts` 宣告 — Task 2 — 先讀 `lazy.ts`；沒有 `declare global { interface Window { __fkLazy?: … } }` 時，在 `editor.tsx` 開頭補一段同形狀的宣告，最後一行不變。
- `GET /station/files/tree?mode=tree&path=<dir>` 是回那一層的子項還是整棵樹，共用介面沒寫 — Task 3 — 先讀 C 組的 `lib/files.js`：本計畫假設回那一層、`path` 是相對專案根的完整路徑；若回整棵，`kids` 改成一次分組。
- F1 的 `PanelMenu` 放在哪個檔沒寫 — Task 3 — 先讀 `station-ui/src/lib/layout.ts`；本計畫從 `@/lib/layout` import `usePanel`、`PanelMenu`、`useLayoutSync`、`machineUi`，不在那裡就改 import 路徑。測試以 `importOriginal` 保留真的 `machineUi`，只換掉 hook 與選單。
- D 組 `Route` 的新形狀是 `{ page, id?, tab?, query }` — Task 3 — 本計畫只讀 `route.query`，不讀 `parts`；`hrefOf('files')` 回 `#/files`。

## Task 1: CodeMirror 依賴與 FileViewer

**Files:**
- Modify: `station-ui/package.json` — devDependencies 加八個 `@codemirror/*`，精確版本
- Modify: `station-ui/package-lock.json:1-60` — 整檔由 `npm install` 改寫，不手改；只需讀開頭的 `lockfileVersion` 與 `packages[""].devDependencies` 確認八條都在
- Modify: `station-ui/src/components/FileViewer.tsx` — 新檔：讀一個檔、CodeMirror、內容／diff、編輯、Ctrl+S、宣告警告、下載
- Read: `station-ui/src/lib/files.ts` — C 組的 `fetchRead`、`fetchDiff`、`writeFile`（`WriteBody` 含 `nonce`）、`downloadHref`
- Read: `station-ui/src/lib/fetch.ts` — `Got<T>` 的形狀
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`／`size`
- Test: `station-ui/src/components/FileViewer.test.tsx`

**Interfaces:**
- Consumes: `fetchRead(q: { project: string; path: string }): Promise<Got<Read>>`、`fetchDiff(q: { project: string; path: string; scope: string }): Promise<Got<Diff>>`、`writeFile(body: { nonce: string; project: string; path: string; text: string; force?: boolean }): Promise<Got<{ ok: true; savedAt: number } | { ok: false; reason: 'claimed'; by: string } | { ok: false; reason: 'refused' }>>`、`downloadHref(project: string, path: string): string`（C 組，`station-ui/src/lib/files.ts`）
- Produces: `export function FileViewer(p: { project: string; path: string; mode: 'content' | 'diff'; readOnly?: boolean; nonce?: string; scope?: string; line?: number; tools?: ReactNode; who?(id: string): string; editor?: MakeEditor })`（`readOnly` 預設 `false`；`nonce` 由桌面 `Files` 從 station-data 帶入，J2 唯讀不帶，預設 `''`）；`export type MakeEditor = (o: EditorOpts) => Promise<Editor>`；`export type Editor = { text(): string; destroy(): void }`；`export type EditorOpts = { parent: HTMLElement; doc: string; path: string; editable: boolean; marks?: Mark[]; line?: number; onChange(): void }`；`export type Mark = { label: string; cls: '' | 'add' | 'del' | 'hunk' }`；`export function diffDoc(d: Diff): { doc: string; marks: Mark[] }`；`export function changedLines(a: string, b: string): number`；`export function sizeText(bytes: number): string`；`export const cmEditor: MakeEditor`

**Flows:** none — 畫面由 Task 3 掛上頁面；這個元件本身不改路由。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 裝套件（在 `station-ui/` 下）：

```sh
cd station-ui && npm install --save-dev --save-exact @codemirror/state@6.7.6 @codemirror/view@6.43.15 @codemirror/language@6.13.1 @codemirror/commands@6.11.1 @codemirror/lang-javascript@6.2.5 @codemirror/lang-markdown@6.5.2 @codemirror/lang-json@6.0.2 @codemirror/lang-css@6.3.1
```

   之後 `station-ui/package.json` 的 devDependencies 依字母序多出八條 `"@codemirror/<名>": "<上面的版本>"`，排在 @number-flow/react 之前；沒有 `^`。

2. 寫失敗的測試。`station-ui/src/components/FileViewer.test.tsx`（`draw` 不傳 `readOnly`，所以「編輯」出現就證明預設是 `false`）：

```tsx
// station-ui/src/components/FileViewer.test.tsx — 檔案內容欄（spec §4；mockup station-desktop #f-content、#f-diff、#f-edit、#f-warn、#f-saved、#f-big）。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as files from '@/lib/files';
import { FileViewer, changedLines, diffDoc, sizeText, type MakeEditor } from './FileViewer';

vi.mock('@/lib/files', () => ({
  fetchRead: vi.fn(), fetchDiff: vi.fn(), writeFile: vi.fn(),
  downloadHref: (p: string, f: string) => `/station/files/download?project=${p}&path=${f}`,
}));
const read = (over: Partial<{ text: string | null; size: number; binary: boolean; tooBig: boolean; claimedBy: string | null }> = {}) =>
  vi.mocked(files.fetchRead).mockResolvedValue({ ok: true, data: { path: 'lib/remote.js', size: 7600, binary: false, tooBig: false, text: 'a\nb\nc', claimedBy: null, ...over } });
// 假的編輯器：一個 textarea，props 掛在 data-* 上，打字觸發 onChange。
const fake: MakeEditor = async (o) => {
  const t = document.createElement('textarea');
  t.value = o.doc; t.readOnly = !o.editable; t.dataset.marks = JSON.stringify(o.marks ?? null); t.dataset.line = String(o.line ?? '');
  t.oninput = () => o.onChange();
  o.parent.append(t);
  return { text: () => t.value, destroy: () => t.remove() };
};
const area = (c: HTMLElement) => c.querySelector('textarea') as HTMLTextAreaElement;
const draw = (p: Partial<Parameters<typeof FileViewer>[0]> = {}) =>
  render(<FileViewer project="pk" path="lib/remote.js" mode="content" nonce="n0" editor={fake} who={(id) => '任務 ' + id} {...p} />);
async function editing(c: HTMLElement) {
  await waitFor(() => expect(c.querySelector('[data-action="edit"]')).not.toBeNull());
  fireEvent.click(c.querySelector('[data-action="edit"]')!);
  await waitFor(() => expect(area(c).readOnly).toBe(false));
}

afterEach(() => vi.clearAllMocks());

describe('FileViewer helpers', () => {
  it('diffDoc strips the marker, numbers by the new file (deletions by the old) and heads each hunk', () => {
    const d = diffDoc({ path: 'x', hunks: [{ oldStart: 3, newStart: 3, lines: [' a', '-b', '+B', ' c'] }] });
    expect(d.doc).toBe('@@ -3 +3 @@\na\nb\nB\nc');
    expect(d.marks).toEqual([{ label: '', cls: 'hunk' }, { label: '3', cls: '' }, { label: '4', cls: 'del' }, { label: '4', cls: 'add' }, { label: '5', cls: '' }]);
  });
  it('changedLines counts differing lines; sizeText says KB or MB', () => {
    expect(changedLines('a\nb\nc', 'a\nB\nc')).toBe(1);
    expect(changedLines('a', 'a\nb')).toBe(1);
    expect(sizeText(7600)).toBe('7.4 KB');
    expect(sizeText(3 * 1048576)).toBe('3.0 MB');
  });
});

describe('FileViewer', () => {
  it('content: one fetch of one file, its lines and size, an edit button and a download', async () => {
    read();
    const { container } = draw();
    await waitFor(() => expect(area(container)?.value).toBe('a\nb\nc'));
    expect(files.fetchRead).toHaveBeenCalledTimes(1);
    expect(files.fetchRead).toHaveBeenCalledWith({ project: 'pk', path: 'lib/remote.js' });
    expect(container.textContent).toContain('3 行 · 7.4 KB');
    expect(area(container).readOnly).toBe(true);
    expect(container.querySelector('[data-action="edit"]')).not.toBeNull();
    expect(container.querySelector('[data-action="download"]')!.getAttribute('href')).toBe('/station/files/download?project=pk&path=lib/remote.js');
  });
  it('readOnly never shows 編輯', async () => {
    read();
    const { container } = draw({ readOnly: true });
    await waitFor(() => expect(area(container)).not.toBeNull());
    expect(container.querySelector('[data-action="edit"]')).toBeNull();
  });
  it('diff: reads /diff with the scope and hands the marks to the editor', async () => {
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'x', hunks: [{ oldStart: 1, newStart: 1, lines: ['+n'] }] } });
    const { container } = draw({ mode: 'diff', scope: 'session:s1' });
    await waitFor(() => expect(area(container)).not.toBeNull());
    expect(files.fetchDiff).toHaveBeenCalledWith({ project: 'pk', path: 'lib/remote.js', scope: 'session:s1' });
    expect(JSON.parse(area(container).dataset.marks!)).toEqual([{ label: '', cls: 'hunk' }, { label: '1', cls: 'add' }]);
    expect(container.querySelector('[data-action="edit"]')).toBeNull();
  });
  it('too big or binary: no editor, the size and a download', async () => {
    read({ text: null, tooBig: true, size: 3 * 1048576 });
    const { container } = draw();
    await waitFor(() => expect(container.textContent).toContain('太大，不在這裡顯示'));
    expect(area(container)).toBeNull();
    expect(screen.getByRole('link', { name: '下載 remote.js，3.0 MB' })).not.toBeNull();
  });
  it('edit → type → Ctrl+S saves with the nonce and says when', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: new Date(2026, 10, 19, 14, 32).getTime() } });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'a\nB\nc' } });
    expect(container.textContent).toContain('改了 1 行，還沒存');
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    expect(files.writeFile).toHaveBeenCalledWith({ nonce: 'n0', project: 'pk', path: 'lib/remote.js', text: 'a\nB\nc', force: undefined });
    await waitFor(() => expect(container.textContent).toContain('已存 14:32'));
  });
  it('a file another running session claims asks before saving; 仍要存 sends force', async () => {
    read({ claimedBy: 's1' });
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: Date.now() } });
    const { container } = draw();
    await editing(container);
    expect(container.textContent).toContain('任務 s1');
    fireEvent.input(area(container), { target: { value: 'x' } });
    fireEvent.keyDown(area(container), { key: 's', ctrlKey: true });
    expect(container.querySelector('[data-block="d-save-warn"]')!.textContent).toContain('「任務 s1」也在改');
    expect(files.writeFile).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(container.querySelector('[data-action="save-anyway"]')!); });
    expect(files.writeFile).toHaveBeenCalledWith({ nonce: 'n0', project: 'pk', path: 'lib/remote.js', text: 'x', force: true });
    expect(container.querySelector('[data-block="d-save-warn"]')).toBeNull();
  });
  it('the server saying claimed raises the same warning; refused says the device cannot write', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValueOnce({ ok: true, data: { ok: false, reason: 'claimed', by: 's2' } }).mockResolvedValueOnce({ ok: true, data: { ok: false, reason: 'refused' } });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'x' } });
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    expect(container.querySelector('[data-block="d-save-warn"]')!.textContent).toContain('任務 s2');
    await act(async () => { fireEvent.click(container.querySelector('[data-action="save-anyway"]')!); });
    expect(container.textContent).toContain('沒存成：這台不能寫這個檔');
  });
  it('the real editor draws the text with line numbers', async () => {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    read({ text: 'const x = 1;' });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
    await waitFor(() => expect(container.querySelector('.cm-content')?.textContent).toBe('const x = 1;'));
    expect(container.querySelector('.cm-lineNumbers')).not.toBeNull();
  });
});
```

3. 跑它，看它失敗（`./FileViewer` 不存在）：

```sh
cd station-ui && npx vitest run src/components/FileViewer.test.tsx
```

4. 寫實作。`station-ui/src/components/FileViewer.tsx`：

```tsx
// station-ui/src/components/FileViewer.tsx — 檔案內容欄（spec §4、§8；mockup station-desktop #f-content…#f-big）。
// 只經 src/lazy/editor.tsx 進延後載入的 editor.js：app.js 不得靜態 import 這個檔（CodeMirror 跟著它走）。
// 一次抓一個檔：content 讀 /station/files/read，diff 讀 /station/files/diff；readOnly 時沒有「編輯」（手機 J2 用）。
// 存檔前若檔被另一個在跑的 session 宣告，先問（#f-warn）。存檔帶 station-data 的 nonce。樣式在 Files.css 的 fv-*（由 Files.tsx 載入）。
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Copy, Download, Lock, PencilLine, X } from 'lucide-react';
import { EditorState } from '@codemirror/state';
import { Decoration, EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { markdown } from '@codemirror/lang-markdown';
import { json } from '@codemirror/lang-json';
import { css } from '@codemirror/lang-css';
import { Button } from '@/components/ui/button';
import { downloadHref, fetchDiff, fetchRead, writeFile } from '@/lib/files';

export type Read = { path: string; size: number; binary: boolean; tooBig: boolean; text: string | null; claimedBy: string | null };
export type Diff = { path: string; hunks: { oldStart: number; newStart: number; lines: string[] }[] };
export type Mark = { label: string; cls: '' | 'add' | 'del' | 'hunk' };
export type Editor = { text(): string; destroy(): void };
export type EditorOpts = { parent: HTMLElement; doc: string; path: string; editable: boolean; marks?: Mark[]; line?: number; onChange(): void };
export type MakeEditor = (o: EditorOpts) => Promise<Editor>;
type St = { st: 'loading' } | { st: 'error'; why: string } | { st: 'read'; r: Read } | { st: 'diff'; d: Diff };

/** diff 攤成一份文件：每行去掉首字；行號照新檔，刪掉的行照舊檔；首字決定底色。 */
export function diffDoc(d: Diff): { doc: string; marks: Mark[] } {
  const lines: string[] = [], marks: Mark[] = [];
  for (const h of d.hunks) {
    let o = h.oldStart, n = h.newStart;
    lines.push(`@@ -${o} +${n} @@`);
    marks.push({ label: '', cls: 'hunk' });
    for (const l of h.lines) {
      lines.push(l.slice(1));
      if (l[0] === '+') marks.push({ label: String(n++), cls: 'add' });
      else if (l[0] === '-') marks.push({ label: String(o++), cls: 'del' });
      else (marks.push({ label: String(n++), cls: '' }), o++);
    }
  }
  return { doc: lines.join('\n'), marks };
}
export function changedLines(a: string, b: string): number {
  const x = a.split('\n'), y = b.split('\n');
  let n = 0;
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) n++;
  return n;
}
export const sizeText = (b: number) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1024).toFixed(1) + ' KB');
const hhmm = (t: number) => new Date(t).toTimeString().slice(0, 5);

/** CodeMirror 6：語法依副檔名；diff 的 marks 給行號與每行底色。 */
export const cmEditor: MakeEditor = async (o) => {
  const ext = o.path.split('.').pop()?.toLowerCase() ?? '';
  const syntax = /^(js|mjs|cjs|jsx|ts|tsx)$/.test(ext) ? javascript({ typescript: ext.startsWith('ts'), jsx: ext.endsWith('x') })
    : ext === 'md' ? markdown() : ext === 'json' ? json() : ext === 'css' ? css() : [];
  const marks = o.marks;
  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        lineNumbers(marks ? { formatNumber: (n) => marks[n - 1]?.label ?? '' } : {}),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        syntax, history(), keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.editable.of(o.editable), EditorState.readOnly.of(!o.editable),
        EditorView.updateListener.of((u) => u.docChanged && o.onChange()),
        marks ? EditorView.decorations.of((ev) => Decoration.set(marks.flatMap((m, i) => (m.cls ? [Decoration.line({ class: 'fv-' + m.cls }).range(ev.state.doc.line(i + 1).from)] : [])))) : [],
      ],
    }),
  });
  const pos = o.line ? view.state.doc.line(Math.min(o.line, view.state.doc.lines)).from : -1;
  if (pos >= 0) view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
  return { text: () => view.state.doc.toString(), destroy: () => view.destroy() };
};

type Props = { project: string; path: string; mode: 'content' | 'diff'; readOnly?: boolean; nonce?: string; scope?: string; line?: number; tools?: ReactNode; who?(id: string): string; editor?: MakeEditor };

export function FileViewer({ project, path, mode, readOnly = false, nonce = '', scope = 'worktree', line, tools, who = (id) => id, editor = cmEditor }: Props) {
  const [got, setGot] = useState<St>({ st: 'loading' });
  const [round, setRound] = useState(0);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(0);
  const [warn, setWarn] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const ed = useRef<Editor | null>(null);
  const base = useRef('');

  useEffect(() => {
    let alive = true;
    setGot({ st: 'loading' }); setEditing(false); setDirty(0); setWarn(null); setSaid('');
    void (async () => {
      const g = mode === 'diff' ? await fetchDiff({ project, path, scope }) : await fetchRead({ project, path });
      if (!alive) return;
      setGot(!g.ok ? { st: 'error', why: g.why } : mode === 'diff' ? { st: 'diff', d: g.data as Diff } : { st: 'read', r: g.data as Read });
    })();
    return () => void (alive = false);
  }, [project, path, mode, scope, round]);

  useEffect(() => {
    const el = box.current;
    if (!el || got.st === 'loading' || got.st === 'error' || (got.st === 'read' && got.r.text === null)) return;
    const src = got.st === 'diff' ? diffDoc(got.d) : { doc: got.r.text as string, marks: undefined };
    base.current = src.doc;
    let alive = true;
    let made: Editor | null = null;
    void editor({ parent: el, doc: src.doc, path, editable: editing, marks: src.marks, line, onChange: () => setDirty(changedLines(base.current, ed.current?.text() ?? base.current)) })
      .then((e) => (alive ? ((made = e), (ed.current = e)) : e.destroy()));
    return () => { alive = false; made?.destroy(); ed.current = null; el.replaceChildren(); };
  }, [got, editing, line]);

  const r = got.st === 'read' ? got.r : null;
  const save = async (force: boolean) => {
    if (!ed.current || !r || !editing) return;
    if (r.claimedBy && !force) return setWarn(r.claimedBy);
    setWarn(null);
    const text = ed.current.text();
    const g = await writeFile({ nonce, project, path, text, force: force || undefined });
    if (!g.ok) return setSaid('沒存成：' + g.why);
    if (g.data.ok) return (base.current = text, setDirty(0), setSaid('已存 ' + hhmm(g.data.savedAt)));
    if (g.data.reason === 'claimed') return setWarn(g.data.by);
    setSaid('沒存成：這台不能寫這個檔');
  };
  const onKey = (e: KeyboardEvent) => void ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && (e.preventDefault(), save(false)));
  const end = () => { if (!dirty || window.confirm(`放棄還沒存的 ${dirty} 行？`)) (setEditing(false), setDirty(0), setSaid('')); };
  const name = path.split('/').pop() ?? path;
  const crumbs = path.split('/');
  const lines = r?.text != null ? r.text.split('\n').length : null;
  const body = got.st === 'loading' ? <p className="fv-empty" role="status" aria-busy="true">讀取中…</p>
    : got.st === 'error' ? <div className="fv-empty" role="alert"><p>讀不到 {path}：{got.why}</p><Button variant="outline" onClick={() => setRound((n) => n + 1)}>重試</Button></div>
    : r && r.text === null ? (
      <div className="fv-empty" data-state="big">
        <p className="font-semibold">{r.binary ? '二進位檔，不在這裡顯示' : '太大，不在這裡顯示'}</p>
        <p className="fv-muted">只顯示 2 MB 以下的文字檔；其他請下載。</p>
        <a className="fv-dl" href={downloadHref(project, path)} aria-label={`下載 ${name}，${sizeText(r.size)}`}><Download aria-hidden className="size-4" /><span className="tabular-nums">{sizeText(r.size)}</span></a>
      </div>)
    : got.st === 'diff' && !got.d.hunks.length ? <p className="fv-empty">和比較的那一版一樣，沒有改動。</p>
    : <div ref={box} className="fv-code" data-mode={mode} aria-label={(editing ? '編輯 ' : '') + path} />;

  return (
    <section data-block="d-viewer" className="fv" aria-label="檔案內容" onKeyDown={onKey}>
      <header className="fv-head">
        <nav className="fv-crumbs" aria-label="路徑">{crumbs.map((c, i) => <span key={i} className={i === crumbs.length - 1 ? 'fv-leaf' : undefined} dir="auto">{c}</span>)}</nav>
        <div className="fv-facts">
          {r?.claimedBy && <span className="fv-claim"><Lock aria-hidden className="size-4" /><span className="sr-only">正在改這個檔的 session：</span>{who(r.claimedBy)}</span>}
          {r && <span className="fv-muted tabular-nums">{lines !== null ? lines + ' 行 · ' : ''}{sizeText(r.size)}</span>}
        </div>
        <div className="fv-tools">
          {tools}
          {editing && <span className="fv-muted" role="status">{dirty ? `改了 ${dirty} 行，還沒存` : said}</span>}
          {!readOnly && mode === 'content' && r?.text != null && (editing ? (
            <>
              <Button size="sm" data-action="save" disabled={!dirty} onClick={() => void save(false)}>存檔</Button>
              <Button variant="ghost" size="icon" data-action="end-edit" aria-label="結束編輯" title="結束編輯" onClick={end}><X /></Button>
            </>
          ) : <Button variant="ghost" size="icon" data-action="edit" aria-label="編輯" title="編輯" onClick={() => setEditing(true)}><PencilLine /></Button>)}
          <Button variant="ghost" size="icon" data-action="copy-path" aria-label={'複製路徑 ' + path} title="複製路徑" onClick={() => void navigator.clipboard?.writeText(path)}><Copy /></Button>
          <a className="fv-icon" data-action="download" href={downloadHref(project, path)} aria-label={'下載 ' + name} title="下載"><Download aria-hidden className="size-4" /></a>
        </div>
      </header>
      {warn && (
        <div data-block="d-save-warn" className="fv-warn" role="alertdialog" aria-labelledby="fv-warn-t">
          <p id="fv-warn-t" className="font-semibold">「{who(warn)}」也在改 <code dir="auto">{path}</code></p>
          <p className="fv-muted">它還在跑，下次寫這個檔可能蓋掉你改的 {dirty} 行。</p>
          <div className="fv-acts"><Button variant="outline" data-action="save-cancel" onClick={() => setWarn(null)}>取消</Button><Button data-action="save-anyway" onClick={() => void save(true)}>仍要存</Button></div>
        </div>)}
      {body}
    </section>
  );
}
```

5. 跑它，看它通過；再跑型別檢查：

```sh
cd station-ui && npx vitest run src/components/FileViewer.test.tsx && npm run check
```

6. Commit：`feat(station-ui): FileViewer on CodeMirror 6`（`station-ui/package.json`、`station-ui/package-lock.json`、`FileViewer.tsx`、`FileViewer.test.tsx`）。

## Task 2: editor.js 入口、FileViewer 樣式、NOTICE

**Files:**
- Modify: `station-ui/src/lazy/editor.tsx` — 新檔：延後 bundle `editor.js` 的入口，掛上 `window.__fkLazy.editor`
- Modify: `station-ui/src/components/Files.css` — 新檔：`fv-*` 的樣式（Task 3 再接 `df-*`）
- Modify: `NOTICE.md` — 加 CodeMirror 段
- Read: `station-ui/src/components/FileViewer.tsx` — Task 1 的 `FileViewer` 與它用到的 `fv-*` class
- Read: `station-ui/src/lib/lazy.ts` — D 組的 `loadLazy` 與 `window.__fkLazy` 的型別
- Read: `station-ui/node_modules/@codemirror/view/LICENSE` — NOTICE 要抄的授權原文
- Test: `station-ui/src/components/FileViewer.test.tsx`

**Interfaces:**
- Consumes: `FileViewer`（Task 1）；`loadLazy(name: 'editor' | 'review'): Promise<LazyModule>`、入口檔最後一行 `(window.__fkLazy ??= {})[name] = {...}`（D 組，共用介面 `loadLazy`）
- Produces: `window.__fkLazy.editor = { FileViewer }`（`station-ui/src/lazy/editor.tsx`）；`Files.css` 的 `fv-*` class（Task 3 由 `Files.tsx` import）

**Flows:** none — 載入路徑與樣式，沒有新畫面。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 在 `station-ui/src/components/FileViewer.test.tsx` 檔尾加失敗的測試：

```tsx
describe('editor.js entry and fv styles', () => {
  it('the lazy entry hangs FileViewer on window.__fkLazy.editor, on its last line', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    await import('@/lazy/editor');
    expect((window as unknown as { __fkLazy: { editor: { FileViewer: unknown } } }).__fkLazy.editor.FileViewer).toBe(FileViewer);
    const src = readFileSync(resolve(__dirname, '../lazy/editor.tsx'), 'utf8').trim().split('\n');
    expect(src[src.length - 1]).toBe('(window.__fkLazy ??= {}).editor = { FileViewer };');
  });
  it('every fv control is 44px and the download keeps a focus ring', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const css = readFileSync(resolve(__dirname, 'Files.css'), 'utf8');
    expect(css).toMatch(/\.fv-tools \[data-slot="button"\][^{]*\{[^}]*min-block-size: 44px; min-inline-size: 44px/);
    expect(css).toMatch(/\.fv-icon:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    expect(css).toMatch(/\.fv-add \{/);
  });
});
```

2. 跑它，看它失敗：

```sh
cd station-ui && npx vitest run src/components/FileViewer.test.tsx
```

3. `station-ui/src/lazy/editor.tsx`（若 `lazy.ts` 沒宣告 `window.__fkLazy`，在 import 下補 `declare global { interface Window { __fkLazy?: Record<string, unknown> } }`；最後一行不變）：

```tsx
// station-ui/src/lazy/editor.tsx — 延後 bundle editor.js 的入口（共用介面「延後載入的 bundle」）：FileViewer 與 CodeMirror 只從這裡進來。
// Files.tsx、MobileFiles.tsx 以 await loadLazy('editor') 取用；app.js 不 import 這個檔。
import { FileViewer } from '@/components/FileViewer';

(window.__fkLazy ??= {}).editor = { FileViewer };
```

4. `station-ui/src/components/Files.css`（新檔，這一步只放 `fv-*`；Task 3 接在後面）：

```css
/* station-ui/src/components/Files.css — 檔案頁（df-*，Task 3）與內容欄 FileViewer（fv-*）；值照 mockup station-desktop/mockup.html。由 Files.tsx 載入，在 app.css 裡。 */
.fv { display: flex; flex-direction: column; min-block-size: 0; min-inline-size: 0; border: 1px solid var(--border); border-radius: 8px; background: var(--card); }
.fv-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 12px; border-block-end: 1px solid var(--border); }
.fv-crumbs { display: flex; min-inline-size: 0; gap: 4px; font-size: 13px; color: var(--muted-foreground); }
.fv-crumbs > span + span::before { content: '/'; margin-inline-end: 4px; }
.fv-leaf { color: var(--foreground); font-weight: 600; }
.fv-facts { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.fv-claim { display: inline-flex; align-items: center; gap: 4px; color: var(--chart-4, #d97706); }
.fv-muted { color: var(--muted-foreground); font-size: 12px; }
.fv-tools { display: flex; align-items: center; gap: 8px; margin-inline-start: auto; }
.fv-tools [data-slot="button"], .fv-acts [data-slot="button"], .fv-icon, .fv-dl { min-block-size: 44px; min-inline-size: 44px; }
.fv-icon, .fv-dl { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-radius: 6px; color: inherit; }
.fv-icon:focus-visible, .fv-dl:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.fv-dl { padding-inline: 12px; border: 1px solid var(--border); }
.fv-warn { display: grid; gap: 8px; margin: 8px 12px; padding: 12px; border: 1px solid var(--chart-4, #d97706); border-radius: 8px; }
.fv-acts { display: flex; gap: 8px; }
.fv-empty { display: grid; justify-items: start; gap: 8px; padding: 24px; }
.fv-code { flex: 1 1 auto; min-block-size: 0; overflow: auto; font-size: 13px; }
.fv-code .cm-editor { block-size: 100%; }
.fv-code .cm-editor.cm-focused { outline: 2px solid var(--ring); }
.fv-add { background: color-mix(in oklab, var(--chart-2, #16a34a) 18%, transparent); }
.fv-del { background: color-mix(in oklab, var(--destructive) 18%, transparent); }
.fv-hunk { color: var(--muted-foreground); background: var(--muted); }
```

5. `NOTICE.md`，接在 Lucide 段之後加一段（授權全文照 `station-ui/node_modules/@codemirror/view/LICENSE` 抄，抓取日期寫實際那天）：

```md
## CodeMirror 6

The file viewer (`assets/station-v2/editor.js`, from `station-ui/src/lazy/editor.tsx`) bundles @codemirror/state 6.7.6, view 6.43.15, language 6.13.1, commands 6.11.1, lang-javascript 6.2.5, lang-markdown 6.5.2, lang-json 6.0.2 and lang-css 6.3.1, with their @lezer/*, style-mod, w3c-keyname and crelt dependencies; all MIT. Licence, as shipped in `@codemirror/view/LICENSE`:
```

   其後空一行，把 LICENSE 原文整份（`MIT License` 標題、版權行 `Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others`、permission notice、warranty disclaimer）逐行縮排四格貼上；版權行若與檔案不同，以檔案為準。

6. 跑它，看它通過；再跑型別檢查：

```sh
cd station-ui && npx vitest run src/components/FileViewer.test.tsx && npm run check
```

7. Commit：`feat(station-ui): editor.js entry for FileViewer; CodeMirror notice`（`editor.tsx`、`Files.css`、`NOTICE.md`、`FileViewer.test.tsx`）。

## Task 3: 檔案頁（四種列法、搜尋、內容／diff／已算繪、上下一處改動）

**Files:**
- Modify: `station-ui/src/components/Files.tsx` — 新檔：頁元件 `Files`、`registerPage('files', …)`、四種列法、commit sha 輸入、搜尋、虛擬捲動、`loadLazy('editor')`、從工作來的網址
- Modify: `station-ui/src/components/Files.css` — 接在 Task 2 的 `fv-*` 後面加 `df-*`
- Read: `station-ui/src/components/FileViewer.tsx` — 只 `import type`；值由 `loadLazy('editor')` 給
- Read: `station-ui/src/lib/lazy.ts` — D 組的 `loadLazy`
- Read: `station-ui/src/lib/files.ts` — C 組的 `fetchTree`、`fetchRead`、`searchFiles`
- Read: `station-ui/src/lib/layout.ts` — F1 的 `usePanel`、`PanelMenu`、`useLayoutSync`、`machineUi`
- Read: `station-ui/src/lib/pages.ts` — D 組的 `registerPage`
- Read: `station-ui/src/lib/route.ts` — D 組的 `hrefOf`、`PageProps`（`route.query`）
- Read: `station-ui/src/lib/fetch.ts` — `postForm`
- Read: `station-ui/src/components/Docs.tsx` — `md()`，`.md` 的已算繪檢視
- Read: `station-ui/src/components/Docs.css` — `md()` 產生的 `dk-*` 樣式（已算繪檢視沿用 `dk-rd-body`）
- Test: `station-ui/src/components/Files.test.tsx`

**Interfaces:**
- Consumes: `FileViewer` 的型別（Task 1）；`loadLazy(name: 'editor'): Promise<LazyModule>`，`editor` 是 `{ FileViewer }`（D）；`fetchTree(q: { project: string; mode: 'changes' | 'flat' | 'path' | 'tree'; scope: string; path?: string }): Promise<Got<{ entries: Entry[] }>>`、`fetchRead(q: { project: string; path: string })`、`searchFiles(q: { project: string; q: string; kind: 'name' | 'text' }): Promise<Got<{ hits: Hit[] }>>`（C）；`usePanel(id: string, fallback: 'left' | 'right' | 'bottom') → { side, setSide(side), width: number | null, setWidth(px) }`（`width` 沒存過是 `null`，`--df-w` 退回 320px）、`<PanelMenu id={string} />`、`useLayoutSync(data: StationData | null): void`（每次 render 呼叫）、`machineUi(data: StationData | null) → { panels, filesMode, landing }`（F1，`layout.ts`）；`registerPage(key: PageKey, render: (p: PageProps) => ReactNode): void`、`hrefOf(page: PageKey, id?: string, tab?: string): string`、`PageProps`、檔案頁 hash `#/files?project=<pkey>&path=<rel>&mode=content|diff|doc&scope=<scope>&line=<n>`（D）；`ui.files.mode: 'changes' | 'flat' | 'path' | 'tree'`（F0 的 profile 鍵，預設 `changes`）；`md(text: string, q?: string, line?: number) → { html: string; meta; title }`（`Docs.tsx`）
- Produces: `export function Files(p: PageProps)`；`export function filesHref(q: { project?: string; path?: string; mode?: 'content' | 'diff' | 'doc'; scope?: string; line?: number }): string`（共用介面「檔案頁 hash」的形狀）；`export function groupChanges(es: Entry[]): Array<{ dir: string; n: number } | { e: Entry }>`；`export function recentOf(project: string): string[]`；`export function pushRecent(project: string, path: string): string[]`（localStorage `fk.files.recent.<project>`，最多 20）；`export function VList<T>(p: { items: T[]; label: string; row(x: T, i: number): ReactNode })`

**Flows:** none — design.md 沒有流程表編號給這一頁；畫面照 mockup `#f-content`、`#f-diff`、`#f-from-work`、`#f-search`、`#f-none`、`#f-big`。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 寫失敗的測試。`station-ui/src/components/Files.test.tsx`：

```tsx
// station-ui/src/components/Files.test.tsx — 檔案頁（spec §4、§8；mockup station-desktop #f-mode-*、#f-from-work、#f-search）。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as files from '@/lib/files';
import * as fetch from '@/lib/fetch';
import { loadLazy } from '@/lib/lazy';
import { registerPage } from '@/lib/pages';
import { parseRoute, type PageProps } from '@/lib/route';
import { Files, filesHref, groupChanges, pushRecent, recentOf } from './Files';

const Viewer = (p: { path: string; mode: string; line?: number; scope?: string; nonce?: string; tools?: ReactNode }) =>
  <div data-testid="viewer" data-path={p.path} data-mode={p.mode} data-line={p.line ?? ''} data-scope={p.scope} data-nonce={p.nonce}>{p.tools}</div>;
const lay = vi.hoisted(() => ({ width: 320 as number | null, sync: vi.fn() }));
vi.mock('@/lib/files', () => ({ fetchTree: vi.fn(), fetchRead: vi.fn(), searchFiles: vi.fn(), downloadHref: () => '#' }));
vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
vi.mock('@/lib/lazy', () => ({ loadLazy: vi.fn() }));
vi.mock('@/lib/layout', async (orig) => ({ ...(await orig<typeof import('@/lib/layout')>()), usePanel: () => ({ side: 'left', setSide: vi.fn(), width: lay.width, setWidth: vi.fn() }), PanelMenu: () => null, useLayoutSync: lay.sync }));
vi.mock('@/lib/fetch', async (orig) => ({ ...(await orig<typeof import('@/lib/fetch')>()), postForm: vi.fn(async () => ({ ok: true, data: '' })) }));

const css = readFileSync(resolve(__dirname, 'Files.css'), 'utf8');
const E = (path: string, kind: 'file' | 'dir' = 'file', over = {}) => ({ path, kind, status: null, add: null, del: null, claimedBy: null, ...over });
const CHANGES = [E('lib/files.js', 'file', { status: 'A', add: 142, del: 0 }), E('lib/remote.js', 'file', { status: 'M', add: 12, del: 3, claimedBy: 's1' }), E('hooks/pane.ts', 'file', { status: 'M', add: 9, del: 2 })];
const data = (mode?: string) => ({ sessions: [{ id: 's1', root: '/r', pkey: 'pk', task: 'TODO 全表盤點', stage: 'build', step: 4, steps: 7, updated: 2 }], nonce: 'n0', profiles: { machine: { values: mode ? { 'ui.files.mode': mode } : {} } } });
const props = (hash: string, d = data(), go = vi.fn()) => ({ data: d, load: 'ok', now: 0, route: parseRoute(hash), go, reload() {}, openGate() {} }) as unknown as PageProps;
beforeEach(() => {
  localStorage.clear(); lay.width = 320;
  vi.mocked(loadLazy).mockResolvedValue({ FileViewer: Viewer } as never);
  vi.mocked(files.fetchTree).mockImplementation(async (q) => ({ ok: true, data: { entries:
    q.mode === 'changes' ? CHANGES : q.mode === 'path' ? [E('lib', 'dir'), E(q.path ?? '')] : q.path === 'lib' ? [E('lib/remote.js')] : q.path ? [] : [E('lib', 'dir'), E('README.md')] } }));
});
afterEach(() => vi.clearAllMocks());

describe('Files helpers', () => {
  it('filesHref drops empty keys; groupChanges heads each folder with its count', () => {
    expect(filesHref({ project: 'pk', path: 'lib/a.js', mode: 'diff', scope: undefined })).toBe('#/files?project=pk&path=lib%2Fa.js&mode=diff');
    expect(groupChanges(CHANGES).map((x) => ('dir' in x ? 'D:' + x.dir + ':' + x.n : x.e.path))).toEqual(['D:hooks:1', 'hooks/pane.ts', 'D:lib:2', 'lib/files.js', 'lib/remote.js']);
  });
  it('recent files are newest first, unique, at most 20', () => {
    for (let i = 0; i < 22; i++) pushRecent('pk', 'f' + i);
    pushRecent('pk', 'f5');
    expect(recentOf('pk')).toHaveLength(20);
    expect(recentOf('pk').slice(0, 2)).toEqual(['f5', 'f21']);
  });
});

describe('Files page', () => {
  it('registers itself, and never imports FileViewer except as a type', () => {
    expect(vi.mocked(registerPage).mock.calls.some(([k]) => k === 'files')).toBe(true);
    const src = readFileSync(resolve(__dirname, 'Files.tsx'), 'utf8');
    expect(src).not.toMatch(/^import (?!type )[^;]*FileViewer/m);
    expect(src).toMatch(/loadLazy\('editor'\)/);
  });
  it('syncs the layout on every render; no stored width falls back to 320px', () => {
    lay.width = null;
    const p = props('#/files');
    const { container, rerender } = render(<Files {...p} />);
    expect(lay.sync).toHaveBeenCalledWith(p.data);
    const n = lay.sync.mock.calls.length;
    rerender(<Files {...p} />);
    expect(lay.sync.mock.calls.length).toBeGreaterThan(n);
    expect((container.querySelector('[data-block="d-files"]') as HTMLElement).style.getPropertyValue('--df-w')).toBe('320px');
  });
  it('opens in the mode ui.files.mode remembers; with none, 改動', async () => {
    const a = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(a.container.textContent).toContain('README.md'));
    expect(a.container.textContent).toContain('沒選檔');
    a.unmount();
    const b = render(<Files {...props('#/files')} />);
    await waitFor(() => expect(b.container.querySelector('[data-action="open-diff"]')).not.toBeNull());
    expect(b.container.querySelector('[data-block="d-tree"]')!.textContent).toContain('3 個檔');
    expect(loadLazy).not.toHaveBeenCalled();
  });
  it('picking a mode writes ui.files.mode on the machine layer', async () => {
    const { container } = render(<Files {...props('#/files')} />);
    fireEvent.click(container.querySelector('[data-tm-to="tree"]')!);
    expect(fetch.postForm).toHaveBeenCalledWith('/profile', { nonce: 'n0', scope: 'machine', key: 'ui.files.mode', value: 'tree' });
    await waitFor(() => expect(container.textContent).toContain('README.md'));
  });
  it('改動 takes a commit sha and compares that commit', () => {
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files', data(), go)} />);
    fireEvent.change(screen.getByPlaceholderText('commit sha'), { target: { value: ' abc1234 ' } });
    fireEvent.click(container.querySelector('[data-action="commit-scope"]')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', scope: 'commit:abc1234' }));
  });
  it('a folder in the tree loads its children on demand', async () => {
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^lib/ })).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /^lib/ }));
    await waitFor(() => expect(container.textContent).toContain('remote.js'));
    expect(files.fetchTree).toHaveBeenCalledWith({ project: 'pk', mode: 'tree', scope: 'worktree', path: 'lib' });
  });
  it('a 5000-entry folder draws only the rows in view', async () => {
    vi.mocked(files.fetchTree).mockResolvedValue({ ok: true, data: { entries: Array.from({ length: 5000 }, (_, i) => E('f' + i + '.js')) } });
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(container.textContent).toContain('f0.js'));
    expect(container.querySelectorAll('[data-block="d-tree"] li').length).toBeLessThan(60);
  });
  it('from work: the session scope, the lazy viewer in diff with the nonce, and up/down through the changed files', async () => {
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files?project=pk&path=lib/files.js&scope=session:s1&mode=diff', data(), go)} />);
    await waitFor(() => expect(container.querySelector('[data-action="next-change"]')).not.toBeNull());
    expect(loadLazy).toHaveBeenCalledWith('editor');
    expect((container.querySelector('[data-action="change-scope"]') as HTMLSelectElement).value).toBe('session:s1');
    expect(files.fetchTree).toHaveBeenCalledWith({ project: 'pk', mode: 'changes', scope: 'session:s1' });
    const v = screen.getByTestId('viewer');
    expect([v.dataset.path, v.dataset.mode, v.dataset.scope, v.dataset.nonce]).toEqual(['lib/files.js', 'diff', 'session:s1', 'n0']);
    expect(container.textContent).toContain('2/3');
    fireEvent.click(container.querySelector('[data-action="next-change"]')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', path: 'lib/remote.js', mode: 'diff', scope: 'session:s1' }));
  });
  it('search lists names and hit lines; a hit opens at its line', async () => {
    vi.mocked(files.searchFiles).mockImplementation(async (q) => ({ ok: true, data: { hits: q.kind === 'name' ? [] : [{ path: 'lib/remote.js', line: 34, text: 'const LOCAL = new Set' }] } }));
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files', data(), go)} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'LOCAL' } });
    await waitFor(() => expect(container.querySelector('.df-hit')).not.toBeNull(), { timeout: 1000 });
    expect(container.textContent).toContain('1 檔 · 1 行');
    fireEvent.click(container.querySelector('.df-hit')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', path: 'lib/remote.js', mode: 'content', line: 34 }));
  });
  it('opening a file records it for 只看檔案', async () => {
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(container.textContent).toContain('README.md'));
    fireEvent.click(screen.getByRole('link', { name: /README\.md/ }));
    expect(recentOf('pk')).toEqual(['README.md']);
    fireEvent.click(container.querySelector('[data-tm-to="flat"]')!);
    expect(container.querySelector('[data-block="d-tree"]')!.textContent).toContain('最近開過 1 個');
  });
  it('a .md file offers the rendered view, drawn by Docs md()', async () => {
    vi.mocked(files.fetchRead).mockResolvedValue({ ok: true, data: { path: 'a.md', size: 9, binary: false, tooBig: false, text: '# T\n\nhello', claimedBy: null } });
    const { container } = render(<Files {...props('#/files?project=pk&path=a.md&mode=doc')} />);
    await waitFor(() => expect(container.querySelector('.df-doc')?.textContent).toContain('hello'));
    expect(container.querySelector('[data-view="doc"]')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('tree rows are the mockup 36px and keep a focus ring', () => {
    expect(css).toMatch(/\.df-row \{[^}]*block-size: 36px/);
    expect(css).toMatch(/\.df-row:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    expect(css).toMatch(/\.df-icon \{[^}]*min-block-size: 44px; min-inline-size: 44px/);
  });
});
```

2. 跑它，看它失敗（`./Files` 不存在）：

```sh
cd station-ui && npx vitest run src/components/Files.test.tsx
```

3. 寫實作。`station-ui/src/components/Files.tsx`：

```tsx
// station-ui/src/components/Files.tsx — 檔案頁 #/files（spec §4；mockup station-desktop/mockup.html）。左：四種列法（改動／只看檔案／路徑／完整樹）＋搜尋；右：FileViewer。
// 網址 #/files?project=<pkey>&path=<rel>&mode=content|diff|doc&scope=worktree|session:<id>|commit:<sha>&line=<n>；工作頁帶 scope=session:<id>&mode=diff 進來（#f-from-work）；改動列法可貼 commit sha。
// FileViewer 與 CodeMirror 在 editor.js：只 import type，值由 loadLazy('editor') 給。列法記在 ui.files.mode（預設改動）；長清單 36px 虛擬捲動（spec §8）。
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, ChevronRight, ChevronUp, FileCode, FileDiff, GitCompare, List, ListTree, PanelLeftOpen, Route, Search, X } from 'lucide-react';
import type * as FV from '@/components/FileViewer';
import { md } from '@/components/Docs';
import { fetchRead, fetchTree, searchFiles } from '@/lib/files';
import { postForm } from '@/lib/fetch';
import { loadLazy } from '@/lib/lazy';
import { machineUi, PanelMenu, useLayoutSync, usePanel } from '@/lib/layout';
import { registerPage } from '@/lib/pages';
import { hrefOf, type PageProps } from '@/lib/route';
import './Files.css';

type Mode = 'changes' | 'flat' | 'path' | 'tree';
type View = 'content' | 'diff' | 'doc';
type Viewer = typeof FV.FileViewer;
type Entry = { path: string; kind: 'file' | 'dir'; status: 'M' | 'A' | 'D' | 'R' | null; add: number | null; del: number | null; claimedBy: string | null };
type Hit = { path: string; line: number | null; text: string | null };
type Sess = { id: string; pkey?: string; task?: string | null; stage?: string | null; step?: number | null; steps?: number | null; updated?: string | number | null };
const MODES: { k: Mode; icon: typeof List; tip: string }[] = [
  { k: 'changes', icon: FileDiff, tip: '改動：只看這次改的檔' },
  { k: 'flat', icon: List, tip: '只看檔案：最近開過的，不分資料夾' },
  { k: 'path', icon: Route, tip: '路徑：打開的檔和它上面的資料夾' },
  { k: 'tree', icon: ListTree, tip: '完整樹：每個資料夾和檔' },
];
const ROW = 36;
const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);
const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
const bare = (path: string): Entry => ({ path, kind: 'file', status: null, add: null, del: null, claimedBy: null });

export function filesHref(q: { project?: string; path?: string; mode?: View; scope?: string; line?: number }): string {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') s.set(k, String(v));
  return hrefOf('files') + '?' + s.toString();
}
export function groupChanges(es: Entry[]): Array<{ dir: string; n: number } | { e: Entry }> {
  const by = new Map<string, Entry[]>();
  for (const e of es) if (e.kind === 'file') by.set(dirOf(e.path), [...(by.get(dirOf(e.path)) ?? []), e]);
  return [...by].sort(([a], [b]) => a.localeCompare(b)).flatMap(([dir, xs]) => [{ dir, n: xs.length }, ...xs.map((e) => ({ e }))]);
}
const key = (p: string) => 'fk.files.recent.' + p;
export function recentOf(project: string): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(key(project)) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
}
export function pushRecent(project: string, path: string): string[] {
  const v = [path, ...recentOf(project).filter((x) => x !== path)].slice(0, 20);
  localStorage.setItem(key(project), JSON.stringify(v));
  return v;
}

/** 固定列高的虛擬捲動：只畫看得到的列，上下各多 10 列。 */
export function VList<T>({ items, label, row }: { items: T[]; label: string; row(x: T, i: number): ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const h = el.current?.clientHeight || 640;
  const from = Math.max(0, Math.floor(top / ROW) - 10), to = Math.min(items.length, Math.ceil((top + h) / ROW) + 10);
  return (
    <div ref={el} className="df-scroll" tabIndex={0} onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
      <ul className="df-list" aria-label={label} style={{ blockSize: items.length * ROW, paddingBlockStart: from * ROW }}>
        {items.slice(from, to).map((x, i) => <li key={from + i}>{row(x, from + i)}</li>)}
      </ul>
    </div>
  );
}

function Marks({ e }: { e: Entry }) {
  return <span className="df-marks">{e.add != null && <span className="df-add tabular-nums">+{e.add}</span>}{!!e.del && <span className="df-del tabular-nums">−{e.del}</span>}
    {e.claimedBy && <span className="df-claim" title="別的 session 在改">鎖</span>}{e.status && <span className="df-git">{e.status}</span>}</span>;
}

/** .md 的已算繪檢視（missing-features 第 13 列）：用文件頁的 md()。 */
function Rendered({ project, path }: { project: string; path: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchRead({ project, path }).then((g) => alive && setHtml(g.ok && g.data.text != null ? md(g.data.text).html : '<p>讀不到這份文件。</p>'));
    return () => void (alive = false);
  }, [project, path]);
  return html === null ? <p className="df-muted" role="status">讀取中…</p> : <div className="df-doc dk-rd-body" tabIndex={0} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Files({ data, route, go }: PageProps) {
  useLayoutSync(data);
  const q = route.query;
  const sessions = (data?.sessions ?? []) as unknown as Sess[];
  const projects = [...new Set(sessions.map((s) => s.pkey).filter((x): x is string => !!x))];
  const project = q.get('project') || [...sessions].sort((a, b) => Number(b.updated ?? 0) - Number(a.updated ?? 0)).find((s) => s.pkey)?.pkey || '';
  const path = q.get('path') ?? '';
  const scope = q.get('scope') || 'worktree';
  const view: View = q.get('mode') === 'diff' ? 'diff' : q.get('mode') === 'doc' && path.endsWith('.md') ? 'doc' : 'content';
  const line = Number(q.get('line')) || undefined;
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const [picked, setPicked] = useState<Mode | null>(scope !== 'worktree' ? 'changes' : null);
  const mode: Mode = picked ?? machineUi(data).filesMode;
  const side = usePanel('files.side', 'left');
  const [Viewer, setViewer] = useState<Viewer | null>(null);
  const [changes, setChanges] = useState<Entry[]>([]);
  const [kids, setKids] = useState<Record<string, Entry[]>>({});
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [chain, setChain] = useState<Entry[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [sha, setSha] = useState('');
  const [hits, setHits] = useState<{ path: string; lines: Hit[] }[] | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const href = (o: { path: string; mode?: View; line?: number }) => filesHref({ project, scope: scope === 'worktree' ? undefined : scope, mode: 'content', ...o });
  const openFile = (p: string, v: View = 'content', l?: number) => (setRecent(pushRecent(project, p)), go(href({ path: p, mode: v, line: l })));

  useEffect(() => {
    if (!path || view === 'doc' || Viewer) return;
    let alive = true;
    void loadLazy('editor').then((m) => alive && setViewer(() => (m as unknown as { FileViewer: Viewer }).FileViewer));
    return () => void (alive = false);
  }, [path, view, Viewer]);
  useEffect(() => {
    if (!project) return;
    let alive = true;
    void fetchTree({ project, mode: 'changes', scope }).then((g) => alive && setChanges(g.ok ? g.data.entries : []));
    return () => void (alive = false);
  }, [project, scope]);
  const loadDir = async (dir: string) => {
    const g = await fetchTree({ project, mode: 'tree', scope: 'worktree', path: dir });
    if (g.ok) setKids((k) => ({ ...k, [dir]: g.data.entries }));
  };
  useEffect(() => {
    setKids({}); setOpen(new Set()); setRecent(project ? recentOf(project) : []);
    if (project) void loadDir('');
  }, [project]);
  useEffect(() => {
    if (mode !== 'path' || !path) return setChain([]);
    void fetchTree({ project, mode: 'path', scope: 'worktree', path }).then((g) => setChain(g.ok ? g.data.entries : []));
  }, [mode, project, path]);
  useEffect(() => {
    const t = text.trim();
    if (!t) return setHits(null);
    let alive = true;
    const id = setTimeout(async () => {
      const [a, b] = await Promise.all([searchFiles({ project, q: t, kind: 'name' }), searchFiles({ project, q: t, kind: 'text' })]);
      if (!alive) return;
      const by = new Map<string, Hit[]>();
      for (const h of [...(a.ok ? a.data.hits : []), ...(b.ok ? b.data.hits : [])]) by.set(h.path, [...(by.get(h.path) ?? []), ...(h.line != null ? [h] : [])]);
      setHits([...by].map(([p, lines]) => ({ path: p, lines })));
    }, 200);
    return () => (clearTimeout(id), void (alive = false));
  }, [text, project]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !(e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]'))) (e.preventDefault(), box.current?.focus()); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const setMode = (m: Mode) => (setPicked(m), void postForm('/profile', { nonce, scope: 'machine', key: 'ui.files.mode', value: m }));
  const toggle = (dir: string) => {
    setOpen((o) => { const n = new Set(o); if (n.has(dir)) n.delete(dir); else n.add(dir); return n; });
    if (!kids[dir]) void loadDir(dir);
  };
  const treeRows = useMemo(() => {
    const out: { e: Entry; d: number }[] = [];
    const walk = (dir: string, d: number) => { for (const e of kids[dir] ?? []) { out.push({ e, d }); if (e.kind === 'dir' && open.has(e.path)) walk(e.path, d + 1); } };
    walk('', 0);
    return out;
  }, [kids, open]);
  const who = (id: string) => { const s = sessions.find((x) => x.id === id); return s ? `${s.task ?? id}${s.stage ? ` · ${s.stage} ${s.step ?? ''}/${s.steps ?? ''}` : ''}` : id; };
  const changed = changes.filter((e) => e.kind === 'file').map((e) => e.path);
  const at = changed.indexOf(path);
  const add = changes.reduce((a, e) => a + (e.add ?? 0), 0), del = changes.reduce((a, e) => a + (e.del ?? 0), 0);
  const fileRow = (e: Entry, d: number, label = base(e.path), v: View = 'content') => (
    <a className="df-row" style={{ ['--d' as string]: d }} href={href({ path: e.path, mode: v })} data-action={v === 'diff' ? 'open-diff' : 'open-file'} aria-current={e.path === path ? 'page' : undefined}
      onClick={(ev) => (ev.preventDefault(), openFile(e.path, v))}><span className="df-name" dir="auto">{label}</span><Marks e={e} /></a>
  );
  const dirRow = (e: Entry, d: number, onClick: () => void, expanded?: boolean) => (
    <button type="button" className="df-row" style={{ ['--d' as string]: d }} aria-expanded={expanded} onClick={onClick}>
      {expanded ? <ChevronDown aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}<span className="df-name" dir="auto">{base(e.path)}</span><Marks e={e} />
    </button>
  );
  const scopes = [{ v: 'worktree', l: '工作區：還沒提交的，對 HEAD' }, ...sessions.filter((s) => s.pkey === project).map((s) => ({ v: 'session:' + s.id, l: s.task ?? s.id })), ...(scope.startsWith('commit:') ? [{ v: scope, l: scope.slice(7, 14) }] : [])];

  const list = hits ? (
    <div className="df-res">
      <p className="df-sum"><span><b className="tabular-nums">{hits.length}</b> 檔 · <b className="tabular-nums">{hits.reduce((a, h) => a + h.lines.length, 0)}</b> 行</span>
        <button type="button" className="df-icon" aria-label="清除搜尋" title="清除搜尋" onClick={() => setText('')}><X aria-hidden className="size-4" /></button></p>
      <ul className="df-list" aria-label="搜尋結果">{hits.map((h) => (
        <li key={h.path}>{fileRow(bare(h.path), 0, h.path)}
          <ul>{h.lines.map((x) => <li key={x.line}><a className="df-hit" href={href({ path: h.path, line: x.line ?? undefined })} onClick={(ev) => (ev.preventDefault(), openFile(h.path, 'content', x.line ?? undefined))}><span className="df-ln tabular-nums">{x.line}</span><span className="df-line" dir="auto">{x.text}</span></a></li>)}</ul></li>
      ))}</ul>
    </div>
  ) : mode === 'changes' ? (
    <>
      <header className="df-head">
        <label className="sr-only" htmlFor="df-scope">比較哪一次的修改</label>
        <select id="df-scope" className="dk-select" data-action="change-scope" value={scope} onChange={(e) => go(filesHref({ project, scope: e.target.value === 'worktree' ? undefined : e.target.value }))}>
          {scopes.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
        <form className="df-find" onSubmit={(e) => (e.preventDefault(), /^[0-9a-f]{4,40}$/i.test(sha.trim()) && go(filesHref({ project, scope: 'commit:' + sha.trim() })))}>
          <label className="sr-only" htmlFor="df-sha">比較某個 commit：貼上它的 sha</label>
          <input id="df-sha" autoComplete="off" spellCheck={false} value={sha} placeholder="commit sha" onChange={(e) => setSha(e.target.value)} />
          <button type="submit" className="df-icon" data-action="commit-scope" aria-label="比較這個 commit" title="比較這個 commit"><ChevronRight aria-hidden className="size-4" /></button>
        </form>
        <p className="df-sum"><b className="tabular-nums">{changed.length} 個檔</b><span className="df-add tabular-nums">+{add}</span><span className="df-del tabular-nums">−{del}</span></p>
      </header>
      <VList items={groupChanges(changes)} label={`改動的檔（${changed.length} 個）`} row={(x) => ('dir' in x ? <p className="df-row df-group"><span className="df-name" dir="auto">{x.dir || '/'}</span><span className="df-muted">{x.n}</span></p> : fileRow(x.e, 1, base(x.e.path), 'diff'))} />
    </>
  ) : mode === 'flat' ? (
    <>
      <p className="df-head df-muted">最近開過 <b className="tabular-nums">{recent.length}</b> 個；打字搜尋會列出符合的檔</p>
      <VList items={recent} label={`最近開過的檔（${recent.length} 個）`} row={(p) => fileRow({ ...bare(p), claimedBy: changes.find((e) => e.path === p)?.claimedBy ?? null }, 0, base(p) + '  ' + dirOf(p))} />
    </>
  ) : mode === 'path' ? (
    path ? <VList items={chain} label={`${path} 和它上面的資料夾`} row={(e, i) => (e.kind === 'dir' ? dirRow(e, i, () => (setMode('tree'), setOpen((o) => new Set([...o, e.path])), kids[e.path] || void loadDir(e.path))) : fileRow(e, i))} />
      : <p className="df-head df-muted">還沒打開檔；從完整樹或搜尋打開一個，這裡就列出它和上面的資料夾。</p>
  ) : (
    <VList items={treeRows} label={`${base(project)} 的檔案`} row={({ e, d }) => (e.kind === 'dir' ? dirRow(e, d, () => toggle(e.path), open.has(e.path)) : fileRow(e, d))} />
  );

  const step = view === 'doc' ? 'content' : view;
  const tools = path ? (
    <>
      {at >= 0 && (
        <div className="df-nav" role="group" aria-label="在改動之間跳">
          <button type="button" className="df-icon" data-action="prev-change" aria-label={'上一個改動：' + (changed[at - 1] ?? '沒有')} disabled={at === 0} onClick={() => openFile(changed[at - 1], step)}><ChevronUp aria-hidden className="size-4" /></button>
          <span className="df-muted tabular-nums">{at + 1}/{changed.length}</span>
          <button type="button" className="df-icon" data-action="next-change" aria-label={'下一個改動：' + (changed[at + 1] ?? '沒有')} disabled={at === changed.length - 1} onClick={() => openFile(changed[at + 1], step)}><ChevronDown aria-hidden className="size-4" /></button>
        </div>
      )}
      <div className="df-seg" role="group" aria-label="顯示方式">
        {([['content', '內容', FileCode], ['diff', 'diff', GitCompare], ...(path.endsWith('.md') ? [['doc', '已算繪', BookOpen]] : [])] as [View, string, typeof List][]).map(([v, l, I]) => (
          <button key={v} type="button" className="df-icon" data-view={v} aria-pressed={view === v} aria-label={l} title={l} onClick={() => go(href({ path, mode: v }))}><I aria-hidden className="size-4" /></button>
        ))}
      </div>
    </>
  ) : null;

  const aside = (
    <div data-block="d-side" className="df-side">
      <div className="df-proj">
        <label className="sr-only" htmlFor="df-proj">專案</label>
        <select id="df-proj" className="dk-select" value={project} onChange={(e) => go(filesHref({ project: e.target.value }))}>{projects.map((p) => <option key={p} value={p} title={p}>{base(p)}</option>)}</select>
        <PanelMenu id="files.side" />
      </div>
      <div className="df-seg" role="group" aria-label="左邊列出" data-block="d-mode">
        {MODES.map((m) => <button key={m.k} type="button" className="df-icon" data-action="tree-mode" data-tm-to={m.k} aria-pressed={mode === m.k} aria-label={m.tip} title={m.tip} onClick={() => setMode(m.k)}>
          <m.icon aria-hidden className="size-4" />{m.k === 'changes' && <span className="df-n tabular-nums">{changed.length}</span>}</button>)}
      </div>
      <form role="search" className="df-find" data-block="d-search" onSubmit={(e) => e.preventDefault()}>
        <label className="sr-only" htmlFor="df-q">搜尋這個專案的檔名或內容</label>
        <Search aria-hidden className="size-4" />
        <input ref={box} id="df-q" type="search" autoComplete="off" spellCheck={false} value={text} placeholder="檔名或內容" onChange={(e) => setText(e.target.value)} />
        <kbd className="dk-kbd">/</kbd>
      </form>
      <div data-block="d-tree" className="df-tree">{list}</div>
    </div>
  );

  const pane = (body: ReactNode) => <section data-block="d-viewer" className="fv" aria-label="檔案內容">{body}</section>;
  return (
    <div data-block="d-files" className="df" data-side={side.side} data-tm={mode} style={{ ['--df-w' as string]: (side.width ?? 320) + 'px' }}>
      <h1 className="sr-only">檔案</h1>
      {side.side === 'hidden' ? <button type="button" className="df-icon df-show" aria-label="顯示檔案清單" title="顯示檔案清單" onClick={() => side.setSide('left')}><PanelLeftOpen aria-hidden className="size-4" /></button> : aside}
      {!path ? pane(<p className="fv-empty"><b>沒選檔</b>從左邊點一個檔，內容顯示在這裡；按 / 搜尋檔名或內容。</p>)
        : view === 'doc' ? pane(<><header className="fv-head"><span className="fv-leaf" dir="auto">{path}</span><div className="fv-tools">{tools}</div></header><Rendered project={project} path={path} /></>)
        : !Viewer ? pane(<p className="fv-empty" role="status" aria-busy="true">載入檢視器…</p>)
        : <Viewer key={project + '\0' + path} project={project} path={path} mode={view} scope={scope} line={line} nonce={nonce} tools={tools} who={who} />}
    </div>
  );
}

registerPage('files', (p) => <Files {...p} />);
```

4. `station-ui/src/components/Files.css`，接在 Task 2 的 `fv-*` 之後（commit sha 輸入框沿用 `.df-find`／`.df-icon`，不加新 class）：

```css
.df { display: grid; grid-template-columns: var(--df-w, 320px) minmax(0, 1fr); gap: 16px; block-size: calc(100dvh - 7rem); min-block-size: 0; }
.df[data-side="right"] { grid-template-columns: minmax(0, 1fr) var(--df-w, 320px); }
.df[data-side="right"] > .df-side, .df[data-side="bottom"] > .df-side { order: 2; }
.df[data-side="bottom"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) 40%; }
.df[data-side="hidden"] { grid-template-columns: auto minmax(0, 1fr); }
.df-side { display: flex; flex-direction: column; gap: 8px; min-block-size: 0; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); }
.df-proj, .df-seg, .df-nav, .df-find, .df-sum, .df-head { display: flex; align-items: center; gap: 8px; }
.df-head { flex-wrap: wrap; padding-block: 4px; }
.df-find { padding-inline: 8px; border: 1px solid var(--input); border-radius: 6px; }
.df-find input { flex: 1 1 auto; min-block-size: 44px; border: 0; background: transparent; outline: none; }
.df-find:focus-within { outline: 2px solid var(--ring); }
.df-icon { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-block-size: 44px; min-inline-size: 44px; border: 0; border-radius: 6px; background: transparent; color: var(--muted-foreground); cursor: pointer; }
.df-icon[aria-pressed="true"] { background: var(--muted); color: var(--foreground); }
.df-icon:disabled { opacity: 0.4; cursor: default; }
.df-icon:focus-visible, .df-hit:focus-visible, .df-scroll:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.df-n { font-size: 12px; }
.df-tree { flex: 1 1 auto; display: flex; flex-direction: column; min-block-size: 0; }
.df-scroll { flex: 1 1 auto; min-block-size: 0; overflow: auto; }
.df-list { box-sizing: border-box; margin: 0; padding: 0; list-style: none; }
.df-row { display: flex; align-items: center; gap: 8px; box-sizing: border-box; inline-size: 100%; block-size: 36px; padding-inline: calc(8px + min(var(--d, 0), 4) * 16px + max(var(--d, 0) - 4, 0) * 8px) 8px; border: 0; border-radius: 6px; background: transparent; color: var(--foreground); font: inherit; font-size: 13px; text-align: start; text-decoration: none; cursor: pointer; }
.df-row:hover, .df-row[aria-current="page"] { background: var(--muted); }
.df-row:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.df-group { color: var(--muted-foreground); cursor: default; }
.df-name { flex: 1 1 auto; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-marks { display: inline-flex; gap: 4px; font-size: 12px; }
.df-add { color: var(--chart-2, #16a34a); }
.df-del { color: var(--destructive); }
.df-claim { color: var(--chart-4, #d97706); }
.df-git { min-inline-size: 1.2em; font-family: var(--font-mono, monospace); text-align: center; }
.df-muted { color: var(--muted-foreground); font-size: 12px; }
.df-res { overflow: auto; min-block-size: 0; }
.df-hit { display: flex; gap: 8px; min-block-size: 36px; align-items: center; padding-inline: 24px 8px; color: inherit; font-size: 12px; text-decoration: none; }
.df-ln { min-inline-size: 3ch; color: var(--muted-foreground); text-align: end; }
.df-line { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-mono, monospace); }
.df-doc { overflow: auto; padding: 16px 24px; }
.df-show { align-self: start; }
```

5. 跑它，看它通過；再跑型別檢查與死 class：

```sh
cd station-ui && npx vitest run src/components/Files.test.tsx src/components/FileViewer.test.tsx && npm run check && cd .. && node scripts/css-dead.js station-ui/src
```

   `css-dead.js` 輸出裡不能有 `Files.css` 的列。

6. Commit：`feat(station-ui): files page — four list modes, commit sha, search, content/diff/rendered`（`Files.tsx`、`Files.css`、`Files.test.tsx`）。

## Coverage

| promise | task |
|---|---|
| 左側四種檢視：改動（工作區 vs HEAD、某 session、某 commit）／只看檔案（最近開過）／路徑（目前檔＋上層資料夾）／完整樹；搜尋檔名與內容。 | Task 3（某 commit 由改動列法的 sha 輸入框設 `scope=commit:<sha>`） |
| 右側內容：行號、語法上色、內容／diff 切換、上下一處改動。 | Task 1（行號、語法上色、diff 呈現）、Task 3（切換、上下一處改動） |
| 編輯：「編輯」→ 改 → Ctrl+S 存檔；檔被另一個在跑 session 宣告時存前警告。 | Task 1 |
| 讀檔只許 git 追蹤的檔、不能有 `..`、有大小上限（比照 `scripts/docs-health.js:80` readDoc）；寫檔路由放進 `lib/remote.js` 的 LOCAL，配對手機一律 403。 | struck — C 組（server）的讀寫規則；本組只顯示 `tooBig`／`binary` 與 `refused`（Task 1） |
| 手機：session 頁「改過 N 檔」→ 清單 → 全螢幕唯讀看檔（內容／改動、行號、下載）；沒有編輯。 | struck — J2 組；本組提供 `FileViewer` 的 `readOnly` 與下載（Task 1）和 `editor.js` 入口（Task 2） |
| 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。 | Task 2（CodeMirror 只進 `editor.js`）、Task 3（打開檔時才 `loadLazy('editor')`）；回顧圖表屬 H 組 |
| 檔案樹、內容、diff、長表用虛擬捲動；檔案內容按需一次抓一個，不進每 3 秒重抓的 station-data。 | Task 3（樹與清單的 `VList`）、Task 1（內容與 diff 由 CodeMirror 只畫可見行；一次抓一個檔） |
| 預算：其他頁 app.js 不比 801,766 bytes 大超過 5%；打開 5000 行的檔到看到內容 < 300 ms；捲動長任務 < 50 ms（各五次取中位數）。 | struck — L 組（§8 預算） |
