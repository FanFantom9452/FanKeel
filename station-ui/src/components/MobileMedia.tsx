// station-ui/src/components/MobileMedia.tsx — /m 的輸入框（文字、附照片、語音）與掃 QR，照 assets/station/mobile.js 舊版搬（F10）。
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowUp, CircleAlert, ImagePlus, Info, Mic, X } from 'lucide-react';
import { PH_EDGE, PH_MAX, PH_Q, bodyOf, codeIn, focusAt, qrReader, refusalOf, shrink, upload, type QrRead } from '@/lib/scan';

type Photo = { key: string; url: string; pct: number; path: string | null };
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Rec = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<SpeechResult> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};
type RecCtor = new () => Rec;

const MIC_ON = '聆聽中… 再按一次停止';
const MIC_DONE = '聽好了：可以改字，按送出才會送';
const MIC_DENIED = '沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵';
const MIC_MISSED = '沒聽清楚：再按一次麥克風';
const MIC_OFF = '麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送';
const MIC_WAIT = '正在看電腦有沒有裝 JUSSAY；打字不用等';
const MIC_UNKNOWN = '看不出 JUSSAY 裝了沒有：連不到電腦。打字照樣能送，電腦醒來會再看一次。';
const GREY = ' border border-dashed border-[var(--sd-muted-ink)] text-[var(--sd-muted-ink)]';
const RING = 'focus-visible:outline-2 focus-visible:outline-offset-2';
const CTRL = 'shrink-0 active:opacity-70 disabled:opacity-40';
const TAP = 'inline-flex items-center justify-center ' + CTRL;
const ROUND = TAP + ' size-11 rounded-full';

