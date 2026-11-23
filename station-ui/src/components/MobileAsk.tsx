// station-ui/src/components/MobileAsk.tsx — /m 的提問（design §2；prototype.html 的 gate sheet 與等你列）：一題一頁，
// 幾題一起問時有題號列與檢查頁、一次送出；可複選打勾，「其他」打開文字框；題號列與送出鈕釘在拇指區。
// 只呼叫 onSend：扣住、復原、POST /answer 是呼叫的人（lib/answer.js sendHeld）做。
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { foldable, hasWarn, itemsIn, pathOnly, reportBlocks, warnsOf, withoutPlain } from '@/lib/mreport';
import type { Block } from '@/lib/mreport';
import { HOLD_MS } from '@/lib/answer.js';
import { RECOMMENDED, bareLabel } from '@/lib/model.js';
import type { PQuestion } from '@/components/MobileSession';

export const OTHER = '__other';
type Step = number | 'review';
type Props = { questions: PQuestion[]; plain: string[]; report: string | null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void };

/** 「Design -> Plan | Trovara : 」這段開頭和標籤、專案重複，畫面上拿掉；送回去的仍是原文。 */
export const stemOf = (question: string) => question.replace(/^[A-Za-z]+\s*->\s*[A-Za-z]+\s*\|\s*[^:：]+?\s*[:：]\s*/, '');

/** 長題目（超過 100 字）：最後一個問號那一句當標題，前後的話當補充。 */
export function splitAsk(stem: string): { pre: string; ask: string; post: string } {
  if (stem.length <= 100) return { pre: '', ask: stem, post: '' };
  const k = Math.max(stem.lastIndexOf('？'), stem.lastIndexOf('?'));
  if (k < 0) return { pre: '', ask: stem, post: '' };
  const st = Math.max(stem.lastIndexOf('。', k), stem.lastIndexOf('」', k), stem.lastIndexOf('\n', k)) + 1;
  return { pre: stem.slice(0, st).trim(), ask: stem.slice(st, k + 1).trim(), post: stem.slice(k + 1).trim() };
}

/** 標著 (Recommended) 的那一個；檢查頁只把它叫「建議」，沒有就是 undefined。 */
const recommendedOf = (q: PQuestion) => q.options.find((o) => RECOMMENDED.test(o.label));
/** 沒選時送的那一個：建議的，沒有就第一個。 */
export const recOf = (q: PQuestion) => recommendedOf(q) ?? q.options[0];

/** 一題的答案：複選用「, 」接起來，「其他」是打的字；什麼都沒選（或選了其他卻沒打字）是 null。 */
export function answerOf(q: PQuestion, picks: string[], other: string): string | null {
  const typed = other.trim();
  const words = picks.filter((l) => l !== OTHER);
  if (picks.includes(OTHER) && typed) words.push(typed);
  if (!words.length) return null;
  return q.multiSelect ? words.join(', ') : words[0];
}

/** 每一題一個答案，以題目原文為 key；沒選的照建議。 */
export function answersOf(qs: PQuestion[], picks: string[][], other: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  qs.forEach((q, i) => { out[q.question] = answerOf(q, picks[i] ?? [], other[i] ?? '') ?? recOf(q)?.label ?? ''; });
  return out;
}

const wordOf = (picks: string[], other: string) => picks.map((l) => (l === OTHER ? other.trim() : bareLabel(l))).filter(Boolean).join('、');

