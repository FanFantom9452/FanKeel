---
status: design-intent
last_verified: 2026-11-28
---

# gate 頁報告本文（C 組）Implementation Plan

**Goal:** 現行 gate 頁的報告摺疊改顯示 server 轉好的 `html`，上方一列「跳到」目錄、一個「看原稿」入口，缺 `html` 時退回原稿 `<pre>`；v3 gate 頁有 `html` 就顯示。
**Architecture:** B 組讓 `lib/gatereport.js` `read()` 多回 `html`、`toc`，`lib/station.js:819` 把整個 `read()` 結果放進 `/station/detail/<id>.js`（`serializeDetail`，`lib/station.js:1360`），所以 `GatePage.tsx` 的 `useDetail` 不用改，只在 `GateReport` 換畫法；新元件 `ReportFold` 照 mockup-D 的 `report-fold`／`report-toc`／`report-body` 結構與 class 寫。v3 從 `gateFrom.html` 讀，在 `gp3-read` 欄多畫一塊 `gate-report`。最後 `npm run build` 重建兩份 bundle。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`station-ui/tsconfig.json`：`target`/`lib` ES2022、`strict`）、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31.0.0、vite 8.3.8（`station-ui/package.json`）。
**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

## Global Constraints

- 不加相依：`station-ui/package.json` 只有釘死版本的 devDependencies；本組只用 react、vitest、@testing-library 已有的 API。
- `tsconfig.json` 的 `lib` 是 ES2022：不能用 `Array.prototype.findLastIndex`、`toSorted` 這類 ES2023 方法。
- 間距只用 4/8/12/16/24/32 px，圓角 6（mockup-D.css 首行註解）；CJK 本文行高 1.75、標題 1.35；觸控（`pointer: coarse`）可點目標至少 44px；`prefers-reduced-motion: reduce` 時去掉 transition。
- data-block 名字照 mockup-D 原樣：`gate-report`、`report-fold`、`report-toc`、`report-body`；`report-states` 是 mockup 的狀態對照區，原始碼裡以 `gate-report` 的 `data-state`（`loading`／`empty`／`error`／`fallback`）表達。
- 現有測試照過不改：`GatePage.test.tsx:324` 斷言沒有 `html` 的報告摺疊標題是「報告全文 2 行」；`:331`–`:389` 斷言 `gate-report` 的 `data-state` 為 `error`／`empty`。
- `html` 只來自 server（`reportHtml` 已跳脫原文），client 用 `dangerouslySetInnerHTML` 放進去，不自己再轉 md。
- path:line 連結的 href 由 server 給（`#/files?path=<encodeURIComponent(rel)>&mode=content&line=<n>`，class `md-ref`），client 不攔它——hash 路由自己換到「檔案」分頁。目錄與「看原稿」的 href 是頁內 id，必須 `preventDefault`，否則 hash 路由會把 `#r-1` 當成路徑。
- 組建：`npm run build`（在 `station-ui/`）寫 `assets/station-v2/` 與 `assets/station-v3/`，兩者都 commit（`.fankeel/map.md` station-ui 列）。
- 實作者只跑自己的測試：`npx vitest run src/components/GatePage.test.tsx`（在 `station-ui/`）。
- 本 task 是 architectural 類：profile 的 `dispatchFor` 把下限抬到 `opus`、effort `high`。

## Risks

- B 組的 `html` 實際用什麼標籤包表格、長清單（只有 `md-ref`、`md-cut`、`section[id]` 寫進 `## 共用介面`）— Task 1 的 CSS — 先讀 `lib/mdhtml.js` 的輸出，CSS 用元素選擇器（`table`、`details`、`dl`、`div:has(> table)`），不依賴 B 沒承諾的 class。
- 在 `components/GatePage.test.tsx` 裡 `vi.mock('../v3/api')` 是整檔生效的 — Task 2 — 先確認 `GatePage.tsx`（v2）及它 import 的模組沒有 import `src/v3/api`（`grep -rn "v3/api" src/components src/lib`），有的話停下回報。
- v3 的「檔案」路由不一定接得住 `#/files?path=…`；v3 的 `gate.css` 不歸本組，`html` 在 v3 沒有專屬樣式 — Task 2 — 只做「有就顯示」，不加 v3 樣式；在交回時說出來。
- jsdom 的 `<details>` 設 `open` 不一定發 `toggle` 事件 — Task 1 — `jump()` 自己 `setRaw(true)`，不靠 `onToggle`。

