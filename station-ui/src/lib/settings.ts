// station-ui/src/lib/settings.ts — F9 設定頁的手機 /m 與機器設定（mockup-F9.html）。專案設定在 J2 的
// ProfileSetup，這裡只有機器層的三個鍵（assets/station/settings-page.js:160 的 MACHINE）。
import { postForm } from '@/lib/fetch';
import type { Got } from '@/lib/fetch';
import type { StationData } from '@/lib/route';

type Box = { values?: Record<string, unknown> };
/** station-data.js 的 profiles.machine（lib/station.js:1173）：這台機器合併後的值。 */
export function machineOf(data: StationData | null): Record<string, unknown> {
  const p = data?.profiles as { machine?: Box } | undefined;
  return p?.machine?.values ?? {};
}
export function mval(m: Record<string, unknown>, k: string): string {
  const v = m[k];
  return v == null ? '' : Array.isArray(v) ? v.join(',') : String(v);
}
export const holdOk = (v: string): boolean => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1800;

export type MachineKey = 'phone.hold' | 'ui.lang' | 'station.remote';
/** 機器層一鍵一值的 POST /profile（scripts/station.js:1348）；空字串是 unset。 */
export function saveMachine(k: MachineKey, v: string, nonce: string, fetchImpl?: typeof fetch): Promise<Got<string>> {
  return postForm('/profile', { nonce, scope: 'machine', key: k, value: v }, fetchImpl);
}

export type Device = { id: string; name: string; paired: number; seen: number };
export type Remote = { on: boolean; active: boolean; url: string | null; dnsName: string | null; warning: string | null; code: string | null; until: number | null; pairUrl: string | null; devices: Device[] };
/** 剛配好的那支：after 裡 before 沒有的，配對時間最新的一支。 */
export function newDevice(before: Device[], after: Device[]): Device | null {
  const had = new Set(before.map((d) => d.id));
  return after.filter((d) => !had.has(d.id)).sort((a, b) => b.paired - a.paired)[0] ?? null;
}
export type Peer = { name: string; dnsName: string; paired: boolean };
type Machine = { me?: boolean; name?: string; url?: unknown; state?: string };
/** /station/mobile.json 的 machines（lib/mobile.js:140）：這台以外的每一台；dnsName 從 url 讀。 */
export function peersOf(mobile: unknown): Peer[] {
  const ms = (mobile as { machines?: Machine[] } | null)?.machines;
  return (Array.isArray(ms) ? ms : []).flatMap((m) => {
    if (!m || m.me || typeof m.url !== 'string') return [];
    try {
      const dns = new URL(m.url).hostname.toLowerCase();
      return [{ name: String(m.name || dns.split('.')[0]), dnsName: dns, paired: m.state !== 'unpaired' }];
    } catch {
      return [];
    }
  });
}
export function clock(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const d = new Date(ms);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
