// station-ui/src/lib/detail.ts — 一個 session 的詳情：lib/detail.js extract() 的回傳，加上 lib/station.js serializeDetail
// 補的 tasks、states、since、gate、shells。舊頁把它當 window.STATION_DETAIL[id] 讀（assets/station/list-state.js:13,39）。
// 這裡是型別，與把它算成分頁列的純函式；每個數字在這裡捨入一次，畫面只相加。舊 VERSION 的快取可能少欄位，陣列一律 `|| []`。

import { usd } from './model.js';

export type Tokens = { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number };
export type DayRow = { day: string | null; stage: string | null; model: string | null; who: 'main' | 'agent' | 'workflow'; type: string | null; task?: string; tokens: Tokens; cost: Tokens | null; usd: number | null; estimated: boolean };
export type SeqStep = { stage: string; at: number; source: 'cmd' | 'moves' | 'clock' };
export type GateWait = { askedAt: number; answeredAt: number; stage: string | null };
export type Point = { n: number; t: number; y: number; model: string | null; usd?: number };
export type Dispatch = { key: string; turn: number | null; surface: 'agent' | 'agents' | 'workflow'; text: string; agentType: string | null; alias: string | null; out: number | null; back: number | null; ret: number | null; launch: number; run: string | null; agentId: string | null; ids: string[]; phases: string[] };
export type AgentRow = { id: string; surface: 'agent' | 'agents' | 'workflow'; disp: number | null; turn: number | null; label: string; agentType: string | null; alias: string | null; phase: string | null; parent: string | null; requests: number; model: string | null; tokens: number; peak: number; durMs: number; from: number | null; to: number | null; usd: number; unpriced: string[]; estimated: string[]; cost: Tokens | null; c: number; k: number; s: number };
export type Step = { k: 'read' | 'edit' | 'cmd' | 'find' | 'other'; f?: string; c?: string; n?: string; r?: string; w?: boolean; p?: boolean };
export type Steps = { steps: Step[]; open?: boolean; lastAt?: number | null; cur?: { t: number | null } | null; prompt?: string; promptLen?: number; droppedN?: number; dropped?: Record<string, number> };
export type GateQA = { q: string; a: string | null; own: boolean; labels: string[] };
export type DetailEvent =
  | { t: number | null; kind: 'prompt'; text: string; cmd?: string | null }
  | { t: number | null; kind: 'gate'; turn: number | null; askedAt: number | null; qs: GateQA[] }
  | { t: number | null; kind: 'stage'; turn: number | null; verb: string; stage: string | null; text: string }
  | { t: number | null; kind: 'out'; disp: number; turn: number | null; surface: string; text: string; agentType: string | null; alias: string | null }
  | { t: number | null; kind: 'back'; disp: number; ret: number | null; text: string }
  | { t: number | null; kind: 'edit'; turn: number | null; files: { f: string; n: number }[] }
  | { t: number | null; kind: 'commit'; turn: number | null; sha: string; text: string }
  | { t: number | null; kind: 'test'; text: string };
