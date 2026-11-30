// station-ui/src/components/GatePage.tsx — 關卡整頁 #/s/<id>/gate（design F1，mockup.html screen-gate）。左欄是頁首、白板
// （Board）與報告，右欄 sticky 是回答卡：每題的選項、自己的答案、用講的、取消、送出。送出照 answer.js 的 sendHeld
// 先扣 HOLD_MS：關卡記進 GateDrawer 的扣住清單、回到「現在」，toast 上可以復原；時間到才 POST /answer，被拒就放回並說原因。
import { useEffect, useRef, useState } from 'react';
import type { Dispatch, KeyboardEvent, MouseEvent, SetStateAction } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CirclePause, Mic } from 'lucide-react';
import { Board } from '@/components/Board';
import type { BoardChange } from '@/components/Board';
import { HeldToast, heldKey, holdGate, releaseGate } from '@/components/GateDrawer';
import { TodoPanel } from '@/components/TodoPanel';
import type { TodoEntry } from '@/components/TodoPanel';
import { Button } from '@/components/ui/button';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting } from '@/lib/model.js';
import type { Question, Session } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { registerWorkTab } from '@/lib/worktabs';
import './GatePage.css';

type GateSession = Session & { boards?: { name: string }[] };
type Picks = Record<number, string[]>;

/** 白板改動裡「標記給 AI」的那一種（L2 的 BoardChange.kind）。 */
const MARK_KIND = 'mark';
const MARKED = /^標記：/;

/** 答案欄裡「標記：」那一行跟著白板的標記走：沒有標記就拿掉，有就換成最新的一行，放在最後。 */
export function markLine(text: string, marks: BoardChange[]): string {
  const lines = text.split('\n').filter((l) => !MARKED.test(l));
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (marks.length) lines.push('標記：' + marks.map((m) => m.node + '「' + m.text + '」').join('、'));
  return lines.join('\n');
}

/** 自己打的字，不算「標記：」那一行：只有標記不算回答了一題。 */
const typedOf = (free: string) => free.split('\n').filter((l) => !MARKED.test(l)).join('\n').trim();

/** 每一題到答案（gate-frame.js answersOf 的同一條）：有選的用選項，沒選的用自己的答案；都選了又有字，字附在第 1 題後面。 */
export function answersOf(qs: Question[], picks: Picks, free: string): Record<string, string> | null {
  if (!qs.length) return null;
  const text = free.trim();
  const out: Record<string, string> = {};
  let picked = 0;
  for (const [i, q] of qs.entries()) {
    const got = picks[i] ?? [];
    if (got.length) {
      out[q.question] = got.join(', ');
      picked += 1;
    } else if (typedOf(free)) out[q.question] = text;
    else return null;
  }
  if (text && picked === qs.length) out[qs[0].question] += '\n' + text;
  return out;
}

/** 送出鈕與送出後 toast 上的名字：一題一個選項是那個選項（去掉 Recommended），其餘照數量說。 */
export function shortOf(qs: Question[], picks: Picks): string {
  if (qs.length > 1) return qs.length + ' 個答案';
  const got = picks[0] ?? [];
  if (got.length === 1) return optionsOf(qs[0]).find((o) => o.label === got[0])?.short ?? got[0];
  return got.length ? got.length + ' 個選項' : '自己的答案';
}

type ShellRow = { id: string; state: string; code?: number | null; command?: string; label?: string; startedAt?: string };
/** reportHtml 切出的一段（lib/mdhtml.js，design §2）：id 是本文裡 <section id> 的值，title 是目錄上的字。 */
export type TocItem = { id: string; title: string };
type GateReportData = { stage?: string; path?: string; text?: string; html?: string | null; toc?: TocItem[]; error?: string; gate?: { plain?: Record<string, unknown>; next?: string } | null };
export type GateDetail = { gate?: GateReportData | null; shells?: ShellRow[]; history?: GateHistoryRow[] };
type DetailRead = { detail: GateDetail | null; failed: string | null; loading: boolean };
type DetailGot = DetailRead & { retry(): void };

/** /station/detail/<id>.js 的文字 → 這個 id 的那一份。lib/station.js serializeDetail 寫兩行，只讀指派這個 id 的第二行。 */
export function detailFrom(text: string, id: string): GateDetail | null {
  const head = 'window.STATION_DETAIL[' + JSON.stringify(id) + '] = ';
  const line = text.split('\n').find((l) => l.startsWith(head));
  if (!line) return null;
  try {
    const v = JSON.parse(line.slice(head.length).replace(/;\s*$/, ''));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as GateDetail) : null;
  } catch {
    return null;
  }
}

function useDetail(id: string): DetailGot {
  const [round, setRound] = useState(0);
  const [got, setGot] = useState<DetailRead>({ detail: null, failed: null, loading: true });
  useEffect(() => {
    let alive = true;
    setGot((g) => ({ ...g, loading: true }));
    const fail = (failed: string): DetailRead => ({ detail: null, failed, loading: false });
    void (async (): Promise<DetailRead> => {
      let r: Response;
      try {
        r = await fetch('/station/detail/' + encodeURIComponent(id) + '.js', { cache: 'no-store' });
      } catch {
        return fail('連不上 station serve');
      }
      if (!r.ok) return fail('station 回了 ' + r.status);
      let text: string;
      try {
        text = await r.text();
      } catch {
        return fail('讀取中斷：station 回了報告，內容沒讀完');
      }
      const d = detailFrom(text, id);
      return d ? { detail: d, failed: null, loading: false } : fail('station 回的不是 window.STATION_DETAIL 的格式');
    })().then((next) => {
      if (alive) setGot(next);
    });
    return () => {
      alive = false;
    };
  }, [id, round]);
  return { ...got, retry: () => setRound((n) => n + 1) };
}

