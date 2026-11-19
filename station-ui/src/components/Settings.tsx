// station-ui/src/components/Settings.tsx — 設定頁（F9，mockup-settings.html）：要你做的事、四塊 KPI、四張工具卡（手機配對、
// 專案設定建議、已配對的手機、手機接上之後）；卡上的「看全部」是 #/settings?view=profile|devices|peers。
// 手機與語言存在這台機器，改了就存；建議套用時寫進該專案的 .fankeel/profile.json。prose 編輯器在文件頁。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ArrowLeft, Check, CircleAlert, CircleCheck, Clock, Copy, Monitor, QrCode, RefreshCw, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { ProfileSetup, SuggestCard, useSuggest } from '@/components/ProfileSetup';
import { getJson, postForm } from '@/lib/fetch';
import { agoLabel, dayOf } from '@/lib/model.js';
import { baseName } from '@/lib/profile-setup';
import type { PageProps } from '@/lib/route';
import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from '@/lib/settings';
import type { Device, MachineKey, Peer, Remote } from '@/lib/settings';
import './Settings.css';

const MAX = 5;
const VIEWS = { profile: '專案設定', devices: '已配對的手機', peers: '另一台電腦的監控站' } as const;
type View = keyof typeof VIEWS;
const viewHref = (v: View) => '#/settings?view=' + v;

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
function PairCard({ ph, now }: { ph: Phone; now: number }) {
  const { r, busy } = ph;
  const on = Boolean(r?.on);
  return (
    <ToolCard title="手機配對" block="settings-pair">
      <div className="st-remote">
        <label className="st-switch"><span>手機遠端</span>
          <input type="checkbox" role="switch" data-action="remote-switch" checked={on} disabled={!r || busy === 'switch'} aria-busy={busy === 'switch' || undefined} onChange={(e) => void ph.toggle(e.target.checked)} />
          <span className="st-switch-word" aria-hidden="true">{on ? '開' : '關'}</span></label>
        {r?.on && r.active ? <span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />Tailscale 已連上</span> : null}
      </div>
      <PairState ph={ph} now={now} />
    </ToolCard>
  );
}

function PairState({ ph, now }: { ph: Phone; now: number }) {
  const { r, why, done, busy } = ph;
  const mint = (action: 'pair-phone' | 'new-qr', text: string) => (
    <Button variant={action === 'pair-phone' ? 'default' : 'outline'} size="sm" data-action={action} disabled={busy === 'pair'} aria-busy={busy === 'pair' || undefined} onClick={() => void ph.pair()}>
      {action === 'pair-phone' ? <QrCode aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}{text}</Button>
  );
  if (!r && why) {
    return (
      <div data-state="error" role="alert" className="st-off"><p className="st-pair-h">讀不到手機遠端的狀態：{why}</p><p className="st-help">確認 station serve 還在跑，再讀一次。</p>
        <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />再讀一次手機遠端</Button></div>
    );
  }
  if (!r) return <div data-state="loading" aria-busy="true" className="st-pair"><div className="st-qr st-sk" /><span className="sr-only">讀取手機遠端的狀態</span></div>;
  if (!r.on) {
    return (
      <div data-state="empty" className="st-off">
        <h3 className="st-pair-h">手機遠端關著</h3>
        <p>只在這台電腦看得到（127.0.0.1）</p>
        <p className="st-help">打開之後，同一個 tailnet 裡的手機能開手機頁 /m，在外面看概覽、回 gate。</p>
        <h4 className="st-h4">開之前要先完成</h4>
        <ul className="st-need"><li>這台電腦與手機都裝好 Tailscale，並登入同一個帳號。</li><li>在 tailnet 的 admin console 打開 MagicDNS 與 HTTPS 憑證。</li></ul>
        <p className="st-help">兩項都好了，打開上面的開關，這裡就換成「產生配對 QR」。</p>
      </div>
    );
  }
  if (!r.active) {
    return (
      <div data-state="error" className="st-off">
        <p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>Tailscale 沒有替監控站開門</b></p>
        {r.warning ? <p className="st-help">{r.warning}</p> : null}
        <p className="st-help">手機連不進來。確認這台電腦的 Tailscale 開著、<code>tailscale serve</code> 指到監控站，再重新檢查。</p>
        <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />重新檢查 Tailscale</Button>
      </div>
    );
  }
  if (done) {
    return (
      <div data-state="paired" className="st-pair">
        <div className="st-qr st-qr-done" role="img" aria-label={'已配對 ' + done.name}><CircleCheck className="st-done-ic" aria-hidden="true" /><b>已配對</b><span dir="auto">{done.name}</span></div>
        <div className="st-pair-body">
          <p className="st-pair-meta" role="status"><span className="tabular-nums">{clock(done.paired)}</span> 配好；這個 QR 已經用掉</p>
          <h3 className="st-pair-h" dir="auto">{done.name + ' 已配對，可以在手機開 /m'}</h3>
          <div className="st-pair-foot">{mint('new-qr', '再配一支手機')}</div>
        </div>
      </div>
    );
  }
  const expired = r.until != null && now > r.until;
  if (!r.code || expired) {
    return (
      <div data-state="idle" className="st-pair">
        <div className="st-qr st-qr-slot">產生之後，QR 會出現在這裡</div>
        <div className="st-pair-body">
          <p className="st-pair-meta" role="status">{expired ? '上一個 QR 在 ' + clock(r.until) + ' 失效了' : '還沒有產生 QR'}</p>
          <p className="st-help">手機和這台電腦登入同一個 Tailscale 帳號，按下面的鈕產生 QR，用手機相機掃。QR 10 分鐘內有效。</p>
          <div className="st-pair-foot">{mint('pair-phone', '產生配對 QR')}</div>
        </div>
      </div>
    );
  }
  return (
    <div data-state="qr" className="st-pair">
      <div className="st-qr" role="img" aria-label={'配對 QR，代碼 ' + r.code}><img src={'/station/remote/qr.svg?c=' + encodeURIComponent(r.code)} alt="" /></div>
      <div className="st-pair-body">
        <p className="st-pair-meta" role="status"><span className="st-badge st-badge-wait"><Clock className="size-4" aria-hidden="true" />等手機掃描</span><span>到 <span className="tabular-nums">{clock(r.until)}</span> 失效</span></p>
        <dl className="st-kv">
          <div><dt>配對代碼</dt><dd><span className="st-code">{r.code}</span></dd></div>
          <div><dt>或在手機開</dt><dd><code className="st-url">{r.url}</code></dd></div>
        </dl>
        <div className="st-pair-foot">
          <Button variant="outline" size="sm" data-action="copy-url" onClick={() => void ph.copy(r.url ?? '')}><Copy aria-hidden="true" /><span>{ph.copied || '複製網址'}</span></Button>
          {mint('new-qr', '換一個 QR')}
        </div>
      </div>
    </div>
  );
}

