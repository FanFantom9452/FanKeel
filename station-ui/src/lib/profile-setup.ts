// station-ui/src/lib/profile-setup.ts — F9 專案設定的純函式（mockup-F9.html settings-profile）。五組十一題：前十題照
// assets/station/settings-page.js questions() 搬來，第十一題是 design.phone（TODO station-ui-13）；現值、推薦、要寫的改動，與 POST /profile 的一次寫入。
// POST /profile 的 key/value 成對重複，fetch.ts 的 postForm 收的是 Record、鍵不能重複，所以這裡自己送。
import type { Got } from '@/lib/fetch';
import type { StationData } from '@/lib/route';

export type GroupId = 'land' | 'parallel' | 'ctx' | 'verify' | 'away';
export type Opt = { o: string; t: string; e: string; s: string; w: Record<string, string>; risk?: string; cost?: boolean; input?: boolean };
export type Question = { id: string; b: GroupId; title: string; why: string; tip: string; cond?: 'push' | 'front'; slider?: boolean; opts: Opt[] };

export const GROUPS: { id: GroupId; n: string }[] = [
  { id: 'land', n: '改動怎麼收' }, { id: 'parallel', n: '同時跑多少' }, { id: 'ctx', n: '主對話與報告' },
  { id: 'verify', n: '驗證與成本' }, { id: 'away', n: '離開電腦時' },
];
export const AUTHOR: Record<string, string> = { main: 'merge', push: 'false', sessions: 'some', inflight: '8', ctx: 'rw', lang: 'en', gates: 'survey', floor: 'sonnet', screen: 'opus', phone: 'ask', where: 'term' };
const ZH = '繁體中文';
const PUSH = '推到遠端';
const O = (o: string, t: string, e: string, s: string | null, w: Record<string, string>, x: Partial<Opt> = {}): Opt => ({ o, t, e, s: s ?? t, w, ...x });
const STOPS: Opt[] = [
  ...Array.from({ length: 20 }, (_, i) => O(String(i + 1), i + 1 + ' 個', '一次最多 ' + (i + 1) + ' 個；超過就先問', '一次 ' + (i + 1) + ' 個', { 'dispatch.inflight': String(i + 1) })),
  O('unlimited', '無上限', '再多也不問；API 用量與檔案衝突要自己留意', null, { 'dispatch.inflight': 'unlimited' }),
];