const PLAIN = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '沒驗過或風險']] as const;
const skeleton = (block: string, h: string) => (
  <section data-block={block} data-state="loading" aria-busy="true" className="gp-sec">
    <div className={h + ' rounded-lg bg-muted motion-safe:animate-pulse'} />
    <span className="sr-only">讀取中</span>
  </section>
);

const RAW_ID = 'rp-rawfold';
const CHEV = (
  <svg className="rp-chev" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

/** 原稿去掉結尾 ```json gate``` 塊（reportHtml 去掉的同一塊）與其前空行之後的行數：摺疊標題列的「報告本文 N 行」。 */
export function bodyLines(text: string): number {
  const lines = text.replace(/\s+$/, '').split('\n');
  let end = lines.length;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/^```json gate\s*$/.test(lines[i])) {
      end = i;
      break;
    }
  }
  while (end > 0 && !lines[end - 1].trim()) end--;
  return end;
}

/** 報告本文的摺疊（mockup-D 的 report-fold）：「跳到」目錄、server 轉好的本文、第二層「看原稿」摺疊。
 *  目錄與看原稿的 href 是頁內 id：hash 路由會把 #r-1 當路徑，所以點了自己捲過去（看原稿另外打開它的摺疊）；原稿的 <pre> 打開時才畫。 */
export function ReportFold({ html, toc, text }: { html: string; toc: TocItem[]; text: string }) {
  const fold = useRef<HTMLDetailsElement>(null);
  const [raw, setRaw] = useState(false);
  const total = text ? text.split('\n').length : 0;
  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = fold.current?.querySelector<HTMLElement>('[id="' + id.replace(/"/g, '\\"') + '"]');
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    if (id === RAW_ID) setRaw(true);
    el.scrollIntoView?.({ block: 'start' });
  };
  const flat = toc.length > 0 && !/^## /m.test(text);
  return (
    <details ref={fold} data-block="report-fold" id="rp-fold" className="rp-fold">
      <summary className="gp-sum rp-sum" data-action="report-open">{CHEV}報告本文 <span className="tabular-nums rp-n-lines">{bodyLines(text)}</span> 行</summary>
      <nav data-block="report-toc" className="rp-toc" aria-label="跳到報告的段落">
        <span className="rp-toc-h">跳到</span>
        <span className="rp-toc-links">
          {toc.map((t) => <a key={t.id} href={'#' + t.id} data-action="toc-jump" dir="auto" onClick={(e) => jump(e, t.id)}>{t.title}</a>)}
          {total > 0 && <a href={'#' + RAW_ID} data-action="raw-open" className="rp-toc-raw" onClick={(e) => jump(e, RAW_ID)}>看原稿 <b className="tabular-nums">{total}</b> 行</a>}
        </span>
      </nav>
      {flat && <p className="gp-help rp-why">這份報告沒有 ## 標題，目錄照段落的形狀排：path:line 條列、同一個鍵的清單、欄位行、reads:。</p>}
      <div data-block="report-body" className="dk-rd-body rp-body" dangerouslySetInnerHTML={{ __html: html }} />
      {total > 0 && (
        <details id={RAW_ID} className="rp-rawfold" onToggle={(e) => { if (e.currentTarget.open) setRaw(true); }}>
          <summary className="gp-sum rp-sum">{CHEV}原稿 <span className="tabular-nums">{total}</span> 行，含結尾的 json gate 區塊</summary>
          {raw && <pre dir="auto" className="gp-pre">{text}</pre>}
        </details>
      )}
    </details>
  );
}

function GateReport({ got }: { got: DetailGot }) {
  const g = got.detail?.gate;
  const title = <h2 id="rp-h" dir="auto" className="text-lg font-semibold">{g?.stage ? g.stage + ' 報告' : '這一站報告'}</h2>;
  const retry = <Button variant="outline" data-action="retry" className="self-start pointer-coarse:min-h-11" onClick={got.retry}>重新讀取報告</Button>;
  if (got.loading && !got.detail) return skeleton('gate-report', 'h-24');
  if (got.failed || (g && g.error && g.error !== 'none')) {
    return (
      <section data-block="gate-report" data-state="error" aria-labelledby="rp-h" className="gp-report">
        {title}
        <div role="alert" className="gp-refused">
          <p dir="auto" className="gp-wrap font-medium">{got.failed ? '讀不到報告：' + got.failed : '讀不到 ' + g?.path + '：檔案在，但打不開。'}</p>
          <p className="text-muted-foreground">{got.failed ? '關卡照樣可以回答；確認 station serve 還在跑，再讀一次。' : '檢查檔案權限或有沒有被其他程式鎖住，再讀一次。'}</p>
        </div>
        {retry}
      </section>
    );
  }
  if (!g || g.error === 'none') {
    return (
      <section data-block="gate-report" data-state="empty" aria-labelledby="rp-h" className="gp-report">
        {title}
        <p className="gp-help">這一站還沒寫報告。報告寫出之後，做法與檔案表會出現在這裡；關卡問題照樣可以回答。</p>
      </section>
    );
  }
  const plain = g.gate?.plain ?? {};
  const rows = PLAIN.filter(([k]) => typeof plain[k] === 'string' && plain[k]);
  // lib/gatereport.js read always sends html, null when the report has nothing above its gate block; only an older station leaves it out.
  const fallback = !!g.text && g.html === undefined;
  return (
    <section data-block="gate-report" data-state={fallback ? 'fallback' : undefined} aria-labelledby="rp-h" className="gp-report">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {title}
        {g.path && <code className="gp-wrap font-mono text-xs text-muted-foreground">{g.path}</code>}
      </header>
      {rows.length > 0 && (
        <dl className="gp-kv">
          {rows.map(([k, label]) => <div key={k}><dt>{label}</dt><dd dir="auto">{String(plain[k])}</dd></div>)}
        </dl>
      )}
      {g.gate?.next && <p dir="auto" className="gp-wrap text-sm"><span className="text-muted-foreground">報告寫的下一步：</span>{g.gate.next}</p>}
      {g.html ? <ReportFold html={g.html} toc={g.toc ?? []} text={g.text ?? ''} /> : g.html === undefined && g.text && (
        <>
          <p className="gp-help">這次回應沒有帶排好版的本文（station 比這份報告的格式舊，或轉換出錯），先照原稿顯示；重新整理後 station 會再轉一次。</p>
          <details>
            <summary className="gp-sum">報告全文 <span className="tabular-nums">{g.text.split('\n').length}</span> 行</summary>
            <pre dir="auto" className="gp-pre">{g.text}</pre>
          </details>
        </>
      )}
    </section>
  );
}

const SHOWN = 5;
/** lib/handoff.js gateHistory 的一列：station detail 的 history（R23）。by 是 user、handover、away 或 preanswer。 */
export type GateHistoryRow = { at: string; stage: string; header: string; question: string; picked: string; by: string; report: string | null };

/** detail 裡的 history：是陣列才算（station 還沒送這個鍵時是 null，整節不畫）。 */
export function historyOf(detail: GateDetail | null | undefined): GateHistoryRow[] | null {
  const h = detail?.history;
  return Array.isArray(h) ? h : null;
}

/** 報告在檔案頁打開：md-ref 連結的同一種網址。 */
export const reportHref = (p: string) => '#/files?path=' + encodeURIComponent(p) + '&mode=content';

const BY_WORD: Record<string, string> = { handover: '代答', away: '代答', preanswer: '預答' };
const whenOf = (at: string) => {
  const t = Date.parse(at);
  return Number.isFinite(t) ? new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '';
};

/** 過去的關卡（design §6 R23）：本任務每一題答過的關卡，新的在上；每列站、題目、選了什麼（交棒或離開時代答的標明）、該站報告。 */
export function GateHistory({ rows }: { rows: GateHistoryRow[] }) {
  const list = [...rows].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return (
    <section data-block="gate-history" data-state={list.length ? undefined : 'empty'} aria-labelledby="gh-h" className="gp-sec">
      <h2 id="gh-h" className="text-base font-semibold">
        過去的關卡 <span className="text-muted-foreground tabular-nums">{list.length}</span>
      </h2>
      {list.length === 0 ? (
        <p className="gp-help">這個任務還沒有答過的關卡。每答一題，站、題目和選了什麼會列在這裡，新的在上。</p>
      ) : (
        <ol className="gp-ch-list">
          {list.map((r, i) => (
            <li key={r.at + '@' + i} data-row="gate-history" data-at={r.at} data-stage={r.stage} className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                {r.stage}
                {whenOf(r.at) && <> · <time dateTime={r.at}>{whenOf(r.at)}</time></>}
              </span>
              <span dir="auto" className="gp-wrap text-sm">{r.question}</span>
              <span dir="auto" className="gp-wrap text-sm font-medium">
                選了：{r.picked}
                {BY_WORD[r.by] && <span data-by={r.by} className="gp-many">{BY_WORD[r.by]}</span>}
              </span>
              {r.report ? (
                <a href={reportHref(r.report)} data-action="history-report" className="inline-flex min-h-6 items-center self-start text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11">
                  看 {r.stage} 報告
                </a>
              ) : (
                <span className="text-xs text-muted-foreground">這一站沒有報告檔</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function GateShells({ got, id, now }: { got: DetailGot; id: string; now: number }) {
  if (got.loading && !got.detail) return skeleton('gate-shells', 'h-16');
  const list = got.detail?.shells ?? [];
  const run = list.filter((x) => x.state === 'running').length;
  return (
    <section data-block="gate-shells" data-state={list.length ? undefined : 'empty'} aria-labelledby="sh-h" className="gp-sec">
      <h2 id="sh-h" className="text-base font-semibold">
        背景工作 <span className="text-muted-foreground tabular-nums">{(run ? run + ' 在跑 · ' : '') + (list.length - run) + ' 結束'}</span>
      </h2>
      {list.length === 0 ? (
        <p className="gp-help">{got.failed ? '讀不到背景工作；原因寫在上面的報告。' : '沒有背景工作。session 用 run_in_background 開的 shell 會列在這裡，連同 exit code。'}</p>
      ) : (
        <ul className="gp-ch-list">
          {list.slice(0, SHOWN).map((x) => {
            const t = x.startedAt ? Date.parse(x.startedAt) : NaN;
            return (
              <li key={x.id} className="gp-shell" data-state={x.state}>
                <span className="text-xs">{(x.state === 'running' ? '在跑' : '結束') + (x.code !== null && x.code !== undefined ? ' · exit ' + x.code : '')}</span>
                <span dir="auto" className="gp-ch-text" title={x.command}>{x.label || x.command}</span>
                <span className="gp-wrap text-xs text-muted-foreground">
                  <code className="font-mono">{x.id}</code>{Number.isFinite(t) ? ' · ' + Math.max(0, Math.round((now - t) / 60e3)) + ' 分' : ''}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > SHOWN && (
        <a href={hrefOf('work', id, 'trail')} className="inline-flex min-h-6 items-center self-start text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11">
          其餘 {list.length - SHOWN} 個在「經過」分頁
        </a>
      )}
    </section>
  );
}

/** survey 報告裡一條 TODO 的列（spec §12，mockup-F2.html 的 gate-todos）：結論在前，再來標題與 id。 */
export type GateTodo = { id: string | null; title: string; verdict: 'now' | 'user' | 'wait' | 'keep' | 'other'; word: string; note: string; group: string };
export type GateTodoGroup = { key: string; name: string; rows: GateTodo[] };
export type GateTodoList = { now: GateTodo[]; groups: GateTodoGroup[] };

/** survey 報告的段名到 station 的分組名（TodoPanel 的 SNAME 同一套字）。 */
const GROUP_NAME: Record<string, string> = { Ready: 'Ready', 'Needs a decision': '待決定', Blocked: '卡住', Watch: 'Watch' };
/** 每列最後一段的結論（lib/handoff.js DISPOSITIONS）到列上的字。 */
const VERDICTS = [['do now', 'now', '馬上做'], ['needs the user', 'user', '要你出手'], ['waiting on', 'wait', '等條件'], ['keep', 'keep', '留著看']] as const;
const bare = (s: string) => s.split('`').join('').trim();
const ROW = /^- ([a-z][a-z0-9-]*-\d+) (.+)$/;
const DO_NOW = /^- do now[：:]\s*(.+)$/;
const LEAD = /^([a-z][a-z0-9-]*-\d+) (.+)$/;

/** 一列 `- <id> <標題> — <證據> — <結論>`：等條件的說明是「等」加條件，其餘用結論括號裡的話，沒有括號就用證據。 */
function todoRowOf(line: string, group: string): GateTodo | null {
  const m = ROW.exec(line.trim());
  if (!m) return null;
  const parts = m[2].split(' — ');
  const last = parts.length > 1 ? parts[parts.length - 1].trim() : '';
  const v = VERDICTS.find(([k]) => last.startsWith(k));
  const paren = /（([^）]*)）\s*$/.exec(last);
  const note = v?.[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1] : bare(parts.slice(1, -1).join(' — '));
  return { id: m[1], title: bare(parts[0]), verdict: v ? v[1] : 'other', word: v ? v[2] : last || '沒寫結論', note, group };
}

/** survey 報告全文 → 這輪要帶的（do now 那一行，照它的順序）在上，其餘照報告的 `## ` 段分組；不是盤點的報告回 null。 */
export function gateTodosOf(text: string): GateTodoList | null {
  let group = '';
  let picks: string[] = [];
  const rows: GateTodo[] = [];
  for (const line of text.split(/\r?\n/)) {
    const h = /^## (.+?)\s*$/.exec(line);
    if (h) {
      group = h[1];
      continue;
    }
    const d = DO_NOW.exec(line.trim());
    if (d) {
      picks = d[1].split('；').map(bare).filter(Boolean);
      continue;
    }
    const r = group ? todoRowOf(line, group) : null;
    if (r) rows.push(r);
  }
  if (!rows.length && !picks.length) return null;
  // do now 行的每項以條目 id 開頭（pane-35）：先用 id 對列，再用整項當標題對，再用 id 後面的字對；同名兩列時後一列蓋掉前一列。
  const byId = new Map<string, GateTodo>(rows.map((r) => [r.id ?? '', r]));
  const byTitle = new Map<string, GateTodo>(rows.map((r) => [r.title, r]));
  // 對不上任何列的項照樣列出：開頭有 id 就留著 id，沒有就是 null。
  const now = picks.map((t): GateTodo => {
    const lead = LEAD.exec(t);
    const hit = (lead ? byId.get(lead[1]) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]) : undefined);
    if (hit) return hit;
    return { id: lead ? lead[1] : null, title: lead ? lead[2] : t, verdict: 'now', word: '馬上做', note: '', group: '' };
  });
  const taken = new Set(now);
  const groups: GateTodoGroup[] = [];
  for (const r of rows) {
    if (taken.has(r)) continue;
    let g = groups.find((x) => x.key === r.group);
    if (!g) groups.push((g = { key: r.group, name: GROUP_NAME[r.group] ?? r.group, rows: [] }));
    g.rows.push(r);
  }
  return { now, groups };
}

