// station-ui/src/components/Settings.tsx — F9 設定頁（mockup-F9.html）。手機 /m（手機遠端開關、配對 QR、
// 已配對的手機、每回合等多久、另一台電腦）和介面語言存在這台機器，改了就存。專案設定是 J2 的 ProfileSetup。
// prose 編輯器不在這頁，在 F7 文件頁的 prose 分頁（design 的 Gate 決定第一條）。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Check, ChevronRight, CircleAlert, CircleCheck, Clock, Copy, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProfileSetup } from '@/components/ProfileSetup';
import { getJson, postForm } from '@/lib/fetch';
import { agoLabel, dayOf } from '@/lib/model.js';
import type { PageProps } from '@/lib/route';
import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from '@/lib/settings';
import type { Device, MachineKey, Peer, Remote } from '@/lib/settings';
import './Settings.css';

const UNDO_MS = 8000;
const POLL_MS = 3000;
type Say = { ok: boolean; text: string };
type Save = (k: MachineKey, v: string, label: string) => void;

/** 機器層的一個鍵改了就存；held 是剛存的值，station data 追上前先顯示它，沒存進去就退回。 */
function useMachineSave(nonce: string, m: Record<string, unknown>) {
  const [say, setSay] = useState<Record<string, Say>>({});
  const [held, setHeld] = useState<Record<string, string>>({});
  const save = useCallback<Save>(async (k, v, label) => {
    setHeld((h) => ({ ...h, [k]: v }));
    const got = await saveMachine(k, v, nonce);
    if (!got.ok) setHeld((h) => (h[k] === v ? Object.fromEntries(Object.entries(h).filter(([x]) => x !== k)) : h));
    setSay((s) => ({ ...s, [k]: got.ok ? { ok: true, text: '已存進這台機器：' + label } : { ok: false, text: '沒存進去：' + got.why } }));
  }, [nonce]);
  // 追上之後就讓給 station data，別處（右上角的語言）之後改的值才看得到。
  useEffect(() => {
    setHeld((h) => {
      const keep = Object.entries(h).filter(([k, v]) => mval(m, k) !== v);
      return keep.length === Object.keys(h).length ? h : Object.fromEntries(keep);
    });
  }, [m]);
  return { say, held, save };
}
function Saved({ say }: { say?: Say }) {
  return (
    <p className={say && !say.ok ? 'st-err' : 'st-saved'} role="status">
      {say?.ok ? <Check className="size-4" aria-hidden="true" /> : null}
      {say ? <span>{say.text}</span> : null}
    </p>
  );
}
// 這頁的路由在 hash 裡（#/settings），段落連結照預設走會把 hash 換成 #st-phone、跳回首頁。
const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ block: 'start' });
};

