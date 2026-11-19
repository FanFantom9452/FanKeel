// station-ui/src/lib/files.ts — 檔案頁讀寫 station 的入口（scripts/station.js 的 /station/files/*，規則在 lib/files.js）。
// 都不丟例外：回 Got<T>（fetch.ts）。project 是專案的 pkey，與 /station/doc 同一把。寫檔要帶 station-data 的 nonce；
// 被宣告或被拒仍是 ok: true 的 Got，看 data.ok 與 data.reason。
import { getJson, postForm, type Got } from '@/lib/fetch';

export type FileMode = 'changes' | 'flat' | 'path' | 'tree';
export type FileStatus = 'M' | 'A' | 'D' | 'R' | null;
export type TreeEntry = { path: string; kind: 'file' | 'dir'; status: FileStatus; add: number | null; del: number | null; claimedBy: string | null };
export type FileText = { path: string; size: number; binary: boolean; tooBig: boolean; text: string | null; claimedBy: string | null };
export type Hunk = { oldStart: number; newStart: number; lines: string[] };
export type FileDiff = { path: string; hunks: Hunk[] };
export type SearchHit = { path: string; line: number | null; text: string | null };
export type WriteBody = { nonce: string; project: string; path: string; text: string; force?: boolean };
export type WriteResult = { ok: true; savedAt: number } | { ok: false; reason: 'claimed'; by: string } | { ok: false; reason: 'refused' };

export type TreeQuery = { project: string; mode: FileMode; scope?: string; path?: string };
export type FileQuery = { project: string; path: string };
export type DiffQuery = { project: string; path: string; scope?: string };
export type SearchQuery = { project: string; q: string; kind: 'name' | 'text' };

const urlOf = (op: string, q: Record<string, string | undefined>): string => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') p.set(k, v);
  return '/station/files/' + op + '?' + p.toString();
};

export const fetchTree = (q: TreeQuery, fetchImpl?: typeof fetch): Promise<Got<{ entries: TreeEntry[] }>> =>
  getJson(urlOf('tree', { project: q.project, mode: q.mode, scope: q.scope ?? 'worktree', path: q.path }), fetchImpl);

export const fetchRead = (q: FileQuery, fetchImpl?: typeof fetch): Promise<Got<FileText>> =>
  getJson(urlOf('read', { project: q.project, path: q.path }), fetchImpl);

export const fetchDiff = (q: DiffQuery, fetchImpl?: typeof fetch): Promise<Got<FileDiff>> =>
  getJson(urlOf('diff', { project: q.project, path: q.path, scope: q.scope ?? 'worktree' }), fetchImpl);

export const searchFiles = (q: SearchQuery, fetchImpl?: typeof fetch): Promise<Got<{ hits: SearchHit[] }>> =>
  getJson(urlOf('search', { project: q.project, q: q.q, kind: q.kind }), fetchImpl);

export const downloadHref = (project: string, path: string): string => urlOf('download', { project, path });

export async function writeFile(body: WriteBody, fetchImpl?: typeof fetch): Promise<Got<WriteResult>> {
  const fields: Record<string, string> = { nonce: body.nonce, project: body.project, path: body.path, text: body.text };
  if (body.force) fields.force = '1';
  const got = await postForm('/station/files/write', fields, fetchImpl);
  if (!got.ok) return got;
  try {
    return { ok: true, data: JSON.parse(got.data) as WriteResult };
  } catch {
    return { ok: false, status: 200, why: 'not json' };
  }
}
