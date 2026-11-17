// station-ui/src/components/Session.tsx — session 詳情 #/s/<id>（design F1；mockup.html 的 session-head、gate-card）。
// 關卡在頁內回答：送出先扣 HOLD_MS（answer.js sendHeld），卡片馬上改成「已送出」並可復原，時間到才 POST /answer。
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, CirclePause, ExternalLink, RefreshCw } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { SessionCost, SessionDispatch, SessionTalk, SessionTimeline } from '@/components/SessionTabs';
import { costByStage, detailOf, detailUrl, dollars, talkOutline, type Detail, type TalkPage } from '@/lib/detail';
import { getJson, getText, type Got } from '@/lib/fetch';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting, usd, waitedLabel, type Gate, type Session as Row } from '@/lib/model.js';
import { hrefOf, type PageProps } from '@/lib/route';
import './Session.css';

type StageWin = { stage: string; from: number; to: number; usd?: number | null; waited?: number | null };
type TaskRecord = { dir: string; files: string[]; error: string | null; answers: Record<string, { head: string; answer: string; more: number }>;
  card: { ask: string; decide: string; stops: { stage: string; mins: number | null; usd: number | null; report: string | null }[]; commits: { sha: string; subject: string }[]; files: string[] } | null };
type Intercepts = { total?: number; error?: string; byRule?: { hook: string; rule: string; n: number }[]; recent?: { at: string; hook: string; rule: string; digest: string; decision: string }[] };
type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
  taskRecord?: TaskRecord | null; intercepts?: Intercepts | null;
};
// posting: the hold has fired and the POST is out, so cancel() can only return false.
type Phase = { kind: 'form' } | { kind: 'held'; short: string; at: number; posting?: boolean; cancel(): boolean }
  | { kind: 'sent'; short: string; at: number } | { kind: 'refused'; why: string; next: string };
type Answer = { key: string; gate: Gate; phase: Phase };
const FORM: Phase = { kind: 'form' };
const AT_WORD = { done: '走完', cur: '目前', gate: '等你回答', todo: '還沒到' } as const;
const pad = (n: number) => String(n).padStart(2, '0');
const hm = (ms: number) => pad(new Date(ms).getHours()) + ':' + pad(new Date(ms).getMinutes());
function spanLabel(ms: number) {
  const m = Math.round(ms / 60e3);
  const h = Math.floor(m / 60);
  if (m < 60) return m + ' 分';
  if (h < 24) return h + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  return Math.floor(h / 24) + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 時' : '');
}
const stagesOf = (s: SessionRow): StageWin[] =>
  (Array.isArray(s.stages) ? s.stages : []).filter((g) => Number.isFinite(g.from) && Number.isFinite(g.to) && g.to >= g.from);
function stepsOf(route: string[], cur: number, gate: boolean) {
  return route.flatMap((name, i) => {
    const step = { name, at: (cur >= 0 && i < cur ? 'done' : i === cur ? 'cur' : 'todo') as keyof typeof AT_WORD };
    return i === cur && gate ? [step, { name: '關卡', at: 'gate' as const }] : [step];
  });
}
const firstPicks = (qs: Gate['questions']) => qs.map((q) => optionsOf(q)[0]?.label ?? '');
const waitedText = (w: string | null) => (w ? w.replace(/^等了/, '已等') : null);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const Sk = ({ w, h }: { w: string; h: number }) => <span className="sd-sk" style={{ inlineSize: w, blockSize: h }} />;
function Err({ title, why, next, retry, onRetry }: { title: string; why: string; next: string; retry: string; onRetry(): void }) {
  return (
    <div role="alert" className="sd-err">
      <CircleAlert className="size-4 sd-err-ic" aria-hidden="true" />
      <div className="sd-err-body"><p><b>{title}</b>{why}</p>{next && <p className="sd-muted">{next}</p>}</div>
      <Button variant="outline" size="sm" data-action="retry" onClick={onRetry}><RefreshCw className="size-4" aria-hidden="true" />{retry}</Button>
    </div>
  );
}

