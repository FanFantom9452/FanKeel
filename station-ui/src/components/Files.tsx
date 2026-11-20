// station-ui/src/components/Files.tsx — 檔案頁 #/files（spec §4；mockup .fankeel/build/2026-11-19-station-desktop/mockup.html）。左：四種列法（改動／只看檔案／路徑／完整樹）＋搜尋；右：FileViewer。
// 網址 #/files?project=<pkey>&path=<rel>&mode=content|diff|doc&scope=worktree|session:<id>|commit:<sha>&line=<n>；工作頁帶 scope=session:<id>&mode=diff 進來（#f-from-work）；改動列法可貼 commit sha。
// FileViewer 與 CodeMirror 在 editor.js：只 import type，值由 loadLazy('editor') 給。列法記在 ui.files.mode（預設改動）；長清單固定列高虛擬捲動（36px，觸控 44px；spec §8）。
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
// 列高要跟 Files.css 的 .df-row 一樣：觸控或窄螢幕 44px，其他照 mockup 36px；虛擬捲動用它算位置。
const TOUCH = '(pointer: coarse), (max-width: 640px)';
function useRowHeight() {
  const [touch, setTouch] = useState(() => window.matchMedia(TOUCH).matches);
  useEffect(() => {
    const m = window.matchMedia(TOUCH);
    const on = () => setTouch(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return touch ? 44 : 36;
}
const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);
const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
const bare = (path: string): Entry => ({ path, kind: 'file', status: null, add: null, del: null, claimedBy: null });

export function filesHref(q: { project?: string; path?: string; mode?: View; scope?: string; line?: number }): string {
  const s = new URLSearchParams();
  // 鍵的順序固定：同一個位置只寫出一種網址，不跟著呼叫端的物件鍵序走。
  for (const k of ['project', 'path', 'mode', 'scope', 'line'] as const) { const v = q[k]; if (v !== undefined && v !== '') s.set(k, String(v)); }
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
  const ROW = useRowHeight();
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
  // 改動清單是哪個專案、哪個 scope 的：還沒回來前，不能跟檢視器說這個檔沒改。
  const [changesFor, setChangesFor] = useState<{ project: string; scope: string } | null>(null);
  const [kids, setKids] = useState<Record<string, Entry[]>>({});
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [chain, setChain] = useState<Entry[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [sha, setSha] = useState('');
  const [hits, setHits] = useState<{ path: string; lines: Hit[] }[] | null>(null);
  // 讀失敗要看得出來，不能長得像「0 個檔」：每個來源各記一句，畫在它那一區。
  const [errs, setErrs] = useState<Partial<Record<'changes' | 'tree' | 'path' | 'search' | 'mode' | 'viewer', string>>>({});
  const [lazyTry, setLazyTry] = useState(0);
  const [shaErr, setShaErr] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const cur = useRef(project);
  const note = (k: keyof typeof errs, msg: string | null) => setErrs((e) => ({ ...e, [k]: msg ?? undefined }));
  const href = (o: { path: string; mode?: View; line?: number }) => filesHref({ project, scope: scope === 'worktree' ? undefined : scope, mode: 'content', ...o });
  const openFile = (p: string, v: View = 'content', l?: number) => (setRecent(pushRecent(project, p)), go(href({ path: p, mode: v, line: l })));

  useEffect(() => {
    if (!path || view === 'doc' || Viewer) return;
    let alive = true;
    loadLazy('editor').then(
      (m) => alive && (note('viewer', null), setViewer(() => (m as unknown as { FileViewer: Viewer }).FileViewer)),
      (e: unknown) => alive && note('viewer', e instanceof Error ? e.message : String(e)),
    );
    return () => void (alive = false);
  }, [path, view, Viewer, lazyTry]);
  useEffect(() => {
    if (!project) return;
    let alive = true;
    void fetchTree({ project, mode: 'changes', scope }).then((g) => {
      if (!alive) return;
      setChanges(g.ok ? g.data.entries : []);
      setChangesFor(g.ok ? { project, scope } : null);
      note('changes', g.ok ? null : `讀不到改動清單：${g.why}`);
    });
    return () => void (alive = false);
  }, [project, scope]);
  // 換專案後，舊專案晚到的回應不能寫進新專案的樹：cur 是現在的專案，回來時不一樣就丟掉。
  const loadDir = async (dir: string) => {
    const p = project;
    const g = await fetchTree({ project: p, mode: 'tree', scope: 'worktree', path: dir });
    if (cur.current !== p) return;
    if (g.ok) setKids((k) => ({ ...k, [dir]: g.data.entries }));
    note('tree', g.ok ? null : `讀不到 ${dir || '專案根目錄'}：${g.why}`);
  };
  useEffect(() => {
    cur.current = project;
    setKids({}); setOpen(new Set()); setRecent(project ? recentOf(project) : []); note('tree', null);
    if (project) void loadDir('');
  }, [project]);
  useEffect(() => {
    note('path', null);
    if (mode !== 'path' || !path) return setChain([]);
    let alive = true;
    void fetchTree({ project, mode: 'path', scope: 'worktree', path }).then((g) => {
      if (!alive) return;
      setChain(g.ok ? g.data.entries : []);
      note('path', g.ok ? null : `讀不到 ${path} 上面的資料夾：${g.why}`);
    });
    return () => void (alive = false);
  }, [mode, project, path]);
  useEffect(() => {
    const t = text.trim();
    note('search', null);
    if (!t) return setHits(null);
    let alive = true;
    const id = setTimeout(async () => {
      const [a, b] = await Promise.all([searchFiles({ project, q: t, kind: 'name' }), searchFiles({ project, q: t, kind: 'text' })]);
      if (!alive) return;
      const bad = [a, b].find((g) => !g.ok);
      note('search', bad && !bad.ok ? `搜尋失敗：${bad.why}` : null);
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

  const setMode = async (m: Mode) => {
    const was = picked;
    setPicked(m);
    const g = await postForm('/profile', { nonce, scope: 'machine', key: 'ui.files.mode', value: m });
    // 沒存起來就退回原本的列法；這之間又點了別的，就不蓋掉那一次。
    if (!g.ok) setPicked((c) => (c === m ? was : c));
    note('mode', g.ok ? null : `列法沒存起來：${g.why}`);
  };
  const submitSha = () => {
    const s = sha.trim();
    if (!/^[0-9a-f]{4,40}$/i.test(s)) return setShaErr('請輸入 4 到 40 位十六進位的 commit sha');
    setShaErr('');
    go(filesHref({ project, scope: 'commit:' + s }));
  };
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
  // 上／下一處照左欄畫出的順序走（資料夾排序後），不是伺服器回的順序。
  const changed = groupChanges(changes).flatMap((x) => ('e' in x ? [x.e.path] : []));
  const at = changed.indexOf(path);
  const known = changesFor?.project === project && changesFor.scope === scope;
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

  const alert = (k: keyof typeof errs) => errs[k] && <p className="df-err" role="alert">{errs[k]}</p>;
  const list = hits ? (
    <div className="df-res">
      {alert('search')}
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
        <form className="df-find" onSubmit={(e) => (e.preventDefault(), submitSha())}>
          <label className="sr-only" htmlFor="df-sha">比較某個 commit：貼上它的 sha</label>
          <input id="df-sha" autoComplete="off" spellCheck={false} value={sha} placeholder="commit sha" aria-invalid={!!shaErr} aria-describedby={shaErr ? 'df-sha-err' : undefined} onChange={(e) => (setSha(e.target.value), setShaErr(''))} />
          <button type="submit" className="df-icon" data-action="commit-scope" aria-label="比較這個 commit" title="比較這個 commit"><ChevronRight aria-hidden className="size-4" /></button>
        </form>
        {shaErr && <p id="df-sha-err" className="df-err" role="alert">{shaErr}</p>}
        {alert('changes') || <p className="df-sum"><b className="tabular-nums">{changed.length} 個檔</b><span className="df-add tabular-nums">+{add}</span><span className="df-del tabular-nums">−{del}</span></p>}
      </header>
      <VList items={groupChanges(changes)} label={`改動的檔（${changed.length} 個）`} row={(x) => ('dir' in x ? <p className="df-row df-group"><span className="df-name" dir="auto">{x.dir || '/'}</span><span className="df-muted">{x.n}</span></p> : fileRow(x.e, 1, base(x.e.path), 'diff'))} />
    </>
  ) : mode === 'flat' ? (
    <>
      <p className="df-head df-muted">最近開過 <b className="tabular-nums">{recent.length}</b> 個；打字搜尋會列出符合的檔</p>
      <VList items={recent} label={`最近開過的檔（${recent.length} 個）`} row={(p) => fileRow({ ...bare(p), claimedBy: changes.find((e) => e.path === p)?.claimedBy ?? null }, 0, base(p) + '  ' + dirOf(p))} />
    </>
  ) : mode === 'path' ? (
    path ? <>{alert('path')}<VList items={chain} label={`${path} 和它上面的資料夾`} row={(e, i) => (e.kind === 'dir' ? dirRow(e, i, () => (void setMode('tree'), setOpen((o) => new Set([...o, e.path])), kids[e.path] || void loadDir(e.path))) : fileRow(e, i))} /></>
      : <p className="df-head df-muted">還沒打開檔；從完整樹或搜尋打開一個，這裡就列出它和上面的資料夾。</p>
  ) : (
    <>{alert('tree')}<VList items={treeRows} label={`${base(project)} 的檔案`} row={({ e, d }) => (e.kind === 'dir' ? dirRow(e, d, () => toggle(e.path), open.has(e.path)) : fileRow(e, d))} /></>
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
        {MODES.map((m) => <button key={m.k} type="button" className="df-icon" data-action="tree-mode" data-tm-to={m.k} aria-pressed={mode === m.k} aria-label={m.tip} title={m.tip} onClick={() => void setMode(m.k)}>
          <m.icon aria-hidden className="size-4" />{m.k === 'changes' && <span className="df-n tabular-nums">{changed.length}</span>}</button>)}
      </div>
      {alert('mode')}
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
        : errs.viewer ? pane(<div className="fv-empty" role="alert"><p>檢視器載入失敗：{errs.viewer}</p><button type="button" className="df-icon df-retry" onClick={() => (note('viewer', null), setLazyTry((n) => n + 1))}>重試</button></div>)
        : !Viewer ? pane(<p className="fv-empty" role="status" aria-busy="true">載入檢視器…</p>)
        : <Viewer key={project + '\0' + path} project={project} path={path} mode={view} scope={scope} line={line} changed={known ? at >= 0 : undefined} nonce={nonce} tools={tools} who={who} />}
    </div>
  );
}

registerPage('files', (p) => <Files {...p} />);
