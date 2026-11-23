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

  it('never calls option 1 建議 on the review page when no option is (Recommended)', () => {
    const onSend = vi.fn();
    const bare = { header: '沒建議', question: '要哪一個？', options: [{ label: '甲' }, { label: '乙' }] };
    ask([ASK4[3], bare], onSend);
    click('button', '送出');
    expect(screen.getByText('還沒選 · 建議「從 migration 推導」')).toBeTruthy();
    expect(screen.getByText('還沒選 · 未選會送第一個「甲」')).toBeTruthy();
    expect(screen.queryByText(/建議「甲」/)).toBeNull();
    click('button', '沒選的 1 題照建議');
    expect(screen.getByText('還沒選 · 未選會送第一個「甲」')).toBeTruthy();
    click('button', '送出 2 個答案（1 題送第一個）');
    expect(onSend).toHaveBeenCalledWith({ [ASK4[3].question]: '從 migration 推導 (Recommended)', [bare.question]: '甲' });
  });

  it('scrolls the current step of the strip into view', () => {
    const into = vi.fn();
    const was = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = into;
    try {
      ask(ASK4);
      into.mockClear();
      click('button', /^ER 圖檢查/);
      expect(into).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      expect(into.mock.contexts.at(-1)).toBe(screen.getByRole('button', { name: /^ER 圖檢查/ }));
    } finally { Element.prototype.scrollIntoView = was; }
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

  it('counts only the sections that fold in 「N 段摺起來了」', () => {
    ask([G9], vi.fn(), { report: REPORT.replace('## 區塊 2', '## 補充\n只是一句話。\n\n## 區塊 2') });
    expect(screen.getByText('3 段摺起來了，標題就是目錄')).toBeTruthy();
  });

  it('keeps a list opened by 還有 N 項 open across 全部收起', () => {
    const items = Array.from({ length: 10 }, (_, i) => '- 第 ' + (i + 1) + ' 項').join('\n');
    const { container } = ask([G9], vi.fn(), { report: '## 甲\n' + items + '\n\n## 乙\n- 一\n\n## 丙\n- 二\n\n---\n\n' + '這一段補到夠長。'.repeat(120) });
    click('button', '全部展開');
    click('button', /^還有 4 項/);
    click('button', '全部收起');
    expect(sections(container)[0].querySelectorAll('li')).toHaveLength(10);
  });

  it('shows every row of a table in a short report', () => {
    const table = REPORT.split('\n\n').find((p) => p.startsWith('## 區塊 3'))!;
    ask([G9], vi.fn(), { report: table + '\n\n## 甲\n- 一\n\n## 乙\n- 二' });
    expect(screen.getByRole('list', { name: '表格：組、內容、派誰做，6 列' }).querySelectorAll(':scope > li')).toHaveLength(6);
    expect(screen.queryByRole('button', { name: /^看其餘/ })).toBeNull();
  });

  it('numbers an ordered list on from where it left off after an indented line', () => {
    const { container } = ask([G9], vi.fn(), { report: '1. 一\n2. 二\n   接著說\n3. 三' });
    expect([...container.querySelectorAll('ol')].map((o) => o.getAttribute('start'))).toEqual([null, '3']);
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
