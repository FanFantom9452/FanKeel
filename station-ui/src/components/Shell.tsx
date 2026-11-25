// station-ui/src/components/Shell.tsx — V4 外框（spec §1；sidebar.html V4、synthesis.html 的 header.s-top）：滿寬頂列＝專案切換、四分頁 現在／工作／檔案／回顧（目前那頁底線 2px）、即時燈、鈴鐺「N 個在等你」、⌘K、偏好齒輪；沒有左側導覽欄。
// 舊頁腳（版本、掃描、價目、registry、config dir）搬到 偏好 › 關於（About）；PrefsNav 是偏好頁頂的 設定／關於 切換與外觀鈕。
// 每個可點的盒子至少 44x44、相鄰隔 8px；640px 以下只剩四分頁與齒輪，等你的數字掛在「現在」分頁上。左右只用邏輯屬性（ms-、inset-x）；上下（top-0、border-b、pt-）照實體寫，頁面不直書。頂列 min-h-14 flex-wrap、nav min-w-0：字放大（render --stress，約 2.5 倍）時分頁與工具鈕換到下一行、分頁字縮成刪節號，不撐出橫向捲動（station-117）。
import type { ReactNode } from 'react';
import { Bell, ChevronDown, Clock3, FolderCode, FolderGit2, HistoryIcon, Moon, Search, Settings, SquareTerminal, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { footerOf } from '@/lib/model.js';
import type { Footer, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf, withQuery } from '@/lib/route';
import type { PageKey } from '@/lib/route';

export type ProjectOpt = { pkey: string; label: string };
type Tab = { key: Exclude<PageKey, 'prefs'>; label: string; icon: LucideIcon };
export const TABS: Tab[] = [
  { key: 'now', label: '現在', icon: Clock3 },
  { key: 'work', label: '工作', icon: SquareTerminal },
  { key: 'files', label: '檔案', icon: FolderCode },
  { key: 'review', label: '回顧', icon: HistoryIcon },
];

// self-stretch：分頁撐滿 56px 頂列，底線（after: 那組）貼在頂列下緣，只有 aria-current 那頁看得見。
const TAB = 'relative inline-flex min-w-11 self-stretch items-center justify-center gap-2 px-3 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 aria-[current=page]:after:opacity-100';
// shrink 蓋掉 Button 的 shrink-0：字被拉長（render.js --stress）時讓字縮成刪節號，不撐出頂列。
const TOOL = 'min-h-11 min-w-11 shrink';
const mark = (on: boolean) => (on ? ('page' as const) : undefined);

// 舊版 assets/station/index.html:23（a76361f4f 之前）的六段蜂巢環：六段外環、一圈外框、中心實心六角。
const SEGS = [
  'M56.50 107.98L20.20 87.02L36.65 77.52L56.50 88.98Z',
  'M16.70 80.96L16.70 39.04L33.15 48.54L33.15 71.46Z',
  'M20.20 32.98L56.50 12.02L56.50 31.02L36.65 42.48Z',
  'M63.50 12.02L99.80 32.98L83.35 42.48L63.50 31.02Z',
  'M103.30 39.04L103.30 80.96L86.85 71.46L86.85 48.54Z',
  'M99.80 87.02L63.50 107.98L63.50 88.98L83.35 77.52Z',
];

function Glyph() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" data-glyph="hex6" className="size-6 shrink-0">
      {SEGS.map((d) => <path key={d} d={d} data-seg="" className="fill-muted-foreground" />)}
      <path d="M60.00 10.00L103.30 35.00L103.30 85.00L60.00 110.00L16.70 85.00L16.70 35.00Z" strokeWidth={8} strokeLinejoin="round" className="fill-none stroke-foreground" />
      <path d="M60.00 39.00L78.19 49.50L78.19 70.50L60.00 81.00L41.81 70.50L41.81 49.50Z" className="fill-foreground" />
    </svg>
  );
}

type Props = {
  waiting: WaitingCard[];
  load: Load;
  current?: PageKey;
  projects: ProjectOpt[];
  project: string | null;
  onProject(pkey: string | null): void;
  onWaiting(): void;
  onPalette(): void;
  children: ReactNode;
};

function LiveDot({ load }: { load: Load }) {
  const down = load.error !== null;
  return (
    <span
      role="status"
      className="hidden min-w-0 items-center gap-2 px-2 text-xs text-muted-foreground sm:inline-flex"
      title={load.error ? load.error.why + '；' + load.error.next : '每 3 秒讀一次 station-data.js，變了的地方才重畫'}
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', down ? 'bg-destructive' : 'bg-sd-ok motion-safe:animate-pulse [animation-iteration-count:3]')} />
      <span className="truncate">{down ? '連線中斷' : '即時'}</span>
    </span>
  );
}

// 偏好 › 關於：舊外框頁腳的事實（missing-features.md 第 18 列）。App 沒交 footer 就讀 window.STATION，兩邊都沒有的寫缺值，不編數字。
export function About({ load, host, footer }: { load: Load; host: string; footer?: Footer }) {
  const station = typeof window === 'undefined' ? undefined : (window as { STATION?: unknown }).STATION;
  const f = footer ?? (station === undefined ? null : footerOf(station));
  const v = (x: string | number | null | undefined) => (x === null || x === undefined ? <Missing /> : <span className="tabular-nums">{x}</span>);
  return (
    <section data-block="about" aria-labelledby="about-h" className="flex max-w-2xl flex-col gap-4">
      <h2 id="about-h" className="flex items-center gap-2 text-base font-semibold"><Glyph />Fankeel</h2>
      <div data-block="about-facts" className="flex flex-col gap-2 text-sm text-muted-foreground">
        <span>fankeel {v(f?.version)}</span>
        <span>掃描於 {v(f?.scanned)}</span>
        <span>價目表 {v(f?.prices)}</span>
        <span>每 3 秒重讀一次，最後一次 <span className="tabular-nums">{readAtLabel(load.readAt)}</span></span>
        <span>{v(f?.registries)} 個 registry</span>
        <span>{v(f?.sessions)} sessions</span>
        <span>config dir {f?.configDir ? <code className="font-mono">{f.configDir}</code> : <Missing />}</span>
        <span>主機 <code className="font-mono">{host}</code></span>
        <span>介面語言 繁中</span>
      </div>
    </section>
  );
}

