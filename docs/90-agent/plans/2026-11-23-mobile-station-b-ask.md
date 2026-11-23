---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m — B ask Implementation Plan

**Goal:** `MobileAsk` answers any AskUserQuestion on the phone — one question per page, a numbered strip, a review page, multiSelect checkboxes, a typed 其他 — and draws the gate report above it as an outline, all from the 846 real asks the design studied.
**Architecture:** One component file, `station-ui/src/components/MobileAsk.tsx`, holds the question flow (Task 1) and the report view (Task 2); the markdown splitting the report view needs lives in `station-ui/src/lib/mreport.ts` (Task 2) so group D can import `reportBlocks` without the component. `MobileAsk` never fetches: it calls `onSend(answers)` once and the caller sends through `lib/answer.js` `sendHeld`. The answer strip and the send button sit in a `sticky bottom-0` footer outside the scrolling area, so they stay in the thumb zone however long the report is.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (`strict`), Tailwind 4.3.5 with the tokens of `station-ui/src/index.css`, lucide-react 1.72.0, vitest 5.1.0 in jsdom 31.0.0, @testing-library/react 16.3.3.
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md) §2
**Planned at:** 4fce1a7cb

Index: [2026-11-23-mobile-station-index.md](2026-11-23-mobile-station-index.md) — row `B ask`. This group exposes `MobileAsk` and `reportBlocks` exactly as `## 共用介面` writes them; it takes only `PQuestion` (existing, `station-ui/src/components/MobileSession.tsx:18`, type-only import).

## Global Constraints

- No dependency is added: `station-ui/package.json` pins every devDependency to an exact version; the code below uses only React, lucide-react, the shadcn `Button` (`station-ui/src/components/ui/button.tsx`) and `@/lib/*`.
- `@/` resolves to `station-ui/src` (`station-ui/tsconfig.json` `paths`, `vite.config.ts` alias). Tests match `src/**/*.test.{ts,tsx}` and run in jsdom with `src/vitest-setup.ts`, which only adds `cleanup()` and browser shims — there are no jest-dom matchers, so assertions read attributes and `disabled` directly.
- Every source file opens with a comment whose first line is `// station-ui/src/<path> — <what it is>` in Traditional Chinese prose, as `MobileSession.tsx:1` does; commit subjects follow the log: `feat: …`, `test: …`.
- Styles are Tailwind classes over the `index.css` tokens (`bg-background`, `bg-card`, `bg-muted`, `bg-accent`, `bg-primary`, `text-primary-foreground`, `text-muted-foreground`, `text-sd-warn`, `border`); no new CSS file and no inline `style` — the index says copy the prototype's structure, text and behaviour, not its inline styles.
- Touch targets are at least 44px: `Button` already gives `pointer-coarse:h-11` (`button.tsx:25-28`); every plain `<button>` and `<summary>` here carries `min-h-11`.
- A recommended option is `RECOMMENDED.test(label)` from `station-ui/src/lib/model.js:46` (`(Recommended)` or `（建議）` at the end); the shown text is `bareLabel(label)` (`model.js:47`). The label sent is the raw label, suffix included.
- `MobileAsk` does not fetch, poll or hold: the caller sends, as the index's `MobileAsk` row says (`onSend` gets one answer per question keyed by question text).
- Do not touch `station-ui/src/App.tsx`, `station-ui/src/lib/poll.js` or `scripts/station.js:700-800` (index, until the 全表盤點 session lands).
- An implementer runs only its own test files (`npx vitest run <file>` in `station-ui/`) plus `npm run check` (`tsc --noEmit`); the parent runs the suite.

## Risks

- The poll hands `MobileAsk` a new `questions` array every 2 s with the same content; resetting on identity would wipe the user's picks mid-answer — Task 1 — it resets only when the joined question texts change, and its test `starts over when the questions change` re-renders with equal and with other questions to prove both sides.
- jsdom's accessible-name computation may or may not put a space between inline spans — Task 1 — strip buttons are queried with regexes (`/^survey\s*，已選$/`), never exact strings.
- A gate's `plain` part can already carry its own label (`pane2` in samples.json: `done: "做了什麼：…"`), so `plainRows` yields `做了什麼：做了什麼：…` — Task 2 — `PlainRows` strips a repeated label, and `withoutPlain` drops report lines by label prefix, not by exact text; Task 2 reads `lib/plain.js:258` (`plainLines`: `cn + '：'` or `en + ': '`) first.
- `<details open>` is applied only on mount — Task 2 — 全部展開 re-keys the blocks so each `<details>` remounts with the new `open`; its test checks every section's `open` after the click.

## Task 1: MobileAsk question flow

**Files:**
- Modify: `station-ui/src/components/MobileAsk.tsx` — new: the component, `stemOf`, `splitAsk`, `recOf`, `answerOf`, `answersOf`, `OTHER`
- Test: `station-ui/src/components/MobileAsk.test.tsx`
- Read: `station-ui/src/components/MobileSession.tsx:17-19` — the `PQuestion` type, imported type-only
- Read: `station-ui/src/lib/model.js:46-47` — `RECOMMENDED`, `bareLabel`
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS` for the 復原 hint, `sendHeld` in the 4-question test
- Read: `station-ui/src/components/ui/button.tsx` — `Button` variants `default`, `outline`, sizes `default`, `sm`
- Read: `station-ui/src/vitest-setup.ts` — what the test environment has
- Read: `.fankeel/build/task-20261121T201432/scratch/real/samples.json` — the real asks the fixtures copy
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html:1603-1647` — `gqHTML`, `gReviewHTML`, `stepsHTML`, `footHTML`, the texts copied here

**Interfaces:**
- Consumes: `PQuestion` — `{ question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean }` (`MobileSession.tsx:18`); `RECOMMENDED: RegExp`, `bareLabel(label: string): string` (`model.js`); `HOLD_MS: number`, `sendHeld({ gate, answers, short, nonce }, deps)` (`answer.js`)
- Produces: `export function MobileAsk(p: { questions: PQuestion[]; plain: string[]; report: string | null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void })`; `export const OTHER = '__other'`; `export const stemOf(question: string): string`; `export function splitAsk(stem: string): { pre: string; ask: string; post: string }`; `export const recOf(q: PQuestion): { label: string; description?: string }`; `export function answerOf(q: PQuestion, picks: string[], other: string): string | null`; `export function answersOf(qs: PQuestion[], picks: string[][], other: string[]): Record<string, string>`; DOM: `[data-block="m-ask"]` > `[data-scroll]` (the page, `[data-page]`) and `[data-block="m-ask-foot"]` (strip `nav[aria-label="題號"]`, buttons)

**Flows:** none — design.md has no flow table; the screens are the prototype's gate sheet and 等你 row.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the code; transcription plus tests over real asks.

1. Write the failing test. In `station-ui/src/components/MobileAsk.test.tsx`, write:

