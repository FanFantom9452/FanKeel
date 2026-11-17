// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選頁，
// 每頁都吃 PageProps，首頁只畫「等你」；/m 畫 Mobile，不包 Shell。⌘K 打字經 docQuery 找文件。
// 等你的卡片、側邊列、頁裡的 openGate 與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer。
import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import { Docs } from '@/components/Docs';
import { GateDrawer, GateToaster, HeldToast } from '@/components/GateDrawer';
import { GatePage } from '@/components/GatePage';
import { Home } from '@/components/Home';
import { List } from '@/components/List';
import { Live } from '@/components/Live';
import { Mobile } from '@/components/Mobile';
import { Palette } from '@/components/Palette';
import { Project } from '@/components/Project';
import { Projects } from '@/components/Projects';
import { Session as SessionPage } from '@/components/Session';
import { Sessions } from '@/components/Sessions';
import { Settings } from '@/components/Settings';
import { Shell } from '@/components/Shell';
import { Spend } from '@/components/Spend';
import { Weekly } from '@/components/Weekly';
import { HOLD_MS, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting, runningOf, stoppedOf, waitingOf } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { docQuery, paletteGroups } from '@/lib/palette.js';
import type { DocHit, PaletteItem } from '@/lib/palette.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';
import { parseRoute } from '@/lib/route';
import type { PageKey, PageProps, StationData } from '@/lib/route';

// One component per PageKey but home; home is the waiting cards, drawn below.
const ROUTED: Record<Exclude<PageKey, 'home'>, ComponentType<PageProps>> = {
  live: Live,
  session: SessionPage,
  gate: GatePage,
  sessions: Sessions,
  list: List,
  spend: Spend,
  projects: Projects,
  project: Project,
  docs: Docs,
  weekly: Weekly,
  settings: Settings,
};

// A session that answers one gate and stops at the next keeps its id; gateAt tells the two gates apart.
const heldKey = (s: Session) => s.id + '@' + s.gateAt;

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
  // 送出後到 station 不再列它為止，這張卡不畫，免得扣住的 5 秒與 hook 收答案之間又冒出來。
  const [held, setHeld] = useState<Set<string>>(() => new Set());

  const now = state.readAt ?? Date.now();
  const data = state.data as StationData | null;
  const sessions: Session[] = useMemo(() => state.data?.sessions ?? [], [state.data]);
  const waiting = useMemo(() => waitingOf(sessions.filter((s) => !held.has(heldKey(s))), now), [sessions, now, held]);
  const running = useMemo(() => runningOf(sessions, now), [sessions, now]);
  const stopped = useMemo(() => stoppedOf(sessions, now), [sessions, now]);
  const gate = gateId ? gateOf(sessions, gateId, now) : null;
  const load = loadOf(state);

  useEffect(() => {
    setHeld((prev) => {
      const still = new Set([...prev].filter((k) => sessions.some((s) => isWaiting(s) && heldKey(s) === k)));
      return still.size === prev.size ? prev : still;
    });
  }, [sessions]);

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
    setHeld((prev) => new Set(prev).add(key));
    const release = () =>
      setHeld((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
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

  const Page = route.page === 'home' ? null : ROUTED[route.page];
  const props: PageProps = { data, load, now, route, go, reload, openGate: setGateId };

  return (
    <Shell
      waiting={waiting}
      running={running}
      load={load}
      theme={theme}
      host={location.host || 'file://'}
      current={route.page}
      onTheme={toggleTheme}
      onPalette={() => setPalette(true)}
      onOpenGate={setGateId}
    >
      {Page ? (
        <Page {...props} />
      ) : (
        <div data-block="home" className="flex flex-col gap-8">
          <h1 className="text-xl font-semibold">現在</h1>
          <Home waiting={waiting} running={running} stopped={stopped} load={load} onOpen={setGateId} />
        </div>
      )}
      <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
      <Palette open={palette} onOpenChange={setPalette} onQuery={ask} groups={paletteGroups(waiting, running, docHits)} onPick={pick} />
      <GateToaster />
    </Shell>
  );
}