export const QUESTIONS: Question[] = [
  { id: 'main', b: 'land', title: '你的改動怎麼進 main？', why: '錯了不會有任何提示，所以排第一。開分支的三個答案會替任務開 worktree。', tip: 'git 本機 merge {local} 次、PR {pr} 個', opts: [
    O('direct', '直接 commit 在目前分支', '不開分支，收尾不用 merge', '直接 commit', { worktree: 'false', 'land.integration': 'merge' }),
    O('merge', '開分支，本機 merge 回來', '每個任務一個 worktree，收尾自動 merge', '本機 merge', { worktree: 'bounded', 'land.integration': 'merge' }),
    O('pr', '開分支發 PR，review 過才合', '收尾時推上去開 PR', '發 PR', { worktree: 'bounded', 'land.integration': 'pr', 'land.push': 'true' }, { risk: PUSH }),
    O('keep', '分支留著，我自己整合', '收尾時分支不動', '分支留著', { worktree: 'bounded', 'land.integration': 'keep', 'land.push': 'false' })] },
  { id: 'push', b: 'land', cond: 'push', title: '合回去之後，要推到遠端嗎？', why: 'push 出去就收不回來。上一題選發 PR 或分支留著時不問。', tip: 'git 有 {unpushed} 個 commit 不在任何遠端', opts: [
    O('true', '推', '收尾完就 push，不再問', null, { 'land.push': 'true' }, { risk: PUSH }),
    O('false', '不推，我自己推', 'commit 留在本機', '不推', { 'land.push': 'false' }),
    O('ask', '每次問我', '收尾時再問', '每次問', { 'land.push': '' })] },
  { id: 'sessions', b: 'parallel', title: '同一個 repo，你會同時開幾個 session？', why: '兩個 session 互相蓋掉檔案是靜默的；不同 worktree 之間不算撞檔。這個值在任務開始時就固定。', tip: '{n} 個 session：{share}% 的時間同時開兩個以上，最多同時 {peak} 個', opts: [
    O('one', '通常一個', '幾乎不會撞；撞到同一個檔時問你', '一個', { guard: 'ask' }),
    O('some', '偶爾兩三個', '撞到同一個檔時停下來問你', '兩三個', { guard: 'ask' }),
    O('many', '常態好幾個', '每個任務開自己的 worktree，撞檔直接擋', '好幾個', { worktree: 'true', guard: 'deny' })] },
  { id: 'inflight', b: 'parallel', slider: true, title: '一次最多同時派幾個 agent？', why: '同一個回應派出的 Agent 超過這個數就先停下來問你。擋的是 API 用量、主對話 context 和共用 checkout 的檔案衝突，不是 CPU。', tip: 'dispatch.inflight 現在是 {now}', opts: STOPS },
  { id: 'ctx', b: 'ctx', title: '長任務時，主對話要留著細節嗎？', why: '交出去的站在乾淨的 context 裡跑，主對話只收路徑和 gate。', tip: '最近 {n} 個記下設定的任務多半這樣跑', opts: [
    O('none', '留著，每站都在主對話跑', '看得最清楚；context 一路堆高', '留細節', { 'stage.agents': '' }),
    O('rw', '讀和做交出去', 'survey、build、verify 另開乾淨 context', null, { 'stage.agents': 'survey,build,verify' }),
    O('all', '全部交出去', '主控只轉路徑；適合用手機遠端', null, { 'stage.agents': 'survey,design,plan,build,verify,audit,land' })] },
  { id: 'lang', b: 'ctx', title: '交出去的站，報告和 gate 用什麼語言？', why: '站 agent 寫報告和 gate 時用；不設是英文。', tip: 'model.lang 已經是 {lang}', opts: [
    O('zh', ZH, '跟這段對話一樣', null, { 'model.lang': ZH }),
    O('en', 'English', '不設時就是英文', null, { 'model.lang': '' }),
    O('other', '其他語言', '填語言名稱', '其他', { 'model.lang': '$in' }, { input: true })] },
  { id: 'gates', b: 'verify', title: '一個改動要過幾關才算完成？', why: '定的是起任務沒說類別時走哪條路線。沒有 spike：它不跑 verify 也不 land，要時起任務加 --class spike。', tip: '這裡的任務預設類別是 {cls}', opts: [
    O('survey', '讓 survey 看任務決定', '從 7 站開始，依任務縮減', 'survey 決定', { 'class.default': '' }),
    O('bounded', '設計 → 實作 → 驗證 → 收尾', '每個任務都跑 verify，不寫 plan', '5 站', { 'class.default': 'bounded' }),
    O('arch', '全部 7 站', '每個都有 plan 和 audit，子代理至少 opus', '7 站', { 'class.default': 'architectural', 'land.archivePlan': 'true' }, { cost: true })] },
  { id: 'floor', b: 'verify', title: '派出去的子代理，寧可省還是穩？', why: '子代理指實作、閱讀、review；mockup 的模型不歸這題管。錯了的代價是錢，看得到，也隨時能改。', tip: 'dispatch.floor 已經是 {floor}', opts: [
    O('haiku', '省：小事用 haiku', '最便宜；複雜任務品質可能下降', '省', { 'dispatch.floor': 'haiku', 'judge.model': 'opus' }),
    O('sonnet', '平衡', '至少 sonnet，架構級自動提到 opus', null, { 'dispatch.floor': 'sonnet', 'judge.model': 'fable' }),
    O('opus', '穩：一律 opus 以上', '花費約翻倍', '穩', { 'dispatch.floor': 'opus', 'judge.model': 'fable' }, { cost: true })] },
  { id: 'screen', b: 'verify', cond: 'front', title: '這個 repo 有畫面嗎？', why: '偵測到前端才問。mockup 固定用 opus 以上畫。', tip: 'design.mockup 已經是 {mockup}', opts: [
    O('false', '沒有／不用畫', 'design 站不畫頁面', '不畫', { 'design.mockup': 'false' }),
    O('opus', '有，每次先問我', '前端工作先問要不要畫 mockup', '先問再畫', { 'design.mockup': 'opus' }, { cost: true }),
    O('auto', '有，直接畫', '照樣先問關卡 A，答完不再多問，畫完打開頁面', '直接畫', { 'design.mockup': 'auto' }, { cost: true })] },
  { id: 'phone', b: 'verify', cond: 'front', title: '這個專案要手機版面嗎？', why: '定 design 畫 mockup 時要不要加畫手機框、載入手機規則。不設時 design 第一次遇到前端工作會問一次，答案寫回這裡。', tip: 'design.phone 已經是 {phone}', opts: [
    O('ask', '還沒決定，到時再問', '不設；design 第一次遇到前端工作時問你', '未設', { 'design.phone': '' }),
    O('true', '要', 'mockup 加畫手機框，載入手機規則', null, { 'design.phone': 'true' }),
    O('false', '不要，只畫桌面', '不畫手機框', '不要', { 'design.phone': 'false' })] },
  { id: 'where', b: 'away', title: 'gate 等你的時候，你多半在哪？', why: '大多只是摩擦。選「常離開」時，手機遠端在上面「手機 /m」打開。', tip: '{from} 已經這樣設', opts: [
    O('term', '就在 terminal 前', '直接在 terminal 問', 'terminal 前', { 'gate.station': 'off', 'gate.away': 'hint' }),
    O('station', '旁邊開著監控站', 'gate 先在監控站等你 2 分鐘', '開著監控站', { 'gate.station': '120', 'gate.away': 'hint' }),
    O('away', '常離開，用手機看', '做到下一個要你決定的地方，壓縮後停', '常離開', { 'gate.station': '300', 'gate.away': 'ask' })] },
];