```tsx
// station-ui/src/components/MobileAsk.test.tsx — MobileAsk 用真實的提問（.fankeel/build/task-20261121T201432/scratch/real/samples.json）：
// 四題一次送出、沒選的照建議、題號列、複選、其他、長題目、選項說明兩行、等你列的一鍵答，以及（Task 2）報告。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { sendHeld } from '@/lib/answer.js';
import { MobileAsk, splitAsk, stemOf } from './MobileAsk';
import type { PQuestion } from './MobileSession';

// ask4（2026-10-14 survey gate）：四題一起問。
const ASK4: PQuestion[] = [
  { header: 'survey', question: '盤點結果可以進 plan 嗎？', options: [{ label: '進 plan (Recommended)', description: 'plan 要做的：可以直接做的兩件（BOM、MIP 清單搜 E2E 要是空的；把 WorkbenchBomStep 那句過時文案改掉），Blocked 6 則重新蓋日期，兩則過時條目改寫，design-pending-items 第 6 項關掉，再加上你下面幾題的裁決。' }, { label: '留在 survey', description: '沒有還沒決定的事。只有你覺得某一則判錯、要我重查時才選這個。' }, { label: '暫停', description: '記下下一步「依盤點清單進 plan」，先不動任何檔案。' }] },
  { header: '往返測試', question: 'migration 往返測試要在哪個資料庫跑？', options: [{ label: '容器裡開臨時資料庫 (Recommended)', description: '建臨時資料庫和刪掉它的指令都由你授權才跑；完全不碰 dev DB，105 筆軟刪除列不會復活。' }, { label: '還原備份到臨時資料庫', description: '資料最接近真實，但要先跑還原，而還原這一步每次都要另外授權。' }, { label: '先不做', description: '第 1 件改到 Blocked，等你哪天要壓平 migration 時一起做。' }] },
  { header: '軟刪除列', question: 'dev DB 那 105 筆軟刪除列要清嗎？', options: [{ label: '留著 (Recommended)', description: '這些列已經被查詢過濾掉，畫面上看不到；寫下裁決後就把這件關掉。' }, { label: '清一次', description: '我寫一支 SQL 腳本，由你自己執行，一次永久刪除。刪了救不回來。' }, { label: '加「永久刪除」功能', description: '在畫面上加永久刪除的路徑，是新功能，要另外走 design。' }] },
  { header: 'ER 圖檢查', question: 'ER 圖檢查要從哪裡讀 schema？', options: [{ label: '從 migration 推導 (Recommended)', description: '不需要連活資料庫；但 gen_erd.py 要大改。' }, { label: '維持連活 DB', description: '在 ER 圖檔頭寫明這個限制，現在就重生一次跟上最新版。' }, { label: '比對時排除版號', description: '最省事；但 ER 圖真的落後時就不會被抓到。' }] },
];
// multi（2026-11-23 Survey→Plan gate）：第二題可以複選。
const MULTI: PQuestion[] = [
  { header: 'Survey→Plan', question: 'Survey -> Plan | Trovara : TODO 全表盤點，要帶這 14 條 do now，加上第二題勾的 mockup 項目進 plan 嗎？', multiSelect: false, options: [{ label: 'Go to Plan (Recommended)', description: 'plan 會把 14 條分組：料編單出處、412 窄寬、廠商新增、文件與清理。你在第二題勾的 mockup 群組會再各成一組；都沒勾就只做 14 條。' }, { label: 'Stay in Survey', description: '留在 survey。你先調整清單，例如拿掉料編單頁圖那條，或要我先把 mockup 每一項的選項列出來再決定。' }, { label: '暫停', description: '先不往下走。報告留在 survey.md，下次從這份清單接手。' }] },
  { header: '11/20 mockup', question: '11/20 龍德簡報的 mockup，哪幾群要在這輪改進真系統？', multiSelect: true, options: [{ label: '四頁剩餘落差 (Recommended)', description: 'p07、p11、p04、p22 每頁只剩一到三處，例如 p07 大卡改成紅底審查意見。勾了就照 mockup 改，再重拍截圖；p04 要等 DEMO 資料清理後才能重拍。' }, { label: '五個元件接後端', description: '層疊挑料號、卡關備註、Excel 對欄表、MRC 步驟、裝備提問紀錄現在都讀固定樣本。勾了就照 mockup 接真資料，要新增表與 API，所以這輪會多一段設計。' }, { label: '龍德 Watch 清單', description: '簡報時 agent 照預設做的 20 多項，例如 p20 年度標籤、p14 露出的料號要不要遮。條目原本要等真實資料，勾了就在 plan 逐項開成工項，其中幾項還要你裁決。' }, { label: '這輪都不改', description: 'mockup 三群照原狀態留著，下次盤點再看；這輪只做 14 條。' }] },
];
// g9（2026-11-13 Design→Plan gate）：一題、單選、題目帶「Design -> Plan | Trovara : 」。
const G9: PQuestion = { header: 'Design→Plan', question: 'Design -> Plan | Trovara : 11/11 討論未做項目＋簡報 v3 雛形，照 9 組平行開工嗎？', multiSelect: false, options: [{ label: 'Go to plan (Recommended)', description: '核准 design.md 的 9 組（G1–G9）：11 項實作、7 項前端預覽、簡報 v3 共 10 頁只講 BOM 與申編；plan 會把每組寫成可以平行派出的任務。' }, { label: 'Stay in Design', description: '還要調整分組或範圍，例如把 G7 MIP/MRC 或 G8 提問紀錄延到 11/20 之後，把時間留給簡報主線。' }, { label: '暫停', description: 'next 設為「design.md 待核准，回來直接進 plan 平行派 9 組」。' }] };
// rdp（2026-11-17 判官追問）：最長的題目與選項。
const RDP: PQuestion = { header: '判官 1/1', question: '你說要用「渲染的 DESKTOP」，我理解成顯示卡實際畫出來的桌面。下面哪一句最接近你要的？（無路徑可答：「渲染的 DESKTOP」是你自己的說法，你平常不用 Windows 內建遠端桌面的原因只有你自己知道；助手查過主機，查不到這個偏好。）', multiSelect: false, options: [{ label: '要看主機自己那個桌面，就是現在 Chrome Remote Desktop 看到的那個，畫面要順、字要清楚；做法是改用 Sunshine 加 Moonlight 這組串流軟體，再替主機裝一台假螢幕（一個驅動程式，讓沒接螢幕的主機以為接了螢幕）', description: '判決假設這個 — 照 pick:' }, { label: '只要顯示卡能算圖、Chrome 能正常開就好，不一定要主機自己那個桌面', description: '→ 改用 Windows 內建遠端桌面，只走 Tailscale（你已經在用的私人網路），不裝新軟體' }, { label: '要看主機自己那個桌面，但複製貼上和傳檔一定要內建，畫面比現在好一些就夠', description: '→ 改用 RustDesk（一套開放原始碼的遠端桌面軟體）直接連主機的 Tailscale 位址，同樣替主機裝一台假螢幕' }] };

const ask = (questions: PQuestion[], onSend = vi.fn(), more: object = {}) => render(<MobileAsk questions={questions} plain={[]} report={null} onSend={onSend} {...more} />);
const click = (role: string, name: string | RegExp) => fireEvent.click(screen.getByRole(role, { name }));
const sendBtn = () => screen.getByRole('button', { name: /^送出(「|$)/ }) as HTMLButtonElement;

describe('MobileAsk questions', () => {
  it('sends a 4-question ask in one POST /answer, the one left unanswered as its recommended option', async () => {
    const posts: { url: string; body: URLSearchParams }[] = [];
    const fetchImpl = vi.fn(async (url: string, init: { body: URLSearchParams }) => { posts.push({ url, body: init.body }); return { status: 201, text: async () => '' }; });
    const now = { setTimeout: (f: () => void) => { f(); return 0; }, clearTimeout: () => {} };
    ask(ASK4, vi.fn((answers: Record<string, string>) => { sendHeld({ gate: { id: 's1', root: 'F:\\ymlab\\SBIR' }, answers, short: '4 題', nonce: 'n1' }, { fetchImpl, notify: () => {}, ...now }); }));
    for (const pick of [/^留在 survey/, /^還原備份到臨時資料庫/, /^清一次/]) { click('radio', pick); click('button', /^下一題/); }
    click('button', /^檢查並送出/);
    expect(screen.getByText('還沒選 · 建議「從 migration 推導」')).toBeTruthy();
    click('button', '送出 4 個答案（1 題照建議）');
    await vi.waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].url).toBe('/answer');
    expect(JSON.parse(posts[0].body.get('answers')!)).toEqual({ '盤點結果可以進 plan 嗎？': '留在 survey', 'migration 往返測試要在哪個資料庫跑？': '還原備份到臨時資料庫', 'dev DB 那 105 筆軟刪除列要清嗎？': '清一次', 'ER 圖檢查要從哪裡讀 schema？': '從 migration 推導 (Recommended)' });
  });

  it('fills every unanswered question with its recommended option from the review page', () => {
    const onSend = vi.fn();
    ask(ASK4, onSend);
    click('button', '送出');
    click('button', '沒選的 4 題照建議');
    expect(screen.getByText('容器裡開臨時資料庫')).toBeTruthy();
    click('button', '送出 4 個答案');
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(Object.values(onSend.mock.calls[0][0])).toEqual(['進 plan (Recommended)', '容器裡開臨時資料庫 (Recommended)', '留著 (Recommended)', '從 migration 推導 (Recommended)']);
  });

  it('marks each question answered or not on the numbered strip and opens one question per page', () => {
    ask(ASK4);
    click('radio', /^暫停/);
    expect(screen.getByRole('button', { name: /^survey\s*，已選$/ }).getAttribute('aria-current')).toBe('step');
    click('button', /^往返測試\s*，還沒選$/);
    expect(screen.getByRole('heading', { name: 'migration 往返測試要在哪個資料庫跑？' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '盤點結果可以進 plan 嗎？' })).toBeNull();
    expect(screen.getByText('第 2 題，共 4 題 · 往返測試')).toBeTruthy();
    expect(screen.getByText('已選 1 / 4 題')).toBeTruthy();
  });

  it('ticks several options of a multiSelect question and adds the typed 其他 to them', () => {
    const onSend = vi.fn();
    ask(MULTI, onSend);
    click('button', /^11\/20 mockup/);
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    click('checkbox', /^四頁剩餘落差/);
    click('checkbox', /^龍德 Watch 清單/);
    click('checkbox', /^其他（自己寫）/);
    fireEvent.change(screen.getByRole('textbox', { name: '你的答案（跟勾的一起送出）' }), { target: { value: 'p20 年度標籤先不動' } });
    expect(screen.getByRole('checkbox', { name: /^四頁剩餘落差/ }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('checkbox', { name: /^五個元件接後端/ }).getAttribute('aria-checked')).toBe('false');
    click('button', /^檢查並送出/);
    click('button', '送出 2 個答案（1 題照建議）');
    expect(onSend).toHaveBeenCalledWith({ [MULTI[0].question]: 'Go to Plan (Recommended)', [MULTI[1].question]: '四頁剩餘落差 (Recommended), 龍德 Watch 清單, p20 年度標籤先不動' });
  });

  it('counts 其他 as answered only once something is typed, and sends the typed text', () => {
    const onSend = vi.fn();
    ask([G9], onSend);
    expect(sendBtn().disabled).toBe(true);
    click('radio', /^其他（自己寫）/);
    expect(sendBtn().disabled).toBe(true);
    fireEvent.change(screen.getByRole('textbox', { name: '你的答案' }), { target: { value: '先把 G7 延到 11/20 之後' } });
    expect(sendBtn().textContent).toBe('送出「先把 G7 延到 11/20 之後」');
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith({ [G9.question]: '先把 G7 延到 11/20 之後' });
  });

  it('sends a single question once an option is picked, under a heading without the 「Design -> Plan | Trovara : 」 prefix', () => {
    const onSend = vi.fn();
    ask([G9], onSend);
    expect(screen.getByRole('heading', { name: '11/11 討論未做項目＋簡報 v3 雛形，照 9 組平行開工嗎？' })).toBeTruthy();
    expect(stemOf('盤點結果可以進 plan 嗎？')).toBe('盤點結果可以進 plan 嗎？');
    click('radio', /^Stay in Design/);
    click('button', '送出「Stay in Design」');
    expect(onSend).toHaveBeenCalledWith({ [G9.question]: 'Stay in Design' });
  });

  it('makes the asking sentence of a long stem the heading and clamps the rest to 3 lines', () => {
    ask([RDP]);
    expect(screen.getByRole('heading', { name: '下面哪一句最接近你要的？' })).toBeTruthy();
    const post = screen.getByText(/^（無路徑可答/);
    expect(post.className).toContain('line-clamp-3');
    click('button', /^看完整問題/);
    expect(post.className).not.toContain('line-clamp-3');
    expect(splitAsk('ER 圖檢查要從哪裡讀 schema？')).toEqual({ pre: '', ask: 'ER 圖檢查要從哪裡讀 schema？', post: '' });
  });

  it('clamps an option description to 2 lines until it is picked', () => {
    ask([RDP]);
    const desc = () => screen.getByText('→ 改用 Windows 內建遠端桌面，只走 Tailscale（你已經在用的私人網路），不裝新軟體');
    expect(desc().className).toContain('line-clamp-2');
    click('radio', /^只要顯示卡能算圖/);
    expect(desc().className).not.toContain('line-clamp-2');
  });

  it('answers a single single-select question with one tap on a compact row', () => {
    const onSend = vi.fn();
    ask([G9], onSend, { compact: true, report: '報告' });
    expect(screen.queryByRole('button', { name: /^送出/ })).toBeNull();
    click('button', '暫停');
    expect(onSend).toHaveBeenCalledWith({ [G9.question]: '暫停' });
  });

  it('keeps the strip for a compact multi-question ask, and disables every option while disabled', () => {
    ask(ASK4, vi.fn(), { compact: true, disabled: true });
    expect(screen.getByRole('navigation', { name: '題號' })).toBeTruthy();
    expect(screen.getAllByRole('radio').every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });

  it('starts over when the questions change, not when the same ones come back', () => {
    const onSend = vi.fn();
    const { rerender } = ask([G9], onSend);
    click('radio', /^暫停/);
    rerender(<MobileAsk questions={[{ ...G9 }]} plain={[]} report={null} onSend={onSend} />);
    expect(sendBtn().disabled).toBe(false);
    rerender(<MobileAsk questions={[RDP]} plain={[]} report={null} onSend={onSend} />);
    expect(sendBtn().disabled).toBe(true);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/MobileAsk.test.tsx
```