type Card = { r: Remote | null; why: string | null; done: Device | null; busy: string; copied: string; now: number; pair(): void; copy(url: string): void; retry(): void };
function PairCard({ r, why, done, busy, copied, now, pair, copy, retry }: Card) {
  if (!r && why) {
    return (
      <div data-block="phone-qr" data-state="error" data-off="" className="st-pair" role="alert">
        <div className="st-off"><p className="st-pair-h">讀不到手機遠端的狀態：{why}</p><p className="st-help">確認 station serve 還在跑，再讀一次。</p>
          <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />再讀一次手機遠端</Button></div>
      </div>
    );
  }
  if (!r) return <div data-block="phone-qr" data-state="loading" className="st-pair" aria-busy="true"><div className="st-qr st-sk" /><span className="sr-only">讀取手機遠端的狀態</span></div>;
  if (!r.on) {
    return (
      <div data-block="phone-qr" data-state="empty" data-off="" className="st-pair">
        <div className="st-off">
          <h3 className="st-pair-h">手機遠端關著</h3>
          <p>只在這台電腦看得到（127.0.0.1）</p>
          <p className="st-help">打開之後，同一個 tailnet 裡的手機能開手機頁 /m，在外面看概覽、回 gate。</p>
          <h4 className="st-h4">開之前要先完成</h4>
          <ul className="st-need"><li>這台電腦與手機都裝好 Tailscale，並登入同一個帳號。</li><li>在 tailnet 的 admin console 打開 MagicDNS 與 HTTPS 憑證。</li></ul>
          <p className="st-help">兩項都好了，打開右上的「手機遠端」開關，這裡就換成配對 QR。不熟 Tailscale 的話，留著關就好。</p>
        </div>
      </div>
    );
  }
  if (!r.active) {
    return (
      <div data-block="phone-qr" data-state="error" data-off="" className="st-pair">
        <div className="st-off">
          <p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>Tailscale 沒有替監控站開門</b></p>
          {r.warning ? <p className="st-help">{r.warning}</p> : null}
          <p className="st-help">手機連不進來。確認這台電腦的 Tailscale 開著、<code>tailscale serve</code> 指到監控站，再重新檢查。</p>
          <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新檢查 Tailscale</Button>
        </div>
      </div>
    );
  }
  const again = <Button variant="outline" size="sm" data-action="pair" disabled={busy === 'pair'} aria-busy={busy === 'pair' || undefined} onClick={pair}><RefreshCw aria-hidden="true" />{done ? '再配一支手機' : '換一個 QR'}</Button>;
  if (done) {
    return (
      <div data-block="phone-qr" data-state="paired" className="st-pair">
        <div className="st-qr st-qr-done" role="img" aria-label={'已配對 ' + done.name}><CircleCheck className="st-done-ic" aria-hidden="true" /><b>已配對</b><span dir="auto">{done.name}</span></div>
        <div className="st-pair-body">
          <div className="st-pair-meta" role="status"><span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />已配對</span><span className="text-muted-foreground"><span className="tabular-nums">{clock(done.paired)}</span> 配好；這個 QR 已經用掉</span></div>
          <h3 className="st-pair-h" dir="auto">{done.name + ' 已配對，可以在手機開 /m'}</h3>
          <p className="st-help">手機的監控站列表會出現這台電腦。要再配一支，按下面的鈕產生新的 QR。</p>
          <div className="st-pair-foot">{again}<span className="st-note text-muted-foreground">新的 QR 一樣 10 分鐘內有效。</span></div>
        </div>
      </div>
    );
  }
  if (!r.code) {
    return (
      <div data-block="phone-qr" data-off="" className="st-pair">
        <div className="st-off"><p className="st-pair-h">目前沒有可用的配對代碼。</p><p className="st-help">按下面的鈕產生新的 QR，10 分鐘內有效。</p>
          <div className="st-pair-foot">{again}</div></div>
      </div>
    );
  }
  const code = r.code;
  const expired = r.until != null && now > r.until;
  return (
    <div data-block="phone-qr" className="st-pair" aria-label="配對手機">
      <div className="st-qr" role="img" aria-label={'配對 QR，代碼 ' + code}><img src={'/station/remote/qr.svg?c=' + encodeURIComponent(code)} alt="" /></div>
      <div className="st-pair-body">
        <div className="st-pair-meta" role="status">
          {expired ? <><span className="st-badge st-badge-bad"><CircleAlert className="size-4" aria-hidden="true" />已過期</span><span className="text-muted-foreground"><span className="tabular-nums">{clock(r.until)}</span> 失效了；按「換一個 QR」產生新的</span></>
            : <><span className="st-badge st-badge-wait"><Clock className="size-4" aria-hidden="true" />等手機掃描</span><span className="text-muted-foreground">10 分鐘內有效，到 <span className="tabular-nums">{clock(r.until)}</span> 失效</span></>}
        </div>
        <h3 className="st-pair-h">用手機的相機掃這個 QR</h3>
        <ol className="st-steps"><li>手機和這台電腦登入同一個 Tailscale 帳號。</li><li>掃左邊的 QR；相機掃不到時，在手機打開下面的網址，輸入配對代碼。</li><li>手機顯示「已配對」，右邊的清單會多一支。</li></ol>
        <dl className="st-kv">
          <div><dt>配對代碼</dt><dd><span className="st-code">{code}</span></dd></div>
          <div><dt>手機網址</dt><dd><code className="st-url">{r.url}</code><Button variant="outline" size="sm" data-action="copy-url" onClick={() => copy(r.url ?? '')}><Copy aria-hidden="true" /><span>{copied || '複製網址'}</span></Button></dd></div>
        </dl>
        <div className="st-pair-foot">{again}<span className="st-note text-muted-foreground">換了之後，舊的 QR 立刻失效。</span></div>
      </div>
    </div>
  );
}

