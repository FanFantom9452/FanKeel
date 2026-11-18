// station-ui/src/components/Weekly.tsx — 文件頁的週報分頁 #/docs?tab=weekly[&until=]（mockup-docs.html weekly-pane：
// weekly-list、weekly-questions、weekly-doc 三張卡）。清單讀 GET /station/weekly（scripts/station.js:717）；那份週報放進
// iframe，讀 GET /station/weekly/<until>.html，配色來自 lib/weekly-render.js tokens()（J 組改讀 station token）。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, CircleAlert, Copy, ExternalLink, Pencil } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ToolCard } from '@/components/Dash';
import { getJson, getText, postForm } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';
import type { PageProps, Route } from '@/lib/route';
import './Weekly.css';

export type Report = { until: string; since: string; done: number; ongoing: number; projects: string[]; html: boolean };
export type Question = { id: string; repo: string; text: string; reply: string; at: string };
export type ListState = { st: 'loading' } | { st: 'error'; why: string } | { st: 'ok'; reports: Report[] };
export type DocState = { st: 'loading' } | { st: 'error'; status: number; why: string } | { st: 'ok'; questions: Question[] };
export type Due = { until: string; open: number; total: number };

export const CMD = '/fankeel-weekly';
export const LIST_URL = '/station/weekly';
export const htmlUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '.html';
export const H2 = 'm-0 text-base font-semibold leading-snug';
export const CODE = 'font-mono text-xs [overflow-wrap:anywhere]';
const DAY = 86400000;
const utc = (d: string) => Date.parse(d + 'T00:00:00Z');
const num = (n: number) => Number(n || 0).toLocaleString('en-US');

// 日期是日曆日，用 UTC 算，不隨時區移動（同 assets/station/weekly-page.js:54-57）。
export function dayAfter(d: string): string { return new Date(utc(d) + DAY).toISOString().slice(0, 10); }
export function spanDays(a: string, b: string): number { return Math.round((utc(b) - utc(a)) / DAY) + 1; }
export function rangeText(a: string, b: string): string { return a + ' 至 ' + (a.slice(0, 4) === b.slice(0, 4) ? b.slice(5) : b); }

/** 週報分頁的網址。舊的 #/weekly/<until> 由 route.ts 轉到 docs，until 可能留在 parts。 */
export const weeklyHref = (until?: string) => hrefOf('docs') + '?tab=weekly' + (until ? '&until=' + encodeURIComponent(until) : '');
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function weeklyUntil(route: Route): string | null {
  const q = route.query.get('until');
  if (q && DATE.test(q)) return q;
  return route.parts.find((p) => DATE.test(p)) ?? null;
}

/** 週報 HTML 裡 lib/weekly-render.js questionsSection（:437-451）畫的題目：id、專案、題目、已存的回覆與時間。 */
export function parseQuestions(html: string): Question[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('[data-block="questions"] .q[data-q]')].map((q) => ({
    id: q.getAttribute('data-q') ?? '',
    repo: q.querySelector('.q-who b')?.textContent ?? '',
    text: q.querySelector('.q-text')?.textContent ?? '',
    reply: q.querySelector('.q-reply .ans:not(.none)')?.textContent ?? '',
    at: q.querySelector('.q-reply .ans-meta .mono')?.textContent ?? '',
  })).filter((q) => q.id);
}

export { getText };