Expected: the import of the MobileAsk module does not resolve.

3. Write the component. In `station-ui/src/components/MobileAsk.tsx`, write:

```tsx
// station-ui/src/components/MobileAsk.tsx — /m 的提問（design §2；prototype.html 的 gate sheet 與等你列）：一題一頁，
// 幾題一起問時有題號列與檢查頁、一次送出；可複選打勾，「其他」打開文字框；題號列與送出鈕釘在拇指區。
// 只呼叫 onSend：扣住、復原、POST /answer 是呼叫的人（lib/answer.js sendHeld）做。
import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HOLD_MS } from '@/lib/answer.js';
import { RECOMMENDED, bareLabel } from '@/lib/model.js';
import type { PQuestion } from '@/components/MobileSession';

export const OTHER = '__other';
type Step = number | 'review';
type Props = { questions: PQuestion[]; plain: string[]; report: string | null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void };

/** 「Design -> Plan | Trovara : 」這段開頭和標籤、專案重複，畫面上拿掉；送回去的仍是原文。 */
export const stemOf = (question: string) => question.replace(/^[A-Za-z]+\s*->\s*[A-Za-z]+\s*\|\s*[^:：]+?\s*[:：]\s*/, '');

/** 長題目（超過 100 字）：最後一個問號那一句當標題，前後的話當補充。 */
export function splitAsk(stem: string): { pre: string; ask: string; post: string } {
  if (stem.length <= 100) return { pre: '', ask: stem, post: '' };
  const k = Math.max(stem.lastIndexOf('？'), stem.lastIndexOf('?'));
  if (k < 0) return { pre: '', ask: stem, post: '' };
  const st = Math.max(stem.lastIndexOf('。', k), stem.lastIndexOf('」', k), stem.lastIndexOf('\n', k)) + 1;
  return { pre: stem.slice(0, st).trim(), ask: stem.slice(st, k + 1).trim(), post: stem.slice(k + 1).trim() };
}

/** 沒選時送的那一個：標著 (Recommended) 的，沒有就第一個。 */
export const recOf = (q: PQuestion) => q.options.find((o) => RECOMMENDED.test(o.label)) ?? q.options[0];

/** 一題的答案：複選用「, 」接起來，「其他」是打的字；什麼都沒選（或選了其他卻沒打字）是 null。 */
export function answerOf(q: PQuestion, picks: string[], other: string): string | null {
  const typed = other.trim();
  const words = picks.filter((l) => l !== OTHER);
  if (picks.includes(OTHER) && typed) words.push(typed);
  if (!words.length) return null;
  return q.multiSelect ? words.join(', ') : words[0];
}

/** 每一題一個答案，以題目原文為 key；沒選的照建議。 */
export function answersOf(qs: PQuestion[], picks: string[][], other: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  qs.forEach((q, i) => { out[q.question] = answerOf(q, picks[i] ?? [], other[i] ?? '') ?? recOf(q)?.label ?? ''; });
  return out;
}

const wordOf = (picks: string[], other: string) => picks.map((l) => (l === OTHER ? other.trim() : bareLabel(l))).filter(Boolean).join('、');

export function MobileAsk(p: Props) {
  const qs = p.questions, n = qs.length, uid = useId();
  const sig = qs.map((q) => q.question).join('\n');
  const [seen, setSeen] = useState(sig);
  const [step, setStep] = useState<Step>(0);
  const [picks, setPicks] = useState<string[][]>(() => qs.map(() => []));
  const [other, setOther] = useState<string[]>(() => qs.map(() => ''));
  const [full, setFull] = useState<number[]>([]);
  const root = useRef<HTMLDivElement>(null), moved = useRef(false);
  // 換了一組題目（同一個 session 的下一個提問）：選過的不能帶過去；同一組每 2 秒重讀一次不算換。
  if (seen !== sig) { setSeen(sig); setStep(0); setPicks(qs.map(() => [])); setOther(qs.map(() => '')); setFull([]); }
  useEffect(() => { if (moved.current) root.current?.querySelector<HTMLElement>('[data-page] h2')?.focus(); }, [step]);

  const done = (i: number) => answerOf(qs[i], picks[i] ?? [], other[i] ?? '') !== null;
  const nDone = qs.filter((_, i) => done(i)).length;
  const go = (k: Step) => { moved.current = true; setStep(k); };
  const pick = (qi: number, label: string) => setPicks((all) => all.map((cur, i) => (i !== qi ? cur : qs[qi].multiSelect ? (cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label]) : [label])));
  const type = (qi: number, text: string) => setOther((all) => all.map((t, i) => (i === qi ? text : t)));
  const fillRec = () => setPicks((all) => all.map((cur, i) => (done(i) || !recOf(qs[i]) ? cur : [recOf(qs[i]).label])));
  const send = () => p.onSend(answersOf(qs, picks, other));

  if (p.compact && n === 1 && !qs[0].multiSelect) return <OneTap q={qs[0]} disabled={p.disabled} onSend={p.onSend} />;
  const qi = typeof step === 'number' ? step : -1;
  const cur = qi >= 0 ? qs[qi] : null;
  return (
    <div ref={root} data-block="m-ask" className="flex min-h-0 flex-1 flex-col">
      <div data-scroll className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {cur ? (
          <QuestionPage key={qi} id={uid + '-' + qi} q={cur} qi={qi} n={n} picks={picks[qi] ?? []} other={other[qi] ?? ''} full={full.includes(qi)} disabled={p.disabled}
            onPick={(l) => pick(qi, l)} onType={(t) => type(qi, t)} onFull={() => setFull((f) => (f.includes(qi) ? f.filter((x) => x !== qi) : [...f, qi]))} />
        ) : (
          <ReviewPage id={uid + '-rv'} qs={qs} picks={picks} other={other} done={done} go={go} fillRec={fillRec} disabled={p.disabled} />
        )}
      </div>
      <div data-block="m-ask-foot" className="sticky bottom-0 flex flex-col gap-2 border-t bg-background px-4 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {n > 1 ? <Steps qs={qs} step={step} done={done} go={go} /> : null}
        <Foot n={n} step={step} nDone={nDone} done={done} word={wordOf(picks[0] ?? [], other[0] ?? '')} disabled={p.disabled} go={go} send={send} />
      </div>
    </div>
  );
}

type OptProps = { role: 'radio' | 'checkbox'; on: boolean; label: string; rec: boolean; description?: string; disabled?: boolean; onClick(): void };
/** 一個選項：說明夾到兩行，選了才整段展開。 */
function Opt({ role, on, label, rec, description, disabled, onClick }: OptProps) {
  const mark = 'mt-0.5 grid size-5 shrink-0 place-items-center border ' + (role === 'checkbox' ? 'rounded-sm' : 'rounded-full') + (on ? ' border-primary bg-primary text-primary-foreground' : '');
  return (
    <button type="button" role={role} aria-checked={on} data-rec={rec || undefined} disabled={disabled} onClick={onClick} className="flex min-h-11 w-full items-start gap-3 rounded-lg border bg-card p-3 text-left aria-checked:border-primary aria-checked:bg-accent disabled:opacity-50">
      <span aria-hidden="true" className={mark}>{on ? <Check className="size-3.5" /> : null}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span dir="auto" className="font-medium">{label}{rec ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal">建議</span> : null}</span>
        {description ? <small dir="auto" className={'text-sm text-muted-foreground' + (on ? '' : ' line-clamp-2')}>{description}</small> : null}
      </span>
    </button>
  );
}

type PageProps = { id: string; q: PQuestion; qi: number; n: number; picks: string[]; other: string; full: boolean; disabled?: boolean; onPick(label: string): void; onType(text: string): void; onFull(): void };
/** 一題一頁：長題目問的那一句當標題，前後的話夾到三行；最後一個選項是「其他」。 */
function QuestionPage({ id, q, qi, n, picks, other, full, disabled, onPick, onType, onFull }: PageProps) {
  const stem = stemOf(q.question), a = splitAsk(stem), multi = Boolean(q.multiSelect), role = multi ? 'checkbox' : 'radio';
  const long = a.pre.length > 66 || a.post.length > 66, otherOn = picks.includes(OTHER);
  const ctx = (t: string) => (t ? <p dir="auto" className={'whitespace-pre-line text-sm text-muted-foreground' + (full ? '' : ' line-clamp-3')}>{t}</p> : null);
  return (
    <section data-page data-qp={qi} aria-labelledby={id} className="flex flex-col gap-2 pt-3">
      <p className="text-xs text-muted-foreground">{(n > 1 ? '第 ' + (qi + 1) + ' 題，共 ' + n + ' 題 · ' : '') + (q.header ?? '')}{multi ? <> · <b>可以選幾個</b></> : null}</p>
      {ctx(a.pre)}
      <h2 id={id} tabIndex={-1} dir="auto" className="text-base font-semibold outline-none">{a.ask}</h2>
      {ctx(a.post)}
      {long ? <button type="button" data-action="stem-more" aria-expanded={full} onClick={onFull} className="min-h-11 self-start text-sm text-primary">{full ? '收起' : '看完整問題（' + stem.length + ' 字）'}</button> : null}
      <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={id} className="flex flex-col gap-2 pt-1">
        {q.options.map((o) => <Opt key={o.label} role={role} on={picks.includes(o.label)} label={bareLabel(o.label)} rec={RECOMMENDED.test(o.label)} description={o.description} disabled={disabled} onClick={() => onPick(o.label)} />)}
        <Opt role={role} on={otherOn} label="其他（自己寫）" rec={false} description="選項都不對時寫你的答案，Claude 會讀到原文。" disabled={disabled} onClick={() => onPick(OTHER)} />
        {otherOn ? (
          <label className="flex flex-col gap-1 text-sm">
            <span>{'你的答案' + (multi ? '（跟勾的一起送出）' : '')}</span>
            <textarea autoFocus rows={3} dir="auto" enterKeyHint="done" value={other} disabled={disabled} onChange={(e) => onType(e.target.value)} className="rounded-md border bg-background p-2 text-base" />
          </label>
        ) : null}
      </div>
    </section>
  );
}

type ReviewProps = { id: string; qs: PQuestion[]; picks: string[][]; other: string[]; done(i: number): boolean; go(k: Step): void; fillRec(): void; disabled?: boolean };
/** 檢查頁：每題選了什麼，沒選的寫出建議，一鍵照建議。 */
function ReviewPage({ id, qs, picks, other, done, go, fillRec, disabled }: ReviewProps) {
  const miss = qs.filter((q, i) => !done(i) && recOf(q)).length;
  const said = (q: PQuestion, i: number) => (done(i) ? wordOf(picks[i] ?? [], other[i] ?? '') : '還沒選' + (recOf(q) ? ' · 建議「' + bareLabel(recOf(q).label) + '」' : ''));
  return (
    <section data-page data-block="m-ask-review" aria-labelledby={id} className="flex flex-col gap-2 pt-3">
      <h2 id={id} tabIndex={-1} className="text-base font-semibold outline-none">{'檢查 ' + qs.length + ' 個答案'}</h2>
      <ol className="flex flex-col gap-2">
        {qs.map((q, i) => (
          <li key={i}>
            <button type="button" data-step={i} onClick={() => go(i)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border bg-card p-3 text-left">
              <span className="flex min-w-0 flex-1 flex-col">
                <small className="text-xs text-muted-foreground">{i + 1 + ' · ' + (q.header ?? '')}</small>
                <span dir="auto" data-none={done(i) ? undefined : ''} className="data-[none]:text-muted-foreground">{said(q, i)}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            </button>
          </li>
        ))}
      </ol>
      {miss ? <Button type="button" variant="outline" disabled={disabled} onClick={fillRec}>{'沒選的 ' + miss + ' 題照建議'}</Button> : null}
    </section>
  );
}

/** 題號列：選了的打勾，這一題標 aria-current，最後一格是送出（檢查頁）。 */
function Steps({ qs, step, done, go }: { qs: PQuestion[]; step: Step; done(i: number): boolean; go(k: Step): void }) {
  const cls = 'flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border px-2 text-sm aria-[current=step]:border-primary aria-[current=step]:bg-accent';
  return (
    <nav aria-label="題號" className="flex gap-1 overflow-x-auto">
      {qs.map((q, i) => (
        <button key={i} type="button" data-step={i} data-done={done(i) || undefined} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)} className={cls}>
          <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-muted text-xs">{done(i) ? <Check className="size-3.5" /> : i + 1}</span>
          <span dir="auto" className="max-w-24 truncate">{q.header || '第 ' + (i + 1) + ' 題'}</span>
          <span className="sr-only">{done(i) ? '，已選' : '，還沒選'}</span>
        </button>
      ))}
      <button type="button" data-step="review" aria-current={step === 'review' ? 'step' : undefined} onClick={() => go('review')} className={cls}><Send aria-hidden="true" className="size-4" /><span>送出</span></button>
    </nav>
  );
}

type FootProps = { n: number; step: Step; nDone: number; done(i: number): boolean; word: string; disabled?: boolean; go(k: Step): void; send(): void };
/** 拇指區：一題時是送出鈕；幾題時是上一題、下一題（或先跳過），檢查頁上是一次送出。 */
function Foot({ n, step, nDone, done, word, disabled, go, send }: FootProps) {
  const hold = '送出後 ' + HOLD_MS / 1000 + ' 秒內可以復原';
  if (n === 1) {
    const ok = done(0);
    return <><p className="text-xs text-muted-foreground">{ok ? hold : '點選項會展開完整說明；選好按「送出」'}</p><Button type="button" data-action="send" className="w-full" disabled={!ok || disabled} onClick={send}>{ok ? '送出「' + word + '」' : '送出'}</Button></>;
  }
  const rv = step === 'review', qi = typeof step === 'number' ? step : n, left = n - nDone;
  return (
    <>
      <p className="flex justify-between gap-2 text-xs text-muted-foreground"><span>{'已選 ' + nDone + ' / ' + n + ' 題'}</span><span>{rv ? hold : '最後一頁檢查再一起送出'}</span></p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={qi === 0} onClick={() => go(rv ? n - 1 : qi - 1)}><ChevronLeft aria-hidden="true" />上一題</Button>
        {rv ? (
          <Button type="button" data-action="send" className="min-w-0 flex-1" disabled={disabled} onClick={send}>{'送出 ' + n + ' 個答案' + (left ? '（' + left + ' 題照建議）' : '')}</Button>
        ) : (
          <Button type="button" variant={done(qi) ? 'default' : 'outline'} className="min-w-0 flex-1" onClick={() => go(qi === n - 1 ? 'review' : qi + 1)}>
            {qi === n - 1 ? '檢查並送出' : done(qi) ? '下一題' : '先跳過這題'}<ChevronRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </>
  );
}

/** 等你列（compact）上一題單選：建議那個的理由一行，點選項就送。 */
function OneTap({ q, disabled, onSend }: { q: PQuestion; disabled?: boolean; onSend(answers: Record<string, string>): void }) {
  const r = q.options.find((o) => RECOMMENDED.test(o.label));
  return (
    <div data-block="m-ask" data-compact="" className="flex flex-col gap-2">
      {r?.description ? <p dir="auto" className="line-clamp-2 text-sm text-muted-foreground"><b>{'建議「' + bareLabel(r.label) + '」'}</b>{'：' + r.description}</p> : null}
      <div role="group" aria-label={'回答「' + splitAsk(stemOf(q.question)).ask + '」'} className="flex flex-wrap gap-2">
        {q.options.map((o) => (
          <Button key={o.label} type="button" variant={RECOMMENDED.test(o.label) ? 'default' : 'outline'} data-rec={RECOMMENDED.test(o.label) || undefined} disabled={disabled} onClick={() => onSend({ [q.question]: o.label })} className="h-auto min-h-11 max-w-full whitespace-normal text-left">
            {RECOMMENDED.test(o.label) ? <Check aria-hidden="true" /> : null}<span dir="auto">{bareLabel(o.label)}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
```

