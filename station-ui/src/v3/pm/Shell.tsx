// station-ui/src/v3/pm/Shell.tsx — PM 外框（design §3 R11、R17；mockup.html 的 shell-top、shell-nav、phone-shell）：左側固定 tab
// 專案、任務、需求、Commit、證據、花費，設定在底部；頂列搜尋框與「N 個 gate 在等你」。640 寬以下 tab 移到底部，Commit、證據、設定收進「更多」。
// 外框自己輪詢任務第一頁（與任務 tab 同一條 usePoll 路徑，只打一次），燈與數字從它來。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Coins, Ellipsis, FileCheck2, Folder, GitCommitHorizontal, ListChecks, PanelLeftClose, PanelLeftOpen, Settings2, SquareCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePoll } from '../api';
import { goPm, hrefPm, pmOf, useV3Route } from '../route';
import type { PmTab } from '../route';
import { tasksPath } from './api';
import type { TasksPage } from './api';
import './shell.css';

export const TASKS_MS = 15000;
const TABS: { tab: PmTab; label: string; group: string; icon: LucideIcon; more?: true }[] = [
  { tab: 'projects', label: '專案', group: '工作', icon: Folder },
  { tab: 'tasks', label: '任務', group: '工作', icon: SquareCheck },
  { tab: 'reqs', label: '需求', group: '工作', icon: ListChecks },
  { tab: 'commits', label: 'Commit', group: '產出', icon: GitCommitHorizontal, more: true },
  { tab: 'evidence', label: '證據', group: '產出', icon: FileCheck2, more: true },
  { tab: 'spend', label: '花費', group: '產出', icon: Coins },
];
export const PM_NAME = Object.fromEntries(TABS.map((t) => [t.tab, t.label])) as Record<PmTab, string>;
// station-ui-33：專案、需求、Commit、證據 tab 的數字從 /station/v3/tasks 的 counts 來（lib/station-v3-tasks.js），
// 鍵是這裡的 tab id，四個一起送；舊 server 沒送就不畫，不寫 0 冒充。api.ts 的 TasksPage 不歸這組，先在這裡加寬。
type Counted = TasksPage & { counts?: { projects: number; reqs: number; commits: number; evidence: number } };

// 640 以下長的 placeholder 會被切成「搜尋任務、需求、con」，換短的。
const NARROW = '(max-width: 640px)';
function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const m = window.matchMedia(NARROW);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

