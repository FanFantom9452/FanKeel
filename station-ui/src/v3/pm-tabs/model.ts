// station-ui/src/v3/pm-tabs/model.ts — 專案、需求、Commit、證據 四個 tab 共用的型別與純函式（spec §3 第 4、6 條）：形狀照 plan index 的共用介面
// （/station/v3/tasks、/station/v3/threads），usePages 一次讀一頁 100 列、往後接；換 key 或 reload 從頭讀，舊 key 的回應丟掉。
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TaskRow } from '../pm/api';

export type { TaskRow };
export type TaskState = TaskRow['state'];
export type Page<T> = { rows: T[]; next: string | null };
export type Gap = 'task' | 'commit' | 'evidence';
export type CommitItem = { req: string; sha: string; subject: string; why: string; files: string[] };
export type EvidenceItem = { req: string; claim: string; proof: string };
/** kind=req 的列不帶 commits、evidence 清單（D 的 itemsOf 拿掉了），只有 gaps 與 more。 */
export type ReqItem = { id: string; text: string; components: string[]; tasks: { n: number; name: string; why: string }[]; gaps: Gap[]; more: { commits: number; evidence: number } };
export type Owner = { stamp: string; project: string; title: string };
export type ThreadKind = 'req' | 'commit' | 'evidence';
export type KindRow = { req: Owner & ReqItem; commit: Owner & CommitItem; evidence: Owner & EvidenceItem };
export type ProjectGroup = { project: string; rows: TaskRow[]; count: number; planDone: number; planTotal: number; tokens: number };
export type Pages<T> = { rows: T[]; next: string | null; loading: boolean; error: string | null; more(): void; reload(): void };

/** 狀態 → [mockup 的 data-s, 表上的字]。 */
export const STATE: Record<TaskState, [string, string]> = { running: ['run', '在跑'], gate: ['wait', '等你批准'], stopped: ['stop', '停了沒收'], done: ['done', '已落地'] };

export function fmtK(n: number): string {
  if (!(n > 0)) return '0';
  if (n < 1000) return '<1K';
  return Math.round(n / 1000).toLocaleString('en-US') + 'K';
}
export const planCell = (done: number, total: number): string => (total > 0 ? done + '/' + total : '—');
export function stageSegs(route: string[], stage: string, state: TaskState): ('d' | 'c' | '')[] {
  const at = route.indexOf(stage);
  return route.map((_, i) => (state === 'done' || (at >= 0 && i < at) ? 'd' : i === at ? 'c' : ''));
}
export function groupByProject(rows: TaskRow[]): ProjectGroup[] {
  const by = new Map<string, ProjectGroup>();
  for (const r of rows) {
    let g = by.get(r.project);
    if (!g) { g = { project: r.project, rows: [], count: 0, planDone: 0, planTotal: 0, tokens: 0 }; by.set(r.project, g); }
    g.rows.push(r); g.count++; g.planDone += r.planDone; g.planTotal += r.planTotal; g.tokens += r.tokens;
  }
  return [...by.values()];
}
export const taskHref = (stamp: string): string => '#/pm/tasks/' + encodeURIComponent(stamp);
export const files3 = (files: string[]): { shown: string[]; rest: number } => ({ shown: files.slice(0, 3), rest: Math.max(0, files.length - 3) });

type S<T> = { key: string; rows: T[]; next: string | null; loading: boolean; error: string | null };
/** load 每次 render 都可以是新的箭頭函式：存在 ref 裡，只有 key 變了才從頭讀。 */
export function usePages<T>(load: (cursor?: string) => Promise<Page<T>>, key: string, fill = 0): Pages<T> {
  const [s, set] = useState<S<T>>({ key, rows: [], next: null, loading: true, error: null });
  const ld = useRef(load), gen = useRef(0);
  ld.current = load;
  const run = useCallback((cursor: string | undefined, keep: T[]) => {
    const me = ++gen.current;
    set((p) => (cursor === undefined ? { key, rows: [], next: null, loading: true, error: null } : { ...p, loading: true, error: null }));
    ld.current(cursor).then(
      (pg) => { if (me === gen.current) set({ key, rows: keep.concat(pg.rows), next: pg.next, loading: false, error: null }); },
      (e: unknown) => { if (me === gen.current) set((p) => ({ ...p, loading: false, error: e instanceof Error ? e.message : String(e) })); },
    );
  }, [key]);
  useEffect(() => { run(undefined, []); }, [run]);
  const mine = s.key === key;
  // fill：server 一頁最多讀 THREAD_BUILDS 個任務，所以一頁可以很短、甚至是空的卻帶 next；列數不到 fill 又沒出錯就自己接下一頁，滿了才交給「再載」。
  useEffect(() => { if (fill > 0 && mine && s.next && !s.loading && !s.error && s.rows.length < fill) run(s.next, s.rows); }, [fill, mine, s, run]);
  return { rows: mine ? s.rows : [], next: mine ? s.next : null, loading: !mine || s.loading, error: mine ? s.error : null, more: () => { if (mine && s.next && !s.loading) run(s.next, s.rows); }, reload: () => run(undefined, []) };
}
