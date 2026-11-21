// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選四分頁加偏好（spec §1），全包在 V4 外框 Shell 裡。
// 頁元件由各組在 Now.tsx、Work.tsx、Files.tsx 頂層 registerPage（lib/pages.ts）；下面的 glob 把這三個檔載進來，檔還不在就回空。回顧由這裡註冊成 review.js 的外殼。
// 沒註冊的頁畫「尚未完成」條，底下照舊畫 route.legacy 指的舊頁；偏好一律是 Settings（這輪照舊頁），偏好 › 關於 是舊頁腳。/m 畫 Mobile，不包 Shell。
// 頁裡的 openGate、鈴鐺與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer；扣住的關卡記在 GateDrawer 的 store，「現在」讀同一份。
import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import { Docs } from '@/components/Docs';
import { GateDrawer, GateToaster, HeldToast, heldKey, holdGate, releaseGate, useHeld } from '@/components/GateDrawer';
import { GatePage } from '@/components/GatePage';
import { Mobile } from '@/components/Mobile';
import Now from '@/components/Now';
import { Palette } from '@/components/Palette';
import { Projects } from '@/components/Projects';
import { Session as SessionPage } from '@/components/Session';
import { Sessions } from '@/components/Sessions';
import { Settings } from '@/components/Settings';
import { About, PrefsNav, Shell } from '@/components/Shell';
import type { ProjectOpt } from '@/components/Shell';
import { HOLD_MS, sendHeld } from '@/lib/answer.js';
import { useLazy } from '@/lib/lazy';
import { footerOf, gateOf, isWaiting, runningOf, waitingOf } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { pageOf, registerPage } from '@/lib/pages';
import { docQuery, paletteGroups } from '@/lib/palette.js';
import type { DocHit, PaletteItem } from '@/lib/palette.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';
import { hrefOf, parseRoute, withQuery } from '@/lib/route';
import type { LegacyKey, PageKey, PageProps, StationData } from '@/lib/route';

// eager：build 時變成靜態 import（app.js 不含 import(）；各檔頂層的 registerPage 在 App 第一次畫之前跑完。
import.meta.glob(['./components/Now.tsx', './components/Work.tsx', './components/Files.tsx'], { eager: true });

// 還沒換成新頁時，route.legacy 指的舊頁（舊 Spend 由 I 拿掉，#/spend 是回顧外殼，legacy 為 null）；專案細節、週報分頁由 Projects、Docs 自己看 route.parts 與 query 分。
const LEGACY: Partial<Record<LegacyKey, ComponentType<PageProps>>> = {
  now: Now,
  session: SessionPage,
  gate: GatePage,
  sessions: Sessions,
  projects: Projects,
  docs: Docs,
  settings: Settings,
};
const LABEL: Record<PageKey, string> = { now: '現在', work: '工作', files: '檔案', review: '回顧', prefs: '偏好' };

function Fallback({ note, detail, ...p }: PageProps & { note?: string; detail?: string }) {
  const Legacy = p.route.legacy ? LEGACY[p.route.legacy] : undefined;
  return (
    <div className="p-4 md:p-8">
      <p data-block="page-pending" title={detail} className="mb-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">
        「{LABEL[p.route.page]}」新版尚未完成{Legacy ? '，先用舊頁。' : '。'}{note}
      </p>
      {Legacy && <Legacy {...p} />}
    </div>
  );
}

// 回顧的圖表在 review.js（H 的 src/lazy/review.tsx，匯出 Review(p: PageProps)）；載入中一行字，載不到就跟沒註冊的頁一樣退回舊頁。
function ReviewPage(p: PageProps) {
  const { mod, error } = useLazy('review');
  const Review = mod?.Review as ComponentType<PageProps> | undefined;
  if (Review) return <Review {...p} />;
  // 讀不到的網址只放 title：條上是一句白話，網址留給要查的人。
  if (error) return <Fallback {...p} note="回顧圖表沒載入，重新整理再試一次。" detail={error.message} />;
  if (mod) return <Fallback {...p} note="review.js 沒有匯出 Review" />;
  return <p data-block="lazy-loading" className="p-4 text-sm text-muted-foreground md:p-8">載入回顧…</p>;
}
registerPage('review', ReviewPage);

// 頂列專案切換的清單：session 與 TODO 的 pkey；名字取 session 的 project，沒有就取路徑最後一段。
function projectsOf(data: StationData | null): ProjectOpt[] {
  const seen = new Map<string, string>();
  for (const s of (data?.sessions ?? []) as { pkey?: string; project?: string | null }[]) if (s.pkey && !seen.has(s.pkey)) seen.set(s.pkey, s.project || '');
  for (const p of (data?.projects ?? []) as { todos?: { pkey?: string }[] }[]) for (const t of p.todos ?? []) if (t.pkey && !seen.has(t.pkey)) seen.set(t.pkey, '');
  return [...seen]
    .map(([pkey, name]) => ({ pkey, label: name || pkey.split(/[\\/]/).filter(Boolean).pop() || pkey }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function useStation() {
  const [state, setState] = useState(START);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const result = await readOnce((url: string, opts: RequestInit) => fetch(url, opts));
      if (alive) setState((prev) => step(prev, result, Date.now()));
    };
    void tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [round]);
  return [state, () => setRound((n) => n + 1)] as const;
}

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('fk-v2-theme') === 'light' ? 'light' : 'dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('fk-v2-theme', theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const;
}

