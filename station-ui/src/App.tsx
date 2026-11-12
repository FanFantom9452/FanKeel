// station-ui/src/App.tsx — v2 第一段的整頁（design §3、§5）：每 3 秒讀 station-data.js，外殼包著首頁；
// 等你的卡片、側邊列與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer。
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { GateDrawer, GateToaster, HeldToast } from '@/components/GateDrawer';
import { Home } from '@/components/Home';
import { Palette } from '@/components/Palette';
import { Shell } from '@/components/Shell';
import { HOLD_MS, sendHeld } from '@/lib/answer.js';
import { dayOf, gateOf, isWaiting, runningOf, spendToday, stoppedOf, waitingOf } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { paletteGroups } from '@/lib/palette.js';
import type { PaletteItem } from '@/lib/palette.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';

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

export default function App() {
  const [state, reload] = useStation();
  const [theme, toggleTheme] = useTheme();
  const [gateId, setGateId] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  // 送出後到 station 不再列它為止，這張卡不畫，免得扣住的 5 秒與 hook 收答案之間又冒出來。
  const [held, setHeld] = useState<Set<string>>(() => new Set());

  const now = state.readAt ?? Date.now();
  const sessions: Session[] = useMemo(() => state.data?.sessions ?? [], [state.data]);
  const waiting = useMemo(() => waitingOf(sessions.filter((s) => !held.has(heldKey(s))), now), [sessions, now, held]);
  const running = useMemo(() => runningOf(sessions, now), [sessions, now]);
  const stopped = useMemo(() => stoppedOf(sessions, now), [sessions, now]);
  const spend = useMemo(() => spendToday(sessions, dayOf(now)), [sessions, now]);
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

  return (
    <Shell
      waiting={waiting}
      running={running}
      load={load}
      theme={theme}
      host={location.host || 'file://'}
      onTheme={toggleTheme}
      onPalette={() => setPalette(true)}
      onOpenGate={setGateId}
    >
      <div className="flex flex-col gap-8">
        <h1 className="text-xl font-semibold">現在</h1>
        <Home waiting={waiting} running={running} stopped={stopped} spend={spend} load={load} onOpen={setGateId} />
      </div>
      <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
      <Palette open={palette} onOpenChange={setPalette} groups={paletteGroups(waiting, running)} onPick={pick} />
      <GateToaster />
    </Shell>
  );
}