/** 結論字的樣子（mockup-F2.html 的 .mk-verdict）：馬上做是 sd-ok 的框，要你出手是實底，其餘灰框。 */
const GREY_TONE = 'text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]';
const VERDICT_TONE: Record<GateTodo['verdict'], string> = {
  now: 'font-semibold text-sd-ok shadow-[inset_0_0_0_1px_currentColor]',
  user: 'bg-muted font-semibold text-foreground',
  wait: GREY_TONE,
  keep: GREY_TONE,
  other: GREY_TONE,
};

function TodoRows({ rows, from, onOpen }: { rows: GateTodo[]; from: number; onOpen(i: number): void }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 border-t p-0">
      {rows.map((t, k) => (
        <li key={(t.id ?? t.title) + '@' + (from + k)} className="border-b">
          <button type="button" data-action="todo-open" data-index={from + k} data-todo={t.id ?? ''} data-verdict={t.verdict} onClick={() => onOpen(from + k)}
            className="grid min-h-11 w-full grid-cols-[max-content_minmax(0,1fr)_auto] items-start gap-x-4 p-2 text-start outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-12">
            <span className={'px-2 text-xs leading-6 whitespace-nowrap ' + VERDICT_TONE[t.verdict]}>{t.word}</span>
            <span className="flex min-w-0 flex-col gap-1">
              <span dir="auto" className="text-sm leading-relaxed [overflow-wrap:anywhere]">
                {t.title}{t.id && <span className="font-mono text-xs text-muted-foreground">（{t.id}）</span>}
              </span>
              {t.note && <span dir="auto" title={t.note} className="line-clamp-2 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{t.note}</span>}
            </span>
            <span aria-hidden="true" className="self-center text-muted-foreground">›</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** gate-todos 區塊：這輪要帶的攤開在上，其他看過的照分組收在 <details> 裡；列的 data-index 是攤平後的位置。 */
export function GateTodos({ list, onOpen }: { list: GateTodoList; onOpen(i: number): void }) {
  const others = list.groups.reduce((n, g) => n + g.rows.length, 0);
  const starts = list.groups.map((_, i) => list.now.length + list.groups.slice(0, i).reduce((n, g) => n + g.rows.length, 0));
  return (
    <section data-block="gate-todos" aria-labelledby="gt-h" className="gp-sec">
      <h2 id="gt-h" className="text-lg font-semibold">本輪盤點的 TODO</h2>
      <p className="text-sm leading-relaxed">
        <b className="text-xl font-semibold tabular-nums">{list.now.length}</b> 條這輪要帶
        {others > 0 && <>，另外看過 <b className="font-semibold tabular-nums">{others}</b> 條，依分組收在下面</>}
      </p>
      <h3 className="text-sm font-semibold">這輪要帶的</h3>
      {list.now.length ? <TodoRows rows={list.now} from={0} onOpen={onOpen} /> : <p className="gp-help">survey 這輪沒有判為 do now 的條目。</p>}
      {list.groups.map((g, i) => (
        <details key={g.key} data-block="gate-todo-group" data-group={g.key}>
          <summary className="gp-sum">{g.name} <span className="tabular-nums">{g.rows.length}</span> 條</summary>
          <TodoRows rows={g.rows} from={starts[i]} onOpen={onOpen} />
        </details>
      ))}
    </section>
  );
}

/** 清單的先後：這輪要帶的，接著各分組；上一條／下一條照這個走。 */
export const flatTodos = (l: GateTodoList): GateTodo[] => [...l.now, ...l.groups.flatMap((g) => g.rows)];

type TodoFolder = { pkey: string; folder: string | null; open?: TodoEntry[] };

/** station-data 的 projects[].todos（lib/station.js todoOf，Work.tsx todosOf 讀的同一份）裡這個 id 的那一條與它的資料夾；只看這個 session 的專案。 */
export function todoHitOf(data: StationData | null | undefined, pkey: string | undefined, id: string | null): { entry: TodoEntry; folder: string | null } | null {
  if (!id) return null;
  const raw = (data as { projects?: unknown } | null | undefined)?.projects;
  for (const p of Array.isArray(raw) ? (raw as { todos?: TodoFolder[] }[]) : []) {
    for (const t of p.todos ?? []) {
      if (!t || (pkey && t.pkey !== pkey)) continue;
      const entry = (t.open ?? []).find((x) => x.id === id);
      if (entry) return { entry, folder: t.folder ?? null };
    }
  }
  return null;
}

/** 清單與面板輪流佔同一格（mockup-F2.html：點一條之後中間換成 TodoPanel）：「關閉面板」不換網址，回到清單並把焦點放回那一列。 */
function GateTodoArea({ list, data, pkey, closeHref }: { list: GateTodoList; data: StationData | null | undefined; pkey?: string; closeHref: string }) {
  const flat = flatTodos(list);
  const [open, setOpen] = useState<number | null>(null);
  const back = useRef<number | null>(null);
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open !== null || back.current === null) return;
    const el = area.current?.querySelector<HTMLElement>('[data-action="todo-open"][data-index="' + back.current + '"]');
    // GateTodos 重新掛上時每個分組都是收著的；焦點要落在看得到的列上，先把它所在的分組打開。
    const group = el?.closest('details');
    if (group) group.open = true;
    el?.focus();
    back.current = null;
  }, [open]);
  const row = open === null ? null : flat[open] ?? null;
  // 清單縮短後 open 可能指到不存在的列：放掉它，免得清單再長回來時面板自己跳出來。
  useEffect(() => { if (open !== null && !flat[open]) setOpen(null); }, [open, flat.length]);
  const hit = row ? todoHitOf(data, pkey, row.id) : null;
  return (
    <div ref={area} className="flex min-w-0 flex-col"
      onClickCapture={(e) => {
        // TodoPanel 的「關閉面板」與空狀態的「回 TODO 清單」都是 close-todo 的連結；在這裡收起面板，href 只留給另開分頁。
        if (!(e.target as HTMLElement).closest('[data-action="close-todo"]')) return;
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        back.current = open;
        setOpen(null);
      }}>
      {row && open !== null ? (
        <TodoPanel id={row.id ?? row.title} entry={hit?.entry ?? null} folder={hit?.folder ?? null} closeHref={closeHref}
          index={open + 1} count={flat.length} onStep={(d) => setOpen((i) => (i === null ? i : Math.min(flat.length - 1, Math.max(0, i + d))))} />
      ) : (
        <GateTodos list={list} onOpen={setOpen} />
      )}
    </div>
  );
}

type Rec = {
  lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};
type RecCtor = new () => Rec;
const recognizer = (): RecCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** 用講的：只把聽到的字填進答案欄，不送出；再按一次停止（gate-frame.js micToggle 的同一套）。 */
function useMic(free: string, setFree: Dispatch<SetStateAction<string>>) {
  const rec = useRef<Rec | null>(null);
  const [on, setOn] = useState(false);
  const [say, setSay] = useState('');
  useEffect(() => () => rec.current?.stop(), []);
  const Ctor = recognizer();
  const toggle = () => {
    if (rec.current) return rec.current.stop();
    if (!Ctor) return;
    const r = new Ctor();
    const typed = free.split('\n').filter((l) => !MARKED.test(l)).join('\n');
    const base = typed ? typed.replace(/\s*$/, ' ') : '';
    let failed = false;
    Object.assign(r, { lang: 'zh-TW', interimResults: true, continuous: true });
    // 錄音中白板可能又標記了節點：聽到的字只換掉自己打的那段，「標記：」那一行照目前的留著。
    r.onresult = (e) => setFree((f) => [base + Array.from(e.results, (x) => x[0].transcript).join(''), ...f.split('\n').filter((l) => MARKED.test(l))].filter(Boolean).join('\n'));
    r.onerror = (e) => {
      failed = true;
      setSay(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? '沒有麥克風權限：到瀏覽器設定允許' : '沒聽清楚：再按一次麥克風');
    };
    r.onend = () => {
      rec.current = null;
      setOn(false);
      if (!failed) setSay('聽好了：可以改字，按送出才會送');
    };
    rec.current = r;
    setOn(true);
    setSay('');
    r.start();
  };
  return { ok: Ctor !== null, on, say, toggle };
}

/** 工作 › Gate 分頁（spec §3）：站報告、選項 1–9、自由輸入＋麥克風、Ctrl+Enter、送出可復原、背景工作、白板。
 *  head 只給舊的整頁 GatePage 用：分頁上面已經有 F1 的任務卡，不再畫麵包屑與標題。 */
export function GateTab({ s, p, head = false }: { s: Session; p: PageProps; head?: boolean }) {
  const g = s as GateSession;
  // hook 收下答案後 gateAt 會清掉；key 留在最後一個 gateAt 上，扣住中的送出與復原後的回答卡才不會被換掉重來。
  const last = useRef({ id: '', at: '' });
  if (g.gateAt) last.current = { id: g.id, at: String(g.gateAt) };
  return <GateScreen key={g.id + '@' + (last.current.id === g.id ? last.current.at : '')} s={g} data={p.data} now={p.now} nonce={p.data?.nonce} reload={p.reload} go={p.go} head={head} />;
}

export function GatePage(p: PageProps) {
  const { data, load, route } = p;
  const id = route.parts[0] ?? '';
  const s = data?.sessions.find((x) => x.id === id);
  if (s) return <GateTab s={s} p={p} head />;
  if (!data && load.loading) {
    return (
      <div data-block="gate-page" data-state="loading" aria-busy="true" className="gp-page">
        <div className="h-40 rounded-lg bg-muted motion-safe:animate-pulse" />
        <span className="sr-only">讀取中</span>
      </div>
    );
  }
  if (!data && load.error) {
    return (
      <div data-block="gate-page" data-state="error" role="alert" className="gp-page">
        <p className="font-medium">{load.error.why}</p>
        <p className="text-sm text-muted-foreground">{load.error.next}</p>
      </div>
    );
  }
  return (
    <div data-block="gate-page" data-state="empty" className="gp-page">
      <h1 className="text-xl font-semibold">找不到這個 session</h1>
      <p className="text-sm text-muted-foreground">
        registry 裡沒有 {id.slice(0, 8)}；可能已經清掉了。回 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('work')}>工作</a> 的 Sessions 找最近的。
      </p>
    </div>
  );
}

function GateScreen({ s, data, now, nonce, reload, go, head }: { s: GateSession; data?: StationData | null; now: number; nonce?: string; reload(): void; go(hash: string): void; head: boolean }) {
  const gate = gateOf([s], s.id, now);
  const qs = gate ? gate.questions : [];
  const waiting = isWaiting(s);
  const [picks, setPicks] = useState<Picks>(() => Object.fromEntries(qs.map((q, i) => [i, q.multiSelect ? [] : optionsOf(q).slice(0, 1).map((o) => o.label)])));
  const [free, setFree] = useState('');
  const [changes, setChanges] = useState<BoardChange[]>([]);
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ why: string; next: string } | null>(null);
  const mic = useMic(free, setFree);
  const got = useDetail(s.id);
  // spec §12：只有 survey 的報告才有這輪的 TODO 清單；報告全文由 lib/gatereport.js read 帶來。
  const rep = got.detail?.gate;
  const history = historyOf(got.detail);
  const todos = rep?.stage === 'survey' && rep.text ? gateTodosOf(rep.text) : null;

  useEffect(() => setFree((f) => markLine(f, changes.filter((c) => c.kind === MARK_KIND))), [changes]);

  const answers = answersOf(qs, picks, free);
  const short = shortOf(qs, picks);
  const send = () => {
    if (!gate || !answers || sending) return;
    const key = heldKey(s);
    setRefusal(null);
    setSending(true);
    sendHeld({ gate, answers, short, nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') {
          holdGate(key);
          toast.custom((t) => (
            <HeldToast short={short} task={s.task ?? null} seconds={HOLD_MS / 1000}
              onUndo={() => {
                if (p.cancel && p.cancel()) {
                  releaseGate(key);
                  setSending(false);
                  go(hrefOf('work', s.id, 'gate'));
                } else toast.info('「' + short + '」已經送出，收不回來', { description: '扣住的 ' + HOLD_MS / 1000 + ' 秒已過；送到或被拒會再通知' });
                toast.dismiss(t);
              }}
              onDismiss={() => toast.dismiss(t)} />
          ), { duration: HOLD_MS });
          go(hrefOf('now'));
        } else if (kind === 'sent') {
          toast.success('「' + short + '」送到了', { description: (s.task || s.id.slice(0, 8)) + ' 會接著做' });
          reload();
        } else {
          releaseGate(key);
          setSending(false);
          setRefusal({ why: p.why ?? '沒有送出', next: p.next ?? '' });
          toast.error(p.why ?? '沒有送出', { description: p.next });
        }
      },
    });
  };
  const pick = (qi: number, label: string, multi: boolean, on: boolean) =>
    setPicks((p) => ({ ...p, [qi]: !multi ? [label] : on ? [...(p[qi] ?? []), label] : (p[qi] ?? []).filter((l) => l !== label) }));
  const single = qs.length === 1 && !qs[0].multiSelect ? optionsOf(qs[0]) : [];
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      return send();
    }
    if (e.ctrlKey || e.metaKey || e.altKey || !single.length || sending) return;
    if ((e.target as HTMLElement).closest('textarea, select, input:not([type=radio]):not([type=checkbox]), [data-block="board-pane"]')) return;
    const o = /^[1-9]$/.test(e.key) ? single[Number(e.key) - 1] : undefined;
    if (o) {
      e.preventDefault();
      pick(0, o.label, false, true);
    }
  };

  // lib/gateboard.js writes the stage's own board as `gate`; listBoards sorts by
  // name, so it is looked for by name. A task with none keeps the first board,
  // and design's own boards stay listed beside it.
  const board = (s.boards?.find((b) => b.name === 'gate') ?? s.boards?.[0])?.name;
  const readOnly = !waiting || sending;
  const form = gate && (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="gp-badge"><CirclePause aria-hidden="true" className="size-4" />等你回答</span>
          {gate.route && <span className="font-medium">{gate.route}</span>}
          {gate.waited && <span className="text-muted-foreground">{gate.waited}</span>}
        </div>
        <h2 id="gate-h" dir="auto" className="text-lg font-semibold">{qs.length === 1 ? qs[0].question : qs.length + ' 個問題，每題都要答'}</h2>
      </header>
      {refusal && (
        <div role="alert" data-state="error" className="gp-refused">
          <p className="font-medium">{refusal.why}</p>
          <p className="text-muted-foreground">{refusal.next}</p>
        </div>
      )}
      {qs.map((q, qi) => (
        <fieldset key={q.question} className="flex flex-col gap-2">
          <legend dir="auto" className={qs.length === 1 ? 'sr-only' : 'mb-2 font-medium'}>
            {qs.length === 1 ? '選一個答案' : q.question}
            {q.multiSelect && <span className="gp-many">可以選幾個</span>}
          </legend>
          {optionsOf(q).map((o) => (
            <label key={o.label} className="gp-opt">
              <input type={q.multiSelect ? 'checkbox' : 'radio'} name={'q' + qi} value={o.label} checked={(picks[qi] ?? []).includes(o.label)}
                onChange={(e) => pick(qi, o.label, Boolean(q.multiSelect), e.target.checked)} />
              <span className="gp-mark" data-kind={q.multiSelect ? 'box' : 'dot'} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span dir="auto" className="font-medium">{o.label}</span>
                {o.description && <span dir="auto" className="text-sm text-muted-foreground">{o.description}</span>}
              </span>
              {single.length > 0 && <kbd className="gp-kbd">{o.n}</kbd>}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="flex flex-col gap-2">
        <label htmlFor="gq-free" className="text-sm font-medium">或寫自己的答案</label>
        <textarea id="gq-free" rows={3} dir="auto" aria-describedby="gq-free-h" className="gp-free-t" value={free} onChange={(e) => setFree(e.target.value)} />
        <div className="flex items-start gap-4">
          <p id="gq-free-h" className="gp-help flex-1">沒選選項時這段就是答案；選了選項，這段附在它後面。標記節點時「標記：」那一行會自己更新。</p>
          {mic.ok && (
            <Button type="button" variant="outline" data-action="mic" aria-pressed={mic.on} className="gp-mic pointer-coarse:min-h-11" onClick={mic.toggle}>
              <Mic aria-hidden="true" />
              <span>{mic.on ? '錄音中，按一下停止' : '用講的'}</span>
            </Button>
          )}
        </div>
        {mic.ok && <p role="status" className="gp-help">{mic.say}</p>}
      </div>
      <footer className="gp-foot">
        <p id="gq-attach" className="gp-attach">
          {changes.length ? <>連同 <b className="tabular-nums">{changes.length}</b> 個白板改動一起送出</> : '白板沒有改動，只送出答案'}
        </p>
        <span className="text-xs text-muted-foreground">{single.length ? '1–' + Math.min(9, single.length) + ' 選擇 · ' : ''}Ctrl/⌘+Enter 送出</span>
        <span className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="pointer-coarse:min-h-11"><a href={hrefOf('now')} data-action="gate-cancel">取消</a></Button>
          <Button data-action="answer-send" aria-describedby="gq-attach" disabled={!answers || sending} onClick={send} className="min-w-0 whitespace-normal pointer-coarse:min-h-11">
            {!answers ? '每一題選一個答案才能送出' : qs.length === 1 ? '送出「' + short + '」' : '送出 ' + qs.length + ' 個答案'}
          </Button>
        </span>
      </footer>
    </>
  );

  return (
    // 整頁靠 App 外殼的 p-4 md:p-8 留邊；工作 › Gate 分頁的容器沒有內距，邊要自己留。
    <div data-block="gate-page" className={head ? 'gp-page' : 'gp-page px-4'} onKeyDown={onKey}>
      <div className="gp-grid">
        <div className="gp-work">
          {head && <GateHead s={s} waiting={waiting} />}
          {todos && <GateTodoArea list={todos} data={data} pkey={(s as { pkey?: string }).pkey} closeHref={head ? hrefOf('gate', s.id) : hrefOf('work', s.id, 'gate')} />}
          {board ? (
            <Board src={'/station/board/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(board) + '.json'} readOnly={readOnly} onChange={setChanges} />
          ) : (
            <section data-block="board-pane" data-state="empty" className="gp-sec">
              <h2 className="text-lg font-semibold">白板</h2>
              <p className="gp-help">這個任務還沒有白板。session 在 build 目錄寫出 .board 檔之後，圖會畫在這裡；關卡停著時可以直接改，改動跟著答案送出。</p>
            </section>
          )}
          <GateReport got={got} />
        </div>
        <aside className="gp-rail" aria-label="回答關卡">
          <section data-block="gate-card" data-state={sending ? 'sent' : gate ? undefined : waiting ? 'elsewhere' : 'idle'} aria-labelledby="gate-h" className="gp-card">
            {form || <NoAnswer waiting={waiting} id={s.id} />}
          </section>
          {history && <GateHistory rows={history} />}
          <ChangeList changes={changes} sent={sending} />
          <GateShells got={got} id={s.id} now={now} />
        </aside>
      </div>
    </div>
  );
}

function GateHead({ s, waiting }: { s: GateSession; waiting: boolean }) {
  const task = s.task || '（未命名）';
  const crumb = 'inline-flex min-h-6 items-center hover:underline pointer-coarse:min-h-11';
  return (
    <section data-block="gate-head" aria-labelledby="gp-title" className="flex flex-col gap-4">
      <nav aria-label="位置" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <a href={hrefOf('now')} className={crumb}>現在</a><span aria-hidden="true">›</span>
        <a href={hrefOf('work', s.id)} dir="auto" className={crumb}>{task}</a><span aria-hidden="true">›</span>
        <span aria-current="page">關卡</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 id="gp-title" dir="auto" className="text-xl font-semibold">{task}</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {s.project && <span dir="auto" className="bg-muted px-2">{s.project}</span>}
            <code className="font-mono text-xs">{s.id.slice(0, 8)}</code>
            {s.stage && <span>{s.stage + (s.step && s.steps ? ' ' + s.step + '/' + s.steps : '') + (waiting ? ' · 停在關卡' : '')}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline"><a href={hrefOf('work', s.id)}><ArrowLeft aria-hidden="true" />回工作</a></Button>
          <Button asChild variant="ghost"><a href={hrefOf('work', s.id, 'chat')}>看對話</a></Button>
        </div>
      </div>
    </section>
  );
}

function NoAnswer({ waiting, id }: { waiting: boolean; id: string }) {
  if (waiting) {
    return (
      <>
        <span className="gp-badge"><CirclePause aria-hidden="true" className="size-4" />等你回答</span>
        <h2 id="gate-h" className="text-lg font-semibold">這個關卡在 Claude Desktop 回答</h2>
        <p className="gp-help">hook 沒把題目交給 station，這頁只讓你看清楚要核准什麼。白板照樣能改，改動會在你回答時附上。</p>
      </>
    );
  }
  return (
    <>
      <h2 id="gate-h" className="text-lg font-semibold">這個 session 現在沒有停在關卡</h2>
      <p className="gp-help">白板是唯讀的。看 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('work', id, 'trail')}>經過</a> 它在做什麼。</p>
    </>
  );
}

function ChangeList({ changes, sent }: { changes: BoardChange[]; sent: boolean }) {
  return (
    <section data-block="board-changes" aria-labelledby="ch-h" className="gp-sec">
      <h2 id="ch-h" className="text-base font-semibold">
        {sent ? '已隨答案送出的白板改動' : '隨答案附上的白板改動'} <span className="text-muted-foreground tabular-nums">{changes.length}</span>
      </h2>
      {changes.length ? (
        <ol className="gp-ch-list">
          {changes.map((c, i) => (
            <li key={i} className="gp-ch" data-kind={c.kind}>
              <span className="gp-ch-kind">{c.kind === MARK_KIND ? '標記' : '改動'}</span>
              <span dir="auto" className="gp-ch-text">{c.node}：{c.text}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="gp-help">還沒改這張白板。用白板的工具改圖或標記節點，改動會列在這裡，送出答案時一併附上；要撤回用白板上的「復原」。</p>
      )}
    </section>
  );
}

registerWorkTab({ key: 'gate', icon: CirclePause, label: 'Gate', render: (s, p) => <GateTab s={s} p={p} /> });