4. Run it and watch it pass, then type-check:

```
cd station-ui && npx vitest run src/components/MobileAsk.test.tsx && npm run check
```

Expected: 11 passed; `tsc --noEmit` prints nothing.

5. Commit:

```
git add station-ui/src/components/MobileAsk.tsx station-ui/src/components/MobileAsk.test.tsx
git commit -m "feat: 手機提問 MobileAsk——一題一頁、題號列、檢查頁、複選與其他"
```

## Task 2: gate report outline — reportBlocks and the report view

**Files:**
- Modify: `station-ui/src/lib/mreport.ts` — new: `Block`, `reportBlocks`, `foldable`, `hasWarn`, `warnsOf`, `itemsIn`, `withoutPlain`, `pathOnly`
- Modify: `station-ui/src/components/MobileAsk.tsx` — imports, `AskReport` and its block views, the report above the question page
- Test: `station-ui/src/lib/mreport.test.ts`
- Test: `station-ui/src/components/MobileAsk.test.tsx` — appends `describe('MobileAsk report')`
- Read: `lib/plain.js:258-261` — `plainLines`: each row is `cn + '：'` or `en + ': '` then the part
- Read: `lib/mobile.js:307-313` — `plainRows`, what `plain` holds
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html:1496-1601` — `parseMd`, `blockHTML`, `reportHTML`, the rules and texts copied here
- Read: `.fankeel/build/task-20261121T201432/scratch/real/samples.json` — the deck, g9 and ask4 reports the fixtures copy

**Interfaces:**
- Consumes: `MobileAsk`, its `[data-scroll]` area and `{cur ? (` page switch, the test file's `ask`, `click`, `G9`, `MULTI`, `ASK4` (Task 1); `Button` (`station-ui/src/components/ui/button.tsx`)
- Produces: `export type Block = { kind: 'section'; title: string; body: Block[] } | { kind: 'para'; text: string } | { kind: 'list'; ordered: boolean; items: string[] } | { kind: 'table'; head: string[]; rows: string[][] } | { kind: 'warn'; text: string }`; `export function reportBlocks(md: string): Block[]`; `export function foldable(md: string): boolean`; `export const hasWarn(s: string): boolean`; `export function warnsOf(blocks: Block[], where?: string): { where: string; text: string }[]`; `export function itemsIn(blocks: Block[]): number`; `export function withoutPlain(md: string, plain: string[]): string`; `export function pathOnly(md: string): boolean` — all in `station-ui/src/lib/mreport.ts`; `export function AskReport(p: { report: string | null; plain: string[] })` and `export function Inline(p: { text: string })` in `MobileAsk.tsx`; DOM: `[data-block="m-ask-report"]`, `[data-block="m-plain"]`, `[data-block="m-ask-sec"]` (`<details>`), `[data-block="m-ask-warns"]`

**Flows:** none — design.md has no flow table; the screen is the prototype's report card (`reportHTML`).

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the code; transcription plus tests over real reports.

1. Write the failing tests. In `station-ui/src/lib/mreport.test.ts`, write:

```ts
// station-ui/src/lib/mreport.test.ts — reportBlocks 拆真實的 gate 報告（scratch/real/samples.json 的 deck、g9、ask4 摘錄）。
import { describe, expect, it } from 'vitest';
import { foldable, itemsIn, pathOnly, reportBlocks, warnsOf, withoutPlain } from './mreport';
import type { Block } from './mreport';

type Section = Extract<Block, { kind: 'section' }>;
const secs = (bs: Block[]) => bs.filter((b): b is Section => b.kind === 'section');

// deck（2026-11-19 Trovara 簡報 gate）摘錄：## 分段、整行粗體子段、⚠、--- 之後一段話。
const DECK = [
  '以下是現在檔案裡每一頁的每一步，照 demo.js 的字幕原文列出：主線 13 頁、共 57 步，簡報時按一次 → 走一步。已知的問題標了 ⚠。',
  '## 區塊 1　主管看全局\n**p04 專案健康總覽（6 步）**\n1. 全部 27 台裝備，一台一列 ⚠ 頁首卻寫「每份合約一列」，兩句要統一\n2. 篩「逾期」：7 台',
  '⚠ 聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。',
  '## 區塊 2　作業員起點\n**p07 我的待辦（6 步）**\n1. 左邊待辦、右邊聊天室；紅點是其他聊天室的新訊息',
  '## 區塊 3　建 BOM\n**p09 BOM 編輯台（2 步）** ⚠ 只有兩步，偏少\n1. BOM 編輯台：一列一個零件，依裝備、分組、零件分層',
  '---',
  '流程上我還看到一個斷點：區塊 4 在 p14n 送出的是 A0042。',
].join('\n\n');
// g9（2026-11-13 Design→Plan gate）摘錄：表格、「**標題：** 內文」的段、plain 的兩行。
const G9 = [
  '做法是把剩下的項目分成 9 組，組和組之間不碰同一個檔案，所以可以同時做。',
  '| 組 | 內容 | 派誰做 |\n|---|---|---|\n| G1 作業員首頁 p07 | 筆記區接回、「審查意見」改成「我的備註」、草稿依裝備分組 | implementer, sonnet |\n| G2 主管總覽 p04 | 加裝備篩選；「卡在哪」備註和 @ 檔案先做預覽 | implementer, sonnet |\n| G3 BOM 浮窗 | 核定後真的回填料號並變綠；一層再一層挑料號先做預覽 | implementer, opus（要改後端） |\n| G4 BOM 表 | 基本資料補四欄、核對縮排；Excel 對欄先做預覽 | implementer, sonnet |\n| G5 料編單 | 廠家代號（CAGE）重複提示；欄位歷程、AI 常駐助手先做預覽 | implementer, sonnet |',
  '**怎樣算做完：** 每組新加或修改的測試要先紅後綠；`check_deck.py` 檢查 v3 要過：10 頁、禁字零命中。',
  '**還沒驗：** DEMO 資料裡有沒有可以回填的核定單、有沒有純水機草稿。',
  '做了什麼：逐項跟你確認了 17 個還沒做或只做一部分的項目，加上簡報骨架，寫成 9 組設計。\n結果：11 項 11/20 前實作，7 項先做前端預覽。',
].join('\n\n');
// ask4（2026-10-14 survey gate）摘錄：開頭一行整行粗體、縮排的子項、「**標題：** 內文」。
const ASK4 = [
  '**盤點清單：44 則 TODO 全部列在下面，跟 TODO 裡的 44 則對得上。**',
  '說明：「可以直接做」＝不用你拍板就能動手。',
  '**Needs a decision（30 則）**\n- 部分已做完，剩下的要你拍板：\n  - 料編單匯出剩四項（application-export-leftovers）\n  - Select 字被垂直裁掉（select-vertical-clip）\n- 內容已經過時，要改寫：',
  '**Watch（7 則）：全部保留。** 觸發事件都還沒發生。',
].join('\n\n');

describe('reportBlocks', () => {
  it('splits on ## and nests the bold headings under it, keeping what follows --- outside', () => {
    const bs = reportBlocks(DECK);
    expect(bs[0]).toEqual({ kind: 'para', text: DECK.split('\n')[0] });
    expect(secs(bs).map((s) => s.title)).toEqual(['區塊 1　主管看全局', '區塊 2　作業員起點', '區塊 3　建 BOM']);
    const p04 = secs(secs(bs)[0].body)[0];
    expect(p04.title).toBe('p04 專案健康總覽（6 步）');
    expect(p04.body[0]).toEqual({ kind: 'list', ordered: true, items: ['全部 27 台裝備，一台一列 ⚠ 頁首卻寫「每份合約一列」，兩句要統一', '篩「逾期」：7 台'] });
    expect(p04.body[1]).toEqual({ kind: 'warn', text: '⚠ 聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。' });
    expect(secs(secs(bs)[2].body)[0].title).toBe('p09 BOM 編輯台（2 步） ⚠ 只有兩步，偏少');
    expect(bs.at(-1)).toEqual({ kind: 'para', text: '流程上我還看到一個斷點：區塊 4 在 p14n 送出的是 A0042。' });
  });

  it('reads a table into its head and rows with every cell kept', () => {
    const t = reportBlocks(G9)[1];
    if (t.kind !== 'table') throw new Error('expected a table, got ' + t.kind);
    expect(t.head).toEqual(['組', '內容', '派誰做']);
    expect(t.rows).toHaveLength(5);
    expect(t.rows[2]).toEqual(['G3 BOM 浮窗', '核定後真的回填料號並變綠；一層再一層挑料號先做預覽', 'implementer, opus（要改後端）']);
  });

  it('makes 「**標題：** 內文」 a section whose first block is the text', () => {
    const s = secs(reportBlocks(G9));
    expect(s.map((x) => x.title)).toEqual(['怎樣算做完', '還沒驗']);
    expect(s[0].body[0]).toEqual({ kind: 'para', text: '每組新加或修改的測試要先紅後綠；`check_deck.py` 檢查 v3 要過：10 頁、禁字零命中。' });
  });

  it('reads a leading all-bold line as the opening sentence and folds indented items into the item above', () => {
    const bs = reportBlocks(ASK4);
    expect(bs[0]).toEqual({ kind: 'para', text: '**盤點清單：44 則 TODO 全部列在下面，跟 TODO 裡的 44 則對得上。**' });
    expect(secs(bs).map((s) => s.title)).toEqual(['Needs a decision（30 則）', 'Watch（7 則）：全部保留。']);
    expect(secs(bs)[0].body[0]).toEqual({ kind: 'list', ordered: false, items: ['部分已做完，剩下的要你拍板：\n・料編單匯出剩四項（application-export-leftovers）\n・Select 字被垂直裁掉（select-vertical-clip）', '內容已經過時，要改寫：'] });
  });
});

describe('foldable and the helpers', () => {
  it('folds over 900 characters with 3 or more sections, and not otherwise', () => {
    const pad = '\n\n' + '這一段補到夠長。'.repeat(120);
    expect(foldable(DECK + pad)).toBe(true);
    expect(foldable(DECK)).toBe(false);
    expect(foldable(G9 + pad)).toBe(false);
  });

  it('collects every ⚠ that says something, with the heading it sits under, and counts items', () => {
    expect(warnsOf(reportBlocks(DECK))).toEqual([
      { where: 'p04 專案健康總覽（6 步）', text: '頁首卻寫「每份合約一列」，兩句要統一' },
      { where: 'p04 專案健康總覽（6 步）', text: '聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。' },
      { where: 'p09 BOM 編輯台（2 步）', text: '只有兩步，偏少' },
    ]);
    expect(itemsIn(reportBlocks(G9))).toBe(5);
    expect(itemsIn(reportBlocks(DECK))).toBe(4);
  });

  it('drops the report lines the plain block already shows, and knows a path-only report', () => {
    const md = withoutPlain(G9, ['做了什麼：我把 17 項寫成 9 組設計。', '結果：11 項實作。']);
    expect(md).not.toContain('做了什麼：');
    expect(md).not.toContain('結果：11 項 11/20');
    expect(md).toContain('**還沒驗：**');
    expect(withoutPlain(G9, [])).toBe(G9);
    expect(pathOnly('F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261123T050413/survey.md')).toBe(true);
    expect(pathOnly(DECK)).toBe(false);
  });
});
```

In `station-ui/src/components/MobileAsk.test.tsx`, after the last `});` of `describe('MobileAsk questions')`, append:

```tsx
// deck、g9 的報告摘錄，接成一份超過 900 字、3 段、2 個 ⚠、6 列表格的報告。
const REPORT = [
  '以下是現在檔案裡每一頁的每一步，照 demo.js 的字幕原文列出：主線 13 頁、共 57 步，簡報時按一次 → 走一步。',
  '## 區塊 1　主管看全局\n**p04 專案健康總覽（6 步）**\n1. 全部 27 台裝備，一台一列 ⚠ 頁首卻寫「每份合約一列」，兩句要統一\n2. 篩「逾期」：7 台',
  '## 區塊 2　作業員起點\n**p07 我的待辦（6 步）**\n1. 左邊待辦、右邊聊天室；紅點是其他聊天室的新訊息',
  '⚠ 側欄徽章寫 14，頁首合計卻是 11；交件倒數寫「還有 4 天」，附錄 p05 寫 10 天。',
  '## 區塊 3　建 BOM\n| 組 | 內容 | 派誰做 |\n|---|---|---|\n| G1 作業員首頁 p07 | 筆記區接回、「審查意見」改成「我的備註」、草稿依裝備分組 | implementer, sonnet |\n| G2 主管總覽 p04 | 加裝備篩選；「卡在哪」備註和 @ 檔案先做預覽 | implementer, sonnet |\n| G3 BOM 浮窗 | 核定後真的回填料號並變綠；一層再一層挑料號先做預覽 | implementer, opus（要改後端） |\n| G4 BOM 表 | 基本資料補四欄、核對縮排；Excel 對欄先做預覽 | implementer, sonnet |\n| G5 料編單 | 廠家代號（CAGE）重複提示；欄位歷程、AI 常駐助手先做預覽 | implementer, sonnet |\n| G6 手冊精靈 | 加掃描檔提醒，低信心列標色 | implementer, sonnet |',
  '---',
  '流程上我還看到一個斷點：' + '區塊 4 在 p14n 送出的是 A0042，到了區塊 5 的 p15 第 3 步，字幕講的卻是「剛送出的 0011（A0050）」。'.repeat(10),
  '做了什麼：我把簡報每一頁的每一步列出來。',
].join('\n\n');
const PLAIN = ['做了什麼：我把簡報每一頁的每一步列出來。', '要你決定：照這份交接進 build 嗎。'];
const sections = (c: HTMLElement) => [...c.querySelectorAll<HTMLDetailsElement>('[data-block="m-ask-sec"]')];