export type AgentState = 'running' | 'done' | 'lost';
export type Detail = {
  v: number; sessionId: string; project: string; day: string | null; class: string; route: string[]; stage: string;
  model: string | null; effort: string | null; requests: number; wakes: number; ownUsd: number; agentUsd: number; usd: number;
  unpriced: string[]; estimated: string[]; days: DayRow[]; spans: { day: string; stage: string | null; who: string; ms: number }[];
  waits: GateWait[]; segments: unknown[]; bins: [number, number][];
  loops: { stage: string | null; turns: number; over: number; overUsd: number; estimated: boolean }[];
  points: Point[]; noTime: number; compacts: { n: number | null; t: number | null; pre: number | null; post: number | null; trigger: string | null }[];
  peak: number; peakN: number | null; rises: unknown[]; marks: unknown[]; seq: SeqStep[]; seqSource: string | null; backs: unknown[]; backtracks: number;
  dispatches: Dispatch[]; rows: AgentRow[]; runs: { agents: number }[]; agentCents: number;
  agentsTotal: { cents: number; tokens: number; wallMs: number; agents: number };
  events: DetailEvent[]; evTotal: number; dropped: number; steps: Record<string, Steps>; key?: string; at?: number;
  tasks: unknown[]; states: Record<string, AgentState>; since: number | null; gate: unknown; shells: unknown[];
};
/** GET /station/talk/<id> 的一頁（lib/conversation.js pageOf）。 */
export type TalkTurn = { kind: 'user' | 'claude' | 'interrupt' | 'compact' | 'summary' | 'act'; at: string | null; text: string; preTokens?: number | null };
export type TalkPage = { total: number; from: number; counts: { user: number; claude: number; compact: number }; skipped: Record<string, number>; turns: TalkTurn[] };

export const detailUrl = (id: string) => '/station/detail/' + encodeURIComponent(id) + '.js';

/** station/detail/<id>.js 的文字（serializeDetail 寫的兩行）→ 這個 id 的詳情；不是那個形狀就 null。 */
export function detailOf(text: string, id: string): Detail | null {
  const head = 'window.STATION_DETAIL[' + JSON.stringify(id) + '] = ';
  const s = String(text || '');
  const at = s.indexOf(head);
  if (at < 0) return null;
  try {
    const v: unknown = JSON.parse(s.slice(at + head.length).trim().replace(/;\s*$/, ''));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Detail) : null;
  } catch {
    return null;
  }
}

/** 什麼都沒有的詳情：測試的底，也是 B1 在讀到之前可以放的值。 */
export function blankDetail(sessionId: string): Detail {
  return {
    v: 13, sessionId, project: '', day: null, class: '', route: [], stage: '', model: null, effort: null, requests: 0, wakes: 0,
    ownUsd: 0, agentUsd: 0, usd: 0, unpriced: [], estimated: [], days: [], spans: [], waits: [], segments: [], bins: [], loops: [],
    points: [], noTime: 0, compacts: [], peak: 0, peakN: null, rises: [], marks: [], seq: [], seqSource: null, backs: [], backtracks: 0,
    dispatches: [], rows: [], runs: [], agentCents: 0, agentsTotal: { cents: 0, tokens: 0, wallMs: 0, agents: 0 },
    events: [], evTotal: 0, dropped: 0, steps: {}, tasks: [], states: {}, since: null, gate: null, shells: [],
  };
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function clockText(ms: number | null): string | null {
  if (!num(ms)) return null;
  const d = new Date(ms);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

/** 9 秒、2 分 49 秒（十分鐘內帶秒）、19 分、1 小時 6 分。 */
export function took(ms: number | null): string | null {
  if (!num(ms) || ms < 0) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return s + ' 秒';
  const m = Math.floor(s / 60);
  if (m < 10) return m + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '');
  if (m < 60) return m + ' 分';
  return Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
}

export const money: (n: number | null | undefined) => string | null = usd;
export const dollars = (cents: number) => '$' + (cents / 100).toFixed(2);

/** claude-opus-5-5 → opus 5.5；結尾的日期不算版本。 */
export function modelLabel(id: string | null): string | null {
  if (!id) return null;
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id);
  return m ? m[1] + ' ' + m[2] + (m[3] ? '.' + m[3] : '') : id.replace(/^claude-/, '');
}

/** 某個時刻所在的 stage：seq 裡不晚於它的最後一步（lib/detail.js stageWhen）。 */
export function stageAt(seq: SeqStep[] | undefined, t: number | null): string | null {
  let st: string | null = null;
  if (!num(t)) return st;
  for (const s of seq || []) if (s.at <= t) st = s.stage;
  return st;
}