## Task 1: 現行 gate 頁報告摺疊顯示 html、跳到目錄、看原稿與退回原稿

**Flows:** F1, F2 — entry page `f-gate-survey`
**Components:** none

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — `GateReportData` 多 `html`、`toc`；新 `bodyLines`、`ReportFold`；`GateReport` 正常分支改畫法並加 `fallback` 狀態
- Modify: `station-ui/src/components/GatePage.css` — 報告摺疊、目錄、本文、path:line、原稿摺疊的樣式
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `lib/mdhtml.js` — `reportHtml` 輸出的標籤形狀（B 組寫）
- Read: `lib/gatereport.js` — `read()` 回傳的 `html`、`toc`（B 組寫）
- Read: `lib/station.js` — `:819` 與 `serializeDetail`（`:1360`）把 `read()` 整份放進 detail
- Read: `station-ui/src/components/Docs.css` — `.dk-rd-body` 的條列、表格基本樣式（`:68`–`:71`）
- Read: `F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/scratch/mockup-D.css` — 要照抄的 `rp-*` 規則
- Read: `F:/ymlab/fankeel/.fankeel/build/2026-11-28-gate-report/mockup-D.html` — `report-fold` 的 DOM（`:125`–`:142`）與 `fallback` 的說明句（`:303`–`:306`）

**Interfaces:**
- Consumes: `gate` 回應的 `html: string | null`、`toc: Array<{ id: string, title: string }>`（B 組，`lib/gatereport.js` `read()`，經 `/station/detail/<id>.js`）
- Produces: test fixture `HTML` (two `section[id]`, one `a.md-ref`) in `GatePage.test.tsx`；`bodyLines(text: string): number`；`ReportFold({ html, toc, text }: { html: string; toc: TocItem[]; text: string })`；`TocItem = { id: string; title: string }`

**Dispatch:** implementer, opus, high — class architectural 的下限：profile 的 dispatchFor 把 architectural 類抬到 opus、effort high。

1. Write the failing test. In `station-ui/src/components/GatePage.test.tsx`, change the import on line 11 to:

```tsx
import { GatePage, GateTodos, answersOf, bodyLines, detailFrom, gateTodosOf, markLine } from './GatePage';
```

   Then in `station-ui/src/components/GatePage.test.tsx`, right after `const shells = () => …` (line 312), add:

```tsx
// design §3：server 用 lib/mdhtml.js reportHtml 轉好的本文；沒有 ## 的報告依結構切成 section[id]，path:line 是 md-ref 連結。
const HTML_TEXT = '# Survey\n\n- scripts/await.js:409 — pageLine 只印 page:\n- modules: lib/act.js — touched\n\n```json gate\n{"plain":{}}\n```';
const HTML = '<section id="r-1"><ul><li><a class="md-ref" href="#/files?path=scripts%2Fawait.js&amp;mode=content&amp;line=409">scripts/await.js:409</a> — pageLine 只印 page:</li></ul></section>'
  + '<section id="r-2"><ul><li>modules: lib/act.js — touched</li></ul></section>';
const HTML_REPORT = { ...REPORT, gate: { ...REPORT.gate, text: HTML_TEXT, html: HTML, toc: [{ id: 'r-1', title: '檔案位置' }, { id: 'r-2', title: 'modules' }] } };
const fold = () => report().querySelector('[data-block="report-fold"]') as HTMLDetailsElement | null;

describe('GatePage 報告本文（gate-report design §3）', () => {
  it('bodyLines counts the lines above the closing json gate block', () => {
    expect(bodyLines(HTML_TEXT)).toBe(4);
    expect(bodyLines('a\nb')).toBe(2);
    expect(bodyLines('a\n\n```json gate\n{}\n```\n')).toBe(1);
  });
  it('with html the fold draws the rendered body, a 跳到 row and 看原稿, and no <pre> until 看原稿 opens', async () => {
    other = { status: 200, text: DETAIL(HTML_REPORT) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBeNull();
    expect(fold()!.querySelector('summary')!.textContent).toContain('報告本文 4 行');
    const body = fold()!.querySelector('[data-block="report-body"]')!;
    expect(body.querySelectorAll('section[id]')).toHaveLength(2);
    expect(body.querySelector('a.md-ref')!.getAttribute('href')).toBe('#/files?path=scripts%2Fawait.js&mode=content&line=409');
    const jumps = [...fold()!.querySelectorAll('[data-block="report-toc"] a[data-action="toc-jump"]')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(jumps).toEqual([['檔案位置', '#r-1'], ['modules', '#r-2']]);
    expect(report().textContent).toContain('看原稿 8 行');
    expect(report().querySelector('pre')).toBeNull();
  });
  it('跳到 opens the fold without touching the hash route, and 看原稿 draws the raw text', async () => {
    other = { status: 200, text: DETAIL(HTML_REPORT) };
    page();
    await flush();
    const before = location.hash;
    expect(fireEvent.click(fold()!.querySelector('a[data-action="toc-jump"]')!)).toBe(false);
    expect(fold()!.open).toBe(true);
    expect(location.hash).toBe(before);
    expect(fireEvent.click(fold()!.querySelector('[data-block="report-toc"] a[data-action="raw-open"]')!)).toBe(false);
    const raw = report().querySelector('#rp-rawfold') as HTMLDetailsElement;
    expect(raw.open).toBe(true);
    expect(raw.querySelector('pre')!.textContent).toBe(HTML_TEXT);
  });
  it('without html it falls back to the raw <pre>, says why, and shows no 看原稿', async () => {
    other = { status: 200, text: DETAIL(REPORT) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('fallback');
    expect(report().querySelector('pre')!.textContent).toBe(REPORT.gate.text);
    expect(report().textContent).toContain('先照原稿顯示');
    expect(report().textContent).not.toContain('看原稿');
    expect(fold()).toBeNull();
  });
});
```