describe('MobileAsk report', () => {
  it('puts the plain block first and drops its lines from the report', () => {
    const rep = ask([G9], vi.fn(), { plain: PLAIN, report: REPORT }).container.querySelector('[data-block="m-ask-report"]')!;
    expect(rep.firstElementChild?.getAttribute('data-block')).toBe('m-plain');
    expect(rep.querySelector('dt')?.textContent).toBe('做了什麼');
    expect(rep.textContent).not.toContain('做了什麼：');
  });

  it('folds a long report into an outline of its headings, all opened by 全部展開', () => {
    const { container } = ask([G9], vi.fn(), { report: REPORT });
    expect(sections(container)[0].querySelector('summary')!.textContent).toContain('區塊 1　主管看全局');
    expect(sections(container).every((d) => !d.open)).toBe(true);
    expect(screen.getByText('3 段摺起來了，標題就是目錄')).toBeTruthy();
    click('button', '全部展開');
    expect(sections(container).every((d) => d.open)).toBe(true);
  });

  it('gathers every ⚠ note into one fold', () => {
    ask([G9], vi.fn(), { report: REPORT });
    const fold = screen.getByText('⚠ 已知問題').closest('details')!;
    expect(fold.querySelectorAll('li')).toHaveLength(2);
    expect(fold.textContent).toContain('側欄徽章寫 14');
  });

  it('turns a wide table into two-line rows with every field kept, the first 3 shown', () => {
    ask([G9], vi.fn(), { report: REPORT });
    click('button', '全部展開');
    const rows = () => screen.getByRole('list', { name: '表格：組、內容、派誰做，6 列' }).querySelectorAll(':scope > li');
    expect(rows()).toHaveLength(3);
    expect([...rows()[0].querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['內容', '派誰做']);
    expect([...rows()[0].querySelectorAll('dd')].map((d) => d.textContent)).toEqual(['筆記區接回、「審查意見」改成「我的備註」、草稿依裝備分組', 'implementer, sonnet']);
    click('button', /^看其餘 3 列/);
    expect(rows()).toHaveLength(6);
  });

  it('opens every section of a short report, and says a path-only report is in a file', () => {
    const { container } = ask([G9], vi.fn(), { report: '## 甲\n1. 一\n2. 二\n\n## 乙\n- 三\n\n## 丙\n- 四' });
    expect(sections(container).map((d) => d.open)).toEqual([true, true, true]);
    expect(screen.queryByRole('button', { name: '全部展開' })).toBeNull();
    ask(MULTI, vi.fn(), { report: 'F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261123T050413/survey.md' });
    expect(screen.getByText('報告寫在檔案裡，沒有貼進對話：')).toBeTruthy();
  });

  it('keeps the strip and the send button outside the scrolling report, and draws no report on a compact row', () => {
    const { container } = ask(ASK4, vi.fn(), { report: REPORT });
    const foot = container.querySelector('[data-block="m-ask-foot"]')!;
    expect(foot.contains(screen.getByRole('navigation', { name: '題號' }))).toBe(true);
    expect(container.querySelector('[data-scroll]')!.contains(foot)).toBe(false);
    expect(container.querySelector('[data-scroll] [data-block="m-ask-report"]')).not.toBeNull();
    const row = ask(ASK4, vi.fn(), { compact: true, plain: PLAIN, report: REPORT });
    expect(row.container.querySelector('[data-block="m-ask-report"]')).toBeNull();
  });
});
```

2. Run both and watch them fail:

```
cd station-ui && npx vitest run src/lib/mreport.test.ts src/components/MobileAsk.test.tsx
```

Expected: the mreport module does not resolve; the six `MobileAsk report` tests fail (no `[data-block="m-ask-report"]`); the eleven Task 1 tests still pass.

3. Write the splitter. In `station-ui/src/lib/mreport.ts`, write:

```ts
// station-ui/src/lib/mreport.ts — 手機 gate 報告的 markdown 拆成區塊（design §2；prototype.html parseMd、reportHTML）：
// ## 或整行 **粗體** 是段落標題，表格、清單、⚠ 各成一塊；MobileAsk 拿它畫大綱、兩行列的表、把 ⚠ 收成一個摺疊。
// 只認報告裡真的出現的幾種寫法，不是完整的 markdown。

export type Block =
  | { kind: 'section'; title: string; body: Block[] }
  | { kind: 'para'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'warn'; text: string };
type Section = Extract<Block, { kind: 'section' }>;
type Tok = Block | { kind: 'head'; level: 2 | 4; title: string; lead: boolean } | { kind: 'hr' };

const HEAD = /^(#{1,4})\s+(.*)$/, HR = /^-{3,}\s*$/, ROW = /^\s*\|/, RULE = /^\s*\|[\s\-:|]+\|\s*$/;
const OL = /^\d+\.\s+/, UL = /^\s*[-*]\s+/, SUB = /^\s{2,}[-*]\s+/, BOLD = /^\*\*([^*]+)\*\*\s*(.*)$/, WARN = /^⚠/;
const special = (l: string) => HEAD.test(l) || HR.test(l) || ROW.test(l) || OL.test(l) || UL.test(l) || BOLD.test(l) || WARN.test(l.trim());
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function tokens(md: string): Tok[] {
  const L = md.replace(/\r\n?/g, '\n').split('\n');
  const out: Tok[] = [];
  let i = 0;
  while (i < L.length) {
    const l = L[i];
    let m: RegExpExecArray | null;
    if (!l.trim()) { i++; continue; }
    if ((m = HEAD.exec(l))) { out.push({ kind: 'head', level: m[1].length <= 2 ? 2 : 4, title: m[2].trim(), lead: false }); i++; continue; }
    if (HR.test(l)) { out.push({ kind: 'hr' }); i++; continue; }
    if (ROW.test(l)) {
      const rows: string[][] = [];
      for (; i < L.length && ROW.test(L[i]); i++) if (!RULE.test(L[i])) rows.push(cells(L[i]));
      const [head = [], ...body] = rows;
      out.push({ kind: 'table', head, rows: body });
      continue;
    }
    if (OL.test(l) || UL.test(l)) {
      const ordered = OL.test(l), same = ordered ? OL : UL, items: string[] = [];
      for (; i < L.length; i++) {
        if (items.length && SUB.test(L[i])) items[items.length - 1] += '\n・' + L[i].replace(SUB, '').trim();
        else if (same.test(L[i])) items.push(L[i].replace(same, '').trim());
        else break;
      }
      out.push({ kind: 'list', ordered, items });
      continue;
    }
    if ((m = BOLD.exec(l))) {
      const rest = m[2].trim();
      // 「**標題**」「**標題**（…）」「**標題** ⚠ …」是標題；「**標題：** 內文」是標題加一段
      if (!rest || /^[（(⚠]/.test(rest)) out.push({ kind: 'head', level: 4, title: (m[1] + ' ' + rest).trim(), lead: false });
      else out.push({ kind: 'head', level: 4, title: m[1].replace(/[：:]\s*$/, '').trim(), lead: true }, { kind: 'para', text: rest.replace(/^[：:]\s*/, '') });
      i++;
      continue;
    }
    if (WARN.test(l.trim())) { out.push({ kind: 'warn', text: l.trim() }); i++; continue; }
    const para: string[] = [];
    for (; i < L.length && L[i].trim() && (!para.length || !special(L[i])); i++) para.push(L[i].trim());
    out.push({ kind: 'para', text: para.join('\n') });
  }
  return out;
}

/** 報告的區塊：有 ## 就以 ## 分段、段裡的粗體標題成子段；沒有 ## 就以整行粗體分段。--- 之後與最後一段結尾的話留在段外。 */
export function reportBlocks(md: string): Block[] {
  const toks = tokens(md);
  const top = toks.some((t) => t.kind === 'head' && t.level === 2) ? 2 : 4;
  const out: Block[] = [];
  let sec: Section | null = null, sub: Section | null = null;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.kind === 'hr') { sec = sub = null; continue; }
    if (t.kind === 'head') {
      // 開頭一行整行粗體、底下接一段話：是報告的標題句，不是一段
      if (k === 0 && top === 4 && !t.lead && toks[1]?.kind === 'para') { out.push({ kind: 'para', text: '**' + t.title + '**' }); continue; }
      const s: Section = { kind: 'section', title: t.title, body: [] };
      if (t.level === top || !sec) { out.push(s); sec = s; sub = null; }
      else { sec.body.push(s); sub = s; }
      continue;
    }
    const host = sub ?? sec;
    if (host) host.body.push(t);
    else out.push(t);
  }
  // 最後一段的清單之後還有話，多半是在帶出問題：留在段外看得到
  const last = out[out.length - 1];
  if (last && last.kind === 'section') {
    let j = last.body.length;
    while (j > 0 && last.body[j - 1].kind === 'para') j--;
    if (j > 0 && j < last.body.length) out.push(...last.body.splice(j));
  }
  return out;
}

/** 長（超過 900 字）且有 3 段以上：段落摺成大綱，標題就是目錄。 */
export function foldable(md: string): boolean {
  return md.length > 900 && reportBlocks(md).filter((b) => b.kind === 'section').length >= 3;
}

/** ⚠ 後面真的有話（「標了 ⚠。」那種只是提到圖示的不算）。 */
export const hasWarn = (s: string) => /⚠\s*[^。\s]/.test(s);
const afterWarn = (s: string) => s.slice(s.indexOf('⚠') + 1).trim() || s;

/** 每一則 ⚠：where 是它所在那段（或子段）的標題，段外的是 ''。 */
export function warnsOf(blocks: Block[], where = ''): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const b of blocks) {
    if (b.kind === 'section') {
      if (hasWarn(b.title)) out.push({ where: b.title.slice(0, b.title.indexOf('⚠')).trim(), text: afterWarn(b.title) });
      out.push(...warnsOf(b.body, b.title));
    } else if (b.kind === 'para' || b.kind === 'warn') {
      for (const line of b.text.split('\n')) if (hasWarn(line)) out.push({ where, text: afterWarn(line) });
    } else if (b.kind === 'list') {
      for (const it of b.items) if (hasWarn(it)) out.push({ where, text: afterWarn(it) });
    }
  }
  return out;
}