export function WeeklyCopy({ latest, read }: { latest: Report | null; read: boolean }) {
  const [said, setSaid] = useState({ text: '', ok: false });
  const code = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // 按鈕下的說明留 1.8 秒，與舊頁相同（assets/station/weekly-page.js:141-148）。
  function note(text: string, ok: boolean) {
    setSaid({ text, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid({ text: '', ok: false }), 1800);
  }
  function copy() {
    const clip = navigator.clipboard;
    const p = clip?.writeText ? clip.writeText(CMD) : Promise.reject(new Error('no clipboard'));
    return p.then(() => note('已複製，貼到 session 執行', true), () => {
      // 沒有剪貼簿（手機走 http）：改成選取指令。
      note('已選取，按 Ctrl+C 複製', false);
      const sel = window.getSelection();
      if (code.current && sel) {
        const r = document.createRange();
        r.selectNodeContents(code.current);
        sel.removeAllRanges();
        sel.addRange(r);
      }
    });
  }
  return (
    <section data-block="weekly-copy" className="sd-wk-copy" aria-labelledby="wk-copy-h">
      <h3 id="wk-copy-h" className="m-0 text-sm font-semibold leading-snug">寫下一期：貼到 session</h3>
      <div className="sd-wk-cmd">
        <code ref={code} id="wk-cmd">{CMD}</code>
        <Button type="button" variant="outline" size="sm" data-action="copy-weekly" aria-describedby="wk-range" onClick={() => void copy()}>
          <Copy aria-hidden="true" />{said.ok ? '已複製' : '複製指令'}
        </Button>
        <span className="sd-wk-said" role="status" aria-live="polite" data-ok={said.ok ? '' : undefined}>{said.text}</span>
      </div>
      <p id="wk-range" className="sd-wk-hint text-muted-foreground">
        貼到任一個 Claude Code session 執行。
        {read && (latest
          ? <>預設區間從 <span className="tabular-nums">{dayAfter(latest.until)}</span> 起（最新一份迄於 <span className="tabular-nums">{latest.until.slice(5)}</span>），到執行當天。</>
          : '還沒有上一份，預設區間是上週五到今天。')}
      </p>
    </section>
  );
}

function Step({ to, label, older, why }: { to: Report | undefined; label: string; older: boolean; why: string }) {
  const inner = older ? <><ChevronLeft aria-hidden="true" />{label}</> : <>{label}<ChevronRight aria-hidden="true" /></>;
  if (!to) return <Button type="button" variant="outline" size="sm" disabled title={why}>{inner}</Button>;
  return <a href={weeklyHref(to.until)} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{inner}</a>;
}

function docWhy(until: string, d: { status: number; why: string }): string {
  if (d.status === 404) return 'config dir 的 fankeel/weekly/ 裡沒有 ' + until + '.html（404）：可能被移走或改名。重新讀取會一併更新歷次週報。';
  if (d.status === 0) return '連不上 station serve：確認它還在跑，再重新讀取。';
  return 'station 回了 ' + d.status + '：' + d.why + '。重新讀取會一併更新歷次週報。';
}

type DocProps = { list: ListState; until: string | null; reports: Report[]; doc: DocState; frameKey: number; onRetry(): void };

export function WeeklyDoc({ list, until, reports, doc, frameKey, onRetry }: DocProps) {
  if (list.st === 'loading') {
    return (
      <article data-block="weekly-doc" data-state="loading" aria-busy="true" className="sd-wk-doc">
        <span className="sd-wk-sk" style={{ inlineSize: 200, blockSize: 20 }} />
        <span className="sd-wk-sk" style={{ inlineSize: 320, blockSize: 12 }} />
        <span className="sd-wk-sk-frame" />
        <span className="sr-only">讀取週報</span>
      </article>
    );
  }
  if (list.st === 'error' || !until) {
    return (
      <article data-block="weekly-doc" data-state={list.st === 'error' ? 'error' : 'empty'} className="sd-wk-doc" aria-labelledby="wk-doc-h">
        <h2 id="wk-doc-h" className={H2}>週報內容</h2>
        {list.st === 'error'
          ? <p className="sd-wk-empty">讀不到週報歸檔；「歷次週報」卡寫了原因，可以從那裡重新讀取。</p>
          : <p className="sd-wk-empty">還沒有週報。用上面的「複製指令」把 <code className={CODE}>/fankeel-weekly</code> 貼到 Claude Code 執行，寫好的那份會在這裡打開。</p>}
      </article>
    );
  }
  const i = reports.findIndex((r) => r.until === until);
  const cur = i >= 0 ? reports[i] : null;
  const failed = !cur ? { status: 404, why: '' } : doc.st === 'error' ? doc : null;
  if (!cur || failed) {
    return (
      <article data-block="weekly-doc" data-state="error" className="sd-wk-doc" aria-labelledby="wk-doc-h">
        <div className="sd-wk-err" role="alert">
          <p id="wk-doc-h" className="font-semibold">讀不到 {until} 這份週報</p>
          <p className="text-muted-foreground">{docWhy(until, failed ?? { status: 404, why: '' })}</p>
          <div><Button type="button" variant="outline" size="sm" onClick={onRetry}>重新讀取這份週報</Button></div>
        </div>
      </article>
    );
  }
  const since = cur.since || cur.until;
  const title = rangeText(since, cur.until);
  const proj = cur.projects.join('、');
  return (
    <article data-block="weekly-doc" className="sd-wk-doc" aria-labelledby="wk-doc-h">
      <div className="sd-wk-doc-bar">
        <div className="sd-wk-doc-title">
          <h2 id="wk-doc-h" className={H2}><span className="tabular-nums">{title}</span></h2>
          <p className="sd-wk-meta text-xs text-muted-foreground">
            <span><span className="tabular-nums">{spanDays(since, cur.until)}</span> 天</span>
            <span>完成 <span className="tabular-nums">{num(cur.done)}</span></span>
            <span>進行中 <span className="tabular-nums">{num(cur.ongoing)}</span></span>
            {proj && <span dir="auto">{proj}</span>}
          </p>
        </div>
        <div className="sd-wk-doc-act">
          <Step to={reports[i + 1]} label="上一份" older why="這已是最早的一份" />
          <Step to={i > 0 ? reports[i - 1] : undefined} label="下一份" older={false} why="這已是最新一份" />
          <a href={htmlUrl(cur.until)} target="_blank" rel="noopener" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            開新分頁<ExternalLink aria-hidden="true" />
          </a>
        </div>
      </div>
      <iframe key={frameKey} data-wk-frame className="sd-wk-frame" src={htmlUrl(cur.until)} title={'週報內容：' + title} />
    </article>
  );
}

function Row({ r, first, current, due }: { r: Report; first: boolean; current: boolean; due?: Due }) {
  const since = r.since || r.until;
  const proj = r.projects.join('、');
  return (
    <li>
      <a className="sd-wk-row" href={weeklyHref(r.until)} data-action="open-issue" aria-current={current ? 'page' : undefined}>
        <span className="sd-wk-rng tabular-nums">{rangeText(since, r.until)}</span>
        <span className="sd-wk-days">{first && <span className="sd-wk-new">最新</span>}<span className="tabular-nums">{spanDays(since, r.until)}</span> 天</span>
        <span className="sd-wk-figs">
          完成 <span className="tabular-nums">{num(r.done)}</span> · 進行中 <span className="tabular-nums">{num(r.ongoing)}</span>
          {due && due.total > 0 && (due.open
            ? <> · <span className="sd-wk-due"><span className="tabular-nums">{due.open}</span> 題待回覆</span></>
            : ' · 問題已回覆')}
        </span>
        {proj && <span className="sd-wk-proj" dir="auto" title={proj}>{proj}</span>}
      </a>
    </li>
  );
}

export function WeeklyList({ list, until, due, latest, onRetry }: { list: ListState; until: string | null; due?: Due; latest: Report | null; onRetry(): void }) {
  let body: ReactNode;
  if (list.st === 'loading') {
    body = (
      <div data-state="loading" aria-busy="true" className="flex flex-col gap-4">
        {[0, 1, 2].map((k) => (
          <div key={k} className="flex flex-col gap-2">
            <span className="sd-wk-sk" style={{ inlineSize: 160, blockSize: 16 }} />
            <span className="sd-wk-sk" style={{ inlineSize: 200, blockSize: 12 }} />
          </div>
        ))}
        <span className="sr-only">讀取週報歸檔</span>
      </div>
    );
  } else if (list.st === 'error') {
    body = (
      <div data-state="error" className="sd-wk-err" role="alert">
        <p className="font-semibold">讀不到週報歸檔</p>
        <p className="text-muted-foreground">{list.why}：<code className={CODE}>GET /station/weekly</code> 沒有讀到，檔案沒有受影響。確認 station 還在跑，再重新讀取。</p>
        <div><Button type="button" variant="outline" size="sm" onClick={onRetry}>重新讀取週報歸檔</Button></div>
      </div>
    );
  } else if (!list.reports.length) {
    body = <p data-state="empty" className="sd-wk-empty">還沒有週報。用上面的「複製指令」把 <code className={CODE}>/fankeel-weekly</code> 貼到 Claude Code 執行，寫好的那份會列在這裡。</p>;
  } else {
    body = (
      <div className="sd-wk-scroll sd-scroll" tabIndex={0} role="region" aria-label="歷次週報">
        <ol className="sd-wk-rows">
          {list.reports.map((r, i) => (
            <Row key={r.until} r={r} first={i === 0} current={r.until === until} due={due && due.until === r.until ? due : undefined} />
          ))}
        </ol>
        <p className="sd-wk-list-foot text-xs text-muted-foreground">共 <span className="tabular-nums">{list.reports.length}</span> 份</p>
      </div>
    );
  }
  return (
    <ToolCard title="歷次週報" count={list.st === 'ok' ? list.reports.length : undefined} block="weekly-list">
      {body}
      <WeeklyCopy latest={latest} read={list.st === 'ok'} />
    </ToolCard>
  );
}

export const MAX = 2000; // lib/weekly-reply.js:15 REPLY_MAX
export const replyUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '/reply';
export const sendLabel = (n: number) => (n ? '儲存 ' + n + ' 則回覆' : '沒有要儲存的修改');
const chars = (s: string) => Array.from(s).length;
// 伺服器先正規化換行、trim，才量長度與存（lib/weekly-reply.js:38-39）：字數、上限、有沒有改都照存進去的那段算。
const norm = (s: string) => s.replace(/\r\n?/g, '\n').trim();
const KBD = 'inline-block min-w-4 rounded-sm border px-1 text-center text-xs leading-5 text-muted-foreground';
// Weekly.css 的 .sd-wk-area 不在 layer 裡、蓋得過 border 類的 utility，所以焦點只用 ring（box-shadow），與 Button 同一圈。
const AREA_FOCUS = 'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** 伺服器回的 repliedAt（ISO）寫成 M/D HH:MM，與 assets/weekly/reply.js:10-14 相同。 */
export function stamp(iso: string): string {
  const d = new Date(iso);
  const p = (x: number) => String(x).padStart(2, '0');
  return d.getMonth() + 1 + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

type Note = { st: 'err'; why: string } | { st: 'saved' } | { st: 'cleared' };

function Status({ q, val, note, id }: { q: Question; val: string; note?: Note; id: string }) {
  const n = chars(val);
  const count = n >= 1800
    ? <span className="sd-wk-count" data-over={String(n > MAX)}><span className="tabular-nums">{n.toLocaleString('en-US')} / {MAX.toLocaleString('en-US')}</span> 字</span>
    : null;
  let st = 'none';
  let body: ReactNode = <span>尚未回覆</span>;
  if (note?.st === 'err' && val !== q.reply) { st = 'err'; body = <><CircleAlert aria-hidden="true" className="size-3.5" /><span>沒存成：{note.why}。文字還留在框裡，再按一次儲存。</span></>; }
  else if (val !== q.reply) { st = 'dirty'; body = <><Pencil aria-hidden="true" className="size-3.5" /><span>有未儲存的修改</span></>; }
  else if (note?.st === 'cleared') body = <span>已清除回覆</span>;
  else if (q.reply) { st = 'saved'; body = <><Check aria-hidden="true" className="size-3.5" /><span>已存 <span className="tabular-nums">{q.at}</span>{note?.st === 'saved' ? ' · 旁邊的週報已更新' : ''}</span></>; }
  return <p className="sd-wk-st" id={id} data-st={st} aria-live="polite">{body}{count}</p>;
}

type QuestionsProps = { until: string | null; doc: DocState; nonce: string; onSaved(questions: Question[]): void };

export function WeeklyQuestions({ until, doc, nonce, onSaved }: QuestionsProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [saving, setSaving] = useState(false);
  // 送出途中換了一份：題目 id 在每份週報都從 q1 起，舊那份的結果不能落到新那份的同名題目上。
  const shown = useRef(until);
  useEffect(() => { shown.current = until; setDrafts({}); setNotes({}); }, [until]);
  const qs = doc.st === 'ok' ? doc.questions : [];
  const value = (q: Question) => drafts[q.id] ?? q.reply;
  const changed = qs.filter((q) => norm(value(q)) !== q.reply);
  const over = qs.some((q) => chars(norm(value(q))) > MAX);
  const done = qs.filter((q) => q.reply).length;

  // 一顆鈕送出每一則改過的回覆，一則一個 POST，照順序；存成的那幾則換成伺服器記下的內容，iframe 重載。
  async function save() {
    if (!until || saving || !changed.length || over) return;
    setSaving(true);
    const next = qs.map((q) => ({ ...q }));
    const out: Record<string, Note> = {};
    for (const q of changed) {
      const text = norm(value(q));
      const g = await postForm(replyUrl(until), { nonce, id: q.id, reply: text });
      if (!g.ok) { out[q.id] = { st: 'err', why: g.status ? g.why || 'station 回了 ' + g.status : '站台沒有回應' }; continue; }
      let at: string | null = null;
      try { at = (JSON.parse(g.data) as { repliedAt?: string | null }).repliedAt ?? null; } catch { at = null; }
      const row = next.find((x) => x.id === q.id)!;
      row.reply = text;
      row.at = at ? stamp(at) : '';
      out[q.id] = text ? { st: 'saved' } : { st: 'cleared' };
    }
    setSaving(false);
    if (shown.current !== until) return;
    setDrafts((d) => { const k = { ...d }; for (const id of Object.keys(out)) if (out[id].st !== 'err') delete k[id]; return k; });
    setNotes(out);
    if (Object.values(out).some((n) => n.st !== 'err')) onSaved(next);
  }
  function edit(id: string, v: string) {
    setDrafts((d) => ({ ...d, [id]: v }));
    setNotes((n) => { const k = { ...n }; delete k[id]; return k; });
  }

  let body: ReactNode;
  if (doc.st === 'loading') {
    body = (
      <div data-state="loading" aria-busy="true" className="flex flex-col gap-2">
        <span className="sd-wk-sk" style={{ inlineSize: 64, blockSize: 20 }} />
        <span className="sd-wk-sk" style={{ inlineSize: '100%', blockSize: 16 }} />
        <span className="sd-wk-sk" style={{ inlineSize: '100%', blockSize: 72 }} />
        <span className="sr-only">讀取題目</span>
      </div>
    );
  } else if (doc.st === 'error') {
    body = <p data-state="error" className="sd-wk-empty">這份週報讀不到，題目也讀不到；報告卡寫了原因，可以從那裡重新讀取。</p>;
  } else if (!qs.length) {
    body = <p data-state="empty" className="sd-wk-empty">這份週報沒有想請教的問題。下次跑 <code className={CODE}>/fankeel-weekly</code> 時把要問老師的事說出來，它會列在這裡，可以直接回覆。</p>;
  } else {
    body = (
      <form
        className="sd-wk-form"
        noValidate
        onSubmit={(e) => { e.preventDefault(); void save(); }}
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void save(); } }}
      >
        {qs.map((q) => {
          const id = 'wk-' + q.id;
          const val = value(q);
          const sent = norm(val);
          const busy = saving && sent !== q.reply;
          return (
            <div key={q.id} className="sd-wk-q" data-q={q.id}>
              <p className="sd-wk-q-who"><span dir="auto" className="rounded-sm bg-muted px-2 text-xs leading-5 [overflow-wrap:anywhere]">{q.repo}</span></p>
              <p className="sd-wk-q-text" id={id + '-t'} dir="auto">{q.text}</p>
              <label className="sd-wk-label" htmlFor={id}>回覆</label>
              <textarea
                className={'sd-wk-area ' + AREA_FOCUS} id={id} name={q.id} rows={3} dir="auto" value={val}
                readOnly={busy} aria-busy={busy || undefined} aria-invalid={chars(sent) > MAX}
                aria-describedby={id + '-t ' + id + '-st'} placeholder="例如：先做維修卡，構型識別下週再排"
                onChange={(e) => edit(q.id, e.target.value)}
              />
              <Status q={q} val={sent} note={notes[q.id]} id={id + '-st'} />
            </div>
          );
        })}
        <footer className="sd-wk-qs-foot">
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><kbd className={KBD}>Ctrl</kbd>+<kbd className={KBD}>Enter</kbd> 儲存</span>
          <Button type="submit" data-action="reply" className="ms-auto" disabled={saving || !changed.length || over} aria-busy={saving || undefined}>
            {saving ? '儲存中…' : over ? '回覆超過 2,000 字，刪短才能儲存' : sendLabel(changed.length)}
          </Button>
        </footer>
      </form>
    );
  }
  return (
    <ToolCard title="要你回的問題" count={doc.st === 'ok' ? qs.length - done : undefined} block="weekly-questions" scroll>
      {doc.st === 'ok' && <span data-wk-qn className="text-xs tabular-nums text-muted-foreground">{qs.length ? qs.length + ' 題 · ' + done + ' 已回覆' : '0 題'}</span>}
      <p className="sd-wk-lead text-muted-foreground">回覆寫進這份週報檔，旁邊的報告跟著更新；寄給老師的就是這份。</p>
      {body}
    </ToolCard>
  );
}