function speechOf(): RecCtor | null {
  const w = globalThis as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
const objectUrl = (file: Blob) => (typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '');
const revoke = (url: string) => {
  if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
};

export function Composer(props: { sessionId: string; root: string; base?: string; voice?: boolean | null; onRetry?(): void; onSend(text: string): void | Promise<boolean> }) {
  const { sessionId, root, onSend } = props;
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState('');
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState(false);
  // voice is phone.json's jussay (design §13, mockup F3). false, no JUSSAY: greyed mic, a tap opens the hint. null, the computer
  // could not tell: greyed mic, 重新偵測 and 設定. Not given, phone.json has not answered yet: a skeleton holds the mic place.
  const off = props.voice === false, unknown = props.voice === null, wait = props.voice === undefined;
  const [tip, setTip] = useState(false);
  const micRef = useRef<HTMLButtonElement>(null);
  const seq = useRef(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const recRef = useRef<Rec | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const SR = speechOf();
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => {
    recRef.current?.stop();
    for (const x of photosRef.current) revoke(x.url);
  }, []);

  const up = photos.findIndex((x) => x.path === null);
  const canSend = up < 0 && Boolean(draft.trim() || photos.length);
  const hint = note || (up >= 0 ? `第 ${up + 1} 張還在上傳，傳完才能送出` : wait ? MIC_WAIT : unknown ? MIC_UNKNOWN : off ? MIC_OFF : '回這個 session 不用先接上，這回合跑完就送進去' + (SR && !listening ? ' · 按麥克風用講的' : ''));

  const patch = (key: string, change: Partial<Photo>) => setPhotos((list) => list.map((x) => (x.key === key ? { ...x, ...change } : x)));
  const drop = (key: string) => setPhotos((list) => list.filter((x) => (x.key === key ? (revoke(x.url), false) : true)));

  // 最多 PH_MAX 張；多選的不加，提示說為什麼（mobile.js:1814-1835）。
  function pick(files: File[]) {
    const room = PH_MAX - photos.length;
    setOver(files.length > room);
    // 錄音中提示行留給麥克風，舊版的 strip() 在 st.rec 時也不重畫它（mobile.js:1805）。
    if (!recRef.current) setNote('');
    for (const file of files.slice(0, Math.max(0, room))) {
      const key = 'ph' + ++seq.current;
      setPhotos((list) => [...list, { key, url: objectUrl(file), pct: 0, path: null }]);
      void shrink(file)
        .then((blob) => upload(blob, { root, id: sessionId, base: props.base }, (f) => patch(key, { pct: Math.min(99, Math.round(f * 100)) })))
        .then((got) => {
          if (got.ok) patch(key, { path: got.data, pct: 100 });
          else {
            drop(key);
            setNote(refusalOf(got.status, got.why));
          }
        })
        // shrink 或 x.open/x.send 丟出來的也算沒送到，不然縮圖一直轉、送出一直灰（mobile.js:1827-1831）。
        .catch(() => {
          drop(key);
          setNote(refusalOf(0, ''));
        });
    }
  }

  // 語音只填字、永不送；再按一次停止（mobile.js:1638-1677）。
  function listen() {
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    if (!SR) return;
    const base = draftRef.current ? draftRef.current.replace(/\s*$/, ' ') : '';
    let failed = false;
    const rec = new SR();
    rec.lang = 'zh-TW';
    rec.interimResults = true;
    rec.continuous = true;
    rec.onresult = (e) => {
      const all = Array.from(e.results);
      const fin = all.filter((r) => r.isFinal).map((r) => r[0].transcript).join('');
      const mid = all.filter((r) => !r.isFinal).map((r) => r[0].transcript).join('');
      setDraft(base + fin + mid);
      setInterim(Boolean(mid));
    };
    rec.onerror = (e) => {
      failed = true;
      setNote(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? MIC_DENIED : MIC_MISSED);
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      setInterim(false);
      if (!failed) setNote(draftRef.current.trim() ? MIC_DONE : '');
    };
    recRef.current = rec;
    setListening(true);
    setNote(MIC_ON);
    rec.start();
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!canSend || sending) return;
    const text = bodyOf(draft, photos.map((x) => x.path as string));
    const rec = recRef.current;
    if (rec) {
      // stop() 之後瀏覽器還會送最後一筆結果，不讓它把剛清空的框又填回去。
      rec.onresult = null;
      rec.stop();
    }
    const done = onSend(text);
    // 沒回東西的 onSend 當作收下；回 Promise 的，被拒（false）就留著字和照片讓人再送。
    if (done && typeof done.then === 'function') {
      setSending(true);
      const ok = await done.catch(() => false);
      setSending(false);
      if (!ok) return;
    }
    photos.forEach((x) => revoke(x.url));
    setDraft('');
    setPhotos([]);
    setNote('');
  }

  const boxId = 'cmp-' + sessionId;
  const closeTip = () => { setTip(false); micRef.current?.focus(); };
  const escTip = (e: KeyboardEvent) => { if (e.key === 'Escape' && tip) { e.stopPropagation(); closeTip(); } };
  return (
    <form className="flex flex-col gap-2 border-t p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" data-block="m-detail-att" data-state={wait ? 'loading' : unknown ? 'error' : undefined} aria-busy={wait || undefined} onSubmit={send}>
      {photos.length > 0 && (
        <div className="flex flex-col gap-2">
          <ul className="flex gap-2 overflow-x-auto" aria-label="要附上的照片">
            {photos.map((x, i) => (
              <li key={x.key} className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted" data-photo={x.path ? 'done' : 'up'}>
                {x.url ? <img className="size-full object-cover" src={x.url} alt={`第 ${i + 1} 張照片`} /> : <ImagePlus className="m-auto mt-5 size-6" aria-hidden="true" />}
                {x.path === null && (
                  <span className="absolute inset-0 grid place-items-center bg-black/50 text-xs text-white" role="img" aria-label={`上傳中 ${x.pct}%`}>{x.pct}</span>
                )}
                {/* 點擊區 44px，畫出來的 × 只有角落 24px，縮圖才看得到。 */}
                <button type="button" className={'absolute right-0 top-0 inline-flex size-11 items-start justify-end focus-visible:outline-2 focus-visible:-outline-offset-2 ' + CTRL} data-action="ph-x" aria-label={`拿掉第 ${i + 1} 張`} onClick={() => drop(x.key)}>
                  <span className="inline-flex size-6 items-center justify-center rounded-bl-md bg-black/60 text-white"><X className="size-4" aria-hidden="true" /></span>
                </button>
              </li>
            ))}
            {photos.length < PH_MAX && (
              <li><button type="button" className={TAP + ' size-16 rounded-md border border-dashed ' + RING} data-action="ph-add" aria-label={`加照片，還能加 ${PH_MAX - photos.length} 張`} onClick={() => fileRef.current?.click()}><ImagePlus aria-hidden="true" /></button></li>
            )}
          </ul>
          {over && <p className="flex items-center gap-1 text-sm text-[var(--sd-warn)]" role="status"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />最多 {PH_MAX} 張：多選的沒有加進來</p>}
          <details className="text-xs text-[var(--sd-muted-ink)]">
            <summary className={'flex min-h-6 cursor-pointer items-center gap-1 pointer-coarse:min-h-11 ' + RING}><Info className="size-4 shrink-0" aria-hidden="true" />{photos.length}/{PH_MAX} · 最多 {PH_MAX} 張 · 自動縮到 {PH_EDGE}px</summary>
            <p>每張在手機上先縮成長邊 {PH_EDGE}px 的 JPEG（品質 {PH_Q}），通常 300–600 KB。這是 Claude 讀圖的大小，再大只多花上傳時間和 token。單張上傳上限 10 MB。</p>
          </details>
        </div>
      )}
      {off && tip && (
        <div data-block="m-mic-hint" id={'mic-hint-' + sessionId} role="region" aria-labelledby={'mic-hint-' + sessionId + '-h'} className="flex flex-col gap-2 rounded-[10px] bg-muted pt-2 pb-4 ps-4 pe-2" onKeyDown={escTip}>
          <div className="flex min-w-0 items-center gap-2">
            <Info className="size-5 shrink-0" aria-hidden="true" />
            <p id={'mic-hint-' + sessionId + '-h'} className="m-0 min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">還沒裝 JUSSAY</p>
            <button type="button" className={TAP + ' size-11 rounded-md ' + RING} data-action="close-hint" aria-label="關上提示" onClick={closeTip}><X className="size-5" aria-hidden="true" /></button>
          </div>
          <p className="m-0 max-w-[45ch] pe-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">語音輸入要電腦裝了 JUSSAY 才能用。JUSSAY 怎麼裝還沒定；電腦上設好 JUSSAY_HOME，或 PATH 裡有 jussay，一分鐘內就會認得。裝好之前，打字照樣能送。</p>
          <a className="m-btn self-start" href="#/set/voice" data-action="open-voice-set">到設定看語音 JUSSAY</a>
        </div>
      )}
      <div className="flex items-end gap-1">
        {wait ? <span data-mic="wait" aria-hidden="true" className="size-11 shrink-0 animate-pulse rounded-full bg-muted" />
          : unknown ? <button type="button" className={ROUND + ' ' + RING + GREY} data-action="mic" data-state="unknown" aria-disabled="true" aria-label="用講的輸入（看不出 JUSSAY 裝了沒有）" title="看不出 JUSSAY 裝了沒有"><Mic aria-hidden="true" /></button>
          : off ? <button ref={micRef} type="button" className={ROUND + ' ' + RING + GREY + (tip ? ' border-solid' : '')} data-action="mic" data-state="off" aria-disabled="true" aria-expanded={tip} aria-controls={'mic-hint-' + sessionId} aria-label="用講的輸入（還沒裝 JUSSAY，點了看怎麼裝）" title="還沒裝 JUSSAY，點了看怎麼裝" onClick={() => setTip((o) => !o)} onKeyDown={escTip}><Mic aria-hidden="true" /></button>
          : SR && <button type="button" className={ROUND + ' ' + RING + (listening ? ' bg-[var(--sd-ok)] text-white ring-2 ring-[var(--sd-ok)]' : '')} data-action="mic" aria-pressed={listening} aria-label={listening ? '錄音中，按一下停止' : '用講的輸入'} onClick={listen}><Mic aria-hidden="true" /></button>}
        <label className="sr-only" htmlFor={boxId}>給 Claude 的下一句</label>
        <textarea id={boxId} name="text" rows={1} className={'field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none rounded-md border bg-transparent px-3 py-2 ' + RING + (interim ? ' italic' : '')} placeholder="說點什麼…" value={draft} onChange={(e) => setDraft(e.target.value)} />
        {/* input 用 sr-only 不用 hidden，鍵盤才 tab 得到；label 要 relative，sr-only 的 absolute 才不會撐寬頁面。 */}
        <label className={ROUND + ' relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2'} aria-label="加照片，一次可選多張">
          <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" data-action="pick"
            onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; if (files.length) pick(files); }} />
          <ImagePlus aria-hidden="true" />
        </label>
        <button type="submit" className={ROUND + ' bg-primary text-primary-foreground ' + RING} data-action="send" aria-label="送出" disabled={!canSend || sending}><ArrowUp aria-hidden="true" /></button>
      </div>
      <p className="min-h-5 text-xs text-[var(--sd-muted-ink)]" role="status" data-say>{hint}</p>
      {unknown && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="m-btn" data-action="retry" onClick={() => props.onRetry?.()}>重新偵測 JUSSAY</button>
          <a className="sd-link inline-flex min-h-11 items-center" href="#/set/voice" data-action="open-voice-set">到設定看語音 JUSSAY</a>
        </div>
      )}
    </form>
  );
}

