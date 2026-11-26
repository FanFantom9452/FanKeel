// station-ui/src/components/Mobile.tsx — /m 手機頁（.fankeel/build/2026-11-22-mobile-station/prototype.html，design §1）：底部 4 格 等你 · Sessions · TODO · 回顧，
// 首頁是 MobileInbox 收件匣；session 頁是推進去的一層（MobileSession）；☰ 與 #/set/… 子頁放次要的。只讀 /station/mobile.json（每 5 秒；session 頁時由 useGateChime 的那條接著讀），
// 不讀 props.data（App 的 station-data.js）。返回一層一層關：useNav 每進一層 pushState 記深度。
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, CircleDashed, CirclePause, CirclePlay, Flag, FolderCode, History, House, Inbox, Info, ListChecks, Menu, Mic, Monitor, Moon, Pin, QrCode, Server, Smartphone, SquareTerminal, X } from 'lucide-react';
import { MobileSession } from '@/components/MobileSession';
import { ALL, MobileInbox, inScope, peerOf, scopeLabel, sessionHref } from '@/components/MobileInbox';
import type { MAway, MRow, Scope } from '@/components/MobileInbox';
import { MobileTodos, projectDir } from '@/components/MobileTodos';
import { ScanQr } from '@/components/MobileMedia';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { getJson, postForm } from '@/lib/fetch';
import { codeIn } from '@/lib/scan';
import { clock } from '@/lib/live';
import { dur } from '@/lib/format';
import { usd } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { StationData } from '@/lib/route';
import './Mobile.css';

export { sessionHref };
export type { MAway, MRow };

export type MDone = { id: string; task: string; kind: 'stage' | 'end'; stage: string; at: number; usd: number | null; project?: string; machine?: string };
/** lib/mobile.js merge() 的 machines：第一台是這台；off 那台的列標 was，unpaired 只列名字。 */
export type MMachine = { name: string; state: 'on' | 'off' | 'unpaired' | 'wait'; me: boolean; seen: number | null; n: number };
export type MobileModel = { host: string; at: number; tasks: MRow[]; stopped: MRow[]; done: MDone[]; machines?: MMachine[]; jussay?: boolean | null };
export type Tab = 'inbox' | 'sessions' | 'todo' | 'review' | 'session' | 'page';
type Polled<T> = { url: string | null; data: T | null; error: { status: number; why: string } | null; at: number | null };
export type Poll<T> = Polled<T> & { loading: boolean; retry(): void };

/** url 每 ms 讀一次；讀不到時留著上一次的資料與時間（mockup m-gates · error：「卡片照 01:22 的樣子留著」）；url 是 null 時停讀，也留著上一次的。 */
export function usePoll<T>(url: string | null, ms: number): Poll<T> {
  const [got, setGot] = useState<Polled<T>>({ url: null, data: null, error: null, at: null });
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!url) return undefined;
    let live = true;
    const once = async () => {
      const r = await getJson<T>(url);
      if (!live) return;
      setGot((p) => {
        const keep: Polled<T> = p.url === url ? p : { url, data: null, error: null, at: null };
        return r.ok ? { url, data: r.data, error: null, at: Date.now() } : { ...keep, error: { status: r.status, why: r.why } };
      });
    };
    void once();
    const t = window.setInterval(() => void once(), ms);
    return () => { live = false; window.clearInterval(t); };
  }, [url, ms, round]);
  const mine: Polled<T> = url === null || got.url === url ? got : { url, data: null, error: null, at: null };
  return { ...mine, loading: Boolean(url) && mine.data === null && mine.error === null, retry: () => setRound((n) => n + 1) };
}
type NavState = { m?: number; layer?: string };
const navState = (): NavState => (window.history.state as NavState | null) ?? {};
/** 返回一層一層關（design §1）：每進一層 pushState 把深度 m 加一，☰ 與 sheet 各佔一格 layer；深度 0 的返回不離開 /m，改到 parent。 */
export function useNav() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [layer, setLayer] = useState<string | null>(() => navState().layer ?? null);
  const last = useRef(navState().m ?? 0);
  useEffect(() => {
    // A plain <a href="#/…"> (MobileSession's #/remote) pushes an entry with no state; stamping the entry /m opened on
    // keeps a missing state meaning just that, so it is one level deeper than the page it was tapped on.
    if (!window.history.state) window.history.replaceState({ m: 0 }, '');
    const on = () => {
      if (!window.history.state) window.history.replaceState({ m: last.current + 1 }, '');
      last.current = navState().m ?? 0;
      setHash(window.location.hash);
      setLayer(navState().layer ?? null);
    };
    window.addEventListener('popstate', on);
    window.addEventListener('hashchange', on);
    return () => { window.removeEventListener('popstate', on); window.removeEventListener('hashchange', on); };
  }, []);
  const depth = () => navState().m ?? 0;
  const to = (h: string, m: number, push: boolean) => { window.history[push ? 'pushState' : 'replaceState']({ m }, '', h); last.current = m; setHash(h); setLayer(null); };
  return {
    hash, layer, depth,
    go: (h: string) => to(h, depth() + 1, true),
    replace: (h: string) => to(h, depth(), false),
    back: (parent: string) => (depth() > 0 ? window.history.back() : to(parent, 0, false)),
    openLayer: (name: string) => { const st = navState(); window.history[st.layer ? 'replaceState' : 'pushState']({ m: st.m ?? 0, layer: name }, ''); setLayer(name); },
    closeLayer: () => (navState().layer ? window.history.back() : setLayer(null)),
    /** ☰ 裡點一個子頁：那格 layer 換成子頁，子頁的返回回到開 ☰ 之前的畫面。 */
    layerTo: (h: string) => to(h, depth() + 1, false),
  };
}

export const hhmm = (at: number | null) => (at === null ? '—' : clock(at));
type St = 'gate' | 'run' | 'idle' | 'stuck';
/** 卡住：離開中被停在某個指令，或 away 說它卡住了。 */
export const stateOf = (r: MRow): St => (r.gate || r.state === 'gate' ? 'gate' : r.away?.stuck || r.away?.stopped ? 'stuck' : r.state === 'idle' ? 'idle' : 'run');
/** #/s/<id>（與 lib/render.js:299 印的 #/s/<id>/gate）是 session 頁，可帶 ?m=<別台電腦>；#/set/<頁>、#/about、#/files、#/remote 是 ☰ 的子頁；
 *  #/done 是舊的「完成」，現在在回顧；其餘（含 #/pair/<碼>、舊的 #/ask、#/rc）都是等你。 */
