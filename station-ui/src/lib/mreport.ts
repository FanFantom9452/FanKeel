// station-ui/src/lib/mreport.ts — 手機 gate 報告的 markdown 拆成區塊（design §2；prototype.html parseMd、reportHTML）：
// ## 或整行 **粗體** 是段落標題，表格、清單、⚠ 各成一塊；MobileAsk 拿它畫大綱、兩行列的表、把 ⚠ 收成一個摺疊。
// 只認報告裡真的出現的幾種寫法，不是完整的 markdown。

export type Block =
  | { kind: 'section'; title: string; body: Block[] }
  | { kind: 'para'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[]; start?: number }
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
      const ordered = OL.test(l), same = ordered ? OL : UL, items: string[] = [], start = parseInt(l, 10);
      for (; i < L.length; i++) {
        if (items.length && SUB.test(L[i])) items[items.length - 1] += '\n・' + L[i].replace(SUB, '').trim();
        else if (same.test(L[i])) items.push(L[i].replace(same, '').trim());
        else break;
      }
      // 縮排的續行把清單切開時，後半段要從原本的號碼接下去（prototype 的 <li value=n>）
      out.push(ordered && start !== 1 ? { kind: 'list', ordered, items, start } : { kind: 'list', ordered, items });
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

/** ⚠ 後面真的有話（「標了 ⚠。」那種只是提到圖示的不算）。 */
export const hasWarn = (s: string) => /⚠\s*[^。\s]/.test(s);

/** 只有一小段話（160 字內）、標題沒有 ⚠ 的段：和標題排成一行，不摺。 */
export function inline(s: Section): boolean {
  const first = s.body[0];
  return s.body.length <= 1 && (!first || (first.kind === 'para' && first.text.length <= 160)) && !hasWarn(s.title);
}

/** 會摺的段，排成一行的不算。 */
export const folding = (blocks: Block[]) => blocks.filter((b): b is Section => b.kind === 'section' && !inline(b));

/** 長（超過 900 字）且有 3 段以上會摺：段落摺成大綱，標題就是目錄。 */
export function foldable(md: string): boolean {
  return md.length > 900 && folding(reportBlocks(md)).length >= 3;
}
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