export const NAMES: Record<string, string> = {
  'land.integration': '怎麼進 main', 'land.push': '推不推遠端', 'land.archivePlan': '計畫封存', 'commit.format': 'commit 格式', worktree: '開 worktree', guard: '撞檔時',
  'dispatch.inflight': '一次派幾個', 'class.default': '過幾關', 'dispatch.floor': '子代理模型', 'judge.model': '判官模型', 'stage.agents': '交出去的站', 'model.lang': '報告語言',
  'gate.station': 'gate 頁等你', 'gate.away': '離開前', 'design.mockup': '畫 mockup', 'design.phone': '手機版面',
};
const X: Record<string, Record<string, string>> = {
  'land.integration': { merge: '本機 merge', pr: '發 PR', keep: '分支留著' }, worktree: { false: '不開', bounded: 'bounded 以上', true: '一律' },
  guard: { ask: '問你', deny: '擋下', off: '只警告' }, 'gate.station': { off: '不等', '120': '2 分', '300': '5 分' },
  'gate.away': { hint: '提示', ask: '多問一題' }, 'land.archivePlan': { true: '封存', false: '先留著', cited: '依引用' },
};
/** 一個值給人看的名字：共用的值表、只寫這一個鍵的答案的簡稱；空字串是「不設」，其餘原樣。 */
export function lab(k: string, v: string): string {
  if (X[k]?.[v] !== undefined) return X[k][v];
  for (const q of QUESTIONS) for (const a of q.opts) {
    const ks = Object.keys(a.w);
    if (ks.length === 1 && ks[0] === k && a.w[k] === v) return a.s;
  }
  return v === '' ? '不設' : v;
}

export type Profiles = { machine: Record<string, unknown>; projects: Record<string, Record<string, unknown>> };
type Box = { values?: Record<string, unknown> };
/** station-data.js 的 profiles（lib/station.js:1173）：每個專案合併後的值，與這台機器的值。 */
export function profilesOf(data: StationData | null): Profiles {
  const p = (data?.profiles ?? {}) as { machine?: Box; projects?: Record<string, Box> };
  const projects: Profiles['projects'] = {};
  for (const [dir, box] of Object.entries(p.projects ?? {})) projects[dir] = box?.values ?? {};
  return { machine: p.machine?.values ?? {}, projects };
}
const str = (v: unknown): string => (v == null ? '' : Array.isArray(v) ? v.join(',') : String(v));
export const cur = (p: Profiles, dir: string | null, k: string): string => str(dir ? p.projects[dir]?.[k] : p.machine[k]);

