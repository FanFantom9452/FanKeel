// station-ui/src/components/ProfileSetup.tsx — F9 設定頁的「專案設定」段（mockup-F9.html settings-profile）。
// 一次設一個專案的十題；推薦來自 GET /station/suggest，改動累積成「寫入 N 項改動」一次 POST /profile scope=project。
// 逐題的詳細設定在 v2 沒有頁面（索引「目前沒有組的功能」），所以這裡不連過去。樣式用 Tailwind，本組沒有 CSS 檔。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronDown, ChevronRight, CircleCheck, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getJson } from '@/lib/fetch';
import type { StationData } from '@/lib/route';
import { AUTHOR, GROUPS, NAMES, QUESTIONS, baseName, changes, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers, visible } from '@/lib/profile-setup';
import type { Profiles, Question, Suggest } from '@/lib/profile-setup';

const MUTED = 'text-[13px] leading-relaxed text-muted-foreground';
const TAG = 'inline-flex items-center gap-1 rounded px-1 text-xs font-medium leading-5 shadow-[inset_0_0_0_1px_var(--border)] [&_svg]:size-3.5';
const PATH = 'min-w-0 truncate font-mono text-xs text-muted-foreground';

function Slider({ q, value, rec, answer }: { q: Question; value: string; rec: string; answer(id: string, o: string): void }) {
  const i = Math.max(0, q.opts.findIndex((a) => a.o === value));
  const a = q.opts[i];
  return (
    <div className="grid grid-cols-[minmax(0,24rem)_auto] items-center gap-x-4 gap-y-1">
      <input type="range" className="w-full accent-primary" min={1} max={q.opts.length} step={1} value={i + 1} data-q={q.id} aria-label="一次最多派幾個 agent" aria-valuetext={a.t}
        onChange={(e) => answer(q.id, q.opts[Number(e.target.value) - 1].o)} />
      <output className="flex items-center gap-2 tabular-nums">{a.t}{a.o === rec ? <span className={TAG + ' text-[var(--sd-ok)]'}>推薦</span> : null}</output>
      <span className="flex justify-between text-xs text-muted-foreground"><span>1</span><span>20</span><span>無上限</span></span>
    </div>
  );
}

type AskProps = { q: Question; sug: Suggest | null; sugErr: boolean; value: string; typed: string; answer(id: string, o: string): void; type(v: string): void };
function Ask({ q, sug, sugErr, value, typed, answer, type }: AskProps) {
  const r = recOf(q, sug);
  const typing = q.opts.some((a) => a.input && a.o === value);
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0" aria-describedby={'why-' + q.id}>
      <legend className="flex flex-wrap items-center gap-x-4 gap-y-2 p-0 text-base font-semibold"><span>{q.title}</span>
        <span className={TAG + (r.src === 'rec' ? ' text-[var(--sd-ok)]' : '')}>{r.src === 'rec' ? '依你的紀錄' : sugErr ? '推薦取不到' : '作者推薦'}</span></legend>
      <p id={'why-' + q.id} className="m-0 max-w-[65ch] text-[13px] text-[var(--sd-muted-ink)]">{q.why + evidence(q, r)}</p>
      {q.slider ? <Slider q={q} value={value} rec={r.o} answer={answer} /> : (
        <div className="flex flex-col divide-y border-y">{q.opts.map((a) => (
          <label key={a.o} className="flex cursor-pointer items-start gap-4 p-2 has-[:checked]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
            <input type="radio" className="mt-1 size-4 shrink-0 accent-primary" name={'q-' + q.id} value={a.o} data-q={q.id} checked={value === a.o} onChange={() => answer(q.id, a.o)} />
            <span className="flex min-w-0 flex-col gap-1"><span className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium [overflow-wrap:anywhere]" dir="auto">{a.t}
              {a.o === r.o ? <span className={TAG + ' text-[var(--sd-ok)]'}><Check aria-hidden="true" />推薦</span> : null}
              {a.risk ? <span className={TAG}><TriangleAlert aria-hidden="true" />{a.risk}</span> : null}
              {a.cost ? <span className={TAG}>花費較高</span> : null}</span>
              <span className="text-[13px] text-[var(--sd-muted-ink)]">{a.e}</span></span></label>))}</div>
      )}
      {typing ? (
        <span className="flex flex-wrap items-center gap-2"><label className="text-sm font-semibold" htmlFor={'in-' + q.id}>語言名稱</label>
          <input id={'in-' + q.id} className="h-8 w-64 rounded-md border bg-background px-2" placeholder="例：日本語" value={typed} onChange={(e) => type(e.target.value)} /></span>
      ) : null}
    </fieldset>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <section data-block="settings-profile" id="st-profile" className="flex min-w-0 flex-col gap-6" aria-labelledby="st-profile-h">
      <div className="flex min-w-0 flex-col gap-2">
        <h2 id="st-profile-h" className="m-0 text-base font-semibold">專案設定</h2>
        <p className={MUTED + ' m-0 max-w-[65ch]'}>十題快速設定，每題都先選好推薦：有紀錄的照你的紀錄，沒有的用作者推薦。</p>
      </div>
      {children}
    </section>
  );
}