/** 清單項數加表格列數：段標題旁的「N 項」。 */
export function itemsIn(blocks: Block[]): number {
  return blocks.reduce((n, b) => n + (b.kind === 'list' ? b.items.length : b.kind === 'table' ? b.rows.length : b.kind === 'section' ? itemsIn(b.body) : 0), 0);
}

/** 報告裡以 plain 那幾行的標籤（「做了什麼：」「Done: 」）開頭的行拿掉：plain 已經畫在最上面。 */
export function withoutPlain(md: string, plain: string[]): string {
  if (!plain.length) return md;
  const heads = plain.map((r) => { const k = r.search(/[：:]/); return k > 0 ? r.slice(0, k + 1) : r; });
  return md.split('\n').filter((l) => !heads.some((h) => l.trim().startsWith(h))).join('\n').trim();
}

/** 報告只是一個檔案路徑（報告寫在檔案裡，沒貼進對話）。 */
export function pathOnly(md: string): boolean {
  const t = md.trim();
  return /^([A-Za-z]:[\\/]|\.{0,2}\/)/.test(t) && !/\s/.test(t);
}
```

4. Wire the report into the component. In `station-ui/src/components/MobileAsk.tsx`, replace the first three import lines (react, lucide-react and the Button import) with these five:

```tsx
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { foldable, hasWarn, itemsIn, pathOnly, reportBlocks, warnsOf, withoutPlain } from '@/lib/mreport';
import type { Block } from '@/lib/mreport';
```

In `station-ui/src/components/MobileAsk.tsx`, inside `MobileAsk`'s `<div data-scroll …>`, directly above the line `{cur ? (`, insert:

```tsx
        {!p.compact && (p.report || p.plain.length) ? <AskReport report={p.report} plain={p.plain} /> : null}
```

In `station-ui/src/components/MobileAsk.tsx`, append at the end of the file:

```tsx
const INL = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<）)]+)/g;
const CODE = 'break-all rounded bg-muted px-1 text-[0.9em]';
/** 行內：`code`、**粗體**、[字](路徑) 畫成 code、網址可點；其餘原文。 */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(INL).map((part, i) => {
        if (i % 2 === 0) return part;
        if (part.startsWith('`')) return <code key={i} className={CODE}>{part.slice(1, -1)}</code>;
        if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) return <code key={i} title={link[2]} className={CODE}>{link[1]}</code>;
        return <a key={i} href={part} target="_blank" rel="noopener" className="break-all text-primary underline">{part}</a>;
      })}
    </>
  );
}