export type TimelineKind = 'start' | 'agent' | 'back' | 'gate' | 'prompt' | 'commit' | 'edit' | 'test';
export type TimelineRow = { key: string; kind: TimelineKind; time: string | null; stage: string | null; text: string; took: string | null; usd: string | null };
const KIND: Record<DetailEvent['kind'], TimelineKind> = { stage: 'start', out: 'agent', back: 'back', gate: 'gate', prompt: 'prompt', commit: 'commit', edit: 'edit', test: 'test' };

/** 經過分頁：一個事件一列。stage 列跑到下一個 stage 或最後一個 request，花費只記在那個 stage 第一次出現的列。 */
export function timelineRows(d: Detail, now: number): TimelineRow[] {
  const events = d.events || [];
  const lastAt = (d.points || []).reduce<number | null>((m, p) => (num(p.t) && (m === null || p.t > m) ? p.t : m), null);
  const paid = new Set<string>();
  const cents = stageCents(d);
  const stageUsd = (st: string | null) => {
    if (paid.has(String(st))) return null;
    paid.add(String(st));
    const total = cents.get(st)?.total;
    return total ? dollars(total) : null;
  };
  return events.map((e, i): TimelineRow => {
    const base = { key: e.kind + '-' + i, kind: KIND[e.kind], time: clockText(e.t), stage: e.kind === 'stage' && e.stage ? e.stage : stageAt(d.seq, e.t), took: null, usd: null };
    if (e.kind === 'stage') {
      const next = events.slice(i + 1).find((x) => x.kind === 'stage' && num(x.t));
      const end = next ? next.t : lastAt;
      return { ...base, text: e.stage ? '開始 ' + e.stage : '改 route', took: num(e.t) && num(end) ? took(end - e.t) : null, usd: stageUsd(e.stage) };
    }
    if (e.kind === 'out') {
      const disp = (d.dispatches || [])[e.disp];
      const back = disp && num(disp.back) ? disp.back : null;
      const kids = (d.rows || []).filter((r) => r.disp === e.disp);
      const who = [e.agentType, e.alias].filter(Boolean).join(' · ');
      const span = num(e.t) ? (back !== null ? took(back - e.t) : '進行中 ' + (took(now - e.t) ?? '')) : null;
      return { ...base, text: '派出 ' + e.text + (who ? ' · ' + who : ''), took: span, usd: kids.length ? dollars(kids.reduce((n, r) => n + Math.round((r.usd || 0) * 100), 0)) : null };
    }
    if (e.kind === 'back') return { ...base, text: '回來 ' + e.text + (num(e.ret) ? ' · 回傳 ' + e.ret.toLocaleString('en-US') + ' 字元' : '') };
    if (e.kind === 'gate') {
      const q = e.qs[0];
      const text = '關卡' + (q ? '「' + q.q + '」：你選了 ' + (q.a === null ? '（沒有答案）' : q.a) : '') + (e.qs.length > 1 ? '（共 ' + e.qs.length + ' 題）' : '');
      return { ...base, text, took: num(e.t) && num(e.askedAt) && e.t >= e.askedAt ? '等了 ' + took(e.t - e.askedAt) : null };
    }
    if (e.kind === 'prompt') return { ...base, text: '你：' + e.text };
    if (e.kind === 'commit') return { ...base, text: 'commit ' + e.sha + ' ' + e.text };
    if (e.kind === 'edit') return { ...base, text: '改了 ' + e.files.length + ' 個檔：' + e.files.map((f) => f.f).join('、') };
    return { ...base, text: e.text };
  });
}

/** 一站的花費，單位是分：main 與 agent 各捨入一次，total 是兩者相加。 */
export type CostStage = { stage: string | null; main: number; agent: number; total: number };
export type Cost = { priced: boolean; total: number; main: number; agent: number; estimated: boolean; compacts: number; unpriced: string[]; stages: CostStage[] };