function DevList({ ph, now, all }: { ph: Phone; now: number; all?: boolean }) {
  const { r, why, done, gone } = ph;
  const list = r ? r.devices : null;
  if (!list && why) {
    return (
      <div data-state="error" role="alert" className="st-empty"><p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>讀不到已配對的手機</b></p>
        <p className="st-help">serve 沒有回應 GET /station/remote（{why}）。已配對的手機不受影響，照樣連得上。</p>
        <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />重新讀取已配對的手機</Button></div>
    );
  }
  if (!list) return <div data-state="loading" aria-busy="true" className="st-sk st-sk-row"><span className="sr-only">讀取中</span></div>;
  return (
    <div className="st-devs" tabIndex={-1} data-focus="" aria-label="已配對的手機">
      {!list.length ? (
        <div data-state="empty" className="st-empty"><p>還沒有配對的手機。</p><p className="text-muted-foreground">按「產生配對 QR」，用手機掃，配好的手機會列在這裡，之後隨時能解除。</p></div>
      ) : (
        <ul className="st-dev-list">{(all ? list : list.slice(0, MAX)).map((d) => (
          <li key={d.id} className="st-dev">
            <Smartphone className="size-4 st-dev-ic" aria-hidden="true" />
            <span className="st-dev-text"><span className="st-dev-name" dir="auto">{d.name}{d.id === done?.id ? <> <span className="st-dev-new">剛配好</span></> : null}</span>
              <span className="st-dev-meta">配對於 <span className="tabular-nums">{dayOf(d.paired)}</span> · 最後連線 <span className="tabular-nums">{(d.seen > 0 && agoLabel(now - d.seen)) || '—'}</span></span></span>
            {gone.includes(d.id) ? (
              <span className="st-dev-gone" role="status"><span>已解除配對 <bdi>{d.name}</bdi>，8 秒內可以復原</span>
                <Button variant="outline" size="sm" data-action="undo-revoke" data-id={d.id} onClick={() => ph.undo(d.id)}>復原配對 <bdi>{d.name}</bdi></Button></span>
            ) : (
              <Button variant="outline" size="sm" className="st-dev-btn" data-action="revoke" data-id={d.id} aria-label={'解除配對「' + d.name + '」（配對於 ' + dayOf(d.paired) + '）'} onClick={() => ph.revoke(d.id)}>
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
      <legend className="st-legend">每回合等你多久</legend>
      <p className="st-help" id="hold-help">手機接上 session 時，每回合結束等手機的下一句最多這麼久；逾時就把 session 交還電腦。改了就存進這台機器。</p>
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
    <section data-block="settings-peers" className="st-peers" aria-label="另一台電腦的監控站">
      <p className="st-help">讓這台的手機頁也列出那台的 session · tailnet 上 <span className="tabular-nums">{rows ? rows.length : '—'}</span> 台</p>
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
    </section>
  );
}

/** 手機遠端：GET /station/remote、配對代碼（「產生配對 QR」與「換一個 QR」同一個動作）、等手機掃描、解除配對 8 秒可復原。 */
function usePhone(nonce: string, root: RefObject<HTMLElement | null>) {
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
  // 重畫會換掉剛按的鈕（換 QR、解除、復原），焦點移到接手的那一顆，等它能按了才移。
  const want = useRef<{ action: string; id?: string } | 'devices' | null>(null);
  useEffect(() => {
    const w = want.current;
    if (!w) return;
    const el = w === 'devices' ? root.current?.querySelector<HTMLElement>('[data-block="settings-devices"] [data-focus]')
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
    want.current = { action: 'new-qr' };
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
  return { r, why, said, done, busy, copied, gone, fresh, toggle, pair, copy, revoke, undo };
}
type Phone = ReturnType<typeof usePhone>;

const LANGS = [['zh', '中文'], ['en', 'English'], ['', '跟瀏覽器']] as const;
/** mockup 的語言 KPI 磚：KpiTile 不收 children，現值是磚，三顆 radio 緊接在下。 */
function LangTile({ value, say, save }: { value: string; say?: Say; save: Save }) {
  return (
    <div data-block="settings-lang" className="st-kpi-lang">
      <KpiTile label="介面語言" value={LANGS.find(([v]) => v === value)?.[1] ?? value} sub="存在這台機器" />
      <fieldset className="st-seg" aria-label="介面語言" aria-describedby="lang-help">
        {LANGS.map(([v, label]) => (
          <label key={v} className="st-chip"><input type="radio" name="uilang" value={v} checked={value === v} onChange={() => save('ui.lang', v, label)} />{label}</label>
        ))}
      </fieldset>
      <span id="lang-help" className="sr-only">監控站和面板都照這裡，改了就存進這台機器；跟右上角的語言是同一個設定。</span>
      <Saved say={say} />
    </div>
  );
}

function MoreCard({ peers, why, hold }: { peers: Peer[] | null; why: string; hold: ReactNode }) {
  return (
    <ToolCard title="手機接上之後" count={2} more={viewHref('peers')} block="settings-phone-more">
      {hold}
      <div className="st-peer-row">
        <Monitor className="size-4 st-dev-ic" aria-hidden="true" />
        <span className="st-dev-text"><span className="st-dev-name">另一台電腦的監控站</span>
          {why ? <span className="st-err">讀不到 tailnet 上的監控站：{why}</span>
            : <span className="st-dev-meta">{peers ? 'tailnet 上 ' + peers.length + ' 台 · ' + peers.filter((x) => x.paired).length + ' 台已配對' : '手機遠端打開、Tailscale 連上之後才找得到'}</span>}</span>
        <a href={viewHref('peers')} data-action="open-peers" className="st-link">配對另一台</a>
      </div>
    </ToolCard>
  );
}

// 手機 412px：四張卡用 K 的 SegTabs 一次看一張，預設「配對」（mockup-settings settings-tabs）。寬螢幕 SegTabs 不顯示、四張都在。
const TABS = [['pair', '配對'], ['devices', '手機'], ['suggest', '建議'], ['more', '其他']] as const;
type Tab = (typeof TABS)[number][0];
function Panel({ id, tab, children }: { id: Tab; tab: Tab; children: ReactNode }) {
  return <div id={'st-panel-' + id} className="st-panel" data-on={id === tab || undefined}>{children}</div>;
}

export function Settings({ data, now, route, reload }: PageProps) {
  const m = useMemo(() => machineOf(data), [data]);
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const { say, held, save } = useMachineSave(nonce, m);
  const machine = (k: MachineKey) => held[k] ?? mval(m, k);
  const root = useRef<HTMLDivElement>(null);
  const ph = usePhone(nonce, root);
  const [tab, setTab] = useState<Tab>('pair');
  const view = (Object.keys(VIEWS) as View[]).find((k) => k === route.query.get('view')) ?? null;
  // 只有卡片頁用得到每個專案的建議；view 頁同時發幾十個 /station/suggest 會佔滿瀏覽器的連線，ProfileSetup 自己那一個要等上一分多鐘。
  const sg = useSuggest(view ? null : data, nonce, reload);
  const serving = Boolean(ph.r?.on && ph.r.active);
  const [peers, setPeers] = useState<Peer[] | null>(null);
  const [peerWhy, setPeerWhy] = useState('');
  // 卡上「另一台電腦的監控站」只要台數；完整清單與配對在 view=peers，那裡的 Peers 自己讀。
  useEffect(() => {
    setPeers(null);
    setPeerWhy('');
    if (view || !serving) return;
    let live = true;
    void getJson<unknown>('/station/mobile.json').then((g) => {
      if (!live) return;
      if (g.ok) setPeers(peersOf(g.data));
      else setPeerWhy(g.why);
    });
    return () => { live = false; };
  }, [view, serving]);
  const said = ph.said ? <p className="st-err" role="alert"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />{ph.said}</p> : null;
  if (view) {
    return (
      <div ref={root} data-block="settings-view" className="st-page">
        <a href="#/settings" className="st-back"><ArrowLeft className="size-4" aria-hidden="true" />回設定</a>
        <h1 className="st-h1">{VIEWS[view]}</h1>
        {said}
        {view === 'profile' ? <ProfileSetup data={data} nonce={nonce || undefined} reload={reload} />
          : view === 'peers' ? <Peers nonce={nonce} />
          : <div data-block="settings-devices"><DevList ph={ph} now={now} all /></div>}
      </div>
    );
  }
  const r = ph.r;
  const devs = r?.devices ?? null;
  const seen = devs ? Math.max(0, ...devs.map((d) => d.seen)) : 0;
  const rows = sg.rows;
  const where = rows ? [...new Set(rows.map((x) => baseName(x.dir)))] : [];
  const items = [
    ...(ph.why ? [{ text: '讀不到手機遠端的狀態：' + ph.why }] : []),
    ...(r?.on && !r.active ? [{ text: 'Tailscale 沒有替監控站開門，手機連不進來' }] : []),
    ...(rows?.length ? [{ text: rows.length + ' 項專案設定建議等你套用，在 ' + where.join('、'), href: viewHref('profile') }] : []),
  ];
  const fine = [r ? (r.on ? '手機遠端開著、已配對 ' + r.devices.length + ' 支' : '手機遠端關著') : '', rows ? sg.projects + ' 個專案的設定都跟建議一樣' : ''].filter(Boolean);
  return (
    <div ref={root} data-block="settings-page" className="st-page">
      <h1 className="sr-only">設定</h1>
      <div data-block="settings-todo"><AskBanner items={items} empty={'沒有要你處理的。' + (fine.length ? fine.join('；') + '。' : '')} /></div>
      <div data-block="settings-kpi" className="st-kpis">
        <KpiTile label="手機遠端" value={!r ? '—' : r.on ? '開' : '關'} tone={r?.on ? (r.active ? 'ok' : 'warn') : undefined}
          sub={!r ? undefined : !r.on ? '只在這台電腦看得到' : !r.active ? 'Tailscale 沒有開門' : '已連上 Tailscale' + (peers ? ' · tailnet 上 ' + (peers.length + 1) + ' 台電腦' : '')} />
        <KpiTile label="已配對的手機" value={devs ? devs.length + ' 支' : '—'} sub={seen > 0 ? '最後連線 ' + (agoLabel(now - seen) || '—') : undefined} />
        <LangTile value={machine('ui.lang')} say={say['ui.lang']} save={save} />
        <KpiTile label="專案設定建議" value={rows ? rows.length + ' 項' : '—'} tone={rows?.length ? 'warn' : undefined} sub={rows?.length ? '在 ' + where.length + ' 個專案' : undefined} />
      </div>
      {said}
      <SegTabs block="settings-tabs" active={tab} onPick={(k) => setTab(k as Tab)}
        tabs={TABS.map(([key, label]) => ({ key, label, count: (key === 'devices' ? devs?.length : key === 'suggest' ? rows?.length : 0) || undefined }))} />
      <div className="st-cards">
        <Panel id="pair" tab={tab}><PairCard ph={ph} now={now} /></Panel>
        <Panel id="suggest" tab={tab}><SuggestCard s={sg} /></Panel>
        <Panel id="devices" tab={tab}><ToolCard title="已配對的手機" count={devs?.length} more={viewHref('devices')} block="settings-devices" scroll><DevList ph={ph} now={now} /></ToolCard></Panel>
        <Panel id="more" tab={tab}><MoreCard peers={peers} why={peerWhy} hold={<Hold value={machine('phone.hold')} say={say['phone.hold']} save={save} />} /></Panel>
      </div>
    </div>
  );
}
