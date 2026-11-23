// station-ui/src/components/MobileFiles.tsx — /m 一個 session 改過的檔（mockup-D6.html m-files、m-file-view、m-file-blocked）：整頁清單 →
// 全螢幕唯讀看檔（內容／改動、行號由 FileViewer 畫、下載）；看不了的檔（二進位、超過 2 MB）只給下載。手機只能看，沒有編輯。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, Ref, TouchEvent } from 'react';
import { ChevronLeft, Download, FileCode, FileDiff, FileImage, Files, Lock } from 'lucide-react';
import { downloadHref, fetchRead, fetchTree } from '@/lib/files';
import type { FileText, TreeEntry } from '@/lib/files';
import { loadLazy } from '@/lib/lazy';

export type Changed = { session: string; files: TreeEntry[] | null; error: boolean; retry(): void };
type Viewer = (p: { project: string; path: string; mode: 'content' | 'diff'; scope?: string; readOnly?: boolean }) => ReactNode;
/** FileViewer 只從延後載入的 editor.js 拿（CodeMirror 不進 app.js）；loadLazy 自己快取，載不到會忘掉、下次重試。 */
const viewerOf = () => loadLazy('editor').then((m) => (m as unknown as { FileViewer: Viewer }).FileViewer);
const EDGE = 24;
const SWIPE = 80;
const LOCKED = '只能看；要改，回電腦開 station 的「檔案」頁';
const SAFE = 'pb-[max(0.75rem,env(safe-area-inset-bottom))]';

export const nameOf = (p: string) => p.slice(p.lastIndexOf('/') + 1);
export const dirOf = (p: string) => p.slice(0, p.lastIndexOf('/') + 1);
export const sizeWords = (n: number) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB');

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

/** 從左邊緣（24px 內）往右滑 80px 以上、上下沒怎麼動：回上一層（mockup-D6「從左邊緣往右滑回」）。
 *  只剩整頁的清單用它：嵌在 session 頁 Diff 分頁裡不接（那裡滑動是換分頁），看檔也不接（design §1：沒有東西從螢幕邊緣打開或關掉）。 */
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

function Top({ label, title, sub, id, onBack, backRef }: { label: string; title: string; sub?: string; id?: string; onBack(): void; backRef?: Ref<HTMLButtonElement> }) {
  return (
    <header className="m-top pt-[max(0.5rem,env(safe-area-inset-top))]">
      <button ref={backRef} type="button" className="m-icon-btn min-h-11 min-w-11" data-action="back" aria-label={label} title={label} onClick={onBack}><ChevronLeft aria-hidden="true" /></button>
      <div className="min-w-0 flex-1">
        <h1 id={id} className="truncate" dir="auto" title={title}>{title}</h1>
        {sub && <span className="block truncate text-xs text-muted-foreground" dir="auto" title={sub}>{sub}</span>}
      </div>
    </header>
  );
}

function Problem({ why, act, onRetry }: { why: string; act: string; onRetry(): void }) {
  return <div className="flex flex-col items-start gap-2 p-4" role="alert"><p className="font-medium">{why}</p><button type="button" className="m-btn min-h-11" data-action="retry" onClick={onRetry}>{act}</button></div>;
}

/** 讀檔失敗的原因：404、403 說是哪種，只有連不上（status 0）才是電腦沒回應。 */
const readWhy = (status: number, why: string) =>
  status === 0 ? '讀不到這個檔：電腦沒回應。'
    : status === 404 ? '讀不到這個檔：電腦上找不到它，可能已經刪掉或改名。'
      : status === 403 ? '讀不到這個檔：station 不讓這支手機讀（' + why + '）。'
        : '讀不到這個檔：' + why + '。';

const Locked = () => <span className="inline-flex size-11 items-center justify-center" title={LOCKED}><Lock aria-hidden="true" /><span className="sr-only">{LOCKED}</span></span>;

