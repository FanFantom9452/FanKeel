// station-ui/src/components/FileViewer.tsx — 檔案內容欄（spec §4、§8；mockup .fankeel/build/2026-11-19-station-desktop/mockup.html 的 #f-content…#f-big）。
// 只經 src/lazy/editor.tsx 進延後載入的 editor.js：app.js 不得靜態 import 這個檔（CodeMirror 跟著它走）。
// 一次抓一個檔：content 讀 /station/files/read，diff 讀 /station/files/diff；readOnly 時沒有「編輯」（手機 J2 用）。
// 存檔前若檔被另一個在跑的 session 宣告，先問（#f-warn）。存檔帶 station-data 的 nonce。樣式在 Files.css 的 fv-*（由 Files.tsx 載入）。
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Copy, Download, Lock, PencilLine, X } from 'lucide-react';
import { Compartment, EditorState, RangeSet, type Extension } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, gutter, keymap, lineNumbers } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { markdown } from '@codemirror/lang-markdown';
import { json } from '@codemirror/lang-json';
import { css } from '@codemirror/lang-css';
import { Button } from '@/components/ui/button';
import { downloadHref, fetchDiff, fetchRead, writeFile, type FileDiff, type FileText } from '@/lib/files';

export type Read = FileText;
export type Diff = FileDiff;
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
      // git 的「\ No newline at end of file」不是檔裡的一行，算進去會讓之後的行號全錯一號。
      if (l[0] === '\\') continue;
      lines.push(l.slice(1));
      if (l[0] === '+') marks.push({ label: String(n++), cls: 'add' });
      else if (l[0] === '-') marks.push({ label: String(o++), cls: 'del' });
      else { marks.push({ label: String(n++), cls: '' }); o++; }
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
export const sizeText = (b: number): string => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1024).toFixed(1) + ' KB');
const hhmm = (t: number) => new Date(t).toTimeString().slice(0, 5);

// CodeMirror 的 base theme 只有淺色（行號欄 #f5f5f5、游標黑）：深色頁上是一條白欄。改吃頁面的 token，深淺都跟著 html.dark。
// 行號字用 --sd-muted-ink：淺色頁用比 --muted-foreground 更深的一階，留較多餘裕、也和註解字色一致；深色頁它就是 --muted-foreground。
const pageTheme = EditorView.theme({
  '.cm-gutters': { backgroundColor: 'var(--card)', color: 'var(--sd-muted-ink)', borderColor: 'var(--border)' },
  '.cm-content': { caretColor: 'var(--foreground)' },
});

