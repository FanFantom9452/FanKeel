// station-ui/src/lib/worktabs.ts — 工作頁中央分頁的註冊表（spec §3）。F2 在 Session.tsx 頂層註冊 gate、派工、經過、對話；
// diff 由 Work.tsx 註冊。排序：diff 先，其餘照第一次註冊的先後；同一個 key 再註冊只換內容（Map.set 不動位置）。
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Session } from '@/lib/model.js';
import type { PageProps } from '@/lib/route';

export type WorkTabKey = 'diff' | 'gate' | 'dispatch' | 'trail' | 'chat';
export type WorkTab = { key: WorkTabKey; icon: LucideIcon; label: string; render(s: Session, p: PageProps): ReactNode };

const tabs = new Map<WorkTabKey, WorkTab>();

export function registerWorkTab(t: WorkTab): void {
  tabs.set(t.key, t);
}
export function workTabs(): WorkTab[] {
  const all = [...tabs.values()];
  return [...all.filter((t) => t.key === 'diff'), ...all.filter((t) => t.key !== 'diff')];
}
export const workTab = (key: string): WorkTab | null => tabs.get(key as WorkTabKey) ?? null;
