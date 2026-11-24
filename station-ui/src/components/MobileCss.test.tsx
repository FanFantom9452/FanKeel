// station-ui/src/components/MobileCss.test.tsx — Mobile.css 在 B、C、D 組換掉 /m 之後（design §1 §2，.fankeel/build/2026-11-22-mobile-station/prototype.html）：
// 沒有元件畫的規則拿掉了、新區塊照 prototype 有樣子、手指點的目標 48px、底部 4 格與回覆框留在拇指區。vitest 把 .css import 換成空的，所以從磁碟讀。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAW = readFileSync(resolve(__dirname, 'Mobile.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** [start, end) of every `@media <q> { … }` block, brace-matched; q '' takes every @media. */
function media(q: string): [number, number][] {
  const out: [number, number][] = [];
  for (let at = RAW.indexOf('@media ' + q); at >= 0; at = RAW.indexOf('@media ' + q, at + 1)) {
    let i = RAW.indexOf('{', at) + 1;
    for (let depth = 1; depth > 0 && i < RAW.length; i++) depth += RAW[i] === '{' ? 1 : RAW[i] === '}' ? -1 : 0;
    out.push([at, i]);
  }
  return out;
}
/** The rules every pointer gets: each @media block cut out. */
const BASE = media('').reduceRight((s, [a, b]) => s.slice(0, a) + s.slice(b), RAW);
/** The rules a finger gets on top of them. */
const COARSE = media('(pointer: coarse)').map(([a, b]) => RAW.slice(RAW.indexOf('{', a) + 1, b - 1)).join('\n');
const split = (sels: string) => sels.split(/,(?![^()]*\))/).map((x) => x.trim());
const rulesIn = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: split(m[1]), body: m[2] }));
/** Every declaration of the rules in css that list sel as one of their selectors; a missing rule fails by name. */
function decl(css: string, sel: string) {
  const body = rulesIn(css).filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
  expect(body, sel).not.toBe('');
  return body;
}
const SELECTORS = rulesIn(RAW).flatMap((r) => r.sel);
const uses = (cls: string, prefix = false) => SELECTORS.filter((s) => new RegExp('\\.' + cls + (prefix ? '' : '(?![\\w-])')).test(s));

describe('Mobile.css — what B, C and D no longer draw is gone', () => {
  it('drops the old 現在 cards, the quota gauge and sheet, the 撞檔 fold, the remote sheet, the swipe and the theme buttons', () => {
    for (const c of ['mg-card', 'mg-list', 'mg-none', 'mg-top', 'mg-foot', 'mg-task', 'mg-left', 'mg-q', 'mg-stage', 'mg-n', 'mg-go', 'msx-more', 'm-more', 'm-remote', 'm-swipe', 'm-sk-ib', 'm-bad-ink', 'sd-gate', 'sd-code']) expect(uses(c), c).toEqual([]);
    for (const c of ['mqs', 'm-meter', 'm-fold', 'm-theme-']) expect(uses(c, true), c).toEqual([]);
  });
  it('keeps the four rules Mobile.test.tsx still reads, each no bigger than that test needs', () => {
    expect(uses('mqb', true)).toEqual(['.mqb']);
    expect(SELECTORS.filter((s) => s.includes('m-gate-pin'))).toEqual(['[data-block="m-gate-pin"]']);
    expect(SELECTORS.filter((s) => s.includes('m-session-bar'))).toEqual(['[data-block="m-session-bar"]']);
    expect(SELECTORS.filter((s) => s.startsWith('[data-block="m-session-head"] [data-d'))).toEqual(['[data-block="m-session-head"] [data-d="cur"]']);
  });
});

