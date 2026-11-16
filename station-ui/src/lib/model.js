// station-ui/src/lib/model.js — v2 讀 window.STATION（lib/station.js serialize() 寫的那份）的純函式。
// tests/station-v2-model.test.js 直接 import 這個檔；React 元件只讀這裡算好的形狀。

/**
 * @typedef {{ label: string, description?: string }} Option
 * @typedef {{ question: string, header?: string, options: Option[], multiSelect?: boolean }} Question
 * @typedef {{ id: string, root: string, project?: string, task?: string|null, state?: string,
 *   stage?: string|null, step?: number|null, steps?: number|null, updated?: string|number|null,
 *   gateAt?: number|null, running?: number|null, pending?: { questions: Question[] }|null,
 *   days?: { day: string|null, usd: number|null, who?: string }[]|null, route?: string[]|null,
 *   usd?: number|null, agentUsd?: number|null, accountId?: string|null }} Session
 * @typedef {{ label: string, recommended: boolean }} CardOption
 * @typedef {{ header: string|null, question: string, options: CardOption[] }} CardQuestion
 * @typedef {{ id: string, root: string, project: string|null, task: string|null, route: string|null,
 *   question: string|null, recommended: string|null, optionCount: number, answerable: boolean, waitedMs: number|null,
 *   waited: string|null, stage: string|null, step: number|null, steps: number|null,
 *   questions: CardQuestion[], stages: string[], cur: number, cost: number|null, account: string|null }} WaitingCard
 * @typedef {{ id: string, n: number }} AccountCount
 * @typedef {{ version: string|null, scanned: string|null, prices: string|null, registries: number|null,
 *   sessions: number|null, configDir: string|null }} Footer
 * @typedef {{ id: string, project: string|null, task: string|null, stage: string|null, step: number|null,
 *   steps: number|null, agents: number|null, last: string|null, at: number|null }} RunningRow
 * @typedef {{ count: number, last: string|null }} Stopped
 * @typedef {{ total: number|null, main: number|null, agents: number|null,
 *   top: { id: string, task: string|null, usd: number }[] }} SpendToday
 * @typedef {{ id: string, root: string, project: string|null, task: string|null, route: string|null,
 *   waited: string|null, questions: Question[] }} Gate
 */

const PREFIX = 'window.STATION = ';
const MIN = 60e3;

