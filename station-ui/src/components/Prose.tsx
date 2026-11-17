// station-ui/src/components/Prose.tsx — 文件頁「寫作風格」分頁（mockup-F7 data-block docs-prose；design 的 gate 決定：prose 編輯器
// 放這裡，設定頁不放）。GET /station/prose?project= 讀、POST /prose 寫 .fankeel/prose.md；計數、規則開關與存檔條件照舊站
// assets/station/settings-detail.js:425-498。選哪個專案由放它的文件頁（H2 Docs.tsx）決定；樣式在 Docs.css。
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';

export type ProseRule = { id: string; zh: string; en: string; text: string };
export type ProseDoc = { text: string; length: number; suggested: number; max: number; rules: ProseRule[] };
type Failed = { status: number; why: string };
type Save = { s: 'idle' } | { s: 'busy' } | { s: 'ok'; n: number } | { s: 'error'; why: string };

/** 字元數：一個 emoji 算一個，和舊站 plen 與 lib/prose.js 的上限同一條。 */
export const plen = (t: string) => Array.from(t).length;

export function countOf(text: string, sug: number, max: number): { n: number; tone: 'ok' | 'warn' | 'over'; say: string } {
  const n = plen(text);
  if (n > max) return { n, tone: 'over', say: `${n} 字元，超過上限 ${max}：存不進去，刪掉 ${n - max} 字元才能存` };
  if (n > sug) return { n, tone: 'warn', say: `${n} 字元，超過建議的 ${sug}：存得進去，每次派工多帶一點` };
  return { n, tone: 'ok', say: `${n} 字元，建議 ${sug} 以內` };
}

/** 規則已在文字裡就拿掉（連同留下的空行），不在就接成最後一行。 */
export function toggleRule(text: string, rule: string) {
  if (text.includes(rule)) return text.split(rule).join('').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return text.trim() ? text.replace(/\s+$/, '') + '\n' + rule : rule;
}

const base = (dir: string) => dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;

export function Prose({ project, nonce }: { project: string; nonce?: string }) {
  const [doc, setDoc] = useState<ProseDoc | 'loading' | Failed>('loading');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const [save, setSave] = useState<Save>({ s: 'idle' });
  // onSave 的 await 之後拿它比對：存檔途中換了專案，晚到的結果不能寫進新專案的 saved 基準。
  const current = useRef(project);

  useEffect(() => {
    current.current = project;
    if (!project) return;
    let alive = true;
    setDoc('loading');
    setSave({ s: 'idle' });
    void getJson<ProseDoc>('/station/prose?project=' + encodeURIComponent(project)).then((got) => {
      if (!alive) return;
      if (!got.ok) return setDoc({ status: got.status, why: got.why });
      setDoc(got.data);
      setText(got.data.text || '');
      setSaved(got.data.text || '');
    });
    return () => void (alive = false);
  }, [project]);

  if (!project) return <div data-block="docs-prose" data-state="empty" className="dk-prose"><p className="dk-muted">這一頁沒有列出任何專案的設定，所以沒有 .fankeel/prose.md 可以改；在專案裡跑過一次 fankeel，它就會出現在這裡。</p></div>;
  if (doc === 'loading') return <div data-block="docs-prose" data-state="loading" aria-busy="true" className="dk-prose"><p role="status" className="dk-muted">正在讀 {base(project)} 的 .fankeel/prose.md……</p></div>;
  if (!('rules' in doc)) {
    const said = doc.status === 0 ? '沒有回答' : `回了 ${doc.status}：${doc.why}`;
    return <div data-block="docs-prose" data-state="error" className="dk-prose"><p role="alert" className="dk-warn">讀不到 {base(project)} 的 .fankeel/prose.md：GET /station/prose {said}。確認 station serve 在跑，再選一次專案。</p></div>;
  }
  const c = countOf(text, doc.suggested, doc.max);
  const off = save.s === 'busy' || c.n > doc.max || text.trim() === saved.trim();
  const edit = (next: string) => {
    setText(next);
    if (save.s !== 'busy') setSave({ s: 'idle' });
  };
  const onSave = async () => {
    if (off) return;
    setSave({ s: 'busy' });
    const got = await postForm('/prose', { nonce: nonce ?? '', project, text });
    if (current.current !== project) return;
    if (got.ok) {
      setSaved(text);
      setSave({ s: 'ok', n: plen(text) });
    } else setSave({ s: 'error', why: got.why || 'station 回了 ' + got.status });
  };
  return (
    <div data-block="docs-prose" className="dk-prose">
      <p className="dk-muted">派工與 writer 寫給人看的文字照這份風格寫；<code>prose.style</code> 選 custom 時才用它。</p>
      <div className="dk-field">
        <span className="text-sm font-medium" id="dk-rules-l">建議規則：點一下加進去，再點一下拿掉</span>
        <div className="dk-chips" role="group" aria-labelledby="dk-rules-l">
          {doc.rules.map((r) => {
            const on = text.includes(r.text);
            return (
              <button key={r.id} type="button" className="dk-chip" aria-pressed={on} title={r.text} onClick={() => edit(toggleRule(text, r.text))}>
                {on && <Check className="size-4" aria-hidden />}{r.zh}
              </button>
            );
          })}
        </div>
      </div>
      <div className="dk-field">
        <label htmlFor="dk-prose-t" className="text-sm font-medium">你的風格，存在 <code>.fankeel/prose.md</code></label>
        <textarea id="dk-prose-t" className="dk-ta" rows={9} spellCheck={false} aria-describedby="dk-prose-n" value={text} onChange={(e) => edit(e.target.value)} />
        <p id="dk-prose-n" className={'dk-prose-n is-' + c.tone} role="status">
          {c.tone === 'over' ? <AlertCircle className="size-4" aria-hidden /> : c.tone === 'warn' ? <Info className="size-4" aria-hidden /> : null}<span>{c.say}</span>
        </p>
      </div>
      <div className="dk-prose-foot">
        <Button type="button" disabled={off} aria-busy={save.s === 'busy' || undefined} onClick={() => void onSave()}>{save.s === 'busy' ? '存檔中…' : '存成 prose.md'}</Button>
        {save.s === 'ok' ? (
          <span className="dk-ok"><Check className="size-4" aria-hidden />已存進 <code>.fankeel/prose.md</code>（{save.n} 字元）。</span>
        ) : save.s === 'error' ? (
          <span role="alert" className="dk-warn">沒存進去：{save.why}。剛打的字還在格子裡；nonce 過期時重新整理頁面再存。</span>
        ) : (
          <span className="dk-muted">存檔只寫 <code>.fankeel/prose.md</code>；要讓派工用它，到<a className="underline" href={hrefOf('settings')}>設定</a>把 prose.style 選 custom。</span>
        )}
      </div>
    </div>
  );
}
