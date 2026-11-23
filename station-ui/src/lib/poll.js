// station-ui/src/lib/poll.js — v2 每 3 秒讀一次 /station/station-data.js（design §3），寫成一步一步的純函式，
// tests/station-v2-poll.test.js 不用瀏覽器就能推。讀失敗時保留上一次的資料，說出原因與下一步。
import { parseStation } from './model.js';

/**
 * @typedef {{ why: string, next: string }} Problem
 * @typedef {{ data: any, readAt: number|null, error: Problem|null, loading: boolean }} PollState
 * @typedef {{ loading: boolean, hasData: boolean, error: Problem|null, readAt: number|null }} Load
 */

export const POLL_MS = 3000;

/** @type {PollState} */
export const START = { data: null, readAt: null, error: null, loading: true };

/** 一次讀取的結果折進狀態：讀到就換資料；讀不到就留著上一次的資料與時間，寫出原因與下一步。 */
export function step(prev, result, now) {
  if (result.ok) {
    const data = parseStation(result.text);
    if (data) return { data, readAt: now, error: null, loading: false };
    return { ...prev, loading: false, error: { why: 'station-data.js 讀到了，但不是 window.STATION = {…} 的格式', next: '重新整理頁面；還是這樣就重開 station serve' } };
  }
  if (result.status) {
    return { ...prev, loading: false, error: { why: 'station 回了 ' + result.status, next: '頁面 3 秒後會自己再讀；一直這樣就重開 station serve' } };
  }
  return { ...prev, loading: false, error: { why: '連不上 station serve', next: '確認 station serve 還在跑（node scripts/station.js serve），頁面 3 秒後會自己再試' } };
}

/** 一次讀取最多等這麼久；手機經 Tailscale 抓不完時，時間到就放手，讓 step() 說出原因。 */
export const READ_MS = 20000;

/** fetch → step 讀的結果。超過 ms 就 abort 並回 { ok: false, status: 0 }；body 讀到一半卡住也算在內。 */
export async function readOnce(fetchImpl, url = '/station/station-data.js', ms = READ_MS) {
  const ctrl = new AbortController();
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => {
      ctrl.abort();
      resolve({ ok: false, status: 0 });
    }, ms);
  });
  const read = (async () => {
    try {
      const r = await fetchImpl(url, { cache: 'no-store', signal: ctrl.signal });
      if (!r.ok) return { ok: false, status: r.status };
      return { ok: true, text: await r.text() };
    } catch {
      return { ok: false, status: 0 };
    }
  })();
  try {
    return await Promise.race([read, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** 包住一個非同步動作：前一次還沒結束就不再開始，回 false；跑完回 true，丟出的錯照樣丟出，鎖照樣打開。 */
export function guarded(run) {
  let busy = false;
  return async () => {
    if (busy) return false;
    busy = true;
    try {
      await run();
    } finally {
      busy = false;
    }
    return true;
  };
}

/** @returns {Load} 區塊要的那一份：有沒有資料、在不在讀、壞在哪、最後什麼時候讀到。 */
export function loadOf(state) {
  return { loading: state.loading, hasData: state.data !== null, error: state.error, readAt: state.readAt };
}

/** 本地時間的 HH:MM:SS；一次都沒讀到過就說出來。 */
export function readAtLabel(ms) {
  if (!Number.isFinite(ms)) return '還沒讀到過';
  const d = new Date(ms);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}