/** plain 的幾行：標籤一行小字、內容一行；內容自己又帶同一個標籤時拿掉重複的。 */
function PlainRows({ rows }: { rows: string[] }) {
  return (
    <dl data-block="m-plain" className="flex flex-col gap-2 rounded-lg bg-muted p-3">
      {rows.map((r, i) => {
        const k = r.search(/[：:]/), dt = k > 0 ? r.slice(0, k) : '';
        let dd = k > 0 ? r.slice(k + 1).trim() : r;
        if (dt && (dd.startsWith(dt + '：') || dd.startsWith(dt + ':'))) dd = dd.slice(dt.length + 1).trim();
        return <div key={i} className="flex flex-col">{dt ? <dt className="text-xs text-muted-foreground">{dt}</dt> : null}<dd dir="auto"><Inline text={dd} /></dd></div>;
      })}
    </dl>
  );
}

const MoreBtn = ({ label, onClick }: { label: string; onClick(): void }) => (
  <button type="button" onClick={onClick} className="flex min-h-11 items-center gap-1 self-start text-sm text-primary"><span>{label}</span><ChevronDown aria-hidden="true" className="size-4" /></button>
);

/** 清單：長報告裡超過 8 項的只先給 6 項。 */
function ListView({ b, clamp }: { b: Extract<Block, { kind: 'list' }>; clamp: boolean }) {
  const [more, setMore] = useState(false);
  const cut = clamp && b.items.length > 8 && !more, cls = 'flex flex-col gap-1 pl-5 ' + (b.ordered ? 'list-decimal' : 'list-disc');
  const lis = (cut ? b.items.slice(0, 6) : b.items).map((it, i) => <li key={i} dir="auto" className="whitespace-pre-line"><Inline text={it} /></li>);
  return (
    <>
      {b.ordered ? <ol className={cls}>{lis}</ol> : <ul className={cls}>{lis}</ul>}
      {cut ? <MoreBtn label={'還有 ' + (b.items.length - 6) + ' 項'} onClick={() => setMore(true)} /> : null}
    </>
  );
}