describe('Mobile.css — the shell (design §1; prototype m-tabbar, inboxHTML, m-scope-sheet, m-drawer)', () => {
  it('four tabs at the bottom, sticky in the thumb zone above the home indicator; the current one sits its icon on a pill', () => {
    const bar = decl(BASE, '.m-tabs');
    expect(bar).toMatch(/grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/);
    expect(bar).toMatch(/position:\s*sticky/);
    expect(bar).toMatch(/inset-block-end:\s*0/);
    expect(bar).toMatch(/padding-block-end:\s*max\(4px, env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, '.m-tab[aria-current="page"] svg')).toMatch(/background:\s*var\(--muted\)/);
    expect(decl(BASE, '.m-tab-n')).toMatch(/border:\s*2px solid var\(--background\)/);
  });
  it('the 復原 toast floats in the thumb zone above the bar instead of scrolling away with the list', () => {
    const t = decl(BASE, '[data-block="m-toast"]');
    expect(t).toMatch(/position:\s*fixed/);
    expect(t).toMatch(/inset-block-end:\s*calc\(80px \+ env\(safe-area-inset-bottom\)\)/);
    expect(t).toMatch(/flex-direction:\s*row/);
  });
  it('while a floating toast is up the page keeps its band clear: m-main pads for it and a focused target scrolls above it', () => {
    expect(decl(BASE, 'html:has(.m-phone)')).toMatch(/scroll-padding-block:\s*56px calc\(80px \+ env\(safe-area-inset-bottom\)\)/);
    // 已送出 never clears, so the toast stays up to ~132px above the bottom; sheets portal out of .m-phone and the session page has no .m-main
    expect(decl(BASE, '.m-phone:has([data-block="m-toast"]) .m-main')).toMatch(/padding-block-end:\s*calc\(144px \+ env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, 'html:has(.m-main):has(.m-phone [data-block="m-toast"])')).toMatch(/scroll-padding-block-end:\s*calc\(144px \+ env\(safe-area-inset-bottom\)\)/);
  });
  it('on the session page the toast dock shrinks the h-dvh page to fit instead of pushing it below the screen; in a sheet it sits in flow', () => {
    expect(decl(BASE, '.m-phone:has(> [data-block="m-session"])')).toMatch(/(?<![-\w])block-size:\s*100dvh/);
    const page = decl(BASE, '.m-phone > [data-block="m-session"]');
    expect(page).toMatch(/(?<![-\w])flex:\s*1/);
    expect(page).toMatch(/(?<![-\w])min-block-size:\s*0/);
    expect(page).toMatch(/(?<![-\w])block-size:\s*auto/);
    for (const sel of ['.m-sheet [data-block="m-toast"]', '.m-phone:has(> [data-block="m-session"]) [data-block="m-toast"]']) expect(decl(BASE, sel), sel).toMatch(/position:\s*static/);
  });
  it('inbox rows are ruled lines with a project tag, an off machine gets a hollow dot and a greyed row, each TODO state word has its ink and a TODO group heading is not weaker than its rows', () => {
    expect(decl(BASE, '[data-block="m-inbox"] li.m-row')).toMatch(/border-block-end:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '[data-block="m-inbox"] .m-rows')).toMatch(/(?<![-\w])gap:\s*0/);
    expect(decl(BASE, '[data-block="m-inbox"] .msx-main > .text-muted-foreground > span[dir]:first-child')).toMatch(/border:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '.m-live-dot')).toMatch(/display:\s*inline-block/);
    expect(decl(BASE, ':is([data-block="m-inbox"], [data-block="m-machines"]) .m-live-dot[data-off]')).toMatch(/background:\s*transparent/);
    expect(decl(BASE, '[data-block="m-inbox"] [data-off] .msx-st')).toMatch(/background:\s*var\(--muted\)/);
    // TODO 分頁（E 組）的狀態字每一種都有顏色
    // TODO 的分組標題 16px 粗體，不比列名弱
    const gh = decl(BASE, '[data-block="m-todo"] .m-sec-head > h2');
    expect(gh).toMatch(/font-size:\s*16px/);
    expect(gh).toMatch(/font-weight:\s*600/);
    for (const [st, ink] of [['ready', 'primary'], ['decision', 'm-warn'], ['blocked', 'destructive'], ['watch', 'muted-foreground']]) expect(decl(BASE, '.m-state[data-state="' + st + '"]'), st).toMatch(new RegExp('color:\\s*var\\(--' + ink + '\\)'));
  });
  it('the scope chip, its sheet and ☰ follow the prototype, their right-hand notes wrap, and the search box does not zoom the page on iOS', () => {
    expect(decl(BASE, '[data-block="m-scope"] [data-action="open-scope"]')).toMatch(/background:\s*var\(--muted\)/);
    expect(decl(BASE, '[data-block="m-scope-sheet"] input[type="search"]')).toMatch(/font-size:\s*16px/);
    // ☰ 是左邊的面板：底部 sheet 的寬、92dvh 上限與上方圓角在這裡改掉，Mobile.tsx 不再用 inline style
    const drw = decl(BASE, '[data-block="m-drawer"].m-sheet');
    expect(drw).toMatch(/inline-size:\s*min\(320px, calc\(100% - 56px\)\)/);
    expect(drw).toMatch(/max-block-size:\s*none/);
    expect(drw).toMatch(/border-radius:\s*0/);
    expect(decl(BASE, '.m-sheet-top')).toMatch(/display:\s*flex/);
    expect(decl(BASE, '[data-block="m-drawer"] :is(a.m-row, button.m-row)')).toMatch(/grid-template-columns:\s*20px minmax\(0, 1fr\) auto/);
    // 範圍標籤與「最後看到 hh:mm · N 個 session」換行，不切成省略號
    const small = decl(BASE, ':is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row) small');
    expect(small).not.toMatch(/white-space:\s*nowrap|text-overflow/);
    expect(small).toMatch(/overflow-wrap:\s*anywhere/);
  });
  it('the 範圍 search box stays 8px clear of the targets above and below it (mobile-1)', () => {
    const own = decl(BASE, '[data-block="m-scope-sheet"] .m-own');
    expect(Number(/margin-block:\s*(\d+)px/.exec(own)?.[1] ?? 0)).toBeGreaterThanOrEqual(8);
  });
  it('adjacent 44px targets sit 8px apart in the CSS itself, as these rules beat the Tailwind gap on the same element', () => {
    for (const sel of [':is([data-block="m-scope-sheet"], [data-block="m-drawer"]) .m-rows', '[data-block="m-answer-set"] [role="group"]', '[data-block="m-skill-quick"]']) expect(decl(BASE, sel), sel).toMatch(/(?<![-\w])gap:\s*8px/);
    for (const sel of ['.m-tabs', '[data-block="m-panes-nav"]']) expect(decl(BASE, sel), sel).toMatch(/column-gap:\s*8px/);
    // 對話分頁的 ol 是可聚焦的捲動區（tabindex 0），貼在五個分頁下面只隔 1px 的底線
    expect(decl(BASE, '[data-block="m-panes"]')).toMatch(/padding-block-start:\s*8px/);
    // ☰ 的「設定」一段後面接「關於」那一組：兩個 ul 之間沒有 gap，最後一列和下一組第一列貼著
    expect(decl(BASE, ':is([data-block="m-scope-sheet"], [data-block="m-drawer"]) .m-sheet-body > * + .m-rows')).toMatch(/margin-block-start:\s*8px/);
  });
  it('one shared focus ring for everything in the phone page and its sheets, no per-block copy', () => {
    expect(SELECTORS.filter((s) => s.includes(':focus-visible'))).toEqual([':is(.m-phone, .m-sheet) :focus-visible']);
    expect(decl(BASE, ':is(.m-phone, .m-sheet) :focus-visible')).toMatch(/outline:\s*2px solid var\(--ring\)/);
  });
});