export type WeeklyState = { list: ListState; reports: Report[]; until: string | null; doc: DocState; frameKey: number; latest: Due | null; retry(): void; saved(questions: Question[]): void };

/** 週報分頁的資料：清單、看的那一份與它的題目、最新一期待回覆的題數（要你做的事與 KPI 用）。 */
export function useWeekly(want: string | null): WeeklyState {
  const [list, setList] = useState<ListState>({ st: 'loading' });
  const [listTick, setListTick] = useState(0);
  // 帶著它讀的是哪一份：換路由的那一次 render，effect 還沒把 doc 重設，不比對 until 會拿上一份的題目或錯誤來畫。
  const [read, setRead] = useState<{ until: string; doc: DocState } | null>(null);
  const [docTick, setDocTick] = useState(0);
  const [frameKey, setFrameKey] = useState(0);
  const [head, setHead] = useState<{ until: string; questions: Question[] } | null>(null);
  useEffect(() => {
    let live = true;
    setList({ st: 'loading' });
    getJson<{ reports?: Report[] }>(LIST_URL).then((g) => {
      if (!live) return;
      if (g.ok) setList({ st: 'ok', reports: (g.data.reports ?? []).filter((r) => r && r.html && r.until) });
      else setList({ st: 'error', why: g.status ? 'station 回了 ' + g.status : '連不上 station serve' });
    });
    return () => { live = false; };
  }, [listTick]);
  const reports = list.st === 'ok' ? list.reports : [];
  const until = want ?? reports[0]?.until ?? null;
  const newest = reports[0]?.until ?? null;
  useEffect(() => {
    if (!until) return;
    let live = true;
    setRead({ until, doc: { st: 'loading' } });
    getText(htmlUrl(until)).then((g) => {
      if (live) setRead({ until, doc: g.ok ? { st: 'ok', questions: parseQuestions(g.data) } : { st: 'error', status: g.status, why: g.why } });
    });
    return () => { live = false; };
  }, [until, docTick]);
  // 看的不是最新一期時另讀最新一期：要你做的事數的是最新一期還沒回的題。
  useEffect(() => {
    if (!newest || newest === until) return;
    let live = true;
    getText(htmlUrl(newest)).then((g) => { if (live && g.ok) setHead({ until: newest, questions: parseQuestions(g.data) }); });
    return () => { live = false; };
  }, [newest, until, listTick]);
  const doc: DocState = read && read.until === until ? read.doc : { st: 'loading' };
  const retry = () => { setListTick((n) => n + 1); setDocTick((n) => n + 1); setFrameKey((n) => n + 1); };
  // 存好的回覆換進題目，iframe 換 key 重載，旁邊的週報跟著更新。
  const saved = (questions: Question[]) => {
    if (until) setRead({ until, doc: { st: 'ok', questions } });
    setFrameKey((n) => n + 1);
  };
  const qs = !newest ? null : newest === until ? (doc.st === 'ok' ? doc.questions : null) : head?.until === newest ? head.questions : null;
  const latest = newest && qs ? { until: newest, open: qs.filter((q) => !q.reply).length, total: qs.length } : null;
  return { list, reports, until, doc, frameKey, latest, retry, saved };
}

