// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js（design §3），外殼包著目前這一頁。
import { useEffect, useState } from 'react';
import { Shell } from '@/components/Shell';
import { runningOf, waitingOf } from '@/lib/model.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';

function useStation() {
  const [state, setState] = useState(START);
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
  }, []);
  return state;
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
  const state = useStation();
  const [theme, toggleTheme] = useTheme();
  const now = state.readAt ?? Date.now();
  const sessions = state.data?.sessions ?? [];
  return (
    <Shell
      waiting={waitingOf(sessions, now)}
      running={runningOf(sessions, now)}
      load={loadOf(state)}
      theme={theme}
      host={location.host || 'file://'}
      onTheme={toggleTheme}
      onPalette={() => {}}
      onOpenGate={() => {}}
    >
      <h1 className="text-xl font-semibold">現在</h1>
    </Shell>
  );
}