/** days 依 stage 加總成分（workflow 算派工）：經過與花費兩個分頁的 stage 金額都從這裡來，才不會一邊先捨入一邊後捨入。 */
function stageCents(d: Detail): Map<string | null, CostStage> {
  const by = new Map<string | null, { main: number; agent: number }>();
  for (const r of d.days || []) {
    if (!num(r.usd)) continue;
    const g = by.get(r.stage) ?? { main: 0, agent: 0 };
    if (r.who === 'main') g.main += r.usd;
    else g.agent += r.usd;
    by.set(r.stage, g);
  }
  return new Map([...by].map(([stage, g]) => {
    const main = Math.round(g.main * 100);
    const agent = Math.round(g.agent * 100);
    return [stage, { stage, main, agent, total: main + agent }];
  }));
}

/** 花費分頁：stageCents 依 route 排，第一步之前在最前；合計是各列相加。 */
export function costByStage(d: Detail): Cost {
  const estimated = (d.days || []).some((r) => num(r.usd) && r.usd && r.estimated);
  const route = d.route || [];
  const rank = (s: string | null) => (s === null ? -1 : route.indexOf(s) < 0 ? route.length : route.indexOf(s));
  const stages = [...stageCents(d).values()].sort((a, b) => rank(a.stage) - rank(b.stage));
  const sum = (f: (g: CostStage) => number) => stages.reduce((n, g) => n + f(g), 0);
  return { priced: stages.length > 0, total: sum((g) => g.total), main: sum((g) => g.main), agent: sum((g) => g.agent), estimated, compacts: (d.compacts || []).length, unpriced: d.unpriced || [], stages };
}

export type AgentView = { id: string; label: string; role: string; model: string | null; stage: string | null; state: AgentState; from: number | null; took: string | null; usd: string | null; unpriced: string[]; steps: Step[]; prompt: string | null; more: number; dropped: Record<string, number> };
const RANK: Record<AgentState, number> = { running: 0, lost: 1, done: 2 };

/** 派工分頁：一個 agent 一列，在跑的在前，其餘新的在前；狀態是伺服端 statesOf 的讀法，沒有就是 done。 */
export function agentViews(d: Detail, now: number): AgentView[] {
  return (d.rows || []).map((r): AgentView => {
    const state = (d.states && d.states[r.id]) || 'done';
    const st = d.steps ? d.steps[r.id] : undefined;
    const unpriced = r.unpriced || [];
    return {
      id: r.id, label: r.label || r.id.slice(0, 8), role: r.agentType || r.surface, model: modelLabel(r.model || r.alias),
      stage: stageAt(d.seq, r.from), state, from: r.from,
      took: state === 'running' && num(r.from) ? took(now - r.from) : took(r.durMs),
      usd: r.usd ? money(r.usd) : null, unpriced,
      steps: st ? st.steps || [] : [], prompt: st && typeof st.prompt === 'string' ? st.prompt : null, more: st ? st.droppedN || 0 : 0, dropped: (st && st.dropped) || {},
    };
  }).sort((a, b) => RANK[a.state] - RANK[b.state] || (b.from ?? 0) - (a.from ?? 0));
}

export type TalkItem = { key: string; kind: 'you' | 'gate' | 'sep'; time: string | null; text: string };

/** 對話分頁在沒有 /station/talk 那一頁時畫的：你下的提示、stage 分隔、每一題關卡與你的答案。 */
export function talkOutline(d: Detail): TalkItem[] {
  return (d.events || []).flatMap((e, i): TalkItem[] => {
    const time = clockText(e.t);
    const key = e.kind + '-' + i;
    if (e.kind === 'prompt') return [{ key, kind: 'you', time, text: e.text }];
    if (e.kind === 'stage' && e.stage) return [{ key, kind: 'sep', time, text: e.stage }];
    if (e.kind === 'gate') return e.qs.map((q, j) => ({ key: key + '-' + j, kind: 'gate' as const, time, text: q.q + ' → ' + (q.a === null ? '（沒有答案）' : q.a) }));
    return [];
  });
}