export type Rec = { o: string; src: 'rec' | 'author'; v: Record<string, unknown> };
export type Suggest = { front: boolean; recs: Record<string, Rec>; commitFormat: string | null };
/** 推薦：station/suggest 點名的答案是這題有的就用它，否則作者推薦（settings-page.js rec()）。 */
export function recOf(q: Question, sug: Suggest | null): Rec {
  const r = sug?.recs?.[q.id];
  if (r && q.opts.some((a) => a.o === String(r.o))) return { o: String(r.o), src: r.src === 'rec' ? 'rec' : 'author', v: r.v ?? {} };
  return { o: AUTHOR[q.id], src: 'author', v: {} };
}
export const startAnswers = (sug: Suggest | null): Record<string, string> => Object.fromEntries(QUESTIONS.map((q) => [q.id, recOf(q, sug).o]));
export function applies(q: Question, ans: Record<string, string>, sug: Suggest | null): boolean {
  if (q.cond === 'push') return ans.main === 'direct' || ans.main === 'merge';
  if (q.cond === 'front') return Boolean(sug?.front);
  return true;
}
export const visible = (ans: Record<string, string>, sug: Suggest | null): Question[] => QUESTIONS.filter((q) => applies(q, ans, sug));
/** 題目說明後面的「依據」：tip 填上紀錄的值；有填不上的 {var} 就列原始紀錄（settings-page.js srcHtml()）。作者推薦沒有依據。 */
export function evidence(q: Question, r: Rec): string {
  if (r.src !== 'rec') return '';
  const filled = q.tip.replace(/\{(\w+)\}/g, (m, k: string) => (k in r.v ? String(r.v[k]) : m));
  const said = /\{\w+\}/.test(filled) ? '紀錄：' + Object.entries(r.v).map(([k, v]) => k + ' ' + String(v)).join(' · ') : filled;
  return ' 依據：' + said + '。';
}

export type Change = { k: string; from: string; to: string };
/** 答案要寫的鍵裡，值會變的那些；`$in` 是填的字，空的不寫；withFormat 時加上 git 推得的 commit 格式。 */
export function changes(p: Profiles, dir: string, ans: Record<string, string>, inp: Record<string, string>, sug: Suggest | null, withFormat: boolean): Change[] {
  const plan: Record<string, string> = {};
  for (const q of visible(ans, sug)) {
    const a = q.opts.find((x) => x.o === ans[q.id]);
    for (const [k, raw] of Object.entries(a ? a.w : {})) {
      const v = raw === '$in' ? (inp[q.id] ?? '').trim() : raw;
      if (raw !== '$in' || v) plan[k] = v;
    }
  }
  if (withFormat && sug?.commitFormat) plan['commit.format'] = sug.commitFormat;
  return Object.entries(plan).map(([k, to]) => ({ k, from: cur(p, dir, k), to })).filter((c) => c.from !== c.to);
}
export function short(q: Question, ans: Record<string, string>, inp: Record<string, string>): string {
  const a = q.opts.find((x) => x.o === ans[q.id]);
  return !a ? '' : a.input && inp[q.id]?.trim() ? inp[q.id].trim() : a.s;
}
export const baseName = (dir: string): string => dir.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || dir;
export function projectFile(dir: string): string {
  const sep = dir.includes('\\') ? '\\' : '/';
  return dir.replace(/[\\/]+$/, '') + sep + '.fankeel' + sep + 'profile.json';
}

// 預設值包一層，與 fetch.ts 的 live 同理：未綁定 this 的 window.fetch 會丟 Illegal invocation。
const live: typeof fetch = (input, init) => globalThis.fetch(input, init);
/** POST /profile 一次寫一個 scope（scripts/station.js:1348）：key/value 成對重複，先全部驗過才寫。 */
export async function postProfile(scope: 'machine' | 'project', project: string | null, rows: { k: string; to: string }[], nonce: string, fetchImpl: typeof fetch = live): Promise<Got<string>> {
  const body = new URLSearchParams();
  body.set('nonce', nonce);
  body.set('scope', scope);
  if (scope === 'project' && project) body.set('project', project);
  for (const r of rows) {
    body.append('key', r.k);
    body.append('value', r.to);
  }
  try {
    const res = await fetchImpl('/profile', { method: 'POST', body, headers: { Accept: 'application/json' } });
    const text = await res.text().catch(() => '');
    return res.ok ? { ok: true, data: text } : { ok: false, status: res.status, why: text.split(/\r?\n/, 1)[0].trim() || 'HTTP ' + res.status };
  } catch {
    return { ok: false, status: 0, why: 'network' };
  }
}
