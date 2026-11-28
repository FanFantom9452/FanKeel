// station-ui/src/v3/pm/api.ts — PM 外框打的三條路（plan index 的共用介面；route 由 D 組做）：任務列、一個任務的需求線（s/<session id>/thread）、跨任務的需求／commit／證據列；加一站報告的全文。
// 只透過 ../api.ts 的 getJson（ETag 與 304 共用那一份）；形狀照共用介面，一個欄位都不改。
import { getJson } from '../api';

export type TaskRow = {
  stamp: string; title: string; project: string; root: string; stage: string; route: string[];
  state: 'running' | 'gate' | 'stopped' | 'done'; planDone: number; planTotal: number; gaps: number; tokens: number; sessions: string[];
};
export type TasksPage = { rows: TaskRow[]; next: string | null };
export type ThreadReq = {
  id: string; text: string; components: string[]; tasks: { n: number; name: string; why: string }[];
  commits: { sha: string; subject: string; why: string; files: string[] }[]; evidence: { claim: string; proof: string }[];
  gaps: ('task' | 'commit' | 'evidence')[]; more: { commits: number; evidence: number };
};
export type Plain = { done: string; result: string; decide: string; risk: string };
// 花費（R13）：這個任務各站的 token（lib/spend.js），與同專案已落地任務各站的中位數；還沒有落地的任務時 median 是 null。
export type Spend = { stages: { stage: string; tokens: number }[]; median: Record<string, number> | null };
export type ThreadPayload = {
  stamp: string; state: 'ok' | 'before-design' | 'no-ids' | 'legacy'; reqs: ThreadReq[];
  stages: { stage: string; path: string | null; plain: Plain | null }[]; gate: { question: string; options: string[] } | null; spend: Spend;
};
export type ThreadKind = 'req' | 'commit' | 'evidence';
// /threads 的一列：任務的 stamp、專案與標題，加上那一個 R、commit 或證據項目本身的欄位（kind 決定是哪一種）。
export type ThreadsRow = { stamp: string; project: string; title: string } & Record<string, unknown>;
export type ThreadsPage = { rows: ThreadsRow[]; next: string | null };
// 一站的報告全文（R22）：/station/v3/s/<session id>/report?stage=，server 照 session 自己的紀錄找檔（build/ 被 git 忽略，/station/files 讀不到）；
// 超過 2 MB 是 tooBig、text 為 null。共用渲染器落地前當純文字顯示。
export type ReportText = { text: string | null; tooBig: boolean };

const opt = (k: string, v: string | null | undefined): Record<string, string> => (v ? { [k]: v } : {});
export const tasksPath = (cursor?: string | null) => '/station/v3/tasks?' + new URLSearchParams({ ...opt('cursor', cursor), limit: '100' });
// <id> 是 session id，不是 stamp（D 組，與每條 v3 s/<id>/ 路一樣）：呼叫方傳任務列的 sessions[0]，D 把握著開著的 gate 的那個 session 排第一。
export const threadPath = (sessionId: string) => '/station/v3/s/' + encodeURIComponent(sessionId) + '/thread';
export const threadsPath = (kind: ThreadKind, cursor?: string | null, project?: string | null) =>
  '/station/v3/threads?' + new URLSearchParams({ kind, ...opt('cursor', cursor), limit: '100', ...opt('project', project) });

export const reportPath = (sessionId: string, stage: string) => '/station/v3/s/' + encodeURIComponent(sessionId) + '/report?' + new URLSearchParams({ stage });

export const fetchTasks = (cursor?: string | null) => getJson<TasksPage>(tasksPath(cursor));
export const fetchThread = (sessionId: string) => getJson<ThreadPayload>(threadPath(sessionId));
export const fetchThreads = (kind: ThreadKind, cursor?: string | null, project?: string | null) => getJson<ThreadsPage>(threadsPath(kind, cursor, project));
export const fetchReport = (sessionId: string, stage: string) => getJson<ReportText>(reportPath(sessionId, stage));

/** token 以 K 為單位：0 是「0」，其餘四捨五入到 K（至少 1K）、加千分位。 */
export const tokText = (n: number | null | undefined): string =>
  !n || !Number.isFinite(n) ? '0' : Math.max(1, Math.round(n / 1000)).toLocaleString('en') + 'K';