const FOCUS = '點畫面重新對焦';
const unit = (n: number) => Math.min(1, Math.max(0, n));

// 掃桌機設定頁的配對 QR：後鏡頭、每 300ms 讀一次，第一個帶配對碼的就交出去並關相機（mobile.js:1843-1906）。
export function ScanQr(props: { onCode(text: string): void; onCancel(): void }) {
  const latest = useRef(props);
  latest.current = props;
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const stopRef = useRef<() => void>(() => {});
  // StrictMode 開發時會掛、拆、再掛一次，同步失敗的那條路不靠 alive 擋得住，回上一頁只能回一次。
  const failed = useRef(false);
  const [cap, setCap] = useState('');

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const stop = () => {
      alive = false;
      window.clearTimeout(timer);
      stream.current?.getTracks().forEach((k) => k.stop());
      stream.current = null;
    };
    stopRef.current = stop;
    // 相機拿不到、被拒或解碼器載不到都回上一頁（K1 改走輸入配對碼）；已經取消或離開的不再回一次。
    const fail = () => {
      if (!alive || failed.current) return;
      failed.current = true;
      stop();
      latest.current.onCancel();
    };
    const md = navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      fail();
      return stop;
    }
    md.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(
      async (s) => {
        // 取消或離開之後才答應的相機，拿到就關，不留著亮燈。
        if (!alive) return s.getTracks().forEach((k) => k.stop());
        stream.current = s;
        const v = video.current;
        if (!v) return fail();
        v.srcObject = s;
        void Promise.resolve(v.play()).catch(() => {});
        const track = s.getVideoTracks()[0];
        const caps = (track && track.getCapabilities ? track.getCapabilities() : null) as { focusMode?: string[] } | null;
        if (caps && (caps.focusMode || []).includes('single-shot')) setCap(FOCUS);
        let read: QrRead;
        try {
          read = await qrReader(v);
        } catch {
          return fail();
        }
        const again = () => { if (alive) timer = window.setTimeout(tick, 300); };
        const tick = () => {
          if (!alive) return;
          read().then((raws) => {
            const hit = (raws || []).find((raw) => codeIn(raw));
            if (hit && alive) { stop(); latest.current.onCode(hit); } else again();
          }, again);
        };
        tick();
      },
      fail,
    );
    return stop;
  }, []);

  function focus(e: MouseEvent<HTMLButtonElement>) {
    const track = stream.current ? stream.current.getVideoTracks()[0] : null;
    const r = e.currentTarget.getBoundingClientRect();
    // 鍵盤按下（detail 0）沒有落點，對中間；不然 clientX/Y 是 0，會對到左上角。
    const at = (p: number, start: number, size: number) => (e.detail === 0 || !size ? 0.5 : unit((p - start) / size));
    const got = focusAt(track, at(e.clientX, r.left, r.width), at(e.clientY, r.top, r.height));
    if (!got) return;
    setCap('對焦中');
    got.then(() => setCap('已對焦'), () => setCap(FOCUS));
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col overflow-hidden bg-black text-white" data-block="m-pair-camera">
      <button type="button" className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" data-action="focus" aria-label={FOCUS} onClick={focus}>
        <video ref={video} className="size-full object-cover" playsInline muted />
      </button>
      <div className="pointer-events-none absolute inset-x-0 top-0 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <h2 className="text-lg font-semibold">掃桌機測站上的 QR</h2>
        <p className="text-sm">在 <b>設定</b> › <b>手機遠端</b></p>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-60 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white/80" role="img" aria-label="相機取景框" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="min-h-5 text-sm" role="status">{cap}</p>
        <button type="button" className={'inline-flex min-h-11 items-center gap-1 rounded-full bg-white/15 px-4 focus-visible:outline-white ' + RING + ' ' + CTRL} data-action="cancel-pair" aria-label="取消配對，回到上一頁" onClick={() => { stopRef.current(); latest.current.onCancel(); }}><X aria-hidden="true" />取消</button>
      </div>
    </div>
  );
}
