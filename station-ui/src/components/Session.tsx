// station-ui/src/components/Session.tsx — session 詳情 #/s/<id>（design F1；mockup.html 的 session-head、gate-card）。
// 關卡在頁內回答：送出先扣 HOLD_MS（answer.js sendHeld），卡片馬上改成「已送出」並可復原，時間到才 POST /answer。
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, CirclePause, ExternalLink, RefreshCw } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting, usd, waitedLabel, type Gate, type Session as Row } from '@/lib/model.js';
import { hrefOf, type PageProps } from '@/lib/route';
import './Session.css';

type StageWin = { stage: string; from: number; to: number; usd?: number | null; waited?: number | null };
type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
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

export function Session({ data, load, now, route, reload }: PageProps) {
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
      </div>
    </div>
  );
}