/** 週報分頁的三張卡：歷次（含寫下一期）、要你回的問題、報告本體。sub 是手機上只露哪一張（Docs.css 依 data-sub 藏其餘）。 */
export function WeeklyPane({ w, nonce, sub }: { w: WeeklyState; nonce: string; sub?: string }) {
  const due = w.until && w.doc.st === 'ok' ? { until: w.until, open: w.doc.questions.filter((q) => !q.reply).length, total: w.doc.questions.length } : undefined;
  return (
    <div data-block="weekly-pane" className="sd-wk-pane" data-sub={sub}>
      <div className="sd-wk-cell" data-sub-id="list"><WeeklyList list={w.list} until={w.until} due={due} latest={w.reports[0] ?? null} onRetry={w.retry} /></div>
      <div className="sd-wk-cell" data-sub-id="questions">{(w.until || w.list.st === 'loading') && <WeeklyQuestions until={w.until} doc={w.doc} nonce={nonce} onSaved={w.saved} />}</div>
      <div className="sd-wk-cell" data-sub-id="report"><WeeklyDoc list={w.list} until={w.until} reports={w.reports} doc={w.doc} frameKey={w.frameKey} onRetry={w.retry} /></div>
    </div>
  );
}

/** 單獨畫週報分頁（舊 #/weekly 的元件名留著；文件頁用 WeeklyPane）。 */
export function Weekly({ data, route }: PageProps) {
  const w = useWeekly(weeklyUntil(route));
  return <div data-block="weekly-page" className="sd-wk"><WeeklyPane w={w} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} /></div>;
}
