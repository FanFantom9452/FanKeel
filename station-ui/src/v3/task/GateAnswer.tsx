// station-ui/src/v3/task/GateAnswer.tsx — 回答一關（design §5，mockup.html?frame=task 的 task-gate）：選項、自己打字、送出、回條。
// 首頁（F 組）用 compact，選項說明收兩行；任務頁與關卡頁給全文。送出只走 api.ts 的 postAnswer(gate, …)（POST /answer，id 與 root 都從 gate 來）。
import { useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { CircleCheck, Send, Star } from 'lucide-react';
import { postAnswer } from '../api';
import type { GateSummary } from '../types';
import './gate.css';
export const plainLabel = (label: string) => label.replace(/\s*\(Recommended\)\s*$/i, '');
export const hourMin = (at: number) => { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
/** 等了多久、用了多久：「23 分」「8 時 53 分」「3 天 2 時」；沒有是「—」。 */
export function waitText(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '—';
  const m = Math.floor(ms / 60e3);
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
  return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
}
export function usdText(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  if (n > 0 && n < 0.01) return '<$0.01';
  return '$' + n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
/** 送出的字（v2 GatePage answersOf 同一條）：選了選項是選項，有打字接在下一行；只打字就是那段字；都沒有是 null。 */
export function answerText(pick: string, typed: string): string | null {
  const t = typed.trim();
  if (pick) return t ? pick + '\n' + t : pick;
  return t || null;
}
type Sent = { what: string; at: number };
const sent = new Map<string, Sent>();
/** 這頁最後一次替這個 session 送出的答案：關卡在下一輪輪詢消失之後，任務頁與關卡頁拿它畫回條。 */
export const lastSent = (id: string): Sent | null => sent.get(id) ?? null;
/** 答過了：lastAnswer 比 askedAt 新。回條：還在等是 null；答過用 lastAnswer，沒有關卡（null）用這頁的 lastSent。 */
export const answered = (g: GateSummary) => !!g.lastAnswer && g.lastAnswer.at > g.askedAt;
export const receiptOf = (g: GateSummary | null, id: string): Sent | null => (g && !answered(g) ? null : g?.lastAnswer ? { what: g.lastAnswer.text, at: g.lastAnswer.at } : lastSent(id));
type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'sent'; s: Sent } | { kind: 'refused'; why: string };
function whyOf(status: number, text: string): string {
  if (status === 409) return '這關已經不在等了：可能在終端或別頁答過';
  if (status === 0) return '連不上 station serve，確認它還在跑再送一次';
  return 'station 回了 ' + status + (text.trim() ? '：' + text.trim().split('\n')[0] : '');
}
/** 關卡換了（另一個 askedAt）就是新的一張表單，選的、打的字與回條都重來。 */
export function GateAnswer(p: { gate: GateSummary; compact?: boolean }) {
  return <GateForm key={p.gate.id + '@' + p.gate.askedAt} {...p} />;
}
function GateForm({ gate, compact = false }: { gate: GateSummary; compact?: boolean }) {
  const uid = useId();
  const [pick, setPick] = useState('');
  const [typed, setTyped] = useState('');
  const [st, setSt] = useState<State>({ kind: 'idle' });
  const text = answerText(pick, typed);
  const locked = st.kind === 'busy' || st.kind === 'sent';
  const send = async () => {
    if (!text || locked) return;
    setSt({ kind: 'busy' });
    let r: { ok: boolean; status: number; text: string };
    try { r = await postAnswer(gate, { [gate.question]: text }); } catch { r = { ok: false, status: 0, text: '' }; }
    if (!r.ok) return setSt({ kind: 'refused', why: whyOf(r.status, r.text) });
    const s = { what: pick ? plainLabel(pick) : '你打的字', at: Date.now() };
    sent.set(gate.id, s);
    setSt({ kind: 'sent', s });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return void send(); }
    if (locked || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
    const o = /^[1-9]$/.test(e.key) ? gate.options[Number(e.key) - 1] : undefined;
    if (o) { e.preventDefault(); setPick(o.label); }
  };
  const label = st.kind === 'busy' ? '送出中…' : st.kind === 'sent' ? '已送出'
    : pick ? '送出「' + plainLabel(pick) + '」' + (typed.trim() ? '＋你打的字' : '') : typed.trim() ? '送出你打的字' : '送出回答';
  const prev = gate.lastAnswer ? '上一關 ' + hourMin(gate.lastAnswer.at) + ' 送出：「' + gate.lastAnswer.text + '」' : '';
  const rtext = st.kind === 'sent' ? '已送出「' + st.s.what + '」· ' + hourMin(st.s.at)
    : st.kind === 'refused' ? '沒有送出：' + st.why
    : !text ? '選一項或打字之後才能送出' + (prev ? '；' + prev : '') : '這關還沒送出，Ctrl/⌘+Enter 也可以送' + (prev ? '；' + prev : '');
  const receipt = st.kind === 'sent' ? <><b>已送出</b>「{st.s.what}」· {hourMin(st.s.at)}</> : rtext;
  return (
    <div className="ga" data-block="gate-answer" data-compact={compact || undefined} onKeyDown={onKey}>
      <fieldset className="ga-opts" disabled={locked}>
        <legend className="ga-leg">選一項 {gate.options.length > 0 && <span>按 1–{Math.min(9, gate.options.length)} 也可以</span>}
          {pick && !locked && <button type="button" className="ga-link" data-action="clear-pick" onClick={() => setPick('')}>清除選擇</button>}</legend>
        {gate.options.map((o, i) => (
          <label key={o.label} className="ga-opt">
            <input type="radio" name={uid} value={o.label} checked={pick === o.label} data-action="pick" onChange={() => setPick(o.label)} />
            <span className="ga-ot">
              <b dir="auto">{plainLabel(o.label)}{o.recommended && <span className="ga-rec"><Star aria-hidden="true" />建議</span>}</b>
              {o.description && <small dir="auto" className={compact ? 'clamp2' : undefined} title={compact ? o.description : undefined}>{o.description}</small>}
            </span>
            {i < 9 && <kbd className="ga-k" aria-hidden="true">{i + 1}</kbd>}
          </label>
        ))}
      </fieldset>
      <div className="ga-own">
        <label htmlFor={uid + 'own'}>或自己打字回答 <span>沒選選項時這段就是答案；選了，附在後面送出</span></label>
        <div className="ga-row">
          <textarea id={uid + 'own'} rows={1} dir="auto" value={typed} disabled={locked} onChange={(e) => setTyped(e.target.value)} />
          <button type="button" className="ga-send" data-action="answer" disabled={!text || locked} aria-busy={st.kind === 'busy' || undefined}
            aria-describedby={uid + 'rc'} onClick={() => void send()}><Send aria-hidden="true" /><span>{label}</span></button>
        </div>
      </div>
      <p className="ga-rcpt" id={uid + 'rc'} role="status" aria-live="polite" data-state={st.kind}>
        <CircleCheck aria-hidden="true" /><span className="clamp1" title={rtext}>{receipt}</span>
      </p>
    </div>
  );
}