/** 看一個檔：先讀 meta 判斷二進位／太大；看得了的交給 FileViewer（唯讀、改動只看這個 session），刪掉的檔直接看改動。 */
export function FileView({ project, session, entry, onBack }: { project: string; session: string; entry: TreeEntry; onBack(): void }) {
  const { path } = entry;
  // 刪掉的檔在工作區不存在：/station/files/read 與下載都是 404，只有改動看得到。
  const gone = entry.status === 'D';
  const [meta, setMeta] = useState<FileText | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState<'content' | 'diff'>(gone ? 'diff' : 'content');
  const [View, setView] = useState<Viewer | null>(null);
  const back = useRef<HTMLButtonElement>(null);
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
  useEffect(() => {
    let live = true;
    setMeta(null);
    setError(null);
    if (!gone) void fetchRead({ project, path }).then((r) => { if (!live) return; if (r.ok) setMeta(r.data); else setError(readWhy(r.status, r.why)); });
    viewerOf().then((V) => { if (live) setView(() => V); }, () => { if (live) setError((w) => w ?? '看檔元件（editor.js）載不到，再試一次。'); });
    return () => { live = false; };
  }, [project, path, gone, round]);
  const name = nameOf(path);
  const href = downloadHref(project, path);
  const frame = 'fixed inset-0 z-20 flex flex-col bg-background';
  const top = <Top label="返回改過的檔" title={name} sub={dirOf(path)} onBack={close} backRef={back} />;
  if (meta && (meta.binary || meta.tooBig)) {
    return (
      <section data-block="m-file-blocked" data-variant={meta.binary ? 'binary' : 'too-big'} className={frame} aria-labelledby="fb-h">
        {top}
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          {meta.binary ? <FileImage className="size-12" aria-hidden="true" /> : <FileCode className="size-12" aria-hidden="true" />}
          <p id="fb-h" className="font-medium">{meta.binary ? '二進位檔，下載後用相簿打開' : '超過 2 MB，下載後用「檔案」app 打開'}</p>
          <Locked />
        </div>
        <div className={'p-3 ' + SAFE}>
          <a className="m-btn flex min-h-11 w-full items-center justify-center gap-2" href={href} download={name} data-action="download" aria-describedby="fb-n"><Download aria-hidden="true" />下載 · {sizeWords(meta.size)}</a>
          <p className="sr-only" id="fb-n">存到手機的「下載項目」；只會下載，不會改電腦上的檔。</p>
        </div>
      </section>
    );
  }
  let body: ReactNode;
  if (error) body = <Problem why={error} act="重新讀取" onRetry={() => setRound((n) => n + 1)} />;
  else if (!View || (!gone && !meta)) body = <p className="p-4 text-muted-foreground" aria-busy="true">讀取中…</p>;
  else if (meta && meta.size === 0 && mode === 'content') body = <p className="p-4 text-muted-foreground">這個檔是空的</p>;
  else body = <View project={project} path={path} mode={mode} scope={'session:' + session} readOnly />;
  const tool = 'inline-flex size-11 items-center justify-center rounded-md aria-pressed:bg-muted';
  return (
    <section data-block="m-file-view" data-mode={mode} className={frame} aria-label={'看檔：' + path}>
      {top}
      <div className="min-h-0 flex-1 overflow-auto" tabIndex={0} aria-label="檔案內容，可捲動">{body}</div>
      <nav className={'flex items-center justify-around border-t pt-1 ' + SAFE} aria-label="看檔工具">
        <button type="button" className={tool} data-action="mode-content" aria-pressed={mode === 'content'} disabled={gone} aria-label={gone ? '看內容（檔已刪除）' : '看內容'} title="內容" onClick={() => setMode('content')}><FileCode aria-hidden="true" /></button>
        <button type="button" className={tool} data-action="mode-diff" aria-pressed={mode === 'diff'} aria-label="看改動" title="改動" onClick={() => setMode('diff')}><FileDiff aria-hidden="true" /></button>
        <Locked />
        {!gone && <a className={tool} href={href} download={name} data-action="download" aria-label={'下載 ' + name} title="下載"><Download aria-hidden="true" /></a>}
      </nav>
    </section>
  );
}