// 偏好頁頂：設定（照舊的 Settings 頁）／關於，加外觀切換（頂列不再放它）。
export function PrefsNav({ tab, theme, onTheme }: { tab?: string; theme: 'dark' | 'light'; onTheme(): void }) {
  const next = theme === 'dark' ? '切到淺色' : '切到深色';
  const items: { tab?: string; label: string }[] = [{ label: '設定' }, { tab: 'about', label: '關於' }];
  return (
    <nav aria-label="偏好" data-block="prefs-nav" className="mb-4 flex flex-wrap items-center gap-2 border-b pb-2">
      {items.map((it) => (
        <a key={it.label} href={hrefOf('prefs', undefined, it.tab)} aria-current={mark(tab === it.tab)} className="relative inline-flex min-h-11 min-w-11 items-center px-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground after:absolute after:inset-x-2 after:-bottom-2 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 aria-[current=page]:after:opacity-100">
          {it.label}
        </a>
      ))}
      <Button variant="ghost" size="sm" className={cn(TOOL, 'ms-auto')} data-action="theme" onClick={onTheme} aria-label={'外觀：' + next} title={'外觀：' + next}>
        {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        <span className="truncate">{next}</span>
      </Button>
    </nav>
  );
}

export function Shell({ waiting, load, current, projects, project, onProject, onWaiting, onPalette, children }: Props) {
  const n = waiting.length;
  const wait = n + ' 個在等你';
  const known = projects.find((p) => p.pkey === project);
  // 網址裡的 ?project 不在清單上（專案搬走、舊連結）：照實說找不到，不說成全部專案，因為分頁連結仍帶著它在篩。
  const lost = project !== null && known === undefined;
  const here = project === null ? '全部專案' : (known?.label ?? '找不到的專案');
  const search = '⌘K 搜尋 session、檔案、文件';
  return (
    <div data-v2-ready="1" className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:overflow-hidden">
      <header data-block="shell-header" className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex min-h-14 flex-wrap items-center gap-2 px-2 md:px-4">
          <label data-block="project-switch" title={'切換專案：' + here} className="hidden h-11 min-w-0 shrink items-center gap-2 rounded-md border bg-background px-3 text-sm font-semibold hover:bg-accent has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 sm:inline-flex">
            <FolderGit2 className="size-4 shrink-0" aria-hidden="true" />
            <select data-action="switch-project" aria-label="切換專案" dir="auto" value={project ?? ''} onChange={(e) => onProject(e.target.value || null)} className="h-11 min-w-0 max-w-40 appearance-none truncate bg-transparent outline-none field-sizing-content">
              <option value="" dir="auto">全部專案</option>
              {lost && <option value={project} dir="auto">找不到的專案</option>}
              {projects.map((p) => <option key={p.pkey} value={p.pkey} dir="auto">{p.label}</option>)}
            </select>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </label>
          <nav aria-label="主導覽" data-block="top-tabs" className="flex min-w-0 self-stretch gap-2">
            {TABS.map(({ key, label, icon: Icon }) => (
              <a key={key} href={withQuery(hrefOf(key), 'project', project)} data-action={'nav-' + key} title={label} aria-current={mark(key === current)} className={TAB}>
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden truncate sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
                {key === 'now' && n > 0 && <span data-count="now-gates" data-tone="wait" className="whitespace-nowrap rounded-sm bg-primary px-1 text-xs tabular-nums text-primary-foreground sm:hidden">{n}</span>}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex min-w-0 items-center gap-2">
            <LiveDot load={load} />
            <Button variant="outline" size="sm" data-action="open-gate" onClick={onWaiting} aria-label={wait} title={wait} className={cn(TOOL, 'hidden sm:inline-flex', n > 0 && 'border-sd-warn/50')}>
              <Bell aria-hidden="true" className={n > 0 ? 'text-sd-warn' : undefined} />
              <span className="truncate tabular-nums">{n}<span className="hidden md:inline"> 個在等你</span></span>
            </Button>
            <Button variant="outline" size="sm" data-action="open-palette" onClick={onPalette} aria-label={search} title={search} className={cn(TOOL, 'hidden sm:inline-flex')}>
              <Search aria-hidden="true" />
              <kbd className="hidden truncate font-mono text-xs md:inline">⌘K</kbd>
            </Button>
            <Button variant="outline" size="sm" className={TOOL} asChild>
              <a href={hrefOf('prefs')} data-action="nav-prefs" aria-label="偏好" title="偏好" aria-current={mark(current === 'prefs')}>
                <Settings aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
        {load.error && (
          <div role="alert" className="border-t bg-destructive/10 px-4 py-2 text-sm">
            {load.error.why}。{load.error.next}。{load.readAt !== null && <>最後讀到 {readAtLabel(load.readAt)}。</>}
          </div>
        )}
      </header>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col md:overflow-y-auto">
        <main data-page={current} className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