type DevProps = { list: Device[] | null; why: string | null; fresh: string | null; gone: string[]; now: number; revoke(id: string): void; undo(id: string): void; retry(): void };
function Devices({ list, why, fresh, gone, now, revoke, undo, retry }: DevProps) {
  return (
    <div data-block="phone-devices" className="st-devs">
      <h3 className="st-h4" tabIndex={-1}>已配對的手機 <span className="text-muted-foreground tabular-nums">{list ? list.length + ' 支' : ''}</span></h3>
      {!list && why ? (
        <div data-state="error" role="alert" className="st-empty"><p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>讀不到已配對的手機</b></p>
          <p className="st-help">serve 沒有回應 GET /station/remote（{why}）。</p>
          <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取已配對的手機</Button></div>
      ) : !list ? <div data-state="loading" aria-busy="true" className="st-sk st-sk-row" /> : !list.length ? (
        <div data-state="empty" className="st-empty"><p>還沒有配對的手機。</p><p className="text-muted-foreground">用手機掃左邊的 QR，配好的手機會列在這裡，之後隨時能解除。</p></div>
      ) : (
        <ul className="st-dev-list">{list.map((d) => (
          <li key={d.id} className="st-dev">
            <Smartphone className="size-4 st-dev-ic" aria-hidden="true" />
            <span className="st-dev-text"><span className="st-dev-name" dir="auto">{d.name}{d.id === fresh ? <> <span className="st-dev-new">剛配好</span></> : null}</span>
              <span className="st-dev-meta">配對於 <span className="tabular-nums">{dayOf(d.paired)}</span> · 最後連線 <span className="tabular-nums">{(d.seen > 0 && agoLabel(now - d.seen)) || '—'}</span></span></span>
            {gone.includes(d.id) ? (
              <span className="st-dev-gone" role="status"><span>已解除配對 <bdi>{d.name}</bdi>，8 秒內可以復原</span>
                <Button variant="outline" size="sm" data-action="undo-revoke" data-id={d.id} onClick={() => undo(d.id)}>復原配對 <bdi>{d.name}</bdi></Button></span>
            ) : (
              <Button variant="outline" size="sm" className="st-dev-btn" data-action="revoke" data-id={d.id} aria-label={'解除配對「' + d.name + '」（配對於 ' + dayOf(d.paired) + '）'} onClick={() => revoke(d.id)}>
                <span>解除配對「<bdi>{d.name}</bdi>」</span></Button>
            )}
          </li>))}</ul>
      )}
    </div>
  );
}

function Hold({ value, say, save }: { value: string; say?: Say; save: Save }) {
  const [custom, setCustom] = useState(false);
  const [secs, setSecs] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const mine = value !== '' && value !== '600';
  const isCustom = custom || mine;
  const typed = secs ?? (mine ? value : '');
  const bad = isCustom && typed !== '' && !holdOk(typed);
  useEffect(() => { if (custom) box.current?.focus(); }, [custom]);
  const pick = (v: string, label: string) => { setCustom(false); setSecs(null); save('phone.hold', v, label); };
  return (
    <fieldset data-block="phone-hold" className="st-field">
      <legend className="st-legend">手機接上 session 時，每回合等你多久</legend>
      <p className="st-help" id="hold-help">每回合結束後，等手機的下一句最多這麼久；逾時就把 session 交還電腦。改了就存進這台機器。</p>
      <div className="st-chips" aria-describedby="hold-help">
        <label className="st-chip"><input type="radio" name="hold" value="" checked={!isCustom && value === ''} onChange={() => pick('', '30 分鐘')} />30 分鐘<span className="text-muted-foreground">（預設）</span></label>
        <label className="st-chip"><input type="radio" name="hold" value="600" checked={!isCustom && value === '600'} onChange={() => pick('600', '10 分鐘')} />10 分鐘</label>
        <label className="st-chip"><input type="radio" name="hold" value="custom" checked={isCustom} onChange={() => setCustom(true)} />自訂秒數</label>
        {isCustom ? (
          <span className="st-custom"><label className="st-label" htmlFor="hold-secs">秒數</label>
            <input ref={box} id="hold-secs" className="st-input" inputMode="numeric" placeholder="例：900" value={typed} aria-invalid={bad || undefined} aria-describedby="hold-secs-help"
              onChange={(e) => setSecs(e.target.value.trim())} onBlur={() => { if (holdOk(typed) && typed !== value) save('phone.hold', typed, typed + ' 秒'); }} />
            <span id="hold-secs-help" className={bad ? 'st-err' : 'st-note text-muted-foreground'}>{bad ? '要 1 到 1800 之間的整數秒；1800 秒就是 30 分鐘。' : '1 到 1800'}</span></span>
        ) : null}
      </div>
      <Saved say={say} />
    </fieldset>
  );
}

