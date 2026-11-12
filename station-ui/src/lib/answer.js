// station-ui/src/lib/answer.js — 閘門抽屜的送出（design §3）：表單照 POST /answer 收的欄位
// （scripts/station.js：nonce、root、id、answers 是 JSON），先扣住 HOLD_MS 讓 toast 的「復原」成立，
// 時間到才送——伺服器寫下答案之後就收不回來，也不新增端點。
import { RECOMMENDED, bareLabel } from './model.js';

export const HOLD_MS = 5000;

/**
 * 一題的選項：推薦的放第一個，從 1 編號；short 是按鈕上用的、去掉 (Recommended) 的字。
 * @param {import('./model.js').Question|null|undefined} question
 * @returns {{ n: number, label: string, short: string, description: string, recommended: boolean }[]}
 */
export function optionsOf(question) {
  const opts = question && Array.isArray(question.options) ? question.options : [];
  const rec = opts.findIndex((o) => RECOMMENDED.test(o.label));
  const order = rec > 0 ? [opts[rec], ...opts.filter((_, i) => i !== rec)] : opts;
  return order.map((o, i) => ({
    n: i + 1,
    label: o.label,
    short: bareLabel(o.label),
    description: o.description || '',
    recommended: RECOMMENDED.test(o.label),
  }));
}

export function answerBody({ nonce, root, id, answers }) {
  const form = new URLSearchParams();
  form.set('nonce', nonce || '');
  form.set('root', root);
  form.set('id', id);
  form.set('answers', JSON.stringify(answers));
  return form;
}

/** ms 之後呼叫 send；回傳的 cancel() 在送出前回 true 並取消，送出後回 false。 */
export function hold(send, ms, timers) {
  // Called unbound: window.setTimeout invoked as timers.setTimeout throws Illegal invocation.
  const { setTimeout: later, clearTimeout: drop } = timers;
  let done = false;
  const t = later(() => {
    done = true;
    send();
  }, ms);
  return {
    cancel() {
      if (done) return false;
      done = true;
      drop(t);
      return true;
    },
  };
}

/** POST /answer 每一種拒絕的原因與下一步。 */
export function refusalOf(status, text) {
  const said = String(text || '').trim();
  if (status === 0) return { why: '送不到 station serve', next: '答案沒有送出；確認 station serve 還在跑，再按一次送出' };
  if (status === 409) return { why: '這個關卡已經不在等了（' + said + '）', next: '可能已經在終端答了；看首頁的「等你」還有沒有它' };
  if (status === 403) return { why: 'station 不認這個頁面（' + said + '）', next: '重新整理頁面再送一次' };
  if (status === 404) return { why: '這個 session 不在這個 station 上（' + said + '）', next: '重新整理頁面；它可能已經結束' };
  if (status === 400) return { why: 'station 說答案不完整（' + said + '）', next: '每一題選一個答案再送' };
  return { why: 'station 回了 ' + status + (said ? '（' + said + '）' : ''), next: '再送一次；一直這樣就到終端回答' };
}

/**
 * 送出：先 notify('held', { gate, short, cancel })，HOLD_MS 後才 POST；201 是 notify('sent', { gate, short })，
 * 其他是 notify('refused', { gate, why, next })。deps: { fetchImpl, notify, setTimeout, clearTimeout }。
 */
export function sendHeld({ gate, answers, short, nonce }, deps) {
  // Unbound for the same reason as hold: window.fetch called as deps.fetchImpl throws Illegal invocation.
  const { fetchImpl, notify } = deps;
  const h = hold(async () => {
    let r;
    try {
      r = await fetchImpl('/answer', { method: 'POST', body: answerBody({ nonce, root: gate.root, id: gate.id, answers }) });
    } catch {
      notify('refused', { gate, ...refusalOf(0, '') });
      return;
    }
    if (r.status === 201) {
      notify('sent', { gate, short });
      return;
    }
    const text = await r.text().catch(() => '');
    notify('refused', { gate, ...refusalOf(r.status, text) });
  }, HOLD_MS, deps);
  notify('held', { gate, short, cancel: () => h.cancel() });
  return h;
}