export function PmShell({ tab, children }: { tab: PmTab; children: ReactNode }) {
  const route = useV3Route();
  const { data, error } = usePoll<Counted>(tasksPath(), TASKS_MS);
  const counts: Partial<Record<string, number>> = data?.counts ?? {};
  const [folded, setFolded] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const more = useRef<HTMLDetailsElement>(null);
  const rows = data?.rows ?? [];
  const waiting = rows.filter((r) => r.state === 'gate').length;
  // N+：只讀了第一頁（最多 100 列），這頁裡有 N 個在等，後面還有沒讀的頁。燈與任務 tab 的數字同一份資料、同一個 +。
  const plus = data?.next ? '+' : '';
  const narrow = useNarrow();
  const project = route.query.get('project');
  const keep = project ? { project } : null;
  useEffect(() => {
    // 「更多」是蓋在畫面上的選單：Escape 或按在選單外要收起來，不然只能再按一次「更多」。
    const down = (e: PointerEvent) => {
      if (more.current?.open && !more.current.contains(e.target as Node)) more.current.open = false;
    };
    // station-ui-30：Escape 只關最上層。選單開著時在 capture 階段收起它、preventDefault 並停下事件，
    // 底下任務詳情的監聽（Tasks.tsx 看 defaultPrevented）就不動，與誰先註冊無關；選單沒開時不攔。
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !more.current?.open) return;
      more.current.open = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      box.current?.focus();
    };
    window.addEventListener('keydown', esc, true);
    window.addEventListener('keydown', on);
    document.addEventListener('pointerdown', down);
    return () => {
      window.removeEventListener('keydown', esc, true);
      window.removeEventListener('keydown', on);
      document.removeEventListener('pointerdown', down);
    };
  }, []);
  // 外框跨網址不卸載，選了「更多」裡的連結後選單得自己收起來：網址變了（含上一頁）就收；按的是目前這頁，網址不變，靠點擊收。
  const close = () => {
    if (more.current) more.current.open = false;
  };
  useEffect(close, [route]);
  const search = (v: string) => {
    const n = new URLSearchParams(route.query);
    if (v) n.set('q', v);
    else n.delete('q');
    if (tab !== 'tasks') return goPm('tasks', null, n);
    // 每打一個字換掉同一筆歷史，不堆一串上一頁；replaceState 不發 hashchange，useV3Route 要自己補一個。
    history.replaceState(history.state, '', hrefPm('tasks', pmOf(route)?.id, n));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  const link = (t: (typeof TABS)[number], onClick?: () => void) => (
    <a key={t.tab} href={hrefPm(t.tab, null, keep)} onClick={onClick} data-action={'pm-' + t.tab} data-more={t.more} aria-current={t.tab === tab ? 'page' : undefined} className="pm-nav-tab">
      <t.icon aria-hidden="true" />
      <span className="truncate" title={t.label}>{t.label}</span>
      {t.tab === 'tasks'
        ? data && <em data-count="tasks">{rows.length}{plus}</em>
        : typeof counts[t.tab] === 'number' && <em data-count={t.tab}>{(counts[t.tab] as number).toLocaleString('en')}</em>}
    </a>
  );
  const group = (g: string) => TABS.filter((t) => t.group === g).map((t) => link(t));
  const Fold = folded ? PanelLeftOpen : PanelLeftClose;
  return (
    <div data-v3-ready="1" data-block="phone-shell" className="pm" data-folded={folded || undefined}>
      <header data-block="shell-top" className="pm-top">
        <b className="pm-brand">fankeel station</b>
        <div className="pm-search" role="search">
          <label className="sr-only" htmlFor="pm-q">搜尋任務、需求、commit、證據</label>
          <input id="pm-q" ref={box} type="search" defaultValue={route.query.get('q') ?? ''} placeholder={narrow ? '搜尋或貼上任務編號' : '搜尋任務、需求、commit、證據，或貼上任務編號'} enterKeyHint="search" onChange={(e) => search(e.target.value.trim())} />
          <kbd aria-hidden="true">/</kbd>
        </div>
        {/* 第一次讀回來前不寫數字：寫 0 是假話（412 寬的截圖在讀回來前拍到「0」）；aria-busy 也讓截圖等得到它。 */}
        <a className="pm-pill" data-warn={waiting > 0 || undefined} aria-busy={(!data && !error) || undefined} href={hrefPm('tasks', null, { seg: 'wait' })} data-action="pm-waiting">{data ? <b data-count="waiting">{waiting}{plus}</b> : <b aria-hidden="true">…</b>} 個 gate 在等你</a>
        <span role="status" className="pm-live" data-off={error ? '' : undefined} title={error ?? '每 15 秒讀一次任務表'}>{error ? '連線中斷' : '即時'}</span>
      </header>
      {error && <div role="alert" className="pm-alert">讀不到任務表：{error}。15 秒後會自己再讀。</div>}
      <div className="pm-body">
        <nav id="pm-nav" data-block="shell-nav" aria-label="主導覽" className="pm-nav">
          <h2>工作</h2>{group('工作')}
          <h2>產出</h2>{group('產出')}
          <details ref={more} className="pm-nav-more"><summary className="pm-nav-tab" aria-current={TABS.some((t) => t.more && t.tab === tab) ? 'page' : undefined}><Ellipsis aria-hidden="true" /><span>更多</span></summary>
            <div className="pm-menu">{TABS.filter((t) => t.more).map((t) => link(t, close))}<a className="pm-nav-tab" href="/#/prefs" onClick={close}><Settings2 aria-hidden="true" /><span>設定</span></a></div>
          </details>
          <div className="pm-end">
            <a className="pm-nav-tab" href="/#/prefs" data-action="pm-prefs"><Settings2 aria-hidden="true" /><span>設定</span></a>
            <button type="button" className="pm-nav-tab" aria-expanded={!folded} aria-controls="pm-nav" data-action="pm-fold" onClick={() => setFolded((f) => !f)}><Fold aria-hidden="true" /><span>側欄</span></button>
          </div>
        </nav>
        <main data-block="screen" data-page={'pm-' + tab} className="pm-main">{children}</main>
      </div>
    </div>
  );
}