// 語法色兩套（mockup .fankeel/build/task-20261120T223132/mockup-syntax.html 的 opt-a，使用者選的）：
// 淺色取頁面色相的深一階，深色照 oneDark 的分工、頁面的色相；變數、屬性、運算子沿用一般字色。每種字在底色與改的行上都 ≥4.5:1（FileViewer.test.tsx 量）。
export type Palette = { keyword: string; name: string; string: string; literal: string; comment: string };
export const SYNTAX: Record<'light' | 'dark', Palette> = {
  light: { keyword: 'oklch(0.47 0.17 305)', name: 'oklch(0.47 0.15 255)', string: 'oklch(0.47 0.12 155)', literal: 'oklch(0.49 0.12 60)', comment: 'var(--sd-muted-ink)' },
  dark: { keyword: 'oklch(0.76 0.13 310)', name: 'oklch(0.76 0.11 250)', string: 'oklch(0.79 0.11 145)', literal: 'oklch(0.82 0.1 75)', comment: 'var(--muted-foreground)' },
};
const styleOf = (p: Palette) => HighlightStyle.define([
  { tag: t.keyword, color: p.keyword },
  { tag: [t.definition(t.variableName), t.function(t.variableName)], color: p.name },
  { tag: [t.string, t.special(t.string), t.regexp], color: p.string },
  { tag: [t.number, t.bool, t.null, t.atom], color: p.literal },
  { tag: t.comment, color: p.comment, fontStyle: 'italic' },
  // markdown：只用字形，不另配顏色。
  { tag: t.heading, fontWeight: 'bold' },
  { tag: t.strong, fontWeight: 'bold' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through' },
  { tag: t.link, textDecoration: 'underline' },
]);
export const lightSyntax = styleOf(SYNTAX.light);
export const darkSyntax = styleOf(SYNTAX.dark);
export const syntaxFor = (dark: boolean): Extension => syntaxHighlighting(dark ? darkSyntax : lightSyntax);
const pageDark = () => document.documentElement.classList.contains('dark');

// diff 改的行在行號右邊多一欄 + 與 −：改了哪行不只靠底色（mockup-syntax.html 的記號欄）。記號字用頁面字色，綠／紅只在底上。
class Sign extends GutterMarker {
  readonly cls: 'add' | 'del';
  constructor(cls: 'add' | 'del') { super(); this.cls = cls; this.elementClass = 'fv-s-' + cls; }
  eq(o: GutterMarker) { return o instanceof Sign && o.cls === this.cls; }
  toDOM() { return document.createTextNode(this.cls === 'add' ? '+' : '−'); }
}
// 撐欄寬用的空位不帶 fv-s-* class，免得被當成改的行。
class Pad extends GutterMarker { toDOM() { return document.createTextNode('−'); } }
const ADD = new Sign('add'), DEL = new Sign('del');
const signs = (marks: Mark[]): Extension => gutter({
  class: 'fv-sign',
  markers: (v) => RangeSet.of(marks.flatMap((m, i) => ((m.cls === 'add' || m.cls === 'del') && i < v.state.doc.lines ? [(m.cls === 'add' ? ADD : DEL).range(v.state.doc.line(i + 1).from)] : []))),
  initialSpacer: () => new Pad(),
});

/** CodeMirror 6：語法依副檔名；diff 的 marks 給行號與每行底色。 */
export const cmEditor: MakeEditor = async (o) => {
  const ext = o.path.split('.').pop()?.toLowerCase() ?? '';
  const syntax = /^(js|mjs|cjs|jsx|ts|tsx)$/.test(ext) ? javascript({ typescript: ext.startsWith('ts'), jsx: ext.endsWith('x') })
    : ext === 'md' ? markdown() : ext === 'json' ? json() : ext === 'css' ? css() : [];
  const marks = o.marks;
  // 頁面切深淺（App.tsx 的 theme、手機的切換鈕）只改 html 的 class：看著它換語法色那一套。
  const hl = new Compartment();
  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        pageTheme, lineNumbers(marks ? { formatNumber: (n) => marks[n - 1]?.label ?? '' } : {}), marks ? signs(marks) : [],
        hl.of(syntaxFor(pageDark())),
        syntax, history(), keymap.of([...defaultKeymap, ...historyKeymap]),
        // 不設時 CodeMirror 存回一律用 \n：沒改的 CRLF 檔存檔也會整檔換行改掉。
        EditorState.lineSeparator.of(o.doc.includes('\r\n') ? '\r\n' : '\n'),
        EditorView.editable.of(o.editable), EditorState.readOnly.of(!o.editable),
        EditorView.updateListener.of((u) => { if (u.docChanged) o.onChange(); }),
        marks ? EditorView.decorations.of((ev) => Decoration.set(marks.flatMap((m, i) => (m.cls && i < ev.state.doc.lines ? [Decoration.line({ class: 'fv-' + m.cls }).range(ev.state.doc.line(i + 1).from)] : [])))) : [],
      ],
    }),
  });
  if (o.line) {
    const pos = view.state.doc.line(Math.min(Math.max(o.line, 1), view.state.doc.lines)).from;
    view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
  }
  const watch = new MutationObserver(() => view.dispatch({ effects: hl.reconfigure(syntaxFor(pageDark())) }));
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // doc.toString() 永遠用 \n 接行；sliceDoc() 才照 lineSeparator。
  return { text: () => view.state.sliceDoc(), destroy: () => { watch.disconnect(); view.destroy(); } };
};

// changed：這個檔在不在 scope 的改動清單裡；呼叫端不知道就不給，diff 沒有段落時才不會說錯有沒有改。
type Props = { project: string; path: string; mode: 'content' | 'diff'; readOnly?: boolean; nonce?: string; scope?: string; line?: number; changed?: boolean; tools?: ReactNode; who?(id: string): string; editor?: MakeEditor };