function Head({ s, gate }: { s: SessionRow; gate: boolean }) {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  const spent = stagesOf(s).reduce((n, g) => n + g.to - g.from, 0);
  const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);
  const started = s.started ? Date.parse(s.started) : NaN;
  const said = 'route：' + (cur >= 0 ? '第 ' + (cur + 1) + ' 站 ' + s.stage : '不在 route 上') + (gate ? '，停在關卡' : '');
  return (
    <section data-block="session-head" className="sd-head" aria-labelledby="sd-title">
      <nav aria-label="位置" className="sd-crumbs">
        <a className="sd-link-quiet" href={hrefOf('sessions')}>Sessions</a>
        <ChevronRight className="size-4 sd-crumb-sep" aria-hidden="true" />
        <a className="sd-link-quiet" href={hrefOf('live')}>進行中</a>
      </nav>
      <div className="sd-head-main">
        <div className="sd-head-title">
          <h1 id="sd-title" className="sd-h1" dir="auto">{s.task || '（未命名）'}</h1>
          <p className="sd-meta">
            {s.project && <span className="sd-chip" dir="auto">{s.project}</span>}
            <code className="sd-code">{s.id.slice(0, 8)}</code>
            {s.model && <span>{s.model + (s.effort ? ' · ' + s.effort : '')}</span>}
            {Number.isFinite(started) && <span>開始於 <span className="tabular-nums">{hm(started)}</span></span>}
          </p>
        </div>
        <dl className="sd-figs">
          <div><dt>時間</dt><dd className="tabular-nums">{spent > 0 ? spanLabel(spent) : <Missing />}</dd></div>
          <div><dt>花費</dt><dd className="tabular-nums">{cost > 0 ? usd(cost) : <Missing />}</dd></div>
          <div><dt>派工</dt><dd className="tabular-nums">{typeof s.agents === 'number' ? s.agents + (s.running ? '（' + s.running + ' 在跑）' : '') : <Missing />}</dd></div>
        </dl>
      </div>
      {route.length > 0 && (
        <div className="sd-route-row">
          <span className="sd-route-label">route <span className="tabular-nums">{cur >= 0 ? s.stage + ' ' + (cur + 1) + '/' + route.length : s.stage ?? ''}</span></span>
          <ol className="sd-route" aria-label={said}>
            {stepsOf(route, cur, gate).map((st, i) => (
              <li key={i} className={st.at === 'gate' ? 'sd-step sd-step-gate' : 'sd-step'} data-at={st.at}>
                <span className={st.at === 'gate' ? 'sd-gate-mark' : 'sd-step-mark'} aria-hidden="true" />
                <span className="sd-step-name">{st.name}</span><span className="sr-only">（{AT_WORD[st.at]}）</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

type CardProps = { gate: Gate; phase: Phase; onSend(answers: Record<string, string>, short: string): void; onUndo(): void; onRetry(): void };

function GateCard({ gate, phase, onSend, onUndo, onRetry }: CardProps) {
  const qs = gate.questions;
  const lists = qs.map(optionsOf);
  // By index: two questions may carry the same text.
  const [picked, setPicked] = useState<string[]>(() => firstPicks(qs));
  const [left, setLeft] = useState(HOLD_MS / 1000);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (phase.kind !== 'held') return;
    setLeft(HOLD_MS / 1000);
    heading.current?.focus();
    const t = window.setInterval(() => setLeft((n) => Math.max(1, n - 1)), 1000);
    return () => window.clearInterval(t);
  }, [phase.kind]);
  const one = qs.length === 1;
  const multi = qs.some((q) => q.multiSelect);
  const complete = qs.length > 0 && !multi && qs.every((_, i) => Boolean(picked[i]));
  const short = one ? (lists[0].find((o) => o.label === picked[0])?.short ?? '') : qs.length + ' 個答案';
  const sendText = multi ? '這題可複選，請到完整報告頁回答'
    : !complete ? '每一題選一個答案才能送出' : one ? '送出「' + short + '」' : '送出 ' + qs.length + ' 個答案';
  const send = () => complete && onSend(Object.fromEntries(qs.map((q, i) => [q.question, picked[i]])), short);
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') return void (e.preventDefault(), send());
    if (e.ctrlKey || e.metaKey || e.altKey || !one || !/^[1-9]$/.test(e.key)) return;
    if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'radio')) return;
    const o = lists[0][Number(e.key) - 1];
    if (o) {
      e.preventDefault();
      setPicked([o.label]);
    }
  };

  if (phase.kind === 'held' || phase.kind === 'sent') {
    return (
      <section data-block="gate-card" data-phase={phase.kind} className="sd-gate" aria-labelledby="gate-h">
        <header className="sd-gate-head">
          <div className="sd-gate-meta">
            <span className="sd-badge sd-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />已送出</span>
            {gate.route && <span className="sd-gate-route">{gate.route}</span>}
            <span className="sd-muted tabular-nums">{hm(phase.at)}</span>
          </div>
          <h2 id="gate-h" ref={heading} tabIndex={-1} className="sd-gate-q" dir="auto">已送出「{phase.short}」</h2>
        </header>
        <div className="sd-sent" role="status">
          <p dir="auto">給 {gate.task ?? '這個 session'}。session 收到後會接著跑，這一頁的經過會多一列。</p>
          {phase.kind === 'held' ? (
            <div className="sd-sent-row">
              <span className="sd-muted tabular-nums">{phase.posting ? '送出中' : left + ' 秒內可以復原'}</span>
              <Button variant="outline" size="sm" data-action="undo" disabled={phase.posting} onClick={onUndo}>復原這個答案</Button>
            </div>
          ) : <p className="sd-muted">session 已收到答案。</p>}
        </div>
      </section>
    );
  }
  return (
    <section data-block="gate-card" data-phase="form" className="sd-gate" aria-labelledby="gate-h" onKeyDown={onKey}>
      <header className="sd-gate-head">
        <div className="sd-gate-meta">
          <span className="sd-badge sd-badge-wait"><CirclePause className="size-4" aria-hidden="true" />等你回答</span>
          {gate.route && <span className="sd-gate-route">{gate.route}</span>}
          {gate.waited && <span className="sd-muted">{waitedText(gate.waited)}</span>}
          <a className="sd-link" href={hrefOf('gate', gate.id)}>看完整報告<ExternalLink className="size-4" aria-hidden="true" /></a>
        </div>
        <h2 id="gate-h" className="sd-gate-q" dir="auto">{one ? qs[0].question : qs.length + ' 個問題，每題選一個答案'}</h2>
      </header>
      {phase.kind === 'refused' && <Err title="沒送到：" why={phase.why} next={phase.next} retry="重新讀取關卡" onRetry={onRetry} />}
      <div className="sd-gate-form">
        {qs.map((q, qi) => (
          <fieldset key={qi} className="sd-q" disabled={multi}>
            <legend className={one ? 'sr-only' : 'sd-q-legend'} dir="auto">
              {one ? '選一個答案' : <><span className="sd-q-head">{q.header}</span>{q.question}</>}
            </legend>
            <div className="sd-opts">
              {lists[qi].map((o) => (
                <label key={o.label} className="sd-opt">
                  <input type="radio" name={'q' + qi} value={o.label} checked={picked[qi] === o.label}
                    onChange={() => setPicked((p) => p.map((x, j) => (j === qi ? o.label : x)))} />
                  <span className="sd-opt-body">
                    <span className="sd-opt-label" dir="auto">{o.label}</span>
                    {o.description && <span className="sd-opt-desc" dir="auto">{o.description}</span>}
                  </span>
                  {one && o.n <= 9 && <kbd className="sd-kbd">{o.n}</kbd>}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <footer className="sd-gate-foot">
        {one && !multi && lists[0].length > 0 && (
          <span className="sd-hint">
            <kbd className="sd-kbd">1</kbd>–<kbd className="sd-kbd">{Math.min(9, lists[0].length)}</kbd> 選擇 · <kbd className="sd-kbd">Ctrl</kbd>/<kbd className="sd-kbd">⌘</kbd>+<kbd className="sd-kbd">Enter</kbd> 送出
          </span>
        )}
        <Button data-action="answer" disabled={!complete} onClick={send} className="sd-send" title={sendText}>{sendText}</Button>
      </footer>
    </section>
  );
}

function TerminalGate({ s, now }: { s: SessionRow; now: number }) {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  const next = cur >= 0 ? route[cur + 1] : undefined;
  const waited = typeof s.gateAt === 'number' ? waitedText(waitedLabel(now - s.gateAt)) : null;
  return (
    <section data-block="gate-card" data-phase="terminal" className="sd-gate" aria-labelledby="gate-h">
      <header className="sd-gate-head">
        <div className="sd-gate-meta">
          <span className="sd-badge sd-badge-wait"><CirclePause className="size-4" aria-hidden="true" />等你回答</span>
          {s.stage && next && <span className="sd-gate-route">{cap(s.stage) + ' -> ' + cap(next)}</span>}
          {waited && <span className="sd-muted">{waited}</span>}
          <a className="sd-link" href={hrefOf('gate', s.id)}>看完整報告<ExternalLink className="size-4" aria-hidden="true" /></a>
        </div>
        <h2 id="gate-h" className="sd-gate-q">這個關卡的問題沒有交到 station</h2>
      </header>
      <p className="sd-p">hook 沒有把題目握在 station 上，這裡沒有選項可選。請到這個 session 的終端回答；答完之後這張卡會收起來。</p>
    </section>
  );
}

function NotFound({ id }: { id: string }) {
  return (
    <section data-block="session-head" data-state="empty" className="sd-head" aria-labelledby="sd-title">
      <h1 id="sd-title" className="sd-h1">找不到這個 session</h1>
      <p className="sd-muted sd-p">registry 裡沒有 <code className="sd-code">{id.slice(0, 8)}</code>：可能在 30 天前就結束、紀錄已清掉。到 Sessions 的全部清單用任務名稱找。</p>
      <a className="sd-link" href={hrefOf('list')}>到全部清單找這個任務</a>
    </section>
  );
}

function NoData({ load, reload }: Pick<PageProps, 'load' | 'reload'>) {
  if (!load.error) {
    return (
      <>
        <section data-block="session-head" data-state="loading" aria-busy="true" className="sd-head">
          <div className="sd-sk-col">
            <Sk w="120px" h={12} /><Sk w="360px" h={24} /><Sk w="280px" h={16} />
            <div className="sd-sk-row">{[0, 1, 2, 3, 4, 5].map((i) => <Sk key={i} w="64px" h={16} />)}</div>
          </div>
          <span className="sr-only">讀取中</span>
        </section>
        <div className="sd-grid">
          <section data-block="gate-card" data-state="loading" aria-busy="true" className="sd-gate">
            <div className="sd-sk-col">
              <Sk w="200px" h={20} /><Sk w="80%" h={24} /><Sk w="100%" h={56} /><Sk w="100%" h={56} /><Sk w="100%" h={56} />
              <div className="sd-sk-row sd-sk-end"><Sk w="160px" h={36} /></div>
            </div>
          </section>
        </div>
      </>
    );
  }
  return (
    <>
      <section data-block="session-head" data-state="error" className="sd-head">
        <Err title="讀不到 session 資料：" why={load.error.why} next={load.error.next} retry="重新讀取 session" onRetry={reload} />
      </section>
      <div className="sd-grid">
        <section data-block="gate-card" data-state="error" className="sd-gate">
          <Err title="讀不到關卡：" why={load.error.why} next="讀到 station 之前，看不出這個 session 有沒有在等你。" retry="重新讀取關卡" onRetry={reload} />
        </section>
      </div>
    </>
  );
}

type PaneRecord = { at: number; rows: { block: string; text: string }[]; away: { since: number; passed: string[]; stopped: { kind: string; command: string }[] } | null };
const TABS = [['timeline', '經過'], ['cost', '花費'], ['dispatch', '派工'], ['talk', '對話'], ['card', '任務卡']] as const;
type TabKey = (typeof TABS)[number][0];
const tabOf = (p: string | undefined): TabKey => TABS.find(([k]) => k === p)?.[0] ?? 'timeline';
// station-data.js 每 3 秒重讀一次、now 跟著變；2.5 秒的門檻讓 Pane 檔每輪最多讀一次。
const PANE_MS = 2500;
const NO_ROW = '細節檔裡沒有這個 session';
const when = (at: string) => (Number.isFinite(Date.parse(at)) ? hm(Date.parse(at)) : '—');

// 細節檔是兩句（lib/station.js:1280-1281），不能用 getScript：先拿文字，再由 B2 的 detailOf 取出這個 id 那一筆。
function useDetail(id: string, has: boolean, updated: unknown) {
  const [got, setGot] = useState<{ id: string; got: Got<Detail> } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = has;
    if (has) {
      void getText(detailUrl(id)).then((r) => {
        const d = r.ok ? detailOf(r.data, id) : null;
        const g: Got<Detail> = !r.ok ? r : d ? { ok: true, data: d } : { ok: false, status: 200, why: NO_ROW };
        if (alive) setGot({ id, got: g });
      });
    }
    return () => { alive = false; };
  }, [id, has, String(updated), round]);
  return [has && got && got.id === id ? got.got : null, () => setRound((n) => n + 1)] as const;
}
type TalkFail = { from: number; status: number; why: string };
// 對話的每一輪不在細節檔裡：第一次開對話分頁時讀 /station/talk/<id>?from=0（scripts/station.js:751,804），
// onMore 從已有的輪數接著讀、接在後面。404 是沒有 transcript：留 null，SessionTalk 改從 detail.events 列；
// 其他失敗記在 fail（已讀到的輪數照留著），由對話分頁的警示重讀。
function useTalk(id: string, on: boolean) {
  const [held, setHeld] = useState<{ id: string; page: TalkPage | null; fail: TalkFail | null } | null>(null);
  // The id whose read is out: a read still out for the session left behind must not block or overwrite this one.
  const busy = useRef<string | null>(null);
  const mine = held && held.id === id ? held : null;
  const page = mine ? mine.page : null;
  const load = (from: number) => {
    if (busy.current === id) return;
    busy.current = id;
    void getJson<TalkPage>('/station/talk/' + encodeURIComponent(id) + '?from=' + from).then((r) => {
      if (busy.current !== id) return;
      busy.current = null;
      setHeld((h) => {
        const had = h && h.id === id ? h.page : null;
        if (!r.ok) return { id, page: had, fail: r.status === 404 ? null : { from, status: r.status, why: r.why } };
        return { id, page: had && from > 0 ? { ...r.data, turns: had.turns.concat(r.data.turns) } : r.data, fail: null };
      });
    });
  };
  useEffect(() => {
    if (on && !page) load(0);
  }, [id, on]);
  const fail = mine ? mine.fail : null;
  return [page, page && page.turns.length < page.total ? () => load(page.turns.length) : undefined, fail, fail ? () => load(fail.from) : undefined] as const;
}
function usePane(id: string, now: number) {
  const [got, setGot] = useState<{ id: string; got: Got<PaneRecord> } | null>(null);
  const [round, setRound] = useState(0);
  const last = useRef({ id: '', at: -Infinity, round: 0 });
  useEffect(() => {
    if (!id || (last.current.id === id && last.current.round === round && now - last.current.at < PANE_MS)) return;
    last.current = { id, at: now, round };
    void getJson<PaneRecord>('/station/pane/' + encodeURIComponent(id) + '.json').then((r) => setGot({ id, got: r }));
  }, [id, now, round]);
  return [got && got.id === id ? got.got : null, () => setRound((n) => n + 1)] as const;
}

function InterceptsBlock({ m }: { m: Intercepts | null | undefined }) {
  return (
    <section data-block="intercepts" className="sd-sec" aria-labelledby="ic-h">
      <h3 id="ic-h" className="sd-h3">攔截 <span className="sd-muted tabular-nums">{m && !m.error ? String(m.total ?? 0) : '—'}</span></h3>
      {!m ? <p className="sd-muted">這份資料還沒帶攔截紀錄。</p>
        : m.error ? <p role="alert">攔截日誌讀不到（<code className="sd-code">{m.error}</code>）；這段時間的攔截沒有算進來，其他內容照常。</p>
        : !m.total ? <p className="sd-muted">沒有攔截：hook 每攔下一次 tool call 就記一行，這個 session 到現在一行也沒有。</p>
        : (
          <>
            <div className="sd-scroll">
              <table className="sd-table">
                <caption className="sr-only">依 hook 與 rule 的攔截次數</caption>
                <thead><tr><th scope="col">hook</th><th scope="col">rule</th><th scope="col" className="sd-num">次數</th></tr></thead>
                <tbody>{(m.byRule ?? []).map((r) => <tr key={r.hook + r.rule}><td>{r.hook}</td><td><code className="sd-code">{r.rule}</code></td><td className="sd-num tabular-nums">{r.n}</td></tr>)}</tbody>
              </table>
            </div>
            <ol className="sd-list" aria-label="最近 10 條，新的在上">
              {(m.recent ?? []).slice(0, 10).map((r, i) => <li key={i} title={r.digest}><span className="tabular-nums">{when(r.at)}</span> {r.hook} · {r.rule} <code className="sd-code">{r.digest}</code> {r.decision}</li>)}
            </ol>
          </>
        )}
    </section>
  );
}

function CardTab({ s }: { s: SessionRow }) {
  const rec = s.taskRecord ?? null;
  if (rec && rec.error) return <p role="alert" className="sd-empty">讀不到這個任務的紀錄（<code className="sd-code">{rec.dir}</code>：{rec.error}）。頁面 3 秒後會自己再讀。</p>;
  const c = rec ? rec.card : null;
  const stops = c && c.stops.length ? c.stops.map((x) => ({ ...x, run: false })) : stagesOf(s).map((g) => {
    const run = s.state === 'live' && g.stage === s.stage;
    return { stage: g.stage, mins: run ? null : Math.round((g.to - g.from) / 60e3), usd: typeof g.usd === 'number' ? g.usd : null,
      report: rec && rec.files.includes(g.stage + '.md') ? g.stage + '.md' : null, run };
  });
  const href = (f: string | null) => (rec && f ? '/station/page/' + encodeURIComponent(s.id) + '/' + rec.dir + '/' + encodeURIComponent(f) : null);
  return (
    <div className="sd-card-tab">
      <dl className="sd-kv-col">
        <div><dt>要求</dt><dd dir="auto">{(c && c.ask) || s.task || '（未命名）'}</dd></div>
        <div><dt>決定</dt><dd>{c && c.decide ? <span dir="auto">{c.decide}</span> : <><Missing /> <span className="sd-muted">design 關卡回答後寫在這裡</span></>}</dd></div>
      </dl>
      <div className="sd-scroll">
        <table className="sd-table">
          <caption className="sr-only">每一站</caption>
          <thead><tr><th scope="col">stage</th><th scope="col" className="sd-num">耗時</th><th scope="col">關卡回答</th><th scope="col" className="sd-num">花費</th><th scope="col">報告</th></tr></thead>
          <tbody>
            {stops.map((x) => {
              const a = rec ? rec.answers[x.stage] : undefined;
              const h = href(x.report);
              return (
                <tr key={x.stage}>
                  <td><span className="sd-stage">{x.stage}</span></td>
                  <td className="sd-num tabular-nums">{x.run ? '進行中' : x.mins === null ? <Missing /> : spanLabel(x.mins * 60e3)}</td>
                  <td dir="auto">{a ? a.answer : x.run && isWaiting(s) ? <span className="sd-muted">等你回答</span> : <Missing />}</td>
                  <td className="sd-num tabular-nums">{x.usd === null ? <Missing /> : usd(x.usd)}</td>
                  <td>{h ? <a className="sd-link" href={h}>{x.report}</a> : <Missing />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sd-muted">commit {c ? c.commits.length : 0} · 改了的檔 {c ? c.files.length : 0}{c && c.commits.length ? '' : '：build 開始提交後，這裡由新到舊列出。'}</p>
      {c && c.commits.length > 0 && <ol className="sd-list">{c.commits.map((x) => <li key={x.sha}><code className="sd-code">{x.sha.slice(0, 7)}</code> <span dir="auto">{x.subject}</span></li>)}</ol>}
    </div>
  );
}

// The pane route answers every readPane failure as 404 with { error: reason } (scripts/station.js:832-833):
// bad id, no session, unreadable (bad JSON, wrong shape, id mismatch) and a read error's message such as EACCES.
// Only 'missing' (ENOENT, lib/panestate.js:40) means hooks/pane.ts has not written this session's file yet.
const reasonOf = (why: string) => {
  try {
    const o: unknown = JSON.parse(why);
    return o && typeof o === 'object' && typeof (o as { error?: unknown }).error === 'string' ? (o as { error: string }).error : why;
  } catch {
    return why;
  }
};
function PaneAside({ id, got, retry }: { id: string; got: Got<PaneRecord> | null; retry(): void }) {
  const a = got && got.ok ? got.data.away : null;
  const why = got && !got.ok ? reasonOf(got.why) : '';
  const state = !got ? 'loading' : !got.ok ? (got.status === 404 && why === 'missing' ? 'none' : 'error') : got.data.rows.length || a ? 'list' : 'empty';
  const list = (xs: ReactNode[]) => <ul className="sd-list">{xs.length ? xs.map((x, i) => <li key={i} dir="auto">{x}</li>) : <li><Missing /></li>}</ul>;
  return (
    <aside data-block="session-pane" className="sd-pane" aria-labelledby="pane-h" data-state={state} aria-busy={state === 'loading' || undefined}>
      <div className="sd-pane-top">
        <h2 id="pane-h" className="sd-h2">Pane</h2>
        {got && got.ok && <span className="sd-muted">更新於 <span className="tabular-nums">{hm(got.data.at)}</span></span>}
      </div>
      {!got ? <div className="sd-sk-col"><Sk w="120px" h={16} /><Sk w="100%" h={20} /><Sk w="100%" h={20} /><Sk w="140px" h={16} /></div>
        : !got.ok ? (state === 'none'
          ? <p className="sd-muted"><b>還沒有 Pane 檔</b>　這個 session 有任務時，Pane 每次重畫就寫一次。</p>
          : <Err title="Pane 讀不到：" why={'/station/pane/' + id.slice(0, 8) + '.json ' + (got.status ? '回 ' + got.status : '沒有回應') + '（' + why + '）。'}
            next="hook 下一次寫 pane 時會補上，也可以現在重讀。" retry="重新讀取 Pane" onRetry={retry} />)
        : state === 'empty' ? <p className="sd-muted sd-p">這個 session 還沒派工、也沒開 shell。派出第一個 agent 後，誰在跑、跑了多久會列在這裡。</p>
        : (
          <>
            {a && (
              <div className="sd-sec" data-block="pane-away">
                <h3 className="sd-h3">離開中 · 自 {hm(a.since)}</h3>
                <p className="sd-muted">代答過的關卡</p>{list(a.passed)}
                <p className="sd-muted">停下等你的指令</p>{list(a.stopped.map((x) => <><b>{x.kind}</b> <code className="sd-code">{x.command}</code></>))}
              </div>
            )}
            {got.data.rows.length > 0 && <pre className="sd-pane-rows">{got.data.rows.map((r, i) => <span key={i} data-pane-block={r.block}>{r.text + '\n'}</span>)}</pre>}
          </>
        )}
    </aside>
  );
}

type BodyProps = { s: SessionRow; tab: TabKey; detail: Got<Detail> | null; retry(): void; talk: TalkPage | null; onMore?(): void;
  talkFail: TalkFail | null; reTalk?(): void; now: number; go(hash: string): void };

// mockup.html:429-432: each detail tab carries its count once the detail is read.
function countOf(k: TabKey, d: Detail, talk: TalkPage | null): ReactNode {
  if (k === 'timeline') return (d.events || []).length;
  if (k === 'dispatch') return (d.rows || []).length;
  if (k === 'talk') return talk ? talk.total : talkOutline(d).length;
  const c = costByStage(d);
  return c.priced ? dollars(c.total) : <Missing />;
}

function SessionBody({ s, tab, detail, retry, talk, onMore, talkFail, reTalk, now, go }: BodyProps) {
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  const open = (i: number) => (go(hrefOf('session', s.id, TABS[i][0])), tabs.current[i]?.focus());
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = TABS.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j >= 0) (e.preventDefault(), open(j));
  };
  const busy = Boolean(s.hasDetail && !detail);
  const failed = Boolean(s.hasDetail && detail && !detail.ok);
  const need = (draw: (d: Detail) => ReactNode): ReactNode =>
    !s.hasDetail ? <p className="sd-empty">這台機器上沒有這個 session 的 transcript，經過、派工、花費與對話讀不到。</p>
      : !detail ? <p className="sd-empty" role="status" aria-busy="true">讀取細節…</p>
      : !detail.ok ? (
        <div role="alert" className="sd-empty">
          <p>細節讀不到（{detail.why}）。</p>
          <Button variant="outline" size="sm" data-action="retry-detail" onClick={retry}>重新讀取細節</Button>
        </div>
      ) : draw(detail.data);
  const panel = tab === 'cost' ? need((d) => <SessionCost detail={d} />)
    : tab === 'dispatch' ? need((d) => <SessionDispatch detail={d} now={now} />)
    : tab === 'talk' ? need((d) => (
      <>
        {talkFail && reTalk && (
          <Err title="對話讀不到：" why={'/station/talk/' + s.id.slice(0, 8) + '?from=' + talkFail.from + ' ' + (talkFail.status ? '回 ' + talkFail.status : '沒有回應') + '（' + talkFail.why + '）。'}
            next={talkFail.from > 0 ? '已讀到的輪數照留著，可以現在重讀。' : '先列細節檔裡的提示與關卡，可以現在重讀。'} retry="重新讀取對話" onRetry={reTalk} />
        )}
        <SessionTalk detail={d} now={now} talk={talk} onMore={onMore} />
      </>
    ))
    : tab === 'card' ? <CardTab s={s} />
    : <>{need((d) => <SessionTimeline detail={d} now={now} />)}<InterceptsBlock m={s.intercepts} /></>;
  return (
    <section data-block="session-tabs" className="sd-tabs" aria-label="session 的紀錄">
      <div role="tablist" aria-label="session 的分頁" className="sd-tablist">
        {TABS.map(([k, label], i) => (
          <a key={k} ref={(el) => { tabs.current[i] = el; }} role="tab" id={'tab-' + k} aria-controls={'panel-' + k}
            aria-selected={k === tab} tabIndex={k === tab ? 0 : -1} href={hrefOf('session', s.id, k)} className="sd-tab"
            aria-busy={(k !== 'card' && busy) || undefined} data-error={k !== 'card' && failed ? '' : undefined}
            onClick={(e) => (e.preventDefault(), open(i))} onKeyDown={(e) => onKey(e, i)}>
            {label}{k !== 'card' && failed && <span className="sd-tab-n">讀取失敗</span>}
            {k !== 'card' && detail && detail.ok && <span className="sd-tab-n tabular-nums">{countOf(k, detail.data, talk)}</span>}
          </a>
        ))}
      </div>
      <div role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab} data-block={'session-' + tab} className="sd-panel">{panel}</div>
    </section>
  );
}

export function Session({ data, load, now, route, go, reload }: PageProps) {
  const id = route.parts[0] ?? '';
  const sessions = (data?.sessions ?? []) as SessionRow[];
  const s = sessions.find((x) => x.id === id) ?? null;
  const live = s ? gateOf(sessions, id, now) : null;
  const key = live && s ? s.id + '@' + String(s.gateAt) : null;
  // One answer per session: routing to another session must not carry this one's 已送出, and a hold still
  // running for the session left behind must not overwrite the one on screen.
  const [answers, setAnswers] = useState<Record<string, Answer | undefined>>({});
  const answer = answers[id] ?? null;
  // 同一個 session 停到下一個關卡（gateAt 換了）時，上一張的已送出不再擋著它；扣住中的不清。
  useEffect(() => {
    if (key) setAnswers((m) => { const a = m[id]; return a && a.key !== key && a.phase.kind !== 'held' ? { ...m, [id]: undefined } : m; });
  }, [key, id]);
  const pending = answer && (answer.phase.kind === 'held' || answer.phase.kind === 'sent') ? answer : null;
  const gate = pending ? pending.gate : live;
  const terminal = Boolean(s && isWaiting(s) && !live && !pending);
  const send = (picked: Record<string, string>, short: string) => {
    if (!live || !key) return;
    const g = live, k = key, at = Date.now();
    const set = (phase: Phase) => setAnswers((m) => ({ ...m, [g.id]: { key: k, gate: g, phase } }));
    const posting = () => setAnswers((m) => {
      const a = m[g.id];
      return a && a.phase.kind === 'held' ? { ...m, [g.id]: { ...a, phase: { ...a.phase, posting: true } } } : m;
    });
    sendHeld({ gate: g, answers: picked, short, nonce: data?.nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      // The hold is the only timer sendHeld sets: once it fires the POST is out and 復原 can no longer win.
      setTimeout: (f: () => void, ms: number) => window.setTimeout(() => (posting(), f()), ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') set({ kind: 'held', short, at, cancel: p.cancel ?? (() => false) });
        else if (kind === 'sent') (set({ kind: 'sent', short, at }), reload());
        else set({ kind: 'refused', why: p.why ?? '沒有送出', next: p.next ?? '' });
      },
    });
  };
  const undo = () => {
    const a = answer;
    if (a && a.phase.kind === 'held' && a.phase.cancel()) setAnswers((m) => ({ ...m, [a.gate.id]: { ...a, phase: FORM } }));
  };
  const [detail, retry] = useDetail(id, Boolean(s && s.hasDetail), s ? s.updated : null);
  const [talk, more, talkFail, reTalk] = useTalk(id, Boolean(s && s.hasDetail) && tabOf(route.parts[1]) === 'talk');
  const [pane, rePane] = usePane(s ? id : '', now);

  if (!s) {
    return (
      <div data-block="session-detail" className="sd-detail">
        {load.hasData && !load.error ? <NotFound id={id} /> : <NoData load={load} reload={reload} />}
      </div>
    );
  }
  return (
    <div data-block="session-detail" className="sd-detail">
      <Head s={s} gate={Boolean(live) || terminal} />
      <div className="sd-grid">
        {gate && (
          <GateCard key={pending ? pending.key : (key ?? gate.id)} gate={gate}
            phase={answer ? answer.phase : FORM} onSend={send} onUndo={undo} onRetry={reload} />
        )}
        {terminal && <TerminalGate s={s} now={now} />}
        <PaneAside id={id} got={pane} retry={rePane} />
      </div>
      <SessionBody s={s} tab={tabOf(route.parts[1])} detail={detail} retry={retry} talk={talk} onMore={more} talkFail={talkFail} reTalk={reTalk} now={now} go={go} />
    </div>
  );
}
