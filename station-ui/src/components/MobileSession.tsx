// station-ui/src/components/MobileSession.tsx — /m 的 session 頁（mockup.html screen-session）：頂部返回、任務、route 點點；中間對話
// （/station/phone.json 每 2 秒）；底下一排圖示：接上遠端、改過的檔（角上檔數）、停止（按兩次）；說一句話用 MobileMedia 的 Composer（含麥克風）。
// 「改過的檔」整頁換成 MobileFiles。不 import Mobile.tsx：它 import 這裡。
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, CirclePause, CircleStop, Files, Moon, Play, Smartphone, Wrench } from 'lucide-react';
import { Composer } from '@/components/MobileMedia';
import { MobileFiles, useChanged } from '@/components/MobileFiles';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';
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
/** /phone/say、/phone/attach 被拒的原因：這一頁的鈕叫「接上遠端」、斷線說「電腦」，其餘照 phoneWhy 的表。 */
export function sayWhy(status: number, why: string) {
  if (status === 0) return '送不到電腦：確認電腦醒著，再送一次。';
  if (why === 'the phone has not attached this session') return '這支手機還沒接上這個 session，所以沒送出。先按「接上遠端」再送。';
  return sayRefusal(status, why);
}
const reasonOf = (why: string) => {
  try { return (JSON.parse(why) as { reason?: string }).reason ?? why; } catch { return why; }
};

/** 這個 session 的 phone.json，每 2 秒；讀不到時留著上一次的。wait 是還沒回過，gone 是 404（session 不在了）。 */
function usePhone(id: string) {
  const [got, setGot] = useState<{ view: PhoneView | null; status: 'wait' | 'ok' | 'gone' | 'fail' }>({ view: null, status: 'wait' });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    const once = async () => {
      const r = await getJson<PhoneView | null>('/station/phone.json?id=' + encodeURIComponent(id));
      if (!live) return;
      // A 200 that is not JSON comes back !ok with status 200 (fetch.ts getJson); a JSON null is ok but no view.
      if (r.ok && r.data && typeof r.data === 'object') setGot({ view: r.data, status: 'ok' });
      else setGot((p) => ({ view: p.view, status: !r.ok && r.status === 404 ? 'gone' : 'fail' }));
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

type Props = { id: string; data: StationData; back(): void };
/** 換 session 就整頁重來：上一個的對話、root、按到一半的停止都不帶到新的 id。 */
export function MobileSession(p: Props) {
  return <SessionPage key={p.id} {...p} />;
}

function SessionPage({ id, data, back }: Props) {
  const phone = usePhone(id);
  const v = phone.view;
  const row = ((data?.sessions ?? []) as unknown as Row[]).find((s) => s.id === id) ?? null;
  const project = row?.pkey ?? '';
  const changed = useChanged(project, id);
  const [files, setFiles] = useState(false);
  const [armed, setArmed] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  // The view on screen when the stop went through: only a later one that reads idle confirms it.
  const [stopping, setStopping] = useState<{ from: PhoneView | null } | null>(null);
  const log = useRef<HTMLOListElement>(null);
  const items = itemsOf(v?.chat ?? []);
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items.length, files]);
  useEffect(() => {
    if (!armed) return undefined;
    const t = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(t);
  }, [armed]);
  useEffect(() => { if (stopping && v && v !== stopping.from && v.state === 'idle') setStopping(null); }, [v, stopping]);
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
    if (r.ok) { setStopping({ from: v }); phone.retry(); } else setSaid(stopWhy(r.status, reasonOf(r.why)));
  };
  if (files) return <MobileFiles changed={changed} project={project} task={task} onBack={() => setFiles(false)} />;
  if (phone.status === 'gone') {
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
      <header data-block="m-session-head" className="m-top" aria-busy={!v || undefined}>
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
        {phone.status === 'wait' && <li className="text-muted-foreground">讀取中…</li>}
        {phone.status === 'fail' && (
          <li role="alert" className="flex flex-col items-start gap-2"><p className="font-medium">讀不到對話：電腦沒回應。</p>{v && <p className="text-muted-foreground">上面停在上次讀到的樣子；底下還是可以說話。</p>}<button type="button" className="m-btn" data-action="retry" onClick={phone.retry}>重新讀取對話</button></li>
        )}
        {v && !items.length && <li className="text-muted-foreground">還沒有對話</li>}
        {items.map((it) => (it.kind === 'tools'
          ? <li key={it.key} className="text-xs text-muted-foreground"><details><summary className="flex min-h-11 cursor-pointer items-center gap-1" aria-label={it.tools.length + ' 個工具：' + toolSum(it.tools.map((t) => t.tool)) + '。點開看每一個'}><Wrench className="size-4" aria-hidden="true" /><span>{toolSum(it.tools.map((t) => t.tool))}</span></summary>
              <ol className="ps-5">{it.tools.map((t, i) => <li key={i} dir="auto" className="[overflow-wrap:anywhere]">{t.tool} {t.label}</li>)}</ol></details></li>
          : <li key={it.key} data-who={it.who} className={it.who === 'user' ? 'max-w-[85%] self-end rounded-lg bg-muted px-3 py-2' : 'px-1'}><span className="sr-only">{it.who === 'user' ? '你：' : 'Claude：'}</span><p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{it.text}</p></li>))}
      </ol>
      {/* The bar draws the one rule above it; the Composer's own border-t would be a second one. */}
      <div data-block="m-session-bar" data-state={armed ? 'armed' : said ? 'error' : undefined} className="border-t [&>form]:border-t-0">
        {/* gap-2, not the plan's gap-1: adjacent 44px targets need 8px between them (Now.css:106 audit). */}
        <div className="flex items-center gap-2 px-2 pt-1">
          <Button variant="outline" className="m-icon-btn" data-action="remote" aria-pressed={Boolean(v?.attached)} disabled={!v || v.attached} aria-label={v?.attached ? '手機已接上這個 session' : '接上遠端：下一回合結束時改由手機接手'} title="接上遠端" onClick={() => void attach()}><Smartphone aria-hidden="true" /></Button>
          <Button variant="outline" className="m-icon-btn" data-action="files" disabled={!project} aria-label={'改過的檔：' + (count ?? '—') + ' 個'} title="改過的檔" onClick={() => { changed.retry(); setFiles(true); }}>
            <Files aria-hidden="true" />{count !== null && <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] text-primary-foreground tabular-nums" aria-hidden="true">{count}</span>}
          </Button>
          <Button variant={armed ? 'destructive' : 'outline'} className={armed ? 'm-btn ms-auto' : 'm-icon-btn ms-auto'} data-action="stop" data-armed={armed || undefined} disabled={Boolean(stopping)} aria-busy={Boolean(stopping) || undefined} aria-label={stopping ? '正在停止「' + task + '」' : armed ? '再按一次停止「' + task + '」' : '停止這個 session：按兩次才停'} title="停止" onClick={() => void stop()}>
            <CircleStop aria-hidden="true" />{armed && <span aria-hidden="true">再按一次停止</span>}
          </Button>
        </div>
        {said && <p className="m-field-err px-3 pt-2" role="alert">{said}</p>}
        {stopping && <p className="px-3 pt-2 text-[13px] text-muted-foreground" role="status">已送出停止，等它停下來…</p>}
        <Composer key={id} sessionId={id} root={root} nonce={data?.nonce} onSend={say} />
      </div>
    </div>
  );
}