describe('Mobile.css — the session page (design §1; prototype m-session)', () => {
  it('pins the reply box under the one scrolling pane, clear of the home indicator, padded for it once', () => {
    const r = decl(BASE, '[data-block="m-reply"]');
    expect(r).toMatch(/flex-shrink:\s*0/);
    expect(r).toMatch(/padding-block-end:\s*max\(8px, env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, '[data-block="m-reply"] > form')).toMatch(/padding-block-end:\s*0/);
    expect(decl(BASE, '[data-block="m-skill-quick"]')).toMatch(/grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(decl(BASE, '[data-block="m-detail-att"] textarea')).toMatch(/font-size:\s*16px/);
  });
  it('five even tabs with a 2px bar under the current one and a count chip, hot on 進度', () => {
    expect(decl(BASE, '[data-block="m-panes-nav"]')).toMatch(/grid-template-columns:\s*repeat\(5, minmax\(0, 1fr\)\)/);
    expect(decl(BASE, '[data-block="m-panes-nav"] [role="tab"][aria-selected="true"]::after')).toMatch(/block-size:\s*2px/);
    expect(decl(BASE, '[data-block="m-panes-nav"] [role="tab"] > span[data-hot]')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('the task name wraps to two lines instead of being cut to one', () => {
    const h1 = decl(BASE, '[data-block="m-session-head"] h1');
    expect(h1).toMatch(/line-clamp:\s*2/);
    expect(h1).not.toMatch(/white-space:\s*nowrap/);
  });
  it('the skill panel is 56px left-aligned bold tiles with 暫停 across both columns, at (0,3,1) so the m-btn outline rule does not undo them; an armed stop in ••• is filled destructive', () => {
    const tile = decl(BASE, ':is(.m-phone, .m-sheet)[data-block="m-skills"] button[data-action="run-skill"]');
    for (const d of [/min-block-size:\s*56px/, /align-items:\s*flex-start/, /(?<![-\w])gap:\s*4px/, /font-weight:\s*600/]) expect(tile).toMatch(d);
    const pause = decl(BASE, ':is(.m-phone, .m-sheet)[data-block="m-skills"] button[data-cmd="/fankeel pause"]');
    expect(pause).toMatch(/grid-column:\s*1 \/ -1/);
    expect(pause).toMatch(/min-block-size:\s*48px/);
    expect(decl(COARSE, ':is(.m-phone, .m-sheet)[data-block="m-skills"] button[data-action="run-skill"]')).toMatch(/padding:\s*16px/);
    expect(decl(BASE, '[data-block="m-more"] [data-action="stop"][data-armed]')).toMatch(/background:\s*var\(--destructive\)/);
  });
});

describe('Mobile.css — finger targets (prototype @media (pointer: coarse))', () => {
  it('a finger gets 48px where a mouse gets 44px, and the bottom tabs 64px', () => {
    for (const sel of ['.m-btn', ':is(.m-phone, .m-sheet) .sd-link', '[data-block="m-panes-nav"] [role="tab"]', '[data-block="m-scope"] [data-action="open-scope"]']) {
      expect(decl(BASE, sel), sel).toMatch(/min-block-size:\s*44px/);
      expect(decl(COARSE, sel), sel).toMatch(/min-block-size:\s*48px/);
    }
    expect(decl(BASE, '.m-tab')).toMatch(/min-block-size:\s*56px/);
    expect(decl(COARSE, '.m-tab')).toMatch(/min-block-size:\s*64px/);
  });
  it('every min-block-size the coarse block sets is at least 48px (the 44px icon buttons are not in it)', () => {
    const sizes = [...COARSE.matchAll(/min-block-size:\s*(\d+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThanOrEqual(6);
    expect(sizes.filter((n) => n < 48)).toEqual([]);
  });
  it('the coarse block repeats no size: no rule whose base already sets it, no m-btn the bare .m-btn rule already covers', () => {
    for (const r of rulesIn(COARSE)) for (const sel of r.sel) {
      const size = r.body.match(/min-block-size:\s*(\d+px)/)?.[1];
      if (size) expect(rulesIn(BASE).filter((b) => b.sel.includes(sel) && new RegExp('min-block-size:\\s*' + size).test(b.body)), sel).toEqual([]);
    }
    expect(rulesIn(COARSE).flatMap((r) => r.sel).filter((s) => s.includes('.m-btn'))).toEqual(['.m-btn']);
  });
});

describe('Mobile.css — asks and long content (design §2; prototype gate sheet, m-gate-peek, reportHTML)', () => {
  it('the gate sheet puts 看完整報告 · 稍後再答 on one row, 連不上 under it, and gives the ask the rest, edge to edge, its foot on the sheet bottom', () => {
    const body = decl(BASE, '[data-block="m-gate-sheet"] .m-sheet-body');
    expect(body).toMatch(/display:\s*grid/);
    expect(body).toMatch(/grid-template-rows:\s*auto auto minmax\(0, 1fr\)/);
    expect(body).toMatch(/padding-block-end:\s*0/);
    // .m-sheet-body 的 overflow-y: auto 留著：高度沒算出來時 sheet 自己捲，送出鈕不會被切掉
    expect(body).not.toMatch(/overflow/);
    const place = (sel: string) => decl(BASE, '[data-block="m-gate-sheet"] .m-sheet-body > ' + sel);
    expect(place('.sd-link')).toMatch(/grid-row:\s*1/);
    expect(place('[data-action="close-gate"]')).toMatch(/grid-column:\s*2/);
    expect(place('p')).toMatch(/grid-row:\s*2/);
    const ask = place('div:has(> [data-block="m-ask"])');
    expect(ask).toMatch(/grid-row:\s*3/);
    expect(ask).toMatch(/align-self:\s*stretch/);
    expect(ask).toMatch(/margin-inline:\s*-16px/);
  });
  it('the answer foot is card-coloured in a sheet and pads the home indicator itself; the ask pane does not chain its scroll', () => {
    expect(decl(BASE, '.m-sheet [data-block="m-ask-foot"]')).toMatch(/background:\s*var\(--card\)/);
    expect(decl(BASE, '[data-block="m-ask-foot"]')).toMatch(/padding-block-end:\s*max\(8px, env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, '[data-block="m-ask"] [data-scroll]')).toMatch(/overscroll-behavior:\s*contain/);
  });
  it('the shadcn Buttons of the foot, 全部展開 and 沒選的照建議 are 44px for a mouse, and a long 送出 label wraps instead of spilling', () => {
    for (const sel of ['[data-block="m-ask-foot"] [data-slot="button"]', '[data-block="m-ask-report"] [data-slot="button"]', '[data-block="m-ask-review"] [data-slot="button"]']) expect(decl(BASE, sel), sel).toMatch(/min-block-size:\s*44px/);
    const foot = decl(BASE, '[data-block="m-ask-foot"] [data-slot="button"]');
    expect(foot).toMatch(/white-space:\s*normal/);
    expect(foot).toMatch(/(?<![-\w])block-size:\s*auto/);
  });
  it('the numbered strip wraps with 8px between steps: the current one outlined, an answered one filled', () => {
    const nav = decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"]');
    expect(nav).toMatch(/flex-wrap:\s*wrap/);
    expect(nav).toMatch(/(?<![-\w])gap:\s*8px/);
    expect(decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"] > button[aria-current="step"]')).toMatch(/box-shadow:\s*inset 0 0 0 1px var\(--foreground\)/);
    expect(decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"] > button[data-done] > span[aria-hidden="true"]')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('options are 64px, a picked one tinted primary, no m-ask rule clamps what MobileAsk unclamps on a pick, and the 其他 box does not zoom iOS', () => {
    const opt = '[data-block="m-ask"] :is([role="radio"], [role="checkbox"])';
    expect(decl(BASE, opt)).toMatch(/min-block-size:\s*64px/);
    expect(decl(BASE, opt + '[aria-checked="true"]')).toMatch(/background:\s*color-mix\(in oklch, var\(--primary\) 12%, var\(--card\)\)/);
    expect(rulesIn(RAW).filter((r) => r.sel.some((s) => s.startsWith('[data-block="m-ask')) && /line-clamp/.test(r.body)).map((r) => r.sel.join(', '))).toEqual([]);
    expect(decl(BASE, '[data-block="m-ask"] textarea')).toMatch(/font-size:\s*16px/);
  });
  it('the review page draws ruled rows, 48px targets 8px apart, and marks a question left to the recommendation in the warn ink', () => {
    const li = decl(BASE, '[data-block="m-ask-review"] ol > li');
    expect(li).toMatch(/padding-block:\s*4px/);
    expect(li).toMatch(/border-block-end:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '[data-block="m-ask-review"] button[data-step]')).toMatch(/min-block-size:\s*48px/);
    expect(decl(BASE, '[data-block="m-ask-review"] button[data-step] span[data-none]')).toMatch(/color:\s*var\(--m-warn\)/);
  });
  it('a one-tap row lays its options out as a grid 8px apart, the recommended one on grey', () => {
    const g = decl(BASE, '[data-block="m-ask"][data-compact] [role="group"]');
    expect(g).toMatch(/repeat\(auto-fit, minmax\(112px, 1fr\)\)/);
    expect(g).toMatch(/(?<![-\w])gap:\s*8px/);
    expect(decl(BASE, '[data-block="m-ask"][data-compact] [role="group"] > button[data-rec]')).toMatch(/background:\s*var\(--muted\)/);
  });
  it('the report: plain on grey first, sections as a ruled outline whose arrow turns, ⚠ in one warm fold, tables as 欄名：值 rows', () => {
    expect(decl(BASE, '[data-block="m-plain"]')).toMatch(/(?<![-\w])padding:\s*16px/);
    expect(decl(BASE, '[data-block="m-ask-sec"]')).toMatch(/border-block-start:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '[data-block="m-ask-sec"][open] > summary svg')).toMatch(/rotate\(90deg\)/);
    expect(decl(BASE, '[data-block="m-ask-warns"]')).toMatch(/background:\s*color-mix\(in oklch, var\(--m-warn\) 10%, transparent\)/);
    expect(decl(BASE, '[data-block="m-ask-report"] ul[aria-label^="表格："] dt::after')).toMatch(/content:\s*"："/);
  });
  it('the gate peek is one primary-outlined card, its question on two lines and the seconds indented under it only before sending; 進度\'s 現在這題 matches it', () => {
    const peek = decl(BASE, '[data-block="m-gate-peek"]');
    expect(peek).toMatch(/border:\s*1px solid var\(--primary\)/);
    expect(peek).toMatch(/border-radius:\s*10px/);
    expect(decl(BASE, '[data-block="m-gate-peek"] > p:first-child > span[dir]')).toMatch(/line-clamp:\s*2/);
    expect(decl(BASE, '[data-block="m-gate-peek"]:not([data-state]) > p:first-child > span:last-child')).toMatch(/padding-inline-start:\s*24px/);
    // 送出後（data-state="sent"）那一行的最後一個 span 是倒數秒數，不縮排
    expect(rulesIn(RAW).flatMap((r) => r.sel).filter((x) => x.startsWith('[data-block="m-gate-peek"]') && x.includes('span:last-child') && !x.startsWith('[data-block="m-gate-peek"]:not([data-state])'))).toEqual([]);
    expect(decl(BASE, '[data-block="m-gate-now"]')).toMatch(/border:\s*1px solid var\(--primary\)/);
  });
  it('a finger gets 16px padding on an option and 48px on the strip, the foot buttons, the one-tap options, 全部展開 and 沒選的照建議', () => {
    expect(decl(COARSE, '[data-block="m-ask"] :is([role="radio"], [role="checkbox"])')).toMatch(/(?<![-\w])padding:\s*16px/);
    for (const sel of ['[data-block="m-ask-foot"] [data-slot="button"]', '[data-block="m-ask-foot"] nav[aria-label="題號"] > button', '[data-block="m-ask"][data-compact] [role="group"] > button', '[data-block="m-ask-report"] [data-slot="button"]', '[data-block="m-ask-review"] [data-slot="button"]']) expect(decl(COARSE, sel), sel).toMatch(/min-block-size:\s*48px/);
  });
  it('the ask\'s 48px finger targets are one selector list, and the option mark leaves its 20px box and 2px drop to MobileAsk\'s size-5 mt-0.5', () => {
    expect(rulesIn(COARSE).filter((r) => r.sel.some((s) => s.startsWith('[data-block="m-ask')) && /min-block-size:\s*48px/.test(r.body))).toHaveLength(1);
    const mark = decl(BASE, '[data-block="m-ask"] :is([role="radio"], [role="checkbox"]) > span[aria-hidden="true"]');
    expect(mark).toMatch(/border:\s*2px solid/);
    expect(mark).not.toMatch(/box-sizing|inline-size|block-size|margin/);
  });
  it('F1: the 為什麼 row scrolls its report on its own, at most 40dvh; ‹ › are 44px squares, 48px for a finger; chips are square; the ask pans only up and down', () => {
    const rep = decl(BASE, '[data-block="m-ask-why"] > [data-scroll="report"]');
    expect(rep).toMatch(/max-block-size:\s*40dvh/);
    expect(rep).toMatch(/overflow-y:\s*auto/);
    expect(decl(BASE, '[data-block="m-ask-why"] > summary')).toMatch(/min-block-size:\s*44px/);
    const arrow = decl(BASE, '[data-block="m-ask-pager"] > [data-action]');
    expect(arrow).toMatch(/inline-size:\s*44px/);
    expect(arrow).toMatch(/min-block-size:\s*44px/);
    expect(decl(COARSE, '[data-block="m-ask-pager"] > [data-action]')).toMatch(/min-block-size:\s*48px/);
    expect(decl(BASE, '[data-block="m-ask-pager"] nav[aria-label="題號"] > button')).toMatch(/min-inline-size:\s*44px/);
    // 「稍後再答」在 auto 欄、Button 本來 nowrap：不換行封頂的話 stress 下整個 sheet 被撐出橫向（m-gate-sheet x）
    const later = decl(BASE, '[data-block="m-gate-sheet"] .m-sheet-body > [data-action="close-gate"]');
    expect(later).toMatch(/white-space:\s*normal/);
    expect(later).toMatch(/max-inline-size:\s*12em/);
    expect(decl(BASE, '[data-block="m-ask-pager"]')).toMatch(/(?<![-\w])gap:\s*8px/);
    expect(decl(BASE, '[data-block="m-gate-sheet"] [data-block="m-ask"]')).toMatch(/touch-action:\s*pan-y/);
  });
});