export function FileViewer({ project, path, mode, readOnly = false, nonce = '', scope = 'worktree', line, changed, tools, who = (id) => id, editor = cmEditor }: Props) {
  const [got, setGot] = useState<St>({ st: 'loading' });
  const [round, setRound] = useState(0);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(0);
  const [warn, setWarn] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const [copied, setCopied] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const ed = useRef<Editor | null>(null);
  const base = useRef('');
  // 存成功的文字：結束編輯會重建編輯器，沒有它會畫回抓來時的舊內容。
  const kept = useRef<string | null>(null);
  // 現在畫的是哪個檔哪一輪：存檔回來時已換檔，結果不能寫進新檔的 kept 與狀態。
  const at = useRef('');

  useEffect(() => {
    let alive = true;
    setGot({ st: 'loading' }); setEditing(false); setDirty(0); setWarn(null); setSaid(''); setCopied('');
    kept.current = null;
    at.current = project + '|' + path + '|' + round;
    void (async () => {
      if (mode === 'diff') {
        const g = await fetchDiff({ project, path, scope });
        if (alive) setGot(g.ok ? { st: 'diff', d: g.data } : { st: 'error', why: g.why });
      } else {
        const g = await fetchRead({ project, path });
        if (alive) setGot(g.ok ? { st: 'read', r: g.data } : { st: 'error', why: g.why });
      }
    })();
    return () => { alive = false; };
  }, [project, path, mode, scope, round]);

  useEffect(() => {
    const el = box.current;
    if (!el || got.st === 'loading' || got.st === 'error' || (got.st === 'read' && got.r.text === null)) return;
    const src = got.st === 'diff' ? diffDoc(got.d) : { doc: kept.current ?? (got.r.text as string), marks: undefined };
    base.current = src.doc;
    let alive = true;
    let made: Editor | null = null;
    const onChange = () => { setDirty(changedLines(base.current, ed.current?.text() ?? base.current)); setSaid(''); };
    void editor({ parent: el, doc: src.doc, path, editable: editing, marks: src.marks, line, onChange }).then((e) => {
      if (!alive) return e.destroy();
      made = e;
      ed.current = e;
    });
    return () => { alive = false; made?.destroy(); ed.current = null; el.replaceChildren(); };
  }, [got, editing, line]);

  const r = got.st === 'read' ? got.r : null;
  const save = async (force: boolean) => {
    if (!ed.current || !r || !editing) return;
    if (r.claimedBy && !force) return setWarn(r.claimedBy);
    setWarn(null);
    const text = ed.current.text();
    const was = at.current;
    const g = await writeFile({ nonce, project, path, text, force: force || undefined });
    const fail = !g.ok ? g.why : g.data.ok ? null : g.data.reason === 'claimed' ? `「${who(g.data.by)}」也在改這個檔` : '這台不能寫這個檔';
    if (at.current !== was) {
      // 已換檔：結果不寫進新檔，但沒存成仍要說，舊檔改的內容已隨換檔丟了。
      if (fail !== null) setSaid(path + ' 沒存成：' + fail);
      return;
    }
    if (!g.ok || !g.data.ok) return g.ok && !g.data.ok && g.data.reason === 'claimed' ? setWarn(g.data.by) : setSaid('沒存成：' + fail);
    base.current = text;
    kept.current = text;
    const left = changedLines(text, ed.current?.text() ?? text);
    setDirty(left);
    setSaid('已存 ' + hhmm(g.data.savedAt) + (left ? `，之後改的 ${left} 行還沒存` : ''));
  };
  const onKey = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's') return;
    e.preventDefault();
    void save(false);
  };
  const end = () => {
    if (dirty && !window.confirm(`放棄還沒存的 ${dirty} 行？`)) return;
    setEditing(false); setDirty(0); setSaid('');
  };
  const copy = () => {
    const fail = () => setCopied('複製失敗（這個網址不能用剪貼簿）');
    const c = navigator.clipboard;
    if (!c) return fail();
    c.writeText(path).then(() => setCopied('已複製'), fail);
  };
  const name = path.split('/').pop() ?? path;
  const crumbs = path.split('/');
  const shown = kept.current ?? r?.text ?? null;
  const lines = shown !== null ? shown.split('\n').length : null;
  const body = got.st === 'loading' ? <p className="fv-empty" role="status" aria-busy="true">讀取中…</p>
    : got.st === 'error' ? <div className="fv-empty" role="alert"><p>讀不到 {path}：{got.why}</p><Button variant="outline" onClick={() => setRound((n) => n + 1)}>重試</Button></div>
    : r && r.text === null ? (
      <div className="fv-empty" data-state="big">
        <p className="font-semibold">{r.binary ? '二進位檔，不在這裡顯示' : '太大，不在這裡顯示'}</p>
        <p className="fv-muted">只顯示 2 MB 以下的文字檔；其他請下載。</p>
        <a className="fv-dl" href={downloadHref(project, path)} aria-label={`下載 ${name}，${sizeText(r.size)}`}><Download aria-hidden className="size-4" /><span className="tabular-nums">{sizeText(r.size)}</span></a>
      </div>)
    : got.st === 'diff' && !got.d.hunks.length ? (
      changed === false ? <p className="fv-empty">這個範圍沒有這個檔的改動。</p> : (
      <div className="fv-empty">
        <p>{changed ? '這個檔有改動，但沒有文字差異可以顯示（二進位檔、太大，或只改了權限）。' : '沒有文字差異可以顯示：可能是二進位檔、太大、只改了權限，或這個範圍沒改到它。'}</p>
        <a className="fv-dl" href={downloadHref(project, path)} aria-label={'下載 ' + name}><Download aria-hidden className="size-4" /><span>下載</span></a>
      </div>))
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
          {(editing || said) && <span className="fv-muted" role="status">{said || (dirty ? `改了 ${dirty} 行，還沒存` : '')}</span>}
          {!readOnly && mode === 'content' && r?.text != null && (editing ? (
            <>
              <Button size="sm" data-action="save" disabled={!dirty} onClick={() => void save(false)}>存檔</Button>
              <Button variant="ghost" size="icon" data-action="end-edit" aria-label="結束編輯" title="結束編輯" onClick={end}><X /></Button>
            </>
          ) : <Button variant="ghost" size="icon" data-action="edit" aria-label="編輯" title="編輯" onClick={() => setEditing(true)}><PencilLine /></Button>)}
          {copied && <span className="fv-muted" role="status">{copied}</span>}
          <Button variant="ghost" size="icon" data-action="copy-path" aria-label={'複製路徑 ' + path} title="複製路徑" onClick={copy}><Copy /></Button>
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