/** 專案設定：一次一個專案；推薦來自 GET /station/suggest，按「寫入 N 項改動」才 POST /profile scope=project，寫完叫 reload()。 */
export function ProfileSetup({ data, nonce, reload }: { data: StationData | null; nonce?: string; reload(): void }) {
  const p: Profiles = profilesOf(data);
  const dirs = Object.keys(p.projects);
  const token = nonce ?? (typeof data?.nonce === 'string' ? data.nonce : '');
  const [pick, setPick] = useState<string | null>(null);
  const dir = pick && dirs.includes(pick) ? pick : dirs[0] ?? null;
  const [open, setOpen] = useState(false);
  const [pq, setPq] = useState('');
  const [sug, setSug] = useState<Suggest | null>(null);
  const [sugErr, setSugErr] = useState(false);
  const [ans, setAns] = useState(() => startAnswers(null));
  const [inp, setInp] = useState<Record<string, string>>({});
  const [g, setG] = useState(0);
  const [cf, setCf] = useState(false);
  const [state, setState] = useState<'' | 'busy' | 'done' | 'error'>('');
  const [why, setWhy] = useState('');
  const [wrote, setWrote] = useState<{ n: number; vals: Record<string, string> }>({ n: 0, vals: {} });
  useEffect(() => {
    setSug(null); setSugErr(false); setAns(startAnswers(null)); setInp({}); setCf(false); setState(''); setWrote({ n: 0, vals: {} });
    if (!dir) return;
    let live = true;
    void getJson<Suggest>('/station/suggest?project=' + encodeURIComponent(dir)).then((r) => {
      if (!live) return;
      if (!r.ok) { setSugErr(true); return; }
      setSug(r.data);
      // 推薦晚到時只換還停在作者推薦的題；你已經改過的不動（settings-page.js ask()）。
      setAns((a) => ({ ...a, ...Object.fromEntries(QUESTIONS.filter((q) => a[q.id] === AUTHOR[q.id]).map((q) => [q.id, recOf(q, r.data).o])) }));
    });
    return () => { live = false; };
  }, [dir]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', key);
    document.addEventListener('click', click);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('click', click); };
  }, [open]);

  if (!data) {
    return (
      <Shell>
        <div data-block="profile-project" data-state="loading" className="flex flex-col gap-2"><span className="text-sm font-semibold">專案</span>
          <div aria-busy="true" className="h-10 w-full rounded-md bg-muted"><span className="sr-only">讀取專案清單</span></div></div>
      </Shell>
    );
  }
  if (!dir) {
    return (
      <Shell>
        <div data-block="profile-project" data-state="empty" className="flex flex-col gap-2">
          <span className="text-sm font-semibold">專案 <span className="tabular-nums text-muted-foreground">0 個</span></span>
          <p className="m-0">還沒有登錄的專案。</p>
          <p className={MUTED + ' m-0'}>在專案裡跑一次 <code>/fankeel</code>，它就會出現在這裡；這台機器的設定在上面，不用專案也能改。</p></div>
      </Shell>
    );
  }
  // 剛寫進去的值在 reload 帶回新資料之前先算進現值，表格不會把剛寫的又列一次。
  const shown: Profiles = { ...p, projects: { ...p.projects, [dir]: { ...p.projects[dir], ...wrote.vals } } };
  const rows = changes(shown, dir, ans, inp, sug, cf);
  const vis = visible(ans, sug);
  const mine = vis.filter((q) => recOf(q, sug).src === 'rec').length;
  const keep = dirs.filter((d) => d.toLowerCase().includes(pq.trim().toLowerCase()));
  // 寫入中改答案不能把 busy 蓋掉：鈕會重新能按，第二個 POST 出去，'done' 蓋掉前一次（舊版 settings-page.js write() 的 st.busy）。
  const edited = () => setState((s) => (s === 'busy' ? s : ''));
  const answer = (id: string, o: string) => { setAns((a) => ({ ...a, [id]: o })); edited(); };
  const write = async () => {
    if (!token || !rows.length || state === 'busy') return;
    setState('busy');
    const got = await postProfile('project', dir, rows.map((c) => ({ k: c.k, to: c.to })), token);
    if (!got.ok) { setWhy(got.why); setState('error'); return; }
    setWrote((w) => ({ n: rows.length, vals: { ...w.vals, ...Object.fromEntries(rows.map((c) => [c.k, c.to])) } }));
    setState('done');
    reload();
  };
  const btn = state === 'busy' ? '寫入中⋯' : state === 'error' ? '再寫一次 ' + rows.length + ' 項' : '寫入 ' + rows.length + ' 項改動';
  return (
    <Shell>
      <div ref={box} data-block="profile-project" className="relative flex max-w-[44rem] flex-col gap-2">
        <span className="text-sm font-semibold" id="st-proj-l">專案 <span className="tabular-nums text-muted-foreground">{dirs.length} 個</span></span>
        <button type="button" className="flex min-h-11 min-w-0 items-center gap-4 rounded-md border bg-background pl-4 pr-2 text-start" aria-haspopup="listbox" aria-expanded={open}
          aria-labelledby="st-proj-l st-proj-v" disabled={state === 'busy' || dirs.length < 2} onClick={() => setOpen(!open)}>
          <span id="st-proj-v" className="flex min-w-0 flex-1 flex-col py-1 sm:flex-row sm:items-baseline sm:gap-4"><b className="whitespace-nowrap">{baseName(dir)}</b><span className={PATH} title={dir}>{dir}</span></span><ChevronDown className="size-4" aria-hidden="true" /></button>
        {open ? (
          <div className="absolute inset-x-0 top-full z-20 flex flex-col gap-2 rounded-[10px] border bg-popover p-2 text-popover-foreground">
            <input type="search" className="h-8 rounded-md border bg-background px-2" aria-label="找專案" placeholder="找專案：路徑的任一段" value={pq} onChange={(e) => setPq(e.target.value)} autoFocus />
            <div role="listbox" aria-label="專案" className="flex max-h-64 flex-col gap-1 overflow-y-auto">{keep.map((d) => (
              <button type="button" role="option" key={d} aria-selected={d === dir} className="flex min-h-10 min-w-0 items-center gap-4 rounded-md px-4 text-start aria-selected:bg-muted"
                onClick={() => { setPick(d); setOpen(false); setPq(''); }}><b>{baseName(d)}</b><span className={PATH}>{d}</span></button>))}</div>
            {keep.length ? null : <p className={MUTED + ' m-0'}>沒有路徑含這段字的專案；清空篩選框就會列出全部。</p>}
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav data-block="profile-steps" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[72px]" aria-label="快速設定的五組">
          <ol className="m-0 flex list-none gap-2 overflow-x-auto p-0 max-sm:pb-1 sm:flex-col sm:overflow-visible">{GROUPS.map((x, i) => (
            <li key={x.id} className="max-sm:shrink-0"><button type="button" className="flex w-full items-start gap-4 rounded-md p-2 text-start max-sm:min-h-11 max-sm:items-center max-sm:whitespace-nowrap max-sm:border max-sm:px-4 max-sm:aria-[current=step]:border-primary max-sm:aria-[current=step]:font-semibold aria-[current=step]:bg-muted" aria-current={i === g ? 'step' : undefined} onClick={() => setG(i)}>
              <span className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-current text-xs">{i + 1}</span>
              <span className="flex min-w-0 flex-col gap-1"><span className="font-medium">{x.n}</span>
                <span className="text-[13px] text-[var(--sd-muted-ink)] max-sm:hidden">{vis.filter((q) => q.b === x.id).map((q) => short(q, ans, inp)).join(' · ')}</span></span></button></li>))}</ol>
          <p className={MUTED + ' m-0'}>5 組 · 約 1 分鐘。沒問到的設定維持現在的值。</p>
        </nav>
        <div data-block="profile-question" className="flex min-w-0 flex-col gap-8">
          <h3 className="m-0 flex items-center gap-4 text-base font-semibold"><span className="tabular-nums text-muted-foreground">{g + 1} / 5</span>{GROUPS[g].n}</h3>
          {vis.filter((q) => q.b === GROUPS[g].id).map((q) => (
            <Ask key={q.id} q={q} sug={sug} sugErr={sugErr} value={ans[q.id]} typed={inp[q.id] ?? ''} answer={answer} type={(v) => { setInp((t) => ({ ...t, [q.id]: v })); edited(); }} />))}
          <div data-block="profile-actions" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4"><span className={MUTED}>每題都先選好推薦了：{mine} 題依你的紀錄、{vis.length - mine} 題作者推薦。</span>
            <Button variant="outline" size="sm" className="min-h-11 h-auto whitespace-normal" data-action="apply-recs" onClick={() => { setAns(startAnswers(sug)); edited(); }}>全部套用推薦</Button>
            {g < GROUPS.length - 1 ? <Button variant="outline" size="sm" className="min-h-11 h-auto whitespace-normal" onClick={() => setG(g + 1)}>下一組：{GROUPS[g + 1].n}<ChevronRight aria-hidden="true" /></Button>
              : <Button variant="outline" size="sm" className="min-h-11 h-auto whitespace-normal" onClick={() => document.getElementById('st-write')?.scrollIntoView({ block: 'start' })}>看要寫入的改動<ChevronDown aria-hidden="true" /></Button>}</div>
        </div>
      </div>
      <div data-block="profile-write" id="st-write" className="flex flex-col gap-4 border-t pt-6" aria-labelledby="st-write-h">
        <h3 className="m-0 text-sm font-semibold" id="st-write-h">要寫入的改動 <span className="tabular-nums text-muted-foreground">{rows.length} 項</span></h3>
        {state === 'done' ? <p className="m-0 flex items-center gap-2" role="status"><CircleCheck className="size-4 text-[var(--sd-ok)]" aria-hidden="true" />已寫入 {wrote.n} 項。下一個任務開始時照新設定跑；這裡改回去再寫一次就能還原。</p>
          : !rows.length ? <p className={MUTED + ' m-0'}>跟現在一樣，沒有要改的。上面改了答案，這裡就會列出來。</p> : (
            <div className="sd-scroll"><table className="w-full max-w-[48rem] border-collapse text-[13px]">
              <thead><tr className="text-muted-foreground"><th scope="col" className="border-b p-2 text-start font-normal">設定</th><th scope="col" className="border-b p-2 text-start font-normal">現在</th><th scope="col" className="border-b p-2 text-start font-normal">改成</th></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={c.k}><th scope="row" className="border-b p-2 text-start font-medium">{NAMES[c.k] ?? c.k}</th>
                  <td className="border-b p-2 text-muted-foreground [overflow-wrap:anywhere]"><span dir="auto">{lab(c.k, c.from)}</span></td>
                  <td className="border-b p-2 font-medium [overflow-wrap:anywhere]"><span dir="auto">{lab(c.k, c.to)}</span></td></tr>))}</tbody>
            </table></div>
          )}
        {sug?.commitFormat ? (
          <label className="flex flex-wrap items-center gap-2"><input type="checkbox" className="size-4 accent-primary" data-action="commit-format" checked={cf} disabled={state === 'busy'} onChange={(e) => { setCf(e.target.checked); edited(); }} />
            一併寫入 commit 格式：從 git log 推得 <code>{sug.commitFormat}</code></label>
        ) : null}
        {state === 'error' ? <p id="st-write-err" className="m-0 text-[13px] text-destructive" role="alert">{'沒寫進去：' + why + '。你的選擇都還在，再寫一次就好。'}</p> : null}
        {token ? null : <p className={MUTED + ' m-0'}>這頁不是經由監控站伺服器開的，不能寫入。</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex min-w-0 flex-[1_1_24rem] flex-wrap gap-1 text-xs text-muted-foreground">寫到 <span className={PATH} title={projectFile(dir)}>{projectFile(dir)}</span>；沒問到的設定維持現在的值。</span>
          <Button data-action="write-profile" disabled={!token || !rows.length || state === 'busy'} aria-busy={state === 'busy' || undefined}
            aria-describedby={state === 'error' ? 'st-write-err' : undefined} onClick={() => void write()}>{btn}</Button></div>
      </div>
    </Shell>
  );
}