export function MobileAsk(p: Props) {
  const qs = p.questions, n = qs.length, uid = useId();
  const sig = qs.map((q) => q.question).join('\n');
  const [seen, setSeen] = useState(sig);
  const [step, setStep] = useState<Step>(0);
  const [picks, setPicks] = useState<string[][]>(() => qs.map(() => []));
  const [other, setOther] = useState<string[]>(() => qs.map(() => ''));
  const [full, setFull] = useState<number[]>([]);
  const root = useRef<HTMLDivElement>(null), moved = useRef(false);
  // 換了一組題目（同一個 session 的下一個提問）：選過的不能帶過去；同一組每 2 秒重讀一次不算換。
  if (seen !== sig) { setSeen(sig); setStep(0); setPicks(qs.map(() => [])); setOther(qs.map(() => '')); setFull([]); }
  useEffect(() => { if (moved.current) root.current?.querySelector<HTMLElement>('[data-page] h2')?.focus(); }, [step]);

  const done = (i: number) => answerOf(qs[i], picks[i] ?? [], other[i] ?? '') !== null;
  const nDone = qs.filter((_, i) => done(i)).length;
  const nRec = qs.filter((q, i) => !done(i) && recommendedOf(q)).length;
  const nFirst = qs.filter((q, i) => !done(i) && !recommendedOf(q) && q.options.length).length;
  const rest = [nRec ? nRec + ' 題照建議' : '', nFirst ? nFirst + ' 題送第一個' : ''].filter(Boolean).join('、');
  const go = (k: Step) => { moved.current = true; setStep(k); };
  const pick = (qi: number, label: string) => setPicks((all) => all.map((cur, i) => (i !== qi ? cur : qs[qi].multiSelect ? (cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label]) : [label])));
  const type = (qi: number, text: string) => setOther((all) => all.map((t, i) => (i === qi ? text : t)));
  const fillRec = () => setPicks((all) => all.map((cur, i) => (done(i) || !recommendedOf(qs[i]) ? cur : [recommendedOf(qs[i])!.label])));
  const send = () => p.onSend(answersOf(qs, picks, other));

  if (p.compact && n === 1 && !qs[0].multiSelect) return <OneTap q={qs[0]} disabled={p.disabled} onSend={p.onSend} />;
  const qi = typeof step === 'number' ? step : -1;
  const cur = qi >= 0 ? qs[qi] : null;
  return (
    <div ref={root} data-block="m-ask" className="flex min-h-0 flex-1 flex-col">
      <div data-scroll className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {!p.compact && (p.report || p.plain.length) ? <AskReport report={p.report} plain={p.plain} /> : null}
        {cur ? (
          <QuestionPage key={qi} id={uid + '-' + qi} q={cur} qi={qi} n={n} picks={picks[qi] ?? []} other={other[qi] ?? ''} full={full.includes(qi)} disabled={p.disabled}
            onPick={(l) => pick(qi, l)} onType={(t) => type(qi, t)} onFull={() => setFull((f) => (f.includes(qi) ? f.filter((x) => x !== qi) : [...f, qi]))} />
        ) : (
          <ReviewPage id={uid + '-rv'} qs={qs} picks={picks} other={other} done={done} miss={nRec} go={go} fillRec={fillRec} disabled={p.disabled} />
        )}
      </div>
      <div data-block="m-ask-foot" className="sticky bottom-0 flex flex-col gap-2 border-t bg-background px-4 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {n > 1 ? <Steps qs={qs} step={step} done={done} go={go} /> : null}
        <Foot n={n} step={step} nDone={nDone} rest={rest} done={done} word={wordOf(picks[0] ?? [], other[0] ?? '')} disabled={p.disabled} go={go} send={send} />
      </div>
    </div>
  );
}