/** station-data.js 的文字 → 它指派給 window.STATION 的物件；不是那個形狀就 null。 */
export function parseStation(text) {
  const s = String(text || '').trim();
  if (!s.startsWith(PREFIX)) return null;
  try {
    const v = JSON.parse(s.slice(PREFIX.length).replace(/;\s*$/, ''));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

const toMs = (v) => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);

/** 選項尾巴的 (Recommended)／(建議)，lib/station.js bareLabel 的同一條。 */
export const RECOMMENDED = /\s*[(（]\s*(?:Recommended|建議)\s*[)）]\s*$/i;
export const bareLabel = (label) => (typeof label === 'string' ? label.replace(RECOMMENDED, '') : '');

/** 舊首頁的等你（assets/station/live-page.js groups）：有開著的 gate，session 沒有 down。 */
export const isWaiting = (s) => Boolean(s && s.gateAt) && s.state !== 'down';

/** 等了多久；一分鐘內是「等了不到 1 分」，不寫「等了 剛剛」。 */
export function waitedLabel(ms) {
  if (!Number.isFinite(ms) || ms < 0) return null;
  const m = Math.floor(ms / MIN);
  if (m < 1) return '等了不到 1 分';
  if (m < 60) return '等了 ' + m + ' 分';
  const h = Math.floor(m / 60);
  if (h < 24) return '等了 ' + h + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  const d = Math.floor(h / 24);
  return '等了 ' + d + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 小時' : '');
}

/** 多久以前。 */
export function agoLabel(ms) {
  if (!Number.isFinite(ms) || ms < 0) return null;
  const m = Math.floor(ms / MIN);
  if (m < 1) return '剛剛';
  if (m < 60) return m + ' 分前';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' 小時前';
  return Math.floor(h / 24) + ' 天前';
}

/** 選項一是預設的建議：沒有標 (Recommended) 的題目，建議就是第一個。 */
const recOf = (opts) => opts.find((o) => RECOMMENDED.test(o.label)) || opts[0] || null;

/** live-page.js idOf 的同一條：沒有 accountId 欄（舊檔）是 null，讀不到帳號是 'unknown'，其餘取 uuid 前 8 碼。 */
const accountOf = (s) => (s.accountId === undefined ? null : s.accountId ? String(s.accountId).slice(0, 8).toLowerCase() : 'unknown');

/** usd + agentUsd（舊站每頁的同一條）；serialize 對沒算出價錢的 session 寫 0，所以 0 是缺值不是 $0.00。 */
const costOf = (s) => {
  const all = (typeof s.usd === 'number' ? s.usd : 0) + (typeof s.agentUsd === 'number' ? s.agentUsd : 0);
  return all > 0 ? all : null;
};

const routeOf = (q) => (q && typeof q.header === 'string' && q.header ? q.header.replace(/\s*→\s*/g, ' → ') : null);
const questionsOf = (s) => (s && s.pending && Array.isArray(s.pending.questions) ? s.pending.questions : []);

/** @returns {WaitingCard[]} 等最久的在前。 */
export function waitingOf(sessions, now) {
  return (sessions || []).filter(isWaiting).map((s) => {
    const qs = questionsOf(s);
    const q = qs[0] || null;
    const opts = q && Array.isArray(q.options) ? q.options : [];
    const rec = recOf(opts);
    const stages = Array.isArray(s.route) ? s.route.filter((x) => typeof x === 'string') : [];
    const at = toMs(s.gateAt);
    const waitedMs = Number.isFinite(at) ? now - at : null;
    return {
      id: s.id,
      root: s.root,
      project: s.project || null,
      task: s.task || null,
      route: routeOf(q),
      question: q ? q.question : null,
      recommended: rec ? bareLabel(rec.label) : null,
      optionCount: opts.length,
      answerable: qs.length > 0,
      waitedMs,
      waited: waitedMs === null ? null : waitedLabel(waitedMs),
      stage: s.stage || null,
      step: Number.isFinite(s.step) ? s.step : null,
      steps: Number.isFinite(s.steps) ? s.steps : null,
      questions: qs.map((x) => {
        const o = Array.isArray(x.options) ? x.options : [];
        const r = recOf(o);
        return { header: x.header || null, question: x.question, options: o.map((y) => ({ label: bareLabel(y.label), recommended: y === r })) };
      }),
      stages,
      // step 是 1 起算；不在這條 route 上（0 或超出）就是 -1，軌上不標目前那站。
      cur: Number.isInteger(s.step) && s.step >= 1 && s.step <= stages.length ? s.step - 1 : -1,
      cost: costOf(s),
      account: accountOf(s),
    };
  }).sort((a, b) => (b.waitedMs ?? -1) - (a.waitedMs ?? -1));
}

/** @returns {AccountCount[]} 卡片上的帳號各幾張，多的在前、帳號不明最後；沒有帳號欄的卡不算。 */
export function accountsOf(cards) {
  const n = new Map();
  for (const c of cards || []) if (c.account) n.set(c.account, (n.get(c.account) || 0) + 1);
  return [...n].map(([id, k]) => ({ id, n: k }))
    .sort((a, b) => Number(a.id === 'unknown') - Number(b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1));
}

/** @returns {RunningRow[]} 在跑、沒有在等你的 session，最後動靜新的在前。 */
export function runningOf(sessions, now) {
  return (sessions || []).filter((s) => s.state === 'live' && !isWaiting(s)).map((s) => {
    const at = toMs(s.updated);
    return {
      id: s.id,
      project: s.project || null,
      task: s.task || null,
      stage: s.stage || null,
      step: Number.isFinite(s.step) ? s.step : null,
      steps: Number.isFinite(s.steps) ? s.steps : null,
      agents: Number.isFinite(s.running) ? s.running : null,
      last: Number.isFinite(at) ? agoLabel(now - at) : null,
      at: Number.isFinite(at) ? at : null,
    };
  }).sort((a, b) => (b.at ?? -1) - (a.at ?? -1));
}

/** @returns {Stopped} 看起來停了（stale）、沒有在等你的 session 有幾個，最近一個的動靜。 */
export function stoppedOf(sessions, now) {
  const at = (sessions || []).filter((s) => s.state === 'stale' && !isWaiting(s)).map((s) => toMs(s.updated));
  const newest = at.filter(Number.isFinite).sort((a, b) => b - a)[0];
  return { count: at.length, last: newest === undefined ? null : agoLabel(now - newest) };
}

/** lib/detail.js dayOf 的同一個格式：本地時間的 YYYY-MM-DD。 */
export function dayOf(ms) {
  const d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** @returns {SpendToday} 今天（day）的花費，主對話與派工分開，前三名 session；一筆有價的都沒有就全是 null。 */
export function spendToday(sessions, day) {
  let main = 0;
  let agents = 0;
  let priced = false;
  const per = [];
  for (const s of sessions || []) {
    let mine = 0;
    for (const d of Array.isArray(s.days) ? s.days : []) {
      if (!d || d.day !== day || typeof d.usd !== 'number') continue;
      priced = true;
      mine += d.usd;
      if (d.who === 'main') main += d.usd;
      else agents += d.usd;
    }
    if (mine > 0) per.push({ id: s.id, task: s.task || null, usd: mine });
  }
  if (!priced) return { total: null, main: null, agents: null, top: [] };
  per.sort((a, b) => b.usd - a.usd);
  return { total: main + agents, main, agents, top: per.slice(0, 3) };
}

/** @returns {Footer} 外殼底列（mockup.html shell-footer）要的事實；檔案沒有的欄是 null。 */
export function footerOf(data) {
  const d = data && typeof data === 'object' ? data : {};
  const at = toMs(d.generatedAt);
  const t = new Date(at);
  return {
    version: typeof d.fankeel === 'string' ? d.fankeel : null,
    scanned: Number.isFinite(at) ? dayOf(at) + ' ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : null,
    prices: typeof d.pricesVerified === 'string' ? d.pricesVerified : null,
    registries: Array.isArray(d.projects) ? d.projects.length : null,
    sessions: Array.isArray(d.sessions) ? d.sessions.length : null,
    configDir: typeof d.configDir === 'string' && d.configDir ? d.configDir.split(/[\\/]/).filter(Boolean).pop() || null : null,
  };
}

export const usd = (n) => (typeof n === 'number' && Number.isFinite(n) ? '$' + n.toFixed(2) : null);

/** @returns {Gate|null} 抽屜要的一個關卡；沒有交到 station 的問題就 null（只能在終端答）。 */
export function gateOf(sessions, id, now) {
  const s = (sessions || []).find((x) => x.id === id);
  if (!s || !isWaiting(s)) return null;
  const questions = questionsOf(s);
  if (!questions.length) return null;
  const at = toMs(s.gateAt);
  return {
    id: s.id,
    root: s.root,
    project: s.project || null,
    task: s.task || null,
    route: routeOf(questions[0]),
    waited: Number.isFinite(at) ? waitedLabel(now - at) : null,
    questions,
  };
}

/** ⌘K 的頁面；href 是 route.ts hrefOf(key) 寫的 hash（Shell.test.tsx 的 "PAGES" describe 核對 href === hrefOf(key)），不再連到舊 /#/。
 * 這個檔由 Node 直接 import（tests/station-v2-model.test.js），所以 PageKey 只在 JSDoc 裡引用。
 * @type {{ key: import('./route').PageKey, label: string, href: string }[]} */
export const PAGES = [
  { key: 'home', label: '現在', href: '#/' },
  { key: 'live', label: '進行中', href: '#/live' },
  { key: 'sessions', label: '最近的 session', href: '#/sessions' },
  { key: 'list', label: '全部清單', href: '#/list' },
  { key: 'spend', label: '花費', href: '#/spend' },
  { key: 'projects', label: '專案', href: '#/projects' },
  { key: 'docs', label: '文件', href: '#/docs' },
  { key: 'weekly', label: '週報', href: '#/weekly' },
  { key: 'settings', label: '設定', href: '#/settings' },
];