/** 表格：手機上放不下，一列畫成兩行——第一格粗體，其餘每格「欄名 值」，一格都不丟；超過 4 列先給 3 列。 */
function TableView({ b }: { b: Extract<Block, { kind: 'table' }> }) {
  const [more, setMore] = useState(false);
  const cut = b.rows.length > 4 && !more;
  const label = '表格：' + b.head.map((h) => h.replace(/[*`]/g, '')).join('、') + '，' + b.rows.length + ' 列';
  return (
    <>
      <ul aria-label={label} className="flex flex-col divide-y rounded-lg border">
        {(cut ? b.rows.slice(0, 3) : b.rows).map((r, i) => (
          <li key={i} className="flex flex-col gap-1 p-2">
            <b dir="auto"><Inline text={r[0] ?? ''} /></b>
            <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-xs">
              {b.head.slice(1).map((h, k) => <Fragment key={k}><dt className="text-muted-foreground"><Inline text={h} /></dt><dd dir="auto"><Inline text={r[k + 1] || '—'} /></dd></Fragment>)}
            </dl>
          </li>
        ))}
      </ul>
      {cut ? <MoreBtn label={'看其餘 ' + (b.rows.length - 3) + ' 列'} onClick={() => setMore(true)} /> : null}
    </>
  );
}

/** 一段：只有一小段話（160 字內）就和標題排成一行；其餘摺成 <details>，標題旁寫幾項、幾個 ⚠。 */
function SectionView({ s, long, open }: { s: Extract<Block, { kind: 'section' }>; long: boolean; open: boolean }) {
  const first = s.body[0];
  if (s.body.length <= 1 && (!first || (first.kind === 'para' && first.text.length <= 160)) && !hasWarn(s.title)) {
    return <p dir="auto"><b><Inline text={s.title} /></b>{first && first.kind === 'para' ? <>{'　'}<Inline text={first.text} /></> : null}</p>;
  }
  const n = itemsIn(s.body), w = warnsOf([s]).length, meta = [n ? n + ' 項' : '', w ? '⚠ ' + w : ''].filter(Boolean).join(' · ');
  return (
    <details data-block="m-ask-sec" open={open} className="rounded-lg border">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3"><ChevronRight aria-hidden="true" className="size-4 shrink-0" /><span dir="auto" className="min-w-0 flex-1 font-medium"><Inline text={s.title} /></span>{meta ? <small className="shrink-0 text-xs text-muted-foreground">{meta}</small> : null}</summary>
      <div className="flex flex-col gap-2 px-3 pb-3">{s.body.map((b, i) => <BlockView key={i} b={b} long={long} open={open} />)}</div>
    </details>
  );
}

function BlockView({ b, long, open }: { b: Block; long: boolean; open: boolean }) {
  if (b.kind === 'section') return <SectionView s={b} long={long} open={open} />;
  if (b.kind === 'para') return <p dir="auto" className="whitespace-pre-line"><Inline text={b.text} /></p>;
  if (b.kind === 'warn') return <p dir="auto" data-kind="warn" className="text-sd-warn"><Inline text={b.text} /></p>;
  if (b.kind === 'list') return <ListView b={b} clamp={long} />;
  return <TableView b={b} />;
}

/** gate 報告（design §2）：plain 在最上面；超過 900 字且 3 段以上時段落摺成大綱加「全部展開」；⚠ 收成一個摺疊；只有路徑時說在檔案裡。 */
export function AskReport({ report, plain }: { report: string | null; plain: string[] }) {
  const [all, setAll] = useState(false);
  const md = report ? withoutPlain(report, plain) : '';
  const blocks = reportBlocks(md), fold = foldable(md), long = md.length > 900;
  const warns = long ? warnsOf(blocks) : [], nSec = blocks.filter((b) => b.kind === 'section').length;
  if (report && pathOnly(report)) {
    return (
      <article data-block="m-ask-report" className="flex flex-col gap-2 border-b py-3 text-sm">
        {plain.length ? <PlainRows rows={plain} /> : null}
        <p>報告寫在檔案裡，沒有貼進對話：</p><p dir="ltr"><code className={CODE}>{report.trim()}</code></p><p className="text-xs text-muted-foreground">到 ☰ › 檔案，或回電腦開這個檔。</p>
      </article>
    );
  }
  return (
    <article data-block="m-ask-report" className="flex flex-col gap-2 border-b py-3 text-sm">
      {plain.length ? <PlainRows rows={plain} /> : null}
      {warns.length >= 2 ? (
        <details data-block="m-ask-warns" className="rounded-lg border">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3"><span>⚠ 已知問題</span><small className="text-xs text-muted-foreground">{warns.length + ' 個，從各段收集'}</small></summary>
          <ul className="flex flex-col gap-1 px-3 pb-3">
            {warns.map((w, i) => <li key={i} dir="auto">{w.where ? <small className="block text-xs text-muted-foreground"><Inline text={w.where} /></small> : null}<Inline text={w.text} /></li>)}
          </ul>
        </details>
      ) : null}
      {fold ? (
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{nSec + ' 段摺起來了，標題就是目錄'}</span>
          <Button type="button" size="sm" variant="outline" aria-pressed={all} onClick={() => setAll((v) => !v)}>{all ? '全部收起' : '全部展開'}</Button>
        </div>
      ) : null}
      {/* <details open> 只在掛上時生效：全部展開／收起換 key，讓每一段照新的 open 重掛 */}
      {blocks.map((b, i) => <BlockView key={i + (all ? 'o' : 'c')} b={b} long={long} open={!fold || all} />)}
    </article>
  );
}
```

5. Run both and watch them pass, then type-check:

```
cd station-ui && npx vitest run src/lib/mreport.test.ts src/components/MobileAsk.test.tsx && npm run check
```

Expected: 7 passed in `mreport.test.ts`, 17 passed in `MobileAsk.test.tsx`; `tsc --noEmit` prints nothing.

6. Commit:

```
git add station-ui/src/lib/mreport.ts station-ui/src/lib/mreport.test.ts station-ui/src/components/MobileAsk.tsx station-ui/src/components/MobileAsk.test.tsx
git commit -m "feat: 手機 gate 報告——plain 在上、長報告摺成大綱、表格兩行列、⚠ 收成一個摺疊"
```

## Coverage

| promise | task |
|---|---|
| Gate report: `plain` block first; headings fold into an outline when the report is over 900 characters with 3+ sections, plus 全部展開; every ⚠ note in one fold. | Task 2 |
| A markdown table wider than the phone becomes two-line rows with no field dropped, first 3 rows shown. | Task 2 |
| A long stem: the asking sentence becomes the heading, the rest clamps to 3 lines. | Task 1 |
| Option descriptions clamp to 2 lines and expand when picked. | Task 1 |
| 2–4 questions in one call: a numbered answered/unanswered strip, one question per page, a review page (沒選的照建議), one send. | Task 1 |
| multiSelect shows checkboxes; 其他 opens a text box. | Task 1 |
| The answer strip and the send button stay pinned in the thumb zone however long the report is. | Task 1 (sticky footer), Task 2 (test with a long report) |
| `station-ui/src/components/MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer`, an unanswered one as its recommended option | Task 1 |
| `tests/phone-say-attach.test.js`: `say()` on a session the phone has not attached returns `ok: true` and attaches it | struck — §3, group A backend (index row A) |
| `tests/mobile-ask.test.js`: a mobile.json row whose session is held at an ask carries `ask.questions` | struck — §3, group A backend (index row A) |
| the user opens the built /m on their phone and approves the screens | struck — after land, on the screens groups C and D mount this component in |