2. Run it and watch it fail (`bodyLines` is not exported; no `report-fold`):

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

3. Write the implementation. In `station-ui/src/components/GatePage.tsx`, change the react type import on line 5 to:

```tsx
import type { Dispatch, KeyboardEvent, MouseEvent, SetStateAction } from 'react';
```

   In `station-ui/src/components/GatePage.tsx`, replace the `GateReportData` line (line 67) with:

```tsx
/** reportHtml 切出的一段（lib/mdhtml.js，design §2）：id 是本文裡 <section id> 的值，title 是目錄上的字。 */
export type TocItem = { id: string; title: string };
type GateReportData = { stage?: string; path?: string; text?: string; html?: string | null; toc?: TocItem[]; error?: string; gate?: { plain?: Record<string, unknown>; next?: string } | null };
```

   In `station-ui/src/components/GatePage.tsx`, directly above `function GateReport(` (line 126), add:

```tsx
const RAW_ID = 'rp-rawfold';
const CHEV = (
  <svg className="rp-chev" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

/** 原稿去掉結尾 ```json gate``` 塊（reportHtml 去掉的同一塊）與其前空行之後的行數：摺疊標題列的「報告本文 N 行」。 */
export function bodyLines(text: string): number {
  const lines = text.replace(/\s+$/, '').split('\n');
  let end = lines.length;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/^```json gate\s*$/.test(lines[i])) {
      end = i;
      break;
    }
  }
  while (end > 0 && !lines[end - 1].trim()) end--;
  return end;
}

/** 報告本文的摺疊（mockup-D 的 report-fold）：「跳到」目錄、server 轉好的本文、第二層「看原稿」摺疊。
 *  目錄與看原稿的 href 是頁內 id：hash 路由會把 #r-1 當路徑，所以點了自己打開所在的摺疊再捲過去；原稿的 <pre> 打開時才畫。 */