function Peers({ nonce }: { nonce: string }) {
  const [rows, setRows] = useState<Peer[] | null>(null);
  const [why, setWhy] = useState('');
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [st, setSt] = useState<Record<string, { busy?: boolean; why?: string; status?: number; need?: boolean; ok?: boolean }>>({});
  const read = useCallback(async () => {
    const got = await getJson<unknown>('/station/mobile.json');
    if (got.ok) { setRows(peersOf(got.data)); setWhy(''); } else setWhy(got.why);
  }, []);
  useEffect(() => { void read(); }, [read]);
  const pair = async (p: Peer) => {
    const code = (codes[p.dnsName] ?? '').trim().toUpperCase();
    if (!code) { setSt((s) => ({ ...s, [p.dnsName]: { need: true } })); return; }
    setSt((s) => ({ ...s, [p.dnsName]: { busy: true } }));
    const got = await postForm('/station/peers/pair', { nonce, dnsName: p.dnsName, code });
    setSt((s) => ({ ...s, [p.dnsName]: got.ok ? { ok: true } : { why: got.why, status: got.status } }));
  };
  return (
    <details data-block="phone-peers" className="st-peers">
      <summary><ChevronRight className="size-4 st-peers-chev" aria-hidden="true" /><span>連另一台電腦的監控站</span>
        <span className="st-peers-sub text-muted-foreground">讓這台的手機頁也列出那台的 session · tailnet 上 <span className="tabular-nums">{rows ? rows.length : '—'}</span> 台</span></summary>
      {why ? (
        <div data-state="error" role="alert" className="st-peers-state"><p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" />讀不到 tailnet 上的監控站：{why}</p>
          <Button variant="outline" size="sm" data-action="retry" onClick={() => void read()}><RefreshCw aria-hidden="true" />再讀一次 tailnet 的監控站</Button></div>
      ) : !rows ? <div data-state="loading" aria-busy="true" className="st-peers-state"><div className="st-sk st-sk-row" /><span className="sr-only">讀取中</span></div>
        : !rows.length ? <p data-state="empty" className="st-help st-pad">tailnet 上沒有別台開著監控站的電腦。那台打開手機遠端後，會列在這裡。</p>
        : (
          <ul className="st-peer-list">{rows.map((p, i) => {
            const s = st[p.dnsName] ?? {};
            const id = 'peer-' + i;
            // 只有 403 是代碼被拒（scripts/station.js:1035）；409、404、502、網路錯是那台連不到或不肯配，換代碼也沒用。
            const err = s.why && s.status === 403 ? '代碼不對或已過期（' + s.why + '）。到 ' + p.name + ' 的手機遠端卡按「換一個 QR」，輸入新的代碼。'
              : s.why ? '連不到 ' + p.name + ' 的監控站，或那台不肯配對（' + s.why + '）。確認那台的監控站開著、手機遠端打開，再按一次配對。' : s.need ? '先輸入 ' + p.name + ' 手機遠端卡上的代碼。' : '';
            return (
              <li key={p.dnsName} className="st-peer"><Monitor className="size-4 st-dev-ic" aria-hidden="true" />
                <span className="st-dev-text"><span className="st-dev-name" dir="auto">{p.name}</span><code className="st-peer-dns">{p.dnsName}</code></span>
                {p.paired || s.ok ? <span className="st-badge st-badge-ok st-peer-end" data-paired=""><CircleCheck className="size-4" aria-hidden="true" />已配對</span> : (
                  <div className="st-peer-form st-peer-end"><label className="st-label" htmlFor={id}>{p.name} 手機遠端卡上的代碼</label>
                    <div className="st-peer-row">
                      <input id={id} className="st-input" maxLength={8} autoComplete="off" spellCheck={false} placeholder="例：K7Q4MZ2P" readOnly={s.busy} value={codes[p.dnsName] ?? ''}
                        aria-invalid={err ? true : undefined} aria-describedby={err ? id + '-err' : undefined} onChange={(e) => setCodes((c) => ({ ...c, [p.dnsName]: e.target.value }))} />
                      <Button variant="outline" size="sm" data-action="peer-pair" disabled={s.busy} aria-busy={s.busy || undefined} onClick={() => void pair(p)}>{s.busy ? '配對中⋯' : '配對這台電腦'}</Button></div>
                    {err ? <p id={id + '-err'} className="st-err"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />{err}</p> : null}</div>
                )}
              </li>
            );
          })}</ul>
        )}
    </details>
  );
}