/** 改過的檔整頁：一列一個檔（檔名一行、資料夾灰字、+/−）；看檔蓋在上面，清單留著，回來停在原來的位置。 */
export function MobileFiles({ changed, project, task, onBack, embedded = false }: { changed: Changed; project: string; task: string; onBack(): void; embedded?: boolean }) {
  const [open, setOpen] = useState<TreeEntry | null>(null);
  // 看檔時清單是 inert，焦點留在列上會掉到 body；關掉看檔（inert 拿掉之後）才還給那一列。
  const row = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (!open) row.current?.focus(); }, [open]);
  const swipe = useEdgeSwipe(onBack);
  const list = changed.files;
  const add = (list ?? []).reduce((n, e) => n + (e.add ?? 0), 0);
  const del = (list ?? []).reduce((n, e) => n + (e.del ?? 0), 0);
  const state = changed.error && !list ? 'error' : !list ? 'loading' : list.length ? undefined : 'empty';
  return (
    <>
      <section data-block="m-files" data-state={state} data-embedded={embedded || undefined} className={embedded ? 'flex flex-col' : 'flex min-h-dvh flex-col'} aria-labelledby="mf-h" aria-busy={state === 'loading' || undefined} inert={open !== null} {...(embedded ? {} : swipe)}>
        {/* Inside the session page's Diff tab: the page's own head and tabs stand above it, and a swipe there changes tabs. */}
        {embedded ? <h2 id="mf-h" className="sr-only">改過的檔</h2> : <Top id="mf-h" label="返回 session 頁" title="改過的檔" sub={task} onBack={onBack} />}
        {state === 'error' && <Problem why="讀不到改過的檔：電腦沒回應。" act="重新讀取" onRetry={changed.retry} />}
        {state === 'loading' && <p className="p-4 text-muted-foreground">讀取中…</p>}
        {state === 'empty' && <div className="flex flex-col items-center gap-2 p-8 text-center"><Files className="size-10" aria-hidden="true" /><p className="font-medium">還沒改任何檔</p><p className="text-muted-foreground">改了或新增檔案就會列在這裡</p></div>}
        {list && list.length > 0 && <>
          <p className="flex items-center gap-2 px-4 py-2 tabular-nums" data-count><Files className="size-4" aria-hidden="true" /><b>{list.length}</b><span className="sr-only"> 個檔</span><span className="text-[var(--sd-ok)]">+{add.toLocaleString()}</span><span className="text-[var(--sd-bad)]">−{del.toLocaleString()}</span></p>
          <ul className="flex flex-col gap-2">{list.map((e) => (
            <li key={e.path}>
              <button type="button" className="m-row" data-action="open-file" aria-label={'打開 ' + e.path + (e.add === null ? '' : '：+' + e.add + ' −' + (e.del ?? 0))} onClick={(ev) => { row.current = ev.currentTarget; setOpen(e); }}>
                {/* .m-row 是直排（Mobile.css 未分層，蓋過 Tailwind 的 flex-row）：圖示、檔名、+/− 要包進橫排的 .m-row-1。 */}
                <span className="m-row-1">
                {e.add === null ? <FileImage className="size-5 shrink-0" aria-hidden="true" /> : <FileCode className="size-5 shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1"><span className="block truncate" dir="auto">{nameOf(e.path)}</span><span className="block text-xs text-muted-foreground [overflow-wrap:anywhere]" dir="auto">{dirOf(e.path)}</span></span>
                {e.add !== null && <span className="shrink-0 text-xs tabular-nums" aria-hidden="true"><span className="text-[var(--sd-ok)]">+{e.add}</span> <span className="text-[var(--sd-bad)]">−{e.del ?? 0}</span></span>}
                </span>
              </button>
            </li>
          ))}</ul>
        </>}
      </section>
      {open && <FileView key={open.path} project={project} session={changed.session} entry={open} onBack={() => setOpen(null)} />}
    </>
  );
}