export function ReportFold({ html, toc, text }: { html: string; toc: TocItem[]; text: string }) {
  const fold = useRef<HTMLDetailsElement>(null);
  const [raw, setRaw] = useState(false);
  const total = text ? text.split('\n').length : 0;
  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = fold.current?.querySelector<HTMLElement>('[id="' + id.replace(/"/g, '\\"') + '"]');
    if (!el) return;
    for (let d: HTMLDetailsElement | null = el instanceof HTMLDetailsElement ? el : el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
    if (id === RAW_ID) setRaw(true);
    el.scrollIntoView?.({ block: 'start' });
  };
  const flat = toc.length > 0 && !/^## /m.test(text);
  return (
    <details ref={fold} data-block="report-fold" id="rp-fold" className="rp-fold">
      <summary className="gp-sum rp-sum" data-action="report-open">{CHEV}報告本文 <span className="tabular-nums rp-n-lines">{bodyLines(text)}</span> 行</summary>
      <nav data-block="report-toc" className="rp-toc" aria-label="跳到報告的段落">
        <span className="rp-toc-h">跳到</span>
        <span className="rp-toc-links">
          {toc.map((t) => <a key={t.id} href={'#' + t.id} data-action="toc-jump" dir="auto" onClick={(e) => jump(e, t.id)}>{t.title}</a>)}
          {total > 0 && <a href={'#' + RAW_ID} data-action="raw-open" className="rp-toc-raw" onClick={(e) => jump(e, RAW_ID)}>看原稿 <b className="tabular-nums">{total}</b> 行</a>}
        </span>
      </nav>
      {flat && <p className="gp-help rp-why">這份報告沒有 ## 標題，目錄照段落的形狀排：path:line 條列、同一個鍵的清單、欄位行、reads:。</p>}
      <div data-block="report-body" className="dk-rd-body rp-body" dangerouslySetInnerHTML={{ __html: html }} />
      {total > 0 && (
        <details id={RAW_ID} className="rp-rawfold" onToggle={(e) => { if (e.currentTarget.open) setRaw(true); }}>
          <summary className="gp-sum rp-sum">{CHEV}原稿 <span className="tabular-nums">{total}</span> 行，含結尾的 json gate 區塊</summary>
          {raw && <pre dir="auto" className="gp-pre">{text}</pre>}
        </details>
      )}
    </details>
  );
}
```

   In `station-ui/src/components/GatePage.tsx`, in `GateReport`'s last `return` (lines 153–171), change the opening `<section …>` line and replace the `{g.text && (<details>…</details>)}` block (lines 165–170) so the return reads:

```tsx
  const fallback = !!g.text && !g.html;
  return (
    <section data-block="gate-report" data-state={fallback ? 'fallback' : undefined} aria-labelledby="rp-h" className="gp-report">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {title}
        {g.path && <code className="gp-wrap font-mono text-xs text-muted-foreground">{g.path}</code>}
      </header>
      {rows.length > 0 && (
        <dl className="gp-kv">
          {rows.map(([k, label]) => <div key={k}><dt>{label}</dt><dd dir="auto">{String(plain[k])}</dd></div>)}
        </dl>
      )}
      {g.gate?.next && <p dir="auto" className="gp-wrap text-sm"><span className="text-muted-foreground">報告寫的下一步：</span>{g.gate.next}</p>}
      {g.html ? <ReportFold html={g.html} toc={g.toc ?? []} text={g.text ?? ''} /> : g.text && (
        <>
          <p className="gp-help">這次回應沒有帶排好版的本文（station 比這份報告的格式舊，或轉換出錯），先照原稿顯示；重新整理後 station 會再轉一次。</p>
          <details>
            <summary className="gp-sum">報告全文 <span className="tabular-nums">{g.text.split('\n').length}</span> 行</summary>
            <pre dir="auto" className="gp-pre">{g.text}</pre>
          </details>
        </>
      )}
    </section>
  );
```

   In `station-ui/src/components/GatePage.css`, append at the end of the file:

```css
/* 報告本文的摺疊（gate-report design §3，mockup-D 的 report-fold／report-toc／report-body）：
   本文是 lib/mdhtml.js reportHtml 轉好的 html，只靠元素與 md-ref、md-cut 兩個 class 排；間距 4/8/16/24，圓角 6。 */
.gp-report { --rp-hover: color-mix(in oklch, var(--foreground) 7%, transparent); }
.rp-fold > summary, .rp-rawfold > summary { gap: 8px; }
.rp-sum { list-style: none; }
.rp-sum::-webkit-details-marker { display: none; }
.rp-chev { flex-shrink: 0; color: var(--muted-foreground); transition: transform 150ms ease-out; }
details[open] > .rp-sum > .rp-chev { transform: rotate(90deg); }

/* 跳到：黏在捲動容器頂端，讀到哪都點得到 */
.rp-toc { position: sticky; inset-block-start: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin-block: 8px 0; padding-block: 8px; border-block: 1px solid var(--border); background: var(--background); font-size: 14px; line-height: 1.5; }
.rp-toc-h { color: var(--muted-foreground); }
.rp-toc-links { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 4px 16px; min-inline-size: 0; }
.rp-toc a { display: inline-flex; align-items: center; gap: 4px; min-block-size: 40px; padding-inline: 8px; margin-inline: -8px; border-radius: 6px; color: var(--foreground); text-decoration: none; transition: background-color 150ms ease-out; }
.rp-toc a b { font-weight: 400; color: var(--muted-foreground); }
.rp-toc a:hover { background: var(--rp-hover); }
.rp-toc a:active { background: color-mix(in oklch, var(--foreground) 12%, transparent); }
.rp-toc a:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.rp-toc .rp-toc-raw { margin-inline-start: auto; color: var(--primary); text-decoration: underline; text-underline-offset: 4px; }
.rp-why { margin-block: 8px 0; max-inline-size: 65ch; font-size: 13px; line-height: 1.75; color: var(--muted-foreground); }

/* 本文：.dk-rd-body（Docs.css）的條列與表格照舊；這裡只改高度、行高與寬度 */
.rp-body { flex: none; overflow: visible; margin-block-start: 16px; line-height: 1.75; }
.rp-body [id], .rp-body a, .rp-rawfold { scroll-margin-block-start: 128px; }
.rp-body > :is(p, ul, ol, blockquote), .rp-body section > :is(p, ul, ol, blockquote) { max-inline-size: 75ch; }
.rp-body :is(h1, h2, h3) { font-size: 16px; line-height: 1.35; }
.rp-body h4 { font-size: 14px; line-height: 1.35; margin-block-start: 24px; }
.rp-body li + li { margin-block-start: 4px; }
.rp-body li > :is(ul, ol) { margin-block-start: 4px; }
.rp-body ul ul { list-style: circle; }
.rp-body ul ul ul { list-style: square; }
.rp-body code { padding-inline: 4px; border-radius: 4px; background: var(--muted); font-family: var(--font-mono); font-size: 12px; overflow-wrap: anywhere; }
.rp-body blockquote { margin: 0; padding: 8px 16px; border-radius: 6px; background: var(--muted); font-size: 13px; color: var(--muted-foreground); }
.rp-body blockquote + blockquote { margin-block-start: 4px; }
.rp-body dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 16px; margin: 0; font-size: 14px; }
.rp-body dt { color: var(--muted-foreground); overflow-wrap: anywhere; }
.rp-body dd { margin: 0; overflow-wrap: anywhere; }

/* 寬表格：在自己的容器裡左右捲，頁面不跟著變寬 */
.rp-body div:has(> table) { max-inline-size: 100%; overflow-x: auto; border-radius: 6px; }
.rp-body table { border-collapse: collapse; font-size: 13px; line-height: 1.6; }
.rp-body th { text-align: start; font-weight: 500; white-space: nowrap; background: var(--muted); }
.rp-body td { vertical-align: top; min-inline-size: 96px; max-inline-size: 320px; overflow-wrap: anywhere; }

/* 長清單（同一個鍵超過 20 項）收在 <details> 裡 */
.rp-body details { margin-block: 16px; border-block: 1px solid var(--border); }
.rp-body details > summary { display: flex; align-items: center; gap: 8px; min-block-size: 32px; font-size: 13px; font-weight: 500; cursor: pointer; }
.rp-body details > summary:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }

/* path:line：等寬、底線，點了到「檔案」那一行 */
.rp-body .md-ref { font-family: var(--font-mono); font-size: 12px; color: var(--primary); text-decoration: underline; text-underline-offset: 3px; text-decoration-color: color-mix(in oklch, var(--primary) 45%, transparent); overflow-wrap: anywhere; border-radius: 4px; transition: background-color 150ms ease-out; }
.rp-body .md-ref:hover { text-decoration-color: currentColor; background: var(--rp-hover); }
.rp-body .md-ref:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.rp-body code .md-ref { font-size: inherit; }
.rp-body .md-cut { margin-block-start: 16px; font-size: 13px; color: var(--muted-foreground); }

/* 看原稿：第二層摺疊，裡面是現行的 gp-pre */
.rp-rawfold { margin-block-start: 24px; border-block-start: 1px solid var(--border); }

@media (pointer: coarse) { .rp-toc a, .rp-body details > summary { min-block-size: 44px; } }
@media (prefers-reduced-motion: reduce) { .rp-toc a, .rp-body .md-ref, .rp-chev { transition: none; } }
```

4. Run it and watch it pass, the existing GatePage tests included:

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx && npm run check
```

5. Commit `station-ui/src/components/GatePage.tsx`, `GatePage.css`, `GatePage.test.tsx`: `feat(station-ui): gate 頁報告摺疊顯示排好版的本文`.

## Task 2: v3 gate 頁有 html 就顯示

**Components:** none

**Files:**
- Modify: `station-ui/src/v3/task/GatePage.tsx` — 讀 `gateFrom` 帶來的 `html`，在 `gp3-read` 欄 `gate-basis` 下多畫 `gate-report`；沒有 `html` 不畫，其餘不動
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `station-ui/src/v3/types.ts` — `GateSummary`（`:25`–`:39`，不歸本組，不改）
- Read: `station-ui/src/v3/task/fixtures.ts` — `GATE_FX`
- Read: `station-ui/src/v3/task/GateAnswer.test.tsx` — 怎麼 mock `../api` 與 `../pages`（`:8`–`:12`）
- Read: `lib/station-v3-card.js` — `gateFrom` 多回的 `html`（B 組寫）

**Interfaces:**
- Consumes: v3 `gateFrom(...)` 回傳物件的 `html: string | null`（B 組，經 `/station/v3/s/<id>/gate`）；test fixture `HTML` (two `section[id]`, one `a.md-ref`)（Task 1，同一個測試檔）
- Produces: `GateWithHtml = GateSummary & { html?: string | null }`（v3 GatePage 內部型別，畫 `gate-report` 區塊）

**Dispatch:** implementer, opus, high — class architectural 的下限：profile 的 dispatchFor 把 architectural 類抬到 opus、effort high。

1. Write the failing test. First check the mock below cannot reach v2 code: `grep -rn "v3/api" station-ui/src/components station-ui/src/lib` must print nothing; if it prints a line, stop and report it. In `station-ui/src/components/GatePage.test.tsx`, right after the `vi.mock('@/components/Board', …)` block (ends line 31), add:

```tsx
// v3 關卡頁（design §3 最後一條）：api 與 pages 換成假的，跟 v3/task/GateAnswer.test.tsx 同一套；v2 的模組都不 import v3/api。
const v3api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../v3/api', () => v3api);
vi.mock('../v3/pages', () => ({ registerPage: () => {} }));
```

   In `station-ui/src/components/GatePage.test.tsx`, below the existing imports (after line 14), add:

```tsx
import { GatePage as V3GatePage } from '../v3/task/GatePage';
import { GATE_FX } from '../v3/task/fixtures';
```

   In `station-ui/src/components/GatePage.test.tsx`, at the end of the file, add:

```tsx
describe('v3 關卡頁的報告本文（gate-report design §3）', () => {
  afterEach(() => v3api.usePoll.mockReset());
  it('draws the server html under 依據 when the gate carries it', () => {
    v3api.usePoll.mockReturnValue({ data: { ...GATE_FX, html: HTML }, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    const r = document.querySelector('.gp3-read [data-block="gate-report"]')!;
    expect(r.querySelectorAll('section[id]')).toHaveLength(2);
    expect(r.querySelector('a.md-ref')!.getAttribute('href')).toBe('#/files?path=scripts%2Fawait.js&mode=content&line=409');
    expect(document.querySelector('[data-block="gate-basis"]')).not.toBeNull();
  });
  it('draws no report block when the gate has no html, and the plain rows and basis stay', () => {
    v3api.usePoll.mockReturnValue({ data: GATE_FX, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-report"]')).toBeNull();
    expect(document.querySelector('[data-block="gate-plain"]')!.textContent).toContain('首頁與任務頁重畫完');
    expect(document.querySelector('[data-block="gate-basis"]')).not.toBeNull();
  });
});
```

   `afterEach` is already imported on line 4; `HTML` is the fixture Task 1 added above `describe('GatePage 報告本文…')` — this `describe` sits below it, so it is in scope.

2. Run it and watch it fail (the first case finds no `gate-report`):

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

3. Write the implementation. In `station-ui/src/v3/task/GatePage.tsx`, below the `PLAIN` constant (line 8), add:

```tsx
/** lib/station-v3-card.js gateFrom 多帶的 html（lib/mdhtml.js reportHtml 轉好的報告本文）；舊 server 沒有這一欄。types.ts 不歸這組，在這裡擴。 */
type GateWithHtml = GateSummary & { html?: string | null };
```

   In `station-ui/src/v3/task/GatePage.tsx`, right after the gate-basis section closes (line 45) and before the gp3-read div closes (line 46), add:

```tsx
          {(g as GateWithHtml).html && (
            <section data-block="gate-report" aria-labelledby="gp3-rh"><h2 id="gp3-rh">報告本文</h2>
              <div className="gp3-md" dir="auto" dangerouslySetInnerHTML={{ __html: (g as GateWithHtml).html! }} />
            </section>
          )}
```

4. Run it and watch it pass, then the v3 suite beside it and the type check:

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx src/v3/task/GateAnswer.test.tsx && npm run check
```

5. Commit `station-ui/src/v3/task/GatePage.tsx`, `station-ui/src/components/GatePage.test.tsx`: `feat(station-ui): v3 gate 頁有 html 就顯示報告本文`.

## Task 3: 重建 station v2、v3 bundle

**Components:** none

**Files:**
- Modify: `assets/station-v2/app.js` — `npm run build` 寫出，含 Task 1 的 `ReportFold`
- Modify: `assets/station-v2/app.css` — 同一次 build，含 Task 1 的 `rp-*` 規則
- Modify: `assets/station-v3/app.js` — 同一次 build 的 v3 bundle，含 Task 2 的 `gate-report` 區塊
- Read: `station-ui/vite.config.ts` — v2 寫 `../assets/station-v2`，`v3Bundle()` 寫旁邊的 `station-v3/`
- Read: `tests/station-v2-bundle.test.js` — bundle 必須是 IIFE、無 `import`/`export`

**Interfaces:**
- Consumes: `bodyLines(text: string): number` 與 `ReportFold({ html, toc, text }: { html: string; toc: TocItem[]; text: string })`（Task 1）；`GateWithHtml = GateSummary & { html?: string | null }`（Task 2）
- Produces: none

**Dispatch:** implementer, opus, high — class architectural 的下限：profile 的 dispatchFor 把 architectural 類抬到 opus、effort high。

1. Build both bundles from `station-ui/`:

```
cd station-ui && npm run build
```

2. Check the new code is in them and the bundle test still holds — each `grep -c` prints at least 1:

```
grep -c 'report-fold' assets/station-v2/app.js
grep -c 'rp-toc' assets/station-v2/app.css
grep -c 'gp3-md' assets/station-v3/app.js
node --test tests/station-v2-bundle.test.js
```

3. List what the build changed: only the three files above may differ (`index.html`、`editor.js`、`review.js`、v3 `app.css` come out byte-identical — their sources did not change). If anything else under `assets/` changed, stop and report it rather than committing it:

```
git status --short assets/
```

4. Commit the three files: `build(station-ui): 重建 v2、v3 bundle（gate 報告本文）`.

## Coverage

| promise | task |
|---|---|
| `lib/gatereport.js:502` 的 gate 回應多帶 `html`（server 端用 §2 轉好），`text` 保留；路由與參數不變。 | struck — server half, group B; Task 1 consumes it through `/station/detail/<id>.js` unchanged |
| 現行版 `station-ui/src/components/GatePage.tsx:165-168` 的報告摺疊把 `<pre>` 換成 `html`，上方一列「跳到」目錄，摺疊標題列加「看原稿」入口（打開時顯示 `text`）；版面其他部分不動。 | Task 1 |
| 回應沒有 `html`（舊 server）時退回原稿 `<pre>`，這時不顯示「看原稿」；讀取中、空報告、讀取錯誤各有一種畫法。 | Task 1 (fallback 新增；讀取中、空、錯誤三種沿用現行 `GateReport` 分支，現有測試 `GatePage.test.tsx:331`–`:389` 守住) |
| v3 的 `gateFrom`（`lib/station-v3-card.js:297-320`）同樣帶 `html`（server 端，可測）；v3 gate 卡顯示 `html` 只做到「有就顯示、沒有照舊」，不改 v3 其他部分。 | Task 2 (client 卡片)；server 端 `gateFrom.html` 是 B 組 |
| `station-ui/src/components/GatePage.test.tsx`：有 `html` 時摺疊內沒有 `<pre>`、有「看原稿」；沒有 `html` 時有 `<pre>`、沒有「看原稿」。現在一律是 `<pre>`。 | Task 1 |
| station-ui/src/components/GatePage.tsx、GatePage.css、GatePage.test.tsx，v3 gate 卡；assets/station-v2、v3 重建 | Task 1, Task 2, Task 3 |