const SESSION_HASH = /^#\/s\/([^/?]+)(?:\/gate)?(?:\?m=([^/?&]+))?$/;
const PAGE_HASH = /^#\/(?:set\/[a-z]+|about|files|remote)$/;
export const tabOf = (hash: string): Tab => (SESSION_HASH.test(hash) ? 'session' : PAGE_HASH.test(hash) ? 'page' : hash === '#/sessions' ? 'sessions'
  : hash === '#/todo' ? 'todo' : hash === '#/review' || hash === '#/done' ? 'review' : 'inbox');
/** 子頁的名字：#/set/pair → pair；MobileSession 給沒配對的手機的 #/remote 也是配對。 */
export const pageOf = (hash: string) => (hash === '#/remote' ? 'pair' : hash.replace(/^#\/(?:set\/)?/, ''));
export const sessionOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m ? decodeURIComponent(m[1]) : null; };
export const machineOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m?.[2] ? decodeURIComponent(m[2]) : null; };
type Top = 'inbox' | 'sessions' | 'todo' | 'review';
const TABS: { key: Top; label: string; href: string; Icon: typeof House }[] = [
  { key: 'inbox', label: '等你', href: '#/', Icon: Inbox }, { key: 'sessions', label: 'Sessions', href: '#/sessions', Icon: SquareTerminal },
  { key: 'todo', label: 'TODO', href: '#/todo', Icon: ListChecks }, { key: 'review', label: '回顧', href: '#/review', Icon: History },
];
const STATE_WORD: Record<St, string> = { gate: '等你', run: '在跑', idle: '停下來', stuck: '卡住' };
const ST_ICON: Record<St, typeof House> = { gate: CirclePause, run: CirclePlay, idle: CircleDashed, stuck: Flag };
/** route 上每一站：走過的 done、現在這站 cur、還沒到的 next；stage 不在 route 上時全部是 next。 */
export const dotsOf = (route: string[], stage: string): Array<'done' | 'cur' | 'next'> => {
  const at = route.indexOf(stage);
  return route.map((_, i) => (at < 0 || i > at ? 'next' : i === at ? 'cur' : 'done'));
};
export const whereOf = (route: string[], stage: string) => {
  const at = route.indexOf(stage);
  return at < 0 ? stage || '—' : stage + ' 第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站';
};
/** notify-3（使用者 2026-11-25 選的頁內響鈴）：等你裡多出一個沒見過的 gate 就響一聲、震一下、分頁標題換成它第一題的 question。
 *  只經 Tailscale 讀這台 station 的 mobile.json；手機鎖著、這頁在背景被凍住時不會響，鎖屏那一則是下面 PushControl 訂的 Web Push。 */
export const gateKey = (r: MRow) => r.id + '\n' + (r.ask?.questions[0]?.question ?? r.stage);
/** seen 是 null：第一次讀，只記下已經開著的，不響。 */
export function freshGates(seen: Set<string> | null, rows: MRow[]): MRow[] {
  if (seen === null) return [];
  return rows.filter((r) => r.gate && !r.was && !seen.has(gateKey(r)));
}
export const chimeTitle = (r: MRow) => r.ask?.questions[0]?.question || (r.stage || '—') + ' gate 在等你';
function ring(ac: AudioContext | null) {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime;
  o.frequency.value = 880;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.6);
}
/** 瀏覽器要一次點擊才讓頁面出聲：AudioContext 不在 running 時，每次 pointerdown／keydown 都試著建它、resume 它；running 了就不再聽。
 *  回傳是否 running：沒有、建不起來、或被瀏覽器 suspend 回去時，等你頂上那行提示就留著或回來。
 *  seen 只加不減：session 頁與列表兩條讀輪流換手時，舊資料裡已見過的 gate 不會再響。分頁標題等響鈴的那個 gate 不在等了才還原。 */
function useGateChime(m: MobileModel | null): boolean {
  const seen = useRef<Set<string> | null>(null);
  const ac = useRef<AudioContext | null>(null);
  const title = useRef(document.title);
  const chimed = useRef<string | null>(null);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (armed) return undefined;
    const arm = () => {
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC && !ac.current) {
          const c = new AC();
          c.onstatechange = () => setArmed(c.state === 'running');
          ac.current = c;
        }
      } catch {
        // No audio here: the vibration and the title still go, and the hint stays.
      }
      const c = ac.current;
      c?.resume().then(() => setArmed(c.state === 'running')).catch(() => setArmed(false));
    };
    window.addEventListener('pointerdown', arm);
    window.addEventListener('keydown', arm);
    return () => { window.removeEventListener('pointerdown', arm); window.removeEventListener('keydown', arm); };
  }, [armed]);
  useEffect(() => {
    if (!m) return;
    const open = [...m.stopped, ...m.tasks].filter((r) => r.gate && !r.was);
    const fresh = freshGates(seen.current, open);
    seen.current = new Set([...(seen.current ?? []), ...open.map(gateKey)]);
    if (chimed.current !== null && !open.some((r) => gateKey(r) === chimed.current)) {
      chimed.current = null;
      document.title = title.current;
    }
    if (fresh.length === 0) return;
    ring(ac.current);
    navigator.vibrate?.([200, 100, 200]);
    chimed.current = gateKey(fresh[0]);
    document.title = chimeTitle(fresh[0]);
  }, [m]);
  return armed;
}
/** notify-3（2026-11-26 盤點，使用者選 Web Push 只送題目）：等你頂上的鎖屏通知。只在這個瀏覽器做得到推播、而且這台電腦的
 *  鎖屏通知開著（GET /station/push/key 的 on）時才畫；iPhone 的 Safari 沒有 PushManager，先請它加到主畫面。
 *  按一次 → 系統問通知權限 → 訂閱交給 /station/push/subscribe；之後 station 對每個新 gate 推一則，內容只有第一題。 */
