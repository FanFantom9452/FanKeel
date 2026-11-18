// station-ui/src/components/List.tsx — Sessions 頁的「停了沒收」卡（mockup-sessions.html ss-stale）與清掉的機制：清掉不跳確認框，
// 列先移走，UNDO_S 秒內可復原，之後才 POST（一列 /clear，整批每個 registry 一次 /clear-stale）。舊的全部清單併進 Sessions（F3、F4）。
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleCheck, Hourglass, Trash2, X } from 'lucide-react';
import { postForm } from '@/lib/fetch';
import { Button } from '@/components/ui/button';
import { ToolCard } from '@/components/Dash';
import { hrefOf } from '@/lib/route';
import { since } from '@/lib/sessions';
import type { PageProps } from '@/lib/route';
import type { Session } from '@/lib/model.js';
import type { Got } from '@/lib/fetch';
import './List.css';

export const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS
export const UNDO_S = 8;
/** 清掉之後焦點沒有別處可去時，回到清單的狀態篩選（Sessions.tsx 的 Pick id）。 */
export const HOME = '#ss-f-st';
type St = 'live' | 'stale' | 'down';
export type Row = {
  key: string; id: string; root: string; reg: string; task: string; stage: string | null; step: number; steps: number;
  burn: number | null; usd: number; state: St; started: number; updated: number; hasDetail: boolean; ask: string; running: number | null;
};
/** 按了清掉、station 還沒回報的列：只把 stale 蓋成 down；資料一說 live 或 down 就照資料。 */
export type Cleared = ReadonlySet<string>;
export type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode };

type Raw = Session & { burn?: unknown; usd?: unknown; started?: unknown; hasDetail?: unknown; running?: unknown; record?: { fields?: { ask?: unknown } } | null };
export const toMs = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tail = (root: string) => root.split(/[\\/]/).filter(Boolean).pop() ?? root;

export function rowsOf(sessions: Session[]): Row[] {
  return sessions.map((x) => {
    const s = x as Raw, ask = s.record?.fields?.ask;
    const state: St = s.state === 'live' ? 'live' : s.state === 'stale' ? 'stale' : 'down';
    return {
      key: s.id + '|' + s.root, id: s.id, root: s.root, reg: s.project || tail(s.root), task: s.task || '',
      stage: s.stage || null, step: num(s.step) ?? 0, steps: num(s.steps) ?? 0, burn: num(s.burn), usd: num(s.usd) ?? 0,
      state, started: toMs(s.started) || 0, updated: toMs(s.updated) || 0, hasDetail: s.hasDetail === true,
      ask: typeof ask === 'string' ? ask : '', running: num(s.running),
    };
  });
}
export const isFresh = (r: Row, now: number) => now - r.updated < FRESH_MS;
export const stateOf = (r: Row, cleared: Cleared): St => (r.state === 'stale' && cleared.has(r.key) ? 'down' : r.state);

const pad = (n: number) => String(n).padStart(2, '0');
const dateLabel = (t: number, now: number) => {
  const d = new Date(t), md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  return d.getFullYear() === new Date(now).getFullYear() ? md : d.getFullYear() + '-' + md;
};
export function relLabel(t: number, now: number) {
  const s = (now - t) / 1000;
  if (s < 0 || s >= 7 * 86400) return dateLabel(t, now);
  if (s < 60) return '剛剛';
  if (s < 3600) return Math.floor(s / 60) + ' 分前';
  return s < 86400 ? Math.floor(s / 3600) + ' 小時前' : Math.floor(s / 86400) + ' 天前';
}

/** station 拒絕的原因（scripts/station.js:1249,1253、lib/clear.js 的 reason）→ 畫在那一列下面的話。 */
export function whyWord(reason: string) {
  if (/running|live/.test(reason)) return '沒清掉：它又在跑了。你按下之後，這個 session 的 Claude Code 又回報了一次，station 不清在跑的 session。打開它看看是誰接手。';
  if (/fresh/.test(reason)) return '沒清掉：它 12 小時內還有動作，station 不清。確定那個 Claude Code 已經關了，再按「仍然清掉」。';
  return '沒清掉：' + reason;
}
const json = (t: string): { why?: unknown; refused?: unknown } | null => {
  try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; }
};
type Outcome = { ok: true } | { ok: false; lost: boolean; why: string };
/** POST /clear：200 {"ok":true}；409 {"ok":false,"why":…}；status 0 是沒送到。 */
export function rowOutcome(got: Got<string>): Outcome {
  if (got.ok) return { ok: true };
  if (got.status === 0) return { ok: false, lost: true, why: '' };
  const v = json(got.why);
  return { ok: false, lost: false, why: whyWord(typeof v?.why === 'string' ? v.why : got.why) };
}
/** POST /clear-stale：被拒的 "<id>: <reason>" → id → reason；讀不懂時 '*' 代表這個 registry 全部；沒送到是 null。 */
export function staleOutcome(got: Got<string>): Map<string, string> | null {
  if (!got.ok && got.status === 0) return null;
  const v = json(got.ok ? got.data : got.why), out = new Map<string, string>();
  if (!v || !Array.isArray(v.refused)) return got.ok ? out : out.set('*', 'station 回了 ' + got.status);
  for (const line of v.refused) {
    const s = String(line), at = s.indexOf(': ');
    if (at > 0) out.set(s.slice(0, at), s.slice(at + 2));
  }
  return out;
}