function Phone({ nonce, now, hold }: { nonce: string; now: number; hold: ReactNode }) {
  const [r, setR] = useState<Remote | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const [base, setBase] = useState<Device[] | null>(null);
  const [done, setDone] = useState<Device | null>(null);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState('');
  const [gone, setGone] = useState<string[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const nonceRef = useRef(nonce);
  nonceRef.current = nonce;
  const root = useRef<HTMLElement>(null);
  // 重畫會換掉剛按的鈕（換 QR、解除、復原），焦點移到接手的那一顆，等它能按了才移。
  const want = useRef<{ action: string; id?: string } | 'devices' | null>(null);
  useEffect(() => {
    const w = want.current;
    if (!w) return;
    const el = w === 'devices' ? root.current?.querySelector<HTMLElement>('[data-block="phone-devices"] h3')
      : [...(root.current?.querySelectorAll<HTMLElement>('[data-action="' + w.action + '"]') ?? [])].find((b) => w.id === undefined || b.dataset.id === w.id);
    if (el && !el.matches(':disabled')) { el.focus(); want.current = null; }
  });
  const read = useCallback(async () => {
    const got = await getJson<Remote>('/station/remote');
    if (!got.ok) { setWhy(got.why); return null; }
    setWhy(null);
    setR(got.data);
    return got.data;
  }, []);
  const fresh = useCallback(async () => {
    const got = await read();
    if (got) { setBase(got.devices); setDone(null); }
  }, [read]);
  useEffect(() => { void fresh(); }, [fresh]);
  // 等手機掃描時每 3 秒再讀一次；多出一支沒見過的就是剛配好的那支（GET /station/remote 的 devices）。
  useEffect(() => {
    if (!r?.on || !r.active || !base || done) return;
    const t = setInterval(async () => {
      const got = await read();
      const d = got ? newDevice(base, got.devices) : null;
      if (d) setDone(d);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [r?.on, r?.active, base, done, read]);
  // 解除配對在伺服端收不回來，所以 8 秒的復原是晚送；離開這頁時還在等的照樣送出。
  useEffect(() => () => {
    for (const [id, t] of timers.current) {
      clearTimeout(t);
      void postForm('/station/remote/revoke', { nonce: nonceRef.current, id });
    }
  }, []);
  const toggle = async (on: boolean) => {
    setBusy('switch');
    const got = await saveMachine('station.remote', on ? 'true' : 'false', nonce);
    setSaid(got.ok ? '' : '手機遠端沒改成：' + got.why);
    await fresh();
    setBusy('');
  };
  const pair = async () => {
    setBusy('pair');
    want.current = { action: 'pair' };
    const got = await postForm('/station/remote/code', { nonce });
    setSaid(got.ok ? '' : '沒換成新的 QR：' + got.why);
    setCopied('');
    await fresh();
    setBusy('');
  };
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('已複製');
    } catch {
      setCopied('沒複製到，請手動選取網址');
    }
  };
  const revoke = (id: string) => {
    setGone((g) => [...g, id]);
    want.current = { action: 'undo-revoke', id };
    timers.current.set(id, setTimeout(async () => {
      timers.current.delete(id);
      const got = await postForm('/station/remote/revoke', { nonce: nonceRef.current, id });
      // 復原鈕這就要拆掉；焦點還在它上面的話給個去處，不然掉回 body。
      const a = document.activeElement;
      if (a instanceof HTMLElement && a.dataset.action === 'undo-revoke' && a.dataset.id === id) want.current = got.ok ? 'devices' : { action: 'revoke', id };
      setSaid(got.ok ? '' : '沒解除配對：' + got.why);
      setGone((g) => g.filter((x) => x !== id));
      await read();
    }, UNDO_MS));
  };
  const undo = (id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    want.current = { action: 'revoke', id };
    setGone((g) => g.filter((x) => x !== id));
  };
  const on = Boolean(r?.on);
  return (
    <section ref={root} data-block="settings-phone" id="st-phone" className="st-sec" aria-labelledby="st-phone-h">
      <div className="st-sec-head">
        <div className="st-sec-title">
          <h2 id="st-phone-h" className="st-h2">手機 /m</h2>
          <p className="st-help">手機遠端開著時，同一個 tailnet 裡的手機能打開監控站的手機頁，在外面看總覽、回 gate。</p>
        </div>
        <div className="st-remote">
          {r?.on && r.active ? <span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />Tailscale 已連上</span> : null}
          <label className="st-switch"><span>手機遠端</span>
            <input type="checkbox" role="switch" data-action="remote-switch" checked={on} disabled={!r || busy === 'switch'} aria-busy={busy === 'switch' || undefined} onChange={(e) => void toggle(e.target.checked)} />
            <span className="st-switch-word" aria-hidden="true">{on ? '開' : '關'}</span></label>
        </div>
      </div>
      {said ? <p className="st-err" role="alert"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />{said}</p> : null}
      <div className="st-phone-grid">
        <PairCard r={r} why={why} done={done} busy={busy} copied={copied} now={now} pair={() => void pair()} copy={(u) => void copy(u)} retry={() => void fresh()} />
        <Devices list={r ? r.devices : null} why={why} fresh={done?.id ?? null} gone={gone} now={now} revoke={revoke} undo={undo} retry={() => void fresh()} />
      </div>
      {hold}
      {r?.on && r.active ? <Peers nonce={nonce} /> : null}
    </section>
  );
}

const LANGS = [['zh', '中文'], ['en', 'English'], ['', '不設：站頁照瀏覽器，面板中文']] as const;
function Lang({ value, say, save }: { value: string; say?: Say; save: Save }) {
  return (
    <section data-block="settings-lang" id="st-lang" className="st-sec" aria-labelledby="st-lang-h">
      <fieldset className="st-field">
        <legend className="st-legend-h"><h2 id="st-lang-h" className="st-h2">介面語言</h2></legend>
        <p className="st-help" id="lang-help">監控站、面板都照這裡；跟右上角的語言是同一個設定。改了就存進這台機器，面板下一次更新換過去。</p>
        <div className="st-chips" aria-describedby="lang-help">
          {LANGS.map(([v, label]) => (
            <label key={v} className="st-chip"><input type="radio" name="uilang" value={v} checked={value === v} onChange={() => save('ui.lang', v, label)} />{label}</label>
          ))}
        </div>
        <Saved say={say} />
      </fieldset>
    </section>
  );
}

export function Settings({ data, now, reload }: PageProps) {
  const m = useMemo(() => machineOf(data), [data]);
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const { say, held, save } = useMachineSave(nonce, m);
  const machine = (k: MachineKey) => held[k] ?? mval(m, k);
  return (
    <div data-block="settings-page" className="st-page">
      <header data-block="settings-head" className="st-head">
        <h1 className="st-h1">設定</h1>
        <p className="st-help">手機配對和介面語言存在這台機器，改了就生效；專案設定寫進各專案的 <code>.fankeel/profile.json</code>，按寫入才會動。</p>
        <nav aria-label="設定的段落" className="st-jump">
          <a href="#st-phone" onClick={(e) => jump(e, 'st-phone')}>手機 /m</a>
          <a href="#st-profile" onClick={(e) => jump(e, 'st-profile')}>專案設定</a>
          <a href="#st-lang" onClick={(e) => jump(e, 'st-lang')}>介面語言</a>
        </nav>
      </header>
      <Phone nonce={nonce} now={now} hold={<Hold value={machine('phone.hold')} say={say['phone.hold']} save={save} />} />
      {/* ProfileSetup 自己的 section 帶 id="st-profile"，這層不再給同一個 id。 */}
      <div className="st-sec">
        <ProfileSetup data={data} nonce={nonce || undefined} reload={reload} />
      </div>
      <Lang value={machine('ui.lang')} say={say['ui.lang']} save={save} />
    </div>
  );
}