// location.hash as a Route; a page moves with go(), which sets the hash and lets hashchange redraw.
function useRoute() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return useMemo(() => parseRoute(hash), [hash]);
}

const go = (hash: string) => {
  if (location.hash !== hash) location.hash = hash;
};

export default function App() {
  const [state, reload] = useStation();
  const [theme, toggleTheme] = useTheme();
  const route = useRoute();
  const [gateId, setGateId] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  // ⌘K 的「文件」組：docQuery 自己去抖 200 ms，所以只做一個，輪詢重畫時不重設。
  const [docHits, setDocHits] = useState<DocHit[]>([]);
  const ask = useMemo(() => docQuery(setDocHits), []);
  // 送出後到 station 不再列它為止，這張卡不畫；扣住清單是 GateDrawer 的模組層 store，「現在」的「卡在你身上」讀同一份。
  const held = useHeld();

  const now = state.readAt ?? Date.now();
  const data = state.data as StationData | null;
  const sessions: Session[] = useMemo(() => state.data?.sessions ?? [], [state.data]);
  // store 是同一個 Set 原地改，useMemo 的依賴看不到它變，所以每次重畫都算。
  const waiting = waitingOf(sessions.filter((s) => !held.has(heldKey(s))), now);
  const running = useMemo(() => runningOf(sessions, now), [sessions, now]);
  const gate = gateId ? gateOf(sessions, gateId, now) : null;
  const load = loadOf(state);

  // station 不再以同一個 gateAt 列它（答案收到了、或到了下一關），就放掉；關卡整頁扣住的也一起修。
  useEffect(() => {
    for (const k of [...held]) if (!sessions.some((s) => isWaiting(s) && heldKey(s) === k)) releaseGate(k);
  }, [sessions, held]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (answers: Record<string, string>, short: string) => {
    const s = gate && sessions.find((x) => x.id === gate.id);
    if (!gate || !s) return;
    const g = gate;
    const key = heldKey(s);
    setGateId(null);
    holdGate(key);
    const release = () => releaseGate(key);
    sendHeld(
      { gate: g, answers, short, nonce: state.data?.nonce },
      {
        fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
        setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
        clearTimeout: (t: number) => window.clearTimeout(t),
        notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
          if (kind === 'held') {
            toast.custom(
              (t) => (
                <HeldToast
                  short={short}
                  task={g.task}
                  seconds={HOLD_MS / 1000}
                  onUndo={() => {
                    if (p.cancel && p.cancel()) {
                      release();
                      setGateId(g.id);
                    }
                    toast.dismiss(t);
                  }}
                  onDismiss={() => toast.dismiss(t)}
                />
              ),
              { duration: HOLD_MS },
            );
          } else if (kind === 'sent') {
            toast.success('「' + short + '」送到了', { description: (g.task ?? g.id.slice(0, 8)) + ' 會接著做' });
            reload();
          } else {
            release();
            toast.error(p.why ?? '沒有送出', { description: p.next });
            // The user may have opened another gate during the hold; that one stays in the drawer.
            setGateId((cur) => cur ?? g.id);
          }
        },
      },
    );
  };

  const pick = (item: PaletteItem) => {
    setPalette(false);
    if (item.kind === 'gate' && item.id) setGateId(item.id);
    else if (item.kind === 'href' && item.href) location.href = item.href;
    else if (item.kind === 'theme') toggleTheme();
    else if (item.kind === 'reload') reload();
  };

  // /m is the phone page: its own layout, no Shell, no drawer (Mobile answers gates itself).
  if (location.pathname === '/m') return <Mobile data={data} load={load} now={now} reload={reload} />;

  const props: PageProps = { data, load, now, route, go, reload, openGate: setGateId };
  const host = location.host || 'file://';
  const Page = route.page === 'prefs' ? null : pageOf(route.page);
  // 舊 #/docs/prose 是文件頁的寫作風格卡：檔案頁不讀 prose，所以這裡直接畫 Docs（它看 route.parts[0] === 'prose'）。
  const prose = route.page === 'files' && route.tab === 'prose';
  const body =
    route.page === 'prefs' ? (
      <div className="p-4 md:p-8">
        <PrefsNav tab={route.tab} theme={theme} onTheme={toggleTheme} />
        {route.tab === 'about' ? <About load={load} host={host} footer={footerOf(data)} /> : <Settings {...props} />}
      </div>
    ) : prose ? (
      <div className="p-4 md:p-8"><Docs {...props} /></div>
    ) : Page ? (
      <Page {...props} />
    ) : (
      <Fallback {...props} />
    );

  return (
    <Shell
      waiting={waiting}
      load={load}
      current={route.page}
      projects={projectsOf(data)}
      project={route.query.get('project')}
      onProject={(pkey) => go(withQuery(location.hash, 'project', pkey))}
      onWaiting={() => (waiting[0] ? setGateId(waiting[0].id) : go(hrefOf('now')))}
      onPalette={() => setPalette(true)}
    >
      {body}
      <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
      <Palette open={palette} onOpenChange={setPalette} onQuery={ask} groups={paletteGroups(waiting, running, docHits)} onPick={pick} />
      <GateToaster />
    </Shell>
  );
}