const CODE = 'font-mono text-xs [overflow-wrap:anywhere]';
const nameOf = (r: Row) => (r.task ? '「' + (Array.from(r.task).length > 24 ? Array.from(r.task).slice(0, 24).join('') + '…' : r.task) + '」' : '未命名 session ' + r.id.slice(0, 8));

function Cmd({ text }: { text: string }) {
  const [done, setDone] = useState<'' | 'ok' | 'fail'>('');
  // 沒有 clipboard（不安全的來源）或被拒都走 catch：說沒複製到，不是靜靜沒反應。
  const copy = () => void Promise.resolve().then(() => navigator.clipboard.writeText(text))
    .then(() => { setDone('ok'); setTimeout(() => setDone(''), 2000); }, () => setDone('fail'));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-muted px-4 py-2 text-[var(--sd-muted-ink)]">
      <code className={'min-w-0 flex-[1_1_20rem] ' + CODE}>{text}</code>
      <Button variant="outline" size="sm" data-action="copy-cmd" onClick={copy}>{done === 'ok' ? '已複製' : '複製指令'}</Button>
      {done === 'fail' && <p role="alert" className="m-0 basis-full text-xs text-destructive">沒複製到：瀏覽器不讓這頁用剪貼簿，請自己選取上面的指令。</p>}
    </div>
  );
}

type Job = { keys: string[]; force: boolean; bulk: boolean };
type Note = { job: Job; kind: 'sent' | 'done' | 'error'; what: string; when: string; retry?: Job; show?: boolean };
const T = '[data-block="ss-stale"] ';
const find = (sel: string) => document.querySelector<HTMLElement>(sel);
const sentWord = (posts: number, regs: number) => (!posts ? '沒有送：這些 session 已經不在清單上。'
  : `已送給 station（${posts === regs && regs > 1 ? regs + ' 個 registry，各送一次' : posts > 1 ? posts + ' 次' : '一次'}），不能再復原。`);

