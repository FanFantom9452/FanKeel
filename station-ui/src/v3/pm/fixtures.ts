// station-ui/src/v3/pm/fixtures.ts — PM 外框測試的假資料：任務列與需求線照 plan index 共用介面的形狀；這些假資料照 /station/v3/tasks、/s/<id>/thread 與 /threads 的回傳形狀。
import { vi } from 'vitest';
import type { TaskRow, ThreadPayload } from './api';

export const rowOf = (stamp: string, over: Partial<TaskRow> = {}): TaskRow => ({
  stamp, title: '手機推播失敗時重試三次再放棄', project: 'fankeel', root: 'F:/ws/fankeel', stage: 'verify',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'gate',
  planDone: 6, planTotal: 6, gaps: 1, tokens: 980_000, sessions: ['s-' + stamp], ...over,
});

export const threadOf = (over: Partial<ThreadPayload> = {}): ThreadPayload => ({
  stamp: '20261126T090000', state: 'ok',
  reqs: [
    { id: 'R1', text: '失敗後自動重試', components: ['lib/'], tasks: [{ n: 1, name: '排程重試', why: '推播服務偶爾回 503' }],
      commits: [{ sha: '3f9a21c0', subject: 'send() 失敗時排程重試，間隔 2、4、8 秒', why: '推播服務偶爾回 503，馬上重送多半成功', files: ['lib/webpush.js:142'] }],
      evidence: [{ claim: '重試三次', proof: 'tests/webpush.test.js:40' }], gaps: [], more: { commits: 0, evidence: 0 } },
    { id: 'R3', text: '三次都失敗時在手機上留一則說明', components: [], tasks: [],
      commits: [{ sha: '9c42d17b', subject: '收件匣說明加上「再試一次」按鈕', why: '', files: ['station-ui/src/components/MobileInbox.tsx:91'] }],
      evidence: [], gaps: ['task', 'evidence'], more: { commits: 7, evidence: 0 } },
  ],
  stages: [
    { stage: 'survey', path: '.fankeel/build/task-20261126T090000/survey.md', plain: { done: '讀了推播', result: '推播走 lib/webpush.js，失敗時直接丟掉', decide: '無', risk: '無' } },
    { stage: 'verify', path: null, plain: null },
  ],
  gate: { question: 'Verify -> Audit | fankeel : 帶著 R3 的缺口進 audit 嗎？', options: ['Go to Audit (Recommended)', '退回 build 補 R3'] },
  spend: { stages: [{ stage: 'survey', tokens: 120_000 }, { stage: 'build', tokens: 640_000 }], median: { survey: 90_000, build: 700_000 } },
  ...over,
});

// 依網址回覆的假 fetch：回 Response 就照送，其他轉成 JSON。
export function serve(route: (url: string, init?: RequestInit) => unknown) {
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const b = route(String(input), init);
    return b instanceof Response ? b : new Response(JSON.stringify(b));
  });
  vi.stubGlobal('fetch', f);
  return f;
}