type PushKey = { on: boolean; key: string | null };
export const keyBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const b64u = (buf: ArrayBuffer | null) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window;
export const needsHomeScreen = (ua: string, standalone: boolean) => /iPhone|iPad/.test(ua) && !standalone;
function PushControl() {
  const [key, setKey] = useState<PushKey | null>(null);
  const [sub, setSub] = useState<boolean | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as unknown as { standalone?: boolean }).standalone === true;
  useEffect(() => {
    if (!canPush()) return;
    void getJson<PushKey>('/station/push/key').then((r) => { if (r.ok && typeof r.data.on === 'boolean') setKey(r.data); });
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((s) => setSub(Boolean(s)), () => setSub(false));
  }, []);
  if (needsHomeScreen(navigator.userAgent, standalone) && !canPush()) {
    return (
      <section data-block="m-push" className="m-sec mt-4" aria-label="鎖屏通知">
        <p className="sd-p text-muted-foreground">要在手機鎖著時收到 gate：先在 Safari 按分享 › 加入主畫面，再從主畫面的 fankeel 打開這頁，這裡就會出現開鎖屏通知的按鈕。</p>
      </section>
    );
  }
  if (!key?.on || !key.key || sub === null) return null;
  const vapidKey = key.key;
  const turnOn = async () => {
    setBusy(true);
    setSaid(null);
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setSaid('沒拿到通知權限：到手機的 設定 › 通知 打開 fankeel，再按一次。');
      const reg = await navigator.serviceWorker.ready;
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) });
      const r = await postForm('/station/push/subscribe', { endpoint: s.endpoint, p256dh: b64u(s.getKey('p256dh')), auth: b64u(s.getKey('auth')) });
      if (!r.ok) {
        await s.unsubscribe();
        return setSaid('電腦沒收下這支手機（' + r.status + '）：' + r.why);
      }
      setSub(true);
    } catch (e) {
      setSaid('開不起來：' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  const turnOff = async () => {
    setBusy(true);
    try {
      const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (s) {
        await postForm('/station/push/unsubscribe', { endpoint: s.endpoint });
        await s.unsubscribe();
      }
      setSub(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section data-block="m-push" className="m-sec mt-4" aria-label="鎖屏通知">
      <p className={sub ? 'sd-p' : 'sd-p text-muted-foreground'}>{sub ? '鎖屏通知開著：新 gate 開出時，這支手機收到第一題。' : '手機鎖著也收到 gate：只送第一題的題目，經這支手機自己的推播服務（iPhone 是 Apple）轉送。'}</p>
      <Button variant="outline" className="m-btn" data-action={sub ? 'push-off' : 'push-on'} disabled={busy} onClick={() => void (sub ? turnOff() : turnOn())}>{sub ? '關掉鎖屏通知' : '開鎖屏通知'}</Button>
      {said && <p className="m-field-err" role="alert">{said}</p>}
    </section>
  );
}
function Dots({ route, stage }: { route: string[]; stage: string }) {
  return <span className="msx-dots" aria-hidden="true">{dotsOf(route, stage).map((d, i) => <span key={i} data-d={d} />)}</span>;
}
function StateIcon({ st }: { st: St }) {
  const Icon = ST_ICON[st];
  return <span className="msx-st" data-state={st} title={STATE_WORD[st]}><Icon aria-hidden="true" /></span>;
}

export function Problem({ why, next, act, onRetry }: { why: string; next: string; act: string; onRetry(): void }) {
  return <div className="m-problem" role="alert"><p className="sd-p font-medium">{why}</p><p className="sd-p text-muted-foreground">{next}</p><Button variant="outline" className="m-btn" data-action="retry" onClick={onRetry}>{act}</Button></div>;
}

function ReadProblem({ poll }: { poll: Poll<MobileModel> }) {
  if (!poll.error) return null;
  const host = poll.data ? poll.data.host : 'station';
  return poll.error.status === 401
    ? <Problem why="這支手機還沒配對，或配對失效了。" next="在下面的「配對這支手機」或 ☰ › 設定 › 配對 掃桌機 設定 › 手機遠端 的 QR，或打 8 位配對碼；配對好這頁會自己接上。" act="重新連到電腦" onRetry={poll.retry} />
    : <Problem why={'連不到電腦：' + host + ' 上次回應在 ' + hhmm(poll.at) + '。'} next={'電腦睡著了，或 station 關了；醒來後這頁會自己接上，卡片照 ' + hhmm(poll.at) + ' 的樣子留著。'} act="重新連到電腦" onRetry={poll.retry} />;
}

// until and updated are the station's clock, so times against them run on it: the station's at plus the time since that read
// (both on this browser's clock). A phone clock off by days (lib/stable.js freezes the render browser at
// 2026-01-01) would otherwise read 「7747 時」 for 22 minutes.
const thereOf = (poll: Poll<MobileModel>, now: number) => (poll.data && poll.at !== null ? poll.data.at + Math.max(0, now - poll.at) : now);

const GROUPS: { h: string; st: St[] }[] = [{ h: '等你', st: ['gate'] }, { h: '在跑', st: ['run', 'stuck'] }, { h: '停著', st: ['idle'] }];
/** Sessions（prototype sessionsHTML）：開著的照 等你／在跑／停著 分組，每列帶專案、機器、在線點（離線的標出來）與 route 點點；整列推進 session 頁。 */
function SessionsScreen({ poll, rows, host, now, open }: { poll: Poll<MobileModel>; rows: MRow[]; host: string; now: number; open(id: string, machine?: string): void }) {
  const there = thereOf(poll, now);
  const item = (r: MRow) => {
    const st = stateOf(r);
    const name = r.task || '未命名的任務';
    const peer = peerOf(r, host);
    const ago = r.updated === null ? '' : '，' + dur(there - r.updated) + '前有動靜';
    return (
      <li key={(r.machine ?? '') + r.id} className="msx-item" data-state={st} data-off={r.was || undefined}>
        <a className="msx-row" href={sessionHref(r.id, peer)} data-action="open-session" onClick={(e) => { e.preventDefault(); open(r.id, peer); }}
          aria-label={name + '：' + STATE_WORD[st] + '，' + whereOf(r.route, r.stage) + ago + (r.away ? '，' + awayWords(r.away) : '') + '。點開看對話'}>
          <StateIcon st={st} />
          <span className="msx-main"><span className="ms-name" dir="auto">{name}</span>
            <Tags project={r.project} machine={r.machine} off={Boolean(r.was)} />
            <Dots route={r.route} stage={r.stage} />{r.away && <span className="m-away-sum" dir="auto">{awayWords(r.away)}</span>}</span>
          <ChevronRight className="ic-flip msx-go" aria-hidden="true" />
        </a>
      </li>
    );
  };
  return (
    <section data-block="m-sessions" className="m-sec" aria-busy={poll.loading || undefined}>
      <ReadProblem poll={poll} />
      {poll.loading && <><span className="m-sk" /><span className="m-sk m-sk-short" /><span className="m-sk" /></>}
      {poll.data && rows.length === 0 && <><p className="sd-p">沒有開著的 session。</p><p className="sd-p text-muted-foreground">在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p></>}
      {GROUPS.map((g) => {
        const rs = rows.filter((r) => g.st.includes(stateOf(r)));
        return rs.length > 0 && <section key={g.h} aria-label={g.h}><h2 className="sd-h2">{g.h} <span className="tabular-nums text-muted-foreground">{rs.length} 個</span></h2><ul className="msx-list">{rs.map(item)}</ul></section>;
      })}
    </section>
  );
}
/** TODO（design §1）：範圍那個專案開著的 TODO，由 MobileTodos 自己讀 /station/todos.json，外框 data-block="m-todo" 也是它的；全部專案時 root 給 null、machine 照範圍；
 *  挑了專案就讀範圍帶著的專案目錄（projectsOf 的 dir），那個專案的 session 都走了也照讀，不會放寬成全部專案；別台的專案經 /station/peer/<機器>。桌機全表留在下面一行。 */
function TodoScreen({ scope, host }: { scope: Scope; host: string }) {
  const peer = scope.project === null ? undefined : peerOf({ machine: scope.machine ?? undefined }, host);
  const root = scope.project === null ? null : scope.dir;
  const empty = scope.project === null ? '沒有開著的 TODO。' : '「' + scopeLabel(scope) + '」沒有開著的 TODO。';
  return (
    <>
      {root === undefined ? <p className="m-row-2 p-4" data-block="m-todo-empty">{empty}</p>
        : <MobileTodos base={peer ? '/station/peer/' + encodeURIComponent(peer) : undefined} root={root} machine={scope.machine ?? undefined} empty={empty} />}
      <a className="sd-link" href={'/?full=1' + hrefOf('work')}>到桌機看 TODO 全表</a>
    </>
  );
}

/** 機器名、專案、在線點（design §1：每列都帶）；off 是那台離線（merge() 的 was，或 machines 說它不在線）。 */
function Tags({ project, machine, off }: { project?: string; machine?: string; off: boolean }) {
  return (
    <span data-block="m-tags" className="text-muted-foreground"><span dir="auto">{project}</span>{' · '}<span className="m-live-dot" data-off={off ? '' : undefined} aria-hidden="true" />
      <span dir="auto">{machine}</span>{off ? ' · 離線' : ''}</span>
  );
}
function DoneList({ poll, done, machines }: { poll: Poll<MobileModel>; done: MDone[]; machines: MMachine[] }) {
  const offOf = (name?: string) => machines.some((x) => x.name === name && x.state !== 'on');
  return (
    <section data-block="m-done" className="m-sec" aria-labelledby="m-done-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="m-done-h" className="sd-h2">48 小時內完成的</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{done.length} 筆</span>}</div>
      <ReadProblem poll={poll} />
      {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
      {poll.data && done.length === 0 && <p className="sd-p text-muted-foreground">48 小時內沒有完成的</p>}
      <ul className="m-rows">{done.map((d) => (
        <li key={(d.machine ?? '') + d.id + d.kind + d.stage + d.at} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={d.task}>{d.task || '未命名的任務'}</span><span className="m-state">{d.kind === 'end' ? '任務結束' : d.stage + ' 完成'}</span></span>
          <span className="m-row-2"><Tags project={d.project} machine={d.machine} off={offOf(d.machine)} /><span className="tabular-nums">{' · ' + hhmm(d.at) + ' · ' + (usd(d.usd) ?? '—')}</span></span></li>
      ))}</ul>
    </section>
  );
}

export const deviceName = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '手機');

/** 離開中的 session 在列上多一行：離開多久、代答幾站、停在哪個指令、卡在哪（舊總覽的 away 欄）。 */
export const awayWords = (a: MAway) => ['離開中 ' + a.minutes + ' 分', '代答 ' + a.preanswered.length + ' 站',
  a.stopped ? '停在 ' + a.stopped.kind + '：' + a.stopped.command : '', a.stuck ? '卡住：' + a.stuck.why + (a.stuck.more ? '（另 ' + a.stuck.more + ' 個）' : '') : ''].filter(Boolean).join(' · ');

type PairSaid = { text: string; kind: 'busy' | 'ok' | 'note' | 'bad' | 'field' };
function Pair({ auto, onSpent, onPaired }: { auto: string | null; onSpent?(): void; onPaired(): void }) {
  const [scan, setScan] = useState(false);
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState<PairSaid | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);
  const okNote = useRef<HTMLParagraphElement>(null);
  // A pairing code is spent on its first use, so a second effect run (StrictMode) must not post it again; onSpent has
  // Mobile drop it too, since changing tabs remounts Pair with a fresh ref.
  const tried = useRef<string | null>(null);
  // Unpaired with 遠端與配對 open, two Pairs are mounted at once.
  const id = useId();
  const pair = async (text: string) => {
    setScan(false);
    const code = codeIn(text);
    if (!code) return setSaid({ text: '配對碼是 8 個英文字母或數字', kind: 'field' });
    setSaid({ text: '配對中…', kind: 'busy' });
    const r = await postForm('/station/remote/pair', { code, name: deviceName(navigator.userAgent) });
    if (!r.ok) return setSaid({ text: r.status === 0 ? '連不到測站：確認電腦醒著，再試一次。' : '配對沒成功（' + r.status + '）：' + r.why + '。到桌機 設定 › 手機遠端 拿新的碼再試。', kind: 'bad' });
    setSaid({ text: '配對好了，這頁會接著讀電腦上的 session', kind: 'ok' });
    onPaired();
  };
  useEffect(() => { if (auto && tried.current !== auto) { tried.current = auto; onSpent?.(); void pair(auto); } }, [auto]);
  // Success unmounts the focused submit, so focus goes to the note that replaces the form.
  useEffect(() => { if (said?.kind === 'ok') okNote.current?.focus(); }, [said?.kind]);
  // ScanQr calls onCancel for 取消 and for a camera or decoder that would not start alike: both land on the typed code.
  useEffect(() => { if (!scan && refocus.current) { refocus.current = false; box.current?.focus(); } }, [scan]);
  const cancel = () => { refocus.current = true; setScan(false); setSaid({ text: '沒用相機：打桌機 設定 › 手機遠端 上的 8 位配對碼', kind: 'note' }); };
  const loud = said?.kind === 'bad' || said?.kind === 'field';
  const note = said && <p id={id + 'said'} ref={okNote} className={loud ? 'm-field-err' : 'sd-p'} role={loud ? 'alert' : 'status'} tabIndex={said.kind === 'ok' ? -1 : undefined}>{said.text}</p>;
  return (
    <section data-block="m-pair" className="m-sec" aria-labelledby={id + 'h'}>
      <h2 id={id + 'h'} className="sd-h2">配對這支手機</h2>
      {said?.kind === 'ok' ? note : scan ? <ScanQr onCode={(t) => void pair(t)} onCancel={cancel} /> : <>
        <Button variant="outline" className="m-btn" data-action="scan" onClick={() => setScan(true)}><QrCode aria-hidden="true" />掃桌機測站上的 QR</Button>
        <form className="m-pair-type" onSubmit={(e) => { e.preventDefault(); void pair(typed); }}>
          <input ref={box} className="m-own" aria-label="8 位配對碼" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} placeholder="8 位配對碼" value={typed}
            aria-invalid={said?.kind === 'field' || undefined} aria-describedby={said?.kind === 'field' ? id + 'said' : undefined} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit" variant="outline" className="m-btn" data-action="pair" disabled={said?.kind === 'busy'}>配對這支手機</Button>
        </form>
        <p className="sd-p text-muted-foreground">QR 與 8 位配對碼在桌機的 設定 › 手機遠端。</p>
        {note}
      </>}
    </section>
  );
}

type Proj = { machine: string; project: string; dir: string; n: number; at: number };
/** 範圍 sheet 的專案：每台機器 × 專案一個，最近有動靜的在前。 */
export function projectsOf(rows: MRow[]): Proj[] {
  const by = new Map<string, Proj>();
  for (const r of rows) {
    const k = (r.machine ?? '') + ' · ' + r.project;
    const p = by.get(k) ?? { machine: r.machine ?? '', project: r.project, dir: projectDir(r.root, r.project), n: 0, at: 0 };
    p.n += 1;
    p.at = Math.max(p.at, r.updated ?? 0);
    by.set(k, p);
  }
  return [...by.values()].sort((a, b) => b.at - a.at);
}
const PIN_KEY = 'fankeel.m.pins';
const readPins = (): string[] => {
  try { const v: unknown = JSON.parse(localStorage.getItem(PIN_KEY) || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
};
const MACHINE_WORD: Record<MMachine['state'], string> = { on: '開著', off: '離線', unpaired: '未配對', wait: '連線中' };

function ScopeChip({ scope, onOpen }: { scope: Scope; onOpen(): void }) {
  return (
    <div data-block="m-scope" className="m-sec-head">
      <Button variant="outline" className="m-btn" data-action="open-scope" aria-haspopup="dialog" onClick={onOpen}>
        <span className="text-muted-foreground">範圍</span><b dir="auto">{scopeLabel(scope)}</b><ChevronDown aria-hidden="true" />
      </Button>
    </div>
  );
}
/** 範圍 sheet（prototype m-scope-sheet）：全部、釘選、最近、機器（狀態、最後看到），上面一格搜尋。dock 是留著的回答在這層上的位置。 */
function ScopeSheet({ machines, projects, scope, onPick, onClose, dock }: { machines: MMachine[]; projects: Proj[]; scope: Scope; onPick(s: Scope): void; onClose(): void; dock(el: HTMLDivElement | null): void }) {
  const [q, setQ] = useState('');
  const [pins, setPins] = useState(readPins);
  const keyOf = (p: Proj) => p.machine + ' · ' + p.project;
  const pin = (p: Proj) => {
    const k = keyOf(p);
    const next = pins.includes(k) ? pins.filter((x) => x !== k) : [...pins, k];
    setPins(next);
    localStorage.setItem(PIN_KEY, JSON.stringify(next));
  };
  const word = q.trim().toLowerCase();
  const shown = projects.filter((p) => !word || p.project.toLowerCase().includes(word) || p.machine.toLowerCase().includes(word));
  const ms = machines.filter((x) => !word || x.name.toLowerCase().includes(word));
  const offOf = (name: string) => machines.some((x) => x.name === name && x.state !== 'on');
  // The row and its pin are two 44px targets side by side: the gap lives on a plain li, as an .m-row on it would beat gap-2.
  const item = (s: Scope, label: string, sub: string, p?: Proj) => (
    <li key={(s.machine ?? '*') + '/' + (s.project ?? '*')} className="flex items-center gap-2">
      <button type="button" className="m-row min-w-0 flex-1" data-action="set-scope" aria-pressed={s.machine === scope.machine && s.project === scope.project} onClick={() => onPick(s)}>
        <span dir="auto">{label}</span><small className="text-muted-foreground" dir="auto">{sub}</small>
      </button>
      {p && <Button variant="ghost" className="m-icon-btn" data-action="pin" aria-pressed={pins.includes(keyOf(p))} aria-label={(pins.includes(keyOf(p)) ? '取消釘選 ' : '釘選 ') + p.project} onClick={() => pin(p)}><Pin aria-hidden="true" /></Button>}
    </li>
  );
  const proj = (p: Proj) => item({ machine: p.machine, project: p.project, dir: p.dir }, p.project, p.machine + (offOf(p.machine) ? ' · 離線' : '') + ' · ' + p.n + ' 個 session', p);
  const pinned = shown.filter((p) => pins.includes(keyOf(p)));
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block="m-scope-sheet" className="m-sheet">
        <div ref={dock} />
        <DrawerHeader className="m-sheet-head text-start">
          <DrawerTitle className="sd-h2 m-sheet-h">範圍</DrawerTitle>
          <DrawerDescription dir="auto">現在：{scopeLabel(scope)}</DrawerDescription>
          <input className="m-own" type="search" aria-label="搜尋專案或機器" placeholder="例：fankeel 或 laptop" value={q} onChange={(e) => setQ(e.target.value)} />
        </DrawerHeader>
        <div className="m-sheet-body">
          {word && !shown.length && !ms.length ? <p className="sd-p" role="status" dir="auto">找不到「{q.trim()}」的專案或機器。</p> : <>
            <ul className="m-rows">{item(ALL, '全部機器 · 全部專案', projects.reduce((n, p) => n + p.n, 0) + ' 個 session')}</ul>
            {pinned.length > 0 && <section aria-label="釘選"><h3 className="sd-h2">釘選</h3><ul className="m-rows">{pinned.map(proj)}</ul></section>}
            {shown.length > 0 && <section aria-label="最近"><h3 className="sd-h2">最近</h3><ul className="m-rows">{shown.slice(0, 5).map(proj)}</ul></section>}
            {ms.length > 0 && <section aria-label="機器"><h3 className="sd-h2">機器</h3><ul className="m-rows">
              {ms.map((x) => x.state === 'unpaired'
                ? <li key={x.name} className="m-row"><span dir="auto">{x.name}</span><small className="text-muted-foreground">未配對；到 ☰ › 設定 › 機器 看怎麼配</small></li>
                : item({ machine: x.name, project: null }, x.name + ' · 全部專案', MACHINE_WORD[x.state] + (x.state === 'off' && x.seen ? ' · 最後看到 ' + hhmm(x.seen) : '') + ' · ' + x.n + ' 個 session'))}
            </ul></section>}
          </>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
function ThemeRow() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  return (
    <button type="button" className="m-row" data-action="toggle-theme" aria-pressed={dark} onClick={() => { document.documentElement.classList.toggle('dark', !dark); localStorage.setItem('fk-v2-theme', dark ? 'light' : 'dark'); setDark(!dark); }}>
      <Moon aria-hidden="true" /><span>深淺色</span><small className="text-muted-foreground">{dark ? '深色' : '淺色'}</small>
    </button>
  );
}
/** ☰ › 語音 JUSSAY 那一列的小字（design §13）：mobile.json 的 jussay；舊的 station 沒送這個鍵時是看不出來。 */
const voiceWord = (v: boolean | null | undefined) => (v === true ? '已裝' : v === false ? '還沒裝' : '看不出裝了沒有');

/** ☰（design §1）：只放次要的——範圍、檔案、設定（配對、機器、從手機答、JUSSAY、深淺色）、關於。只有點才開，不從邊緣滑出。 */
function MenuSheet({ scope, machines, voice, onScope, to, onClose, dock }: { scope: Scope; machines: MMachine[]; voice?: boolean | null; onScope(): void; to(h: string): void; onClose(): void; dock(el: HTMLDivElement | null): void }) {
  const link = (h: string, Icon: typeof House, label: string, sub: string) => (
    <li><a className="m-row" href={h} data-action="menu-link" onClick={(e) => { e.preventDefault(); to(h); }}><Icon aria-hidden="true" /><span>{label}</span><small className="text-muted-foreground">{sub}</small></a></li>
  );
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="left" data-block="m-drawer" className="m-sheet" showCloseButton={false}>
        <SheetHeader className="m-sheet-head">
          <div className="m-sheet-top">
            <SheetTitle className="sd-h2 m-sheet-h">station</SheetTitle>
            <Button variant="ghost" className="m-icon-btn ms-auto" data-action="close-drawer" aria-label="關上選單" onClick={onClose}><X aria-hidden="true" /></Button>
          </div>
          <SheetDescription className="sr-only">範圍、檔案、設定、關於</SheetDescription>
        </SheetHeader>
        <div ref={dock} />
        <div className="m-sheet-body">
          <ul className="m-rows">
            <li><button type="button" className="m-row" data-action="open-scope" onClick={onScope}><Monitor aria-hidden="true" /><span>範圍</span><small className="text-muted-foreground" dir="auto">{scopeLabel(scope)}</small></button></li>
            {link('#/files', FolderCode, '檔案', '各 session 改過的檔')}
          </ul>
          <section aria-labelledby="m-drw-set"><h3 id="m-drw-set" className="sd-h2">設定</h3><ul className="m-rows">
            {link('#/set/pair', Smartphone, '配對', '這支手機')}
            {link('#/set/machines', Server, '機器', machines.filter((x) => x.state === 'on').length + ' 台開著')}
            {link('#/set/answer', CirclePause, '從手機答', '停在 gate 時先等手機')}
            {link('#/set/voice', Mic, '語音 JUSSAY', voiceWord(voice))}
            <li><ThemeRow /></li>
          </ul></section>
          <ul className="m-rows">{link('#/about', Info, '關於', 'station 手機版')}</ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}
const GATE_WAIT: [string, string][] = [['off', '關'], ['60', '1 分'], ['120', '2 分'], ['300', '5 分']];
/** ☰ 的子頁。從手機答只列這台的專案：/profile 不在 lib/peers.js 的轉送清單上。 */
function PageBody({ k, poll, rows, host, onPaired, open }: { k: string; poll: Poll<MobileModel>; rows: MRow[]; host: string; onPaired(): void; open(id: string, machine?: string): void }) {
  const [said, setSaid] = useState<Record<string, string>>({});
  if (k === 'pair') return <Pair auto={null} onPaired={onPaired} />;
  if (k === 'voice') {
    const j = poll.data?.jussay;
    return <p className="sd-p">{j === true ? '這台電腦裝了 JUSSAY：回覆框的麥克風可以按，講的話會轉成文字放進回覆框，按送出才會送。'
      : j === false ? 'JUSSAY 還沒裝，回覆框的麥克風先灰著。裝好之後，按麥克風說話會自動轉成文字放進回覆框；JUSSAY 怎麼裝還沒定，裝好之前打字照樣能送。'
      : '還看不出這台電腦裝了 JUSSAY 沒有；讀到之後這裡會寫。打字照樣能送。'}</p>;
  }
  if (k === 'about') return <p className="sd-p">station 手機版 · 連著 <span dir="auto">{host || '電腦'}</span>，經 Tailscale。</p>;
  if (!['machines', 'answer', 'files'].includes(k)) return <p className="sd-p">這個網址沒有對應的畫面，可能是舊的連結。回到「等你」重新點一次。</p>;
  if (!poll.data) return <><ReadProblem poll={poll} />{poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}</>;
  if (k === 'machines') return (
    <ul className="m-rows" data-block="m-machines">{(poll.data.machines ?? []).map((x) => (
      <li key={x.name} className="m-row">
        <span className="m-row-1"><span className="m-row-name"><span className="m-live-dot" data-off={x.state === 'on' ? undefined : ''} aria-hidden="true" /><span dir="auto">{x.name}</span>{x.me ? '（這台）' : ''}</span><span className="m-state">{MACHINE_WORD[x.state]}</span></span>
        <span className="m-row-2">{x.state === 'unpaired' ? <>在 <span dir="auto">{x.name}</span> 的 station 按「配對別台」配對</> : x.n + ' 個 session' + (x.state === 'off' && x.seen ? ' · 最後看到 ' + hhmm(x.seen) : '')}</span>
      </li>))}</ul>
  );
  if (k === 'answer') {
    const roots = new Map<string, string>();
    // hooks/gate.js reads gate.station from the session's project dir (lib/profile.js profileFor), root/<project> when the session sets project.
    for (const r of rows) { const dir = projectDir(r.root, r.project); if (!peerOf(r, host) && !roots.has(dir)) roots.set(dir, r.project); }
    const set = async (root: string, value: string) => {
      setSaid((s) => ({ ...s, [root]: '寫入中…' }));
      const r = await postForm('/profile', { scope: 'project', project: root, key: 'gate.station', value });
      setSaid((s) => ({ ...s, [root]: r.ok ? (value === 'off' ? '已關：gate 照常在終端問' : '已開：gate 先等手機 ' + value + ' 秒')
        : r.status === 0 ? '沒寫進去：連不到電腦，確認它醒著再按一次。' : '沒寫進去（' + r.status + '）：電腦沒收下，重新整理再按一次。' }));
    };
    return (
      <section data-block="m-answer-set" className="m-sec">
        <p className="sd-p text-muted-foreground">開了之後，這個專案的 session 停在 gate 或提問時，先等手機答這麼久，逾時才回終端問。</p>
        {roots.size === 0 && <p className="sd-p"><span dir="auto">{host || '這台'}</span> 上沒有開著的專案。</p>}
        <ul className="m-rows">{[...roots].map(([root, project]) => (
          <li key={root} className="m-row"><span className="m-row-name" dir="auto">{project}</span>
            <span role="group" aria-label={project + ' 從手機答'} className="flex flex-wrap gap-2">{GATE_WAIT.map(([v, w]) => <Button key={v} variant="outline" className="m-btn" data-action="gate-station" onClick={() => void set(root, v)}>{w}</Button>)}</span>
            {said[root] && <span className="m-row-2" role="status">{said[root]}</span>}</li>))}</ul>
      </section>
    );
  }
  return (
    <ul className="m-rows" data-block="m-files-list">{rows.map((r) => {
      const peer = peerOf(r, host);
      return <li key={(r.machine ?? '') + r.id}><a className="m-row" href={sessionHref(r.id, peer)} onClick={(e) => { e.preventDefault(); open(r.id, peer); }}>
        <span className="m-row-name" dir="auto">{r.task || '未命名的任務'}</span><span className="m-row-2"><span dir="auto">{r.project}</span> · <span dir="auto">{r.machine}</span> · 到 session 的 Diff 看改過的檔</span></a></li>;
    })}</ul>
  );
}

const Frame = ({ children }: { children: ReactNode }) => <div className="m-frame"><div data-block="m-phone" className="m-phone">{children}</div></div>;
/** ☰ 子頁的頂列：← 與頁名（prototype subHead）。 */
function SubHead({ title, back }: { title: string; back(): void }) {
  return (
    <header data-block="m-sub-head" className="m-top">
      <Button variant="ghost" className="m-icon-btn" data-action="back" aria-label="返回" onClick={back}><ChevronLeft className="ic-flip" aria-hidden="true" /></Button>
      <h1>{title}</h1>
    </header>
  );
}
const PAGE_TITLE: Record<string, string> = { pair: '配對', machines: '機器', answer: '從手機答', voice: '語音 JUSSAY', about: '關於', files: '檔案' };

// data and load are App's station-data read (App.tsx:200); /m reads neither (design §3).
export function Mobile({ now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
  const nav = useNav();
  const tab = tabOf(nav.hash);
  const sid = sessionOf(nav.hash);
  // session 頁的資料由 MobileSession 自己讀，這裡停讀；usePoll 留著上一次的清單，藏著的收件匣不會以為 gate 都走了而忘掉留著的回答，回到列表也不閃讀取中。
  const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);
  // 列表停讀時（session 頁）響鈴照樣要知道新 gate：同一份 mobile.json 另讀一條，兩條只有一條在跑。
  const side = usePoll<MobileModel>(tab === 'session' ? '/station/mobile.json' : null, 5000);
  const armed = useGateChime(tab === 'session' ? side.data : list.data);
  const [scope, setScope] = useState<Scope>(ALL);
  // 網址帶的配對碼只在 mobile.json 回 401 時送一次（舊 /m，assets/station/mobile.js:2071），送過就丟；pairOk 讓「配對好了」留到離開等你為止。
  const [pairCode, setPairCode] = useState(() => codeIn(window.location.hash));
  const [pairOk, setPairOk] = useState(false);
  useEffect(() => setPairOk(false), [tab]);
  const unpaired = list.error?.status === 401;
  const paired = () => {
    if (tabOf(window.location.hash) === 'inbox') setPairOk(true);
    if (/^#\/pair\//.test(window.location.hash)) nav.replace('#/');
    list.retry();
    reload();
  };
  const m = list.data;
  const host = m?.host ?? '';
  const all = m ? [...m.stopped, ...m.tasks] : [];
  const rows = all.filter((r) => inScope(r, scope));
  const waiting = rows.filter((r) => r.gate && !r.was).length;
  const rest = rows.filter((r) => !r.gate);
  const nRun = rest.filter((r) => stateOf(r) !== 'idle').length;
  const open = (id: string, machine?: string) => nav.go(sessionHref(id, machine));
  // null: the session page or a ☰ page is up, and the four tabs are not drawn.
  const top: Top | null = tab === 'session' || tab === 'page' ? null : tab;
  // prototype navTab：從等你去別格留一格歷史，其他格之間互換不留，所以返回一定先回到等你。
  const navTab = (to: (typeof TABS)[number]) => {
    if (to.key === top) return window.scrollTo(0, 0);
    if (top === 'inbox') return nav.go(to.href);
    if (to.key === 'inbox' && nav.depth() > 0) return window.history.back();
    nav.replace(to.href);
  };
  const live = list.error ? '連不到' + (host ? ' ' + host : '電腦') : (host ? host + ' ' : '電腦') + '連著';
  const key = pageOf(nav.hash);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  // ☰ and 範圍 are modal: the page under them is inert, so a held answer's 復原 draws inside the open layer instead.
  const [layerDock, setLayerDock] = useState<HTMLDivElement | null>(null);
  // Inside .m-phone: its 412px frame, focus ring and the shared sd-link rule that gives MobileSession's links a 44px target are scoped to it.
  return (
    <Frame>
      <div ref={setDock} />
      {tab === 'session' && sid !== null && <MobileSession id={sid} machine={machineOf(nav.hash) ?? undefined} back={() => nav.back('#/')} />}
      {tab === 'page' && <>
        <SubHead title={PAGE_TITLE[key] ?? '找不到這頁'} back={() => nav.back('#/')} />
        <main className="m-main" data-block={'m-page-' + key}>
          <PageBody key={key} k={key} poll={list} rows={all} host={host} onPaired={() => { list.retry(); reload(); }} open={open} />
        </main>
      </>}
      {top && <header data-block="m-topbar" className="m-top">
        <Button variant="ghost" className="m-icon-btn" data-action="open-drawer" aria-label="選單：範圍、檔案、設定、關於" aria-haspopup="dialog" onClick={() => nav.openLayer('drawer')}><Menu aria-hidden="true" /></Button>
        <h1>{TABS.find((t) => t.key === top)!.label}</h1>
        <span className="m-live" role="status"><span className="m-live-dot" data-off={list.error ? '' : undefined} aria-hidden="true" /><span className="m-live-t">{live}</span></span>
      </header>}
      {/* This main stays mounted, hidden, under the session page and the ☰ pages, and MobileInbox stays mounted on every tab, so an
          answer held for its 5-second 復原 keeps going. Off 等你 its toast (已回答 … 復原, then how it went) draws in the dock at the
          top, so a held answer is never sent out of sight. m-main is off while hidden, as its display: flex would beat [hidden]. */}
      <main className={top ? 'm-main' : undefined} hidden={!top}>
        {/* Only with data, so an unpaired 等你 still opens on 配對; on every tab, as each list follows the 範圍. */}
        {m && <ScopeChip scope={scope} onOpen={() => nav.openLayer('scope')} />}
        {top === 'inbox' && <>
          {(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
          {m && !armed && <p data-block="m-chime" className="m-chime">點一下這頁，之後有新的 gate 開出時這頁會響一聲、震一下（iPhone 不會震）。手機鎖著或這頁不在前面時不會響。</p>}
          {m && <PushControl />}
          <ReadProblem poll={list} />
          {list.loading && <><span className="m-sk m-sk-q" /><span className="m-sk m-sk-card" /></>}
        </>}
        <div hidden={top !== 'inbox' || !m}><MobileInbox rows={rows} scope={scope} host={host} open={open} toastIn={layerDock ?? (top === 'inbox' ? null : dock)} /></div>
        {top === 'inbox' && m && <a className="sd-link" href="#/sessions" data-action="more-sessions" onClick={(e) => { e.preventDefault(); navTab(TABS[1]); }}>其他 session：{nRun} 個在跑、{rest.length - nRun} 個停著</a>}
        {top === 'sessions' && <SessionsScreen poll={list} rows={rows} host={host} now={now} open={open} />}
        {top === 'todo' && <TodoScreen scope={scope} host={host} />}
        {top === 'review' && <>
          <DoneList poll={list} done={(m?.done ?? []).filter((d) => inScope(d, scope))} machines={m?.machines ?? []} />
          <a className="sd-link" href={'/?full=1' + hrefOf('review')}>到桌機 回顧 看總覽、花費、週報</a>
        </>}
      </main>
      {top && <nav data-block="m-tabbar" className="m-tabs" aria-label="主要分頁">
        {TABS.map((t) => (
          <a key={t.key} className="m-tab" href={t.href} data-action={'tab-' + t.key} aria-current={top === t.key ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navTab(t); }}>
            <t.Icon aria-hidden="true" />{t.label}
            {t.key === 'inbox' && waiting > 0 && <><span className="m-tab-n" aria-hidden="true">{waiting}</span><span className="sr-only">，{waiting} 個在等你</span></>}
          </a>
        ))}
      </nav>}
      {nav.layer === 'drawer' && <MenuSheet scope={scope} machines={m?.machines ?? []} voice={m?.jussay} onScope={() => nav.openLayer('scope')} to={nav.layerTo} onClose={nav.closeLayer} dock={setLayerDock} />}
      {nav.layer === 'scope' && <ScopeSheet machines={m?.machines ?? []} projects={projectsOf(all)} scope={scope} onPick={(s) => { setScope(s); nav.closeLayer(); }} onClose={nav.closeLayer} dock={setLayerDock} />}
    </Frame>
  );
}