/** 清掉：列先標成清掉（移出停了沒收），倒數 UNDO_S 秒才送；滑鼠或焦點在 toast 上時倒數停住；倒數中離開這頁就立刻送。 */
function useClear(rows: Row[], p: PageProps, onCleared: (keys: string[]) => void): Act {
  const [cleared, setCleared] = useState<Set<string>>(() => new Set());
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map());
  const [note, setNote] = useState<Note | null>(null);
  const [left, setLeft] = useState(0);
  const [held, setHeld] = useState(false);
  const job = useRef<Job | null>(null);
  const focusTo = useRef<(() => HTMLElement | null) | null>(null);
  const live = useRef({ rows, p });
  live.current = { rows, p };
  const offline = p.data?.serve !== true;
  // 前一批還在送時已經換了新的一批：送完只動自己那張 toast，不蓋掉新的倒數和復原。
  const own = (j: Job, next: (n: Note) => Note) => setNote((n) => (n?.job === j ? next(n) : n));
  const mark = (keys: string[], on: boolean) => setCleared((c) => { const n = new Set(c); for (const k of keys) { if (on) n.add(k); else n.delete(k); } return n; });

  const send = async (j: Job) => {
    const { rows: all, p: q } = live.current;
    const rawNonce = q.data?.nonce, nonce = typeof rawNonce === 'string' ? rawNonce : '';
    const byRoot = new Map<string, Row[]>();
    for (const r of all) if (j.keys.includes(r.key)) byRoot.set(r.root, [...(byRoot.get(r.root) ?? []), r]);
    const back = new Map<string, string>();
    let lost = false, posts = 0;
    for (const [root, rs] of byRoot) {
      // /clear-stale 清掉這個 registry 每一個 stale，篩選藏起來的也算：只有它的舊列全在這批裡才用它。
      const old = all.filter((r) => r.root === root && r.state === 'stale' && !isFresh(r, q.now));
      if (j.bulk && old.every((r) => j.keys.includes(r.key))) {
        posts++;
        const out = staleOutcome(await postForm('/clear-stale', { root, nonce }));
        if (!out) { lost = true; rs.forEach((r) => back.set(r.key, '')); continue; }
        for (const r of rs) { const why = out.get(r.id) ?? out.get('*'); if (why !== undefined) back.set(r.key, whyWord(why)); }
        continue;
      }
      for (const r of rs) {
        posts++;
        const out = rowOutcome(await postForm('/clear', { root, id: r.id, nonce, ...(j.force ? { force: '1' } : {}) }));
        if (!out.ok) { back.set(r.key, out.why); lost ||= out.lost; }
      }
    }
    const failed = [...back.keys()];
    mark(failed, false);
    setErrors((e) => { const n = new Map(e); back.forEach((w, k) => { if (w) n.set(k, w); }); return n; });
    if (lost) own(j, () => ({ job: j, kind: 'error', what: `沒送到 station：${location.host} 沒回應。`, when: `這 ${failed.length} 個都還沒清，已放回「停了沒收」。`, retry: { ...j, keys: failed } }));
    else if (failed.length) own(j, () => ({ job: j, kind: 'error', what: `清掉 ${j.keys.length - failed.length} 個，${failed.length} 個沒清。`, when: '沒清的放回「停了沒收」最上面，寫著原因。', show: true }));
    else own(j, (n) => ({ ...n, kind: 'done', when: sentWord(posts, byRoot.size) }));
    q.reload();
  };
  const commit = () => {
    const j = job.current;
    job.current = null; setLeft(0);
    if (j) { setNote((n) => n && { ...n, kind: 'done', when: '送給 station 中…' }); void send(j); }
  };
  const clear = (keys: string[], force: boolean, bulk: boolean) => {
    if (!keys.length || offline) return;
    if (job.current) commit();
    const j = { keys, force, bulk };
    job.current = j;
    mark(keys, true);
    onCleared(keys);
    // 按下的按鈕（例如「再送一次」）可能跟著 toast 換掉，focusout 不一定來；新的倒數從沒停住開始。
    setHeld(false);
    focusTo.current = () => find(`${T}[data-action="clear-stale"], ${T}[data-action="clear-row"]`) ?? find('[data-block="toast-undo"] [data-action="undo"]');
    setErrors((e) => { const n = new Map(e); keys.forEach((k) => n.delete(k)); return n; });
    const one = !bulk && keys.length === 1 ? rows.find((r) => r.key === keys[0]) : undefined;
    setNote({ job: j, kind: 'sent', what: one ? `已清掉${nameOf(one)}，移到「已結束」` : `已清掉 ${keys.length} 個停了沒收的 session，移到「已結束」`, when: '' });
    setLeft(UNDO_S);
  };
  const undo = () => {
    const j = job.current;
    job.current = null; setLeft(0); setNote(null);
    if (!j) return;
    mark(j.keys, false);
    focusTo.current = () => [...document.querySelectorAll(T + 'li[data-key]')].find((t) => t.getAttribute('data-key') === j.keys[0])?.querySelector<HTMLElement>('[data-action="clear-row"]')
      ?? find(T + '[data-action="clear-stale"]') ?? find(HOME);
  };
  const dismiss = () => { if (job.current) commit(); setNote(null); focusTo.current = () => find(HOME); };
  useEffect(() => { const to = focusTo.current; focusTo.current = null; to?.()?.focus(); });
  useEffect(() => {
    if (left <= 0 || held) return;
    const t = setTimeout(() => (left === 1 ? commit() : setLeft(left - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, held]);
  useEffect(() => () => { const j = job.current; job.current = null; if (j) void send(j); }, []);

  const toast = note && (
    <div data-block="toast-undo" data-state={note.kind} className="ls-toast" role={note.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {note.kind !== 'error' && <CircleCheck className="size-4 shrink-0 text-[var(--sd-ok)]" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className="m-0 [overflow-wrap:anywhere]">{note.kind === 'error' ? <><b>{note.what}</b>{note.when}</> : note.what}</p>
        {note.kind !== 'error' && <p className="m-0 text-xs text-muted-foreground">{note.kind === 'sent' ? `${left} 秒內可以復原；之後才真的送給 station。` : note.when}</p>}
      </div>
      {note.kind === 'sent' && <Button variant="outline" size="sm" data-action="undo" onClick={undo}>復原清除</Button>}
      {note.retry && <Button variant="outline" size="sm" data-action="retry" onClick={() => note.retry && clear(note.retry.keys, note.retry.force, note.retry.bulk)}>再送一次</Button>}
      {note.show && <Button variant="outline" size="sm" data-action="show-refused" onClick={() => document.querySelector('.ls-err')?.scrollIntoView?.({ block: 'center' })}>看沒清掉的</Button>}
      <Button variant="ghost" size="icon" data-action="dismiss" aria-label="關閉通知" onClick={dismiss}><X aria-hidden="true" /></Button>
    </div>
  );
  return { cleared, errors, offline, clear, toast };
}

export type Stale = { stale: Row[]; old: Row[]; act: Act; plugin: string };

/** Sessions 頁握著清掉的狀態：要你做的事、KPI、清單與這張卡照同一份 cleared 算，按下清掉四處一起變。 */
export function useStale(p: PageProps): Stale {
  const rows = useMemo(() => rowsOf(p.data?.sessions ?? []), [p.data]);
  const act = useClear(rows, p, () => {});
  const stale = rows.filter((r) => stateOf(r, act.cleared) === 'stale')
    .sort((a, b) => Number(act.errors.has(b.key)) - Number(act.errors.has(a.key)) || a.updated - b.updated);
  const plugin = typeof p.data?.plugin === 'string' ? p.data.plugin : '<plugin>';
  return { stale, old: stale.filter((r) => !isFresh(r, p.now)), act, plugin };
}

/** 停了沒收卡：最多 5 列，停最久的在上；一個都沒有就整張不畫（F3 done when：群組消失）。 */
export function StaleCard({ s, now }: { s: Stale; now: number }) {
  const { stale, old, act, plugin } = s;
  if (!stale.length) return null;
  const nf = stale.length - old.length;
  return (
    <ToolCard title="停了沒收" count={stale.length} more={hrefOf('sessions') + '?st=stop'} block="ss-stale">
      <ul className="ss-rows" aria-label="停了沒收的 session：登記還開著，卻找不到在跑的 Claude Code；停最久的在最上面">
        {stale.slice(0, 5).map((r) => {
          const fresh = isFresh(r, now), err = act.errors.get(r.key), fr = 'fr-' + r.id;
          return (
            <li key={r.key} className="ss-row" data-key={r.key}>
              <Hourglass className="ss-row-ic" aria-hidden="true" />
              <span className="ss-row-main">
                <a className={'ss-row-t' + (r.task ? '' : ' ssv-un')} href={hrefOf('session', r.id)} dir="auto">{r.task || '未命名 session'}</a>
                <span className="ss-row-meta" dir="auto">{r.reg}{r.stage ? ` · ${r.stage}${r.steps ? ` ${r.step}/${r.steps}` : ''}` : ''}</span>
                {fresh && <span className="ls-fresh" id={fr}>{relLabel(r.updated, now)}還有動作。確定那個 Claude Code 已經關了，再按「仍然清掉」。</span>}
                {err && <span className="ls-err" role="alert">{err}</span>}
              </span>
              <span className="ss-row-v"><span className="sr-only">停了 </span>{since(now - r.updated) ?? '—'}</span>
              {fresh && (
                <Button variant="outline" size="sm" data-action="clear-row" data-force="1" aria-describedby={fr} disabled={act.offline}
                  onClick={() => act.clear([r.key], true, false)}>仍然清掉<span className="sr-only">{nameOf(r)}</span></Button>
              )}
            </li>
          );
        })}
      </ul>
      {stale.length > 5 && <p className="ss-more">先列停最久的 5 個；清掉後其餘 {stale.length - 5} 個會補上來。</p>}
      <div className="ss-stale-f">
        {old.length > 0 && (
          <Button data-action="clear-stale" disabled={act.offline} aria-describedby={act.offline ? 'ro-why' : undefined}
            onClick={() => act.clear(old.map((r) => r.key), false, true)}><Trash2 aria-hidden="true" />{(nf ? '清掉其中 ' : '清掉這 ') + old.length + ' 個'}</Button>
        )}
        {act.offline && <><p className="m-0" id="ro-why">這一頁是存成檔案的副本，送不出清除。到終端機一個一個清：</p><Cmd text={`node ${plugin}/scripts/task.js clear <id> --root "<registry>"`} /></>}
      </div>
    </ToolCard>
  );
}