type OptProps = { role: 'radio' | 'checkbox'; on: boolean; label: string; rec: boolean; description?: string; disabled?: boolean; onClick(): void };
/** 一個選項：說明夾到兩行，選了才整段展開。 */
function Opt({ role, on, label, rec, description, disabled, onClick }: OptProps) {
  const mark = 'mt-0.5 grid size-5 shrink-0 place-items-center border ' + (role === 'checkbox' ? 'rounded-sm' : 'rounded-full') + (on ? ' border-primary bg-primary text-primary-foreground' : '');
  return (
    <button type="button" role={role} aria-checked={on} data-rec={rec || undefined} disabled={disabled} onClick={onClick} className="flex min-h-11 w-full items-start gap-3 rounded-lg border bg-card p-3 text-left aria-checked:border-primary aria-checked:bg-accent disabled:opacity-50">
      <span aria-hidden="true" className={mark}>{on ? <Check className="size-3.5" /> : null}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span dir="auto" className="font-medium">{label}{rec ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal">建議</span> : null}</span>
        {description ? <small dir="auto" className={'text-sm text-muted-foreground' + (on ? '' : ' line-clamp-2')}>{description}</small> : null}
      </span>
    </button>
  );
}

type PageProps = { id: string; q: PQuestion; qi: number; n: number; picks: string[]; other: string; full: boolean; disabled?: boolean; onPick(label: string): void; onType(text: string): void; onFull(): void };
/** 一題一頁：長題目問的那一句當標題，前後的話夾到三行；最後一個選項是「其他」。 */
function QuestionPage({ id, q, qi, n, picks, other, full, disabled, onPick, onType, onFull }: PageProps) {
  const stem = stemOf(q.question), a = splitAsk(stem), multi = Boolean(q.multiSelect), role = multi ? 'checkbox' : 'radio';
  const long = a.pre.length > 66 || a.post.length > 66, otherOn = picks.includes(OTHER);
  const ctx = (t: string) => (t ? <p dir="auto" className={'whitespace-pre-line text-sm text-muted-foreground' + (full ? '' : ' line-clamp-3')}>{t}</p> : null);
  return (
    <section data-page data-qp={qi} aria-labelledby={id} className="flex flex-col gap-2 pt-3">
      <p className="text-xs text-muted-foreground">{(n > 1 ? '第 ' + (qi + 1) + ' 題，共 ' + n + ' 題 · ' : '') + (q.header ?? '')}{multi ? <> · <b>可以選幾個</b></> : null}</p>
      {ctx(a.pre)}
      <h2 id={id} tabIndex={-1} dir="auto" className="text-base font-semibold outline-none">{a.ask}</h2>
      {ctx(a.post)}
      {long ? <button type="button" data-action="stem-more" aria-expanded={full} onClick={onFull} className="min-h-11 self-start text-sm text-primary">{full ? '收起' : '看完整問題（' + stem.length + ' 字）'}</button> : null}
      <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={id} className="flex flex-col gap-2 pt-1">
        {q.options.map((o) => <Opt key={o.label} role={role} on={picks.includes(o.label)} label={bareLabel(o.label)} rec={RECOMMENDED.test(o.label)} description={o.description} disabled={disabled} onClick={() => onPick(o.label)} />)}
        <Opt role={role} on={otherOn} label="其他（自己寫）" rec={false} description="選項都不對時寫你的答案，Claude 會讀到原文。" disabled={disabled} onClick={() => onPick(OTHER)} />
        {otherOn ? (
          <label className="flex flex-col gap-1 text-sm">
            <span>{'你的答案' + (multi ? '（跟勾的一起送出）' : '')}</span>
            <textarea autoFocus rows={3} dir="auto" enterKeyHint="done" value={other} disabled={disabled} onChange={(e) => onType(e.target.value)} className="rounded-md border bg-background p-2 text-base" />
          </label>
        ) : null}
      </div>
    </section>
  );
}

type ReviewProps = { id: string; qs: PQuestion[]; picks: string[][]; other: string[]; done(i: number): boolean; miss: number; go(k: Step): void; fillRec(): void; disabled?: boolean };
/** 檢查頁：每題選了什麼，沒選的寫出會送哪一個，一鍵照建議（只填有建議的）。 */
function ReviewPage({ id, qs, picks, other, done, miss, go, fillRec, disabled }: ReviewProps) {
  const unpicked = (q: PQuestion) => { const r = recommendedOf(q), f = q.options[0]; return r ? ' · 建議「' + bareLabel(r.label) + '」' : f ? ' · 未選會送第一個「' + bareLabel(f.label) + '」' : ''; };
  const said = (q: PQuestion, i: number) => (done(i) ? wordOf(picks[i] ?? [], other[i] ?? '') : '還沒選' + unpicked(q));
  return (
    <section data-page data-block="m-ask-review" aria-labelledby={id} className="flex flex-col gap-2 pt-3">
      <h2 id={id} tabIndex={-1} className="text-base font-semibold outline-none">{'檢查 ' + qs.length + ' 個答案'}</h2>
      <ol className="flex flex-col gap-2">
        {qs.map((q, i) => (
          <li key={i}>
            <button type="button" data-step={i} onClick={() => go(i)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border bg-card p-3 text-left">
              <span className="flex min-w-0 flex-1 flex-col">
                <small className="text-xs text-muted-foreground">{i + 1 + ' · ' + (q.header ?? '')}</small>
                <span dir="auto" data-none={done(i) ? undefined : ''} className="data-[none]:text-muted-foreground">{said(q, i)}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            </button>
          </li>
        ))}
      </ol>
      {miss ? <Button type="button" variant="outline" disabled={disabled} onClick={fillRec}>{'沒選的 ' + miss + ' 題照建議'}</Button> : null}
    </section>
  );
}

/** 題號列：選了的打勾，這一題標 aria-current，最後一格是送出（檢查頁）。 */
function Steps({ qs, step, done, go }: { qs: PQuestion[]; step: Step; done(i: number): boolean; go(k: Step): void }) {
  const nav = useRef<HTMLElement>(null);
  // 題多時列會橫向捲出畫面，換題要把這一格捲回來；jsdom 沒有 scrollIntoView。
  useEffect(() => { nav.current?.querySelector<HTMLElement>('[aria-current=step]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [step]);
  const cls = 'flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border px-2 text-sm aria-[current=step]:border-primary aria-[current=step]:bg-accent';
  return (
    <nav ref={nav} aria-label="題號" className="flex gap-1 overflow-x-auto">
      {qs.map((q, i) => (
        <button key={i} type="button" data-step={i} data-done={done(i) || undefined} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)} className={cls}>
          <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-muted text-xs">{done(i) ? <Check className="size-3.5" /> : i + 1}</span>
          <span dir="auto" className="max-w-24 truncate">{q.header || '第 ' + (i + 1) + ' 題'}</span>
          <span className="sr-only">{done(i) ? '，已選' : '，還沒選'}</span>
        </button>
      ))}
      <button type="button" data-step="review" aria-current={step === 'review' ? 'step' : undefined} onClick={() => go('review')} className={cls}><Send aria-hidden="true" className="size-4" /><span>送出</span></button>
    </nav>
  );
}

type FootProps = { n: number; step: Step; nDone: number; rest: string; done(i: number): boolean; word: string; disabled?: boolean; go(k: Step): void; send(): void };
/** 拇指區：一題時是送出鈕；幾題時是上一題、下一題（或先跳過），檢查頁上是一次送出。 */
function Foot({ n, step, nDone, rest, done, word, disabled, go, send }: FootProps) {
  const hold = '送出後 ' + HOLD_MS / 1000 + ' 秒內可以復原';
  if (n === 1) {
    const ok = done(0);
    return <><p className="text-xs text-muted-foreground">{ok ? hold : '點選項會展開完整說明；選好按「送出」'}</p><Button type="button" data-action="send" className="w-full" disabled={!ok || disabled} onClick={send}>{ok ? '送出「' + word + '」' : '送出'}</Button></>;
  }
  const rv = step === 'review', qi = typeof step === 'number' ? step : n;
  return (
    <>
      <p className="flex justify-between gap-2 text-xs text-muted-foreground"><span>{'已選 ' + nDone + ' / ' + n + ' 題'}</span><span>{rv ? hold : '最後一頁檢查再一起送出'}</span></p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={qi === 0} onClick={() => go(rv ? n - 1 : qi - 1)}><ChevronLeft aria-hidden="true" />上一題</Button>
        {rv ? (
          <Button type="button" data-action="send" className="min-w-0 flex-1" disabled={disabled} onClick={send}>{'送出 ' + n + ' 個答案' + (rest ? '（' + rest + '）' : '')}</Button>
        ) : (
          <Button type="button" variant={done(qi) ? 'default' : 'outline'} className="min-w-0 flex-1" onClick={() => go(qi === n - 1 ? 'review' : qi + 1)}>
            {qi === n - 1 ? '檢查並送出' : done(qi) ? '下一題' : '先跳過這題'}<ChevronRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </>
  );
}

/** 等你列（compact）上只有一題、而且單選時：建議那個的理由一行，點選項就送。 */
function OneTap({ q, disabled, onSend }: { q: PQuestion; disabled?: boolean; onSend(answers: Record<string, string>): void }) {
  const r = recommendedOf(q);
  return (
    <div data-block="m-ask" data-compact="" className="flex flex-col gap-2">
      {r?.description ? <p dir="auto" className="line-clamp-2 text-sm text-muted-foreground"><b>{'建議「' + bareLabel(r.label) + '」'}</b>{'：' + r.description}</p> : null}
      <div role="group" aria-label={'回答「' + splitAsk(stemOf(q.question)).ask + '」'} className="flex flex-wrap gap-2">
        {q.options.map((o) => (
          <Button key={o.label} type="button" variant={RECOMMENDED.test(o.label) ? 'default' : 'outline'} data-rec={RECOMMENDED.test(o.label) || undefined} disabled={disabled} onClick={() => onSend({ [q.question]: o.label })} className="h-auto min-h-11 max-w-full whitespace-normal text-left">
            {RECOMMENDED.test(o.label) ? <Check aria-hidden="true" /> : null}<span dir="auto">{bareLabel(o.label)}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

const INL = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<）)]+)/g;
const CODE = 'break-all rounded bg-muted px-1 text-[0.9em]';
/** 行內：`code`、**粗體**、[字](路徑) 畫成 code、網址可點；其餘原文。 */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(INL).map((part, i) => {
        if (i % 2 === 0) return part;
        if (part.startsWith('`')) return <code key={i} className={CODE}>{part.slice(1, -1)}</code>;
        if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) return <code key={i} title={link[2]} className={CODE}>{link[1]}</code>;
        return <a key={i} href={part} target="_blank" rel="noopener" className="break-all text-primary underline">{part}</a>;
      })}
    </>
  );
}

/** plain 的幾行：標籤一行小字、內容一行；內容自己又帶同一個標籤時拿掉重複的。 */
function PlainRows({ rows }: { rows: string[] }) {
  return (
    <dl data-block="m-plain" className="flex flex-col gap-2 rounded-lg bg-muted p-3">
      {rows.map((r, i) => {
        const k = r.search(/[：:]/), dt = k > 0 ? r.slice(0, k) : '';
        let dd = k > 0 ? r.slice(k + 1).trim() : r;
        if (dt && (dd.startsWith(dt + '：') || dd.startsWith(dt + ':'))) dd = dd.slice(dt.length + 1).trim();
        return <div key={i} className="flex flex-col">{dt ? <dt className="text-xs text-muted-foreground">{dt}</dt> : null}<dd dir="auto"><Inline text={dd} /></dd></div>;
      })}
    </dl>
  );
}

const MoreBtn = ({ label, onClick }: { label: string; onClick(): void }) => (
  <button type="button" onClick={onClick} className="flex min-h-11 items-center gap-1 self-start text-sm text-primary"><span>{label}</span><ChevronDown aria-hidden="true" className="size-4" /></button>
);

/** 清單：長報告裡超過 8 項的只先給 6 項。 */
function ListView({ b, clamp }: { b: Extract<Block, { kind: 'list' }>; clamp: boolean }) {
  const [more, setMore] = useState(false);
  const cut = clamp && b.items.length > 8 && !more, cls = 'flex flex-col gap-1 pl-5 ' + (b.ordered ? 'list-decimal' : 'list-disc');
  const lis = (cut ? b.items.slice(0, 6) : b.items).map((it, i) => <li key={i} dir="auto" className="whitespace-pre-line"><Inline text={it} /></li>);
  return (
    <>
      {b.ordered ? <ol className={cls}>{lis}</ol> : <ul className={cls}>{lis}</ul>}
      {cut ? <MoreBtn label={'還有 ' + (b.items.length - 6) + ' 項'} onClick={() => setMore(true)} /> : null}
    </>
  );
}

/** 表格：手機上放不下，一列畫成兩行——第一格粗體，其餘每格「欄名 值」，一格都不丟；超過 4 列先給 3 列。 */
function TableView({ b }: { b: Extract<Block, { kind: 'table' }> }) {
  const [more, setMore] = useState(false);
  const cut = b.rows.length > 4 && !more;
  const label = '表格：' + b.head.map((h) => h.replace(/[*`]/g, '')).join('、') + '，' + b.rows.length + ' 列';
  return (
    <>
      <ul aria-label={label} className="flex flex-col divide-y rounded-lg border">
        {(cut ? b.rows.slice(0, 3) : b.rows).map((r, i) => (
          <li key={i} className="flex flex-col gap-1 p-2">
            <b dir="auto"><Inline text={r[0] ?? ''} /></b>
            <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-xs">
              {b.head.slice(1).map((h, k) => <Fragment key={k}><dt className="text-muted-foreground"><Inline text={h} /></dt><dd dir="auto"><Inline text={r[k + 1] || '—'} /></dd></Fragment>)}
            </dl>
          </li>
        ))}
      </ul>
      {cut ? <MoreBtn label={'看其餘 ' + (b.rows.length - 3) + ' 列'} onClick={() => setMore(true)} /> : null}
    </>
  );
}

/** 一段：只有一小段話（160 字內）就和標題排成一行；其餘摺成 <details>，標題旁寫幾項、幾個 ⚠。 */
function SectionView({ s, long, open }: { s: Extract<Block, { kind: 'section' }>; long: boolean; open: boolean }) {
  const first = s.body[0];
  if (s.body.length <= 1 && (!first || (first.kind === 'para' && first.text.length <= 160)) && !hasWarn(s.title)) {
    return <p dir="auto"><b><Inline text={s.title} /></b>{first && first.kind === 'para' ? <>{'　'}<Inline text={first.text} /></> : null}</p>;
  }
  const n = itemsIn(s.body), w = warnsOf([s]).length, meta = [n ? n + ' 項' : '', w ? '⚠ ' + w : ''].filter(Boolean).join(' · ');
  return (
    <details data-block="m-ask-sec" open={open} className="rounded-lg border">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3"><ChevronRight aria-hidden="true" className="size-4 shrink-0" /><span dir="auto" className="min-w-0 flex-1 font-medium"><Inline text={s.title} /></span>{meta ? <small className="shrink-0 text-xs text-muted-foreground">{meta}</small> : null}</summary>
      <div className="flex flex-col gap-2 px-3 pb-3">{s.body.map((b, i) => <BlockView key={i} b={b} long={long} open={open} />)}</div>
    </details>
  );
}

function BlockView({ b, long, open }: { b: Block; long: boolean; open: boolean }) {
  if (b.kind === 'section') return <SectionView s={b} long={long} open={open} />;
  if (b.kind === 'para') return <p dir="auto" className="whitespace-pre-line"><Inline text={b.text} /></p>;
  if (b.kind === 'warn') return <p dir="auto" data-kind="warn" className="text-sd-warn"><Inline text={b.text} /></p>;
  if (b.kind === 'list') return <ListView b={b} clamp={long} />;
  return <TableView b={b} />;
}

/** gate 報告（design §2）：plain 在最上面；超過 900 字且 3 段以上時段落摺成大綱加「全部展開」；⚠ 收成一個摺疊；只有路徑時說在檔案裡。 */
export function AskReport({ report, plain }: { report: string | null; plain: string[] }) {
  const [all, setAll] = useState(false);
  const md = report ? withoutPlain(report, plain) : '';
  const blocks = reportBlocks(md), fold = foldable(md), long = md.length > 900;
  const warns = long ? warnsOf(blocks) : [], nSec = blocks.filter((b) => b.kind === 'section').length;
  if (report && pathOnly(report)) {
    return (
      <article data-block="m-ask-report" className="flex flex-col gap-2 border-b py-3 text-sm">
        {plain.length ? <PlainRows rows={plain} /> : null}
        <p>報告寫在檔案裡，沒有貼進對話：</p><p dir="ltr"><code className={CODE}>{report.trim()}</code></p><p className="text-xs text-muted-foreground">到 ☰ › 檔案，或回電腦開這個檔。</p>
      </article>
    );
  }
  return (
    <article data-block="m-ask-report" className="flex flex-col gap-2 border-b py-3 text-sm">
      {plain.length ? <PlainRows rows={plain} /> : null}
      {warns.length >= 2 ? (
        <details data-block="m-ask-warns" className="rounded-lg border">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3"><span>⚠ 已知問題</span><small className="text-xs text-muted-foreground">{warns.length + ' 個，從各段收集'}</small></summary>
          <ul className="flex flex-col gap-1 px-3 pb-3">
            {warns.map((w, i) => <li key={i} dir="auto">{w.where ? <small className="block text-xs text-muted-foreground"><Inline text={w.where} /></small> : null}<Inline text={w.text} /></li>)}
          </ul>
        </details>
      ) : null}
      {fold ? (
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{nSec + ' 段摺起來了，標題就是目錄'}</span>
          <Button type="button" size="sm" variant="outline" aria-pressed={all} onClick={() => setAll((v) => !v)}>{all ? '全部收起' : '全部展開'}</Button>
        </div>
      ) : null}
      {/* <details open> 只在掛上時生效：全部展開／收起換 key，讓每一段照新的 open 重掛 */}
      {blocks.map((b, i) => <BlockView key={i + (all ? 'o' : 'c')} b={b} long={long} open={!fold || all} />)}
    </article>
  );
}
