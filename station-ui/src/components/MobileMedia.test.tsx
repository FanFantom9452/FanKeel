// station-ui/src/components/MobileMedia.test.tsx — /m 的 Composer 與 ScanQr（照舊 /m 的行為）。
import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { Composer, ScanQr } from './MobileMedia';

class FakeXhr {
  static all: FakeXhr[] = [];
  url = ''; headers: Record<string, string> = {}; body: unknown = null; status = 0; responseText = '';
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null; onerror: (() => void) | null = null;
  open(_m: string, url: string) { this.url = url; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send(b: unknown) { this.body = b; FakeXhr.all.push(this); }
  reply(status: number, text: string) { this.status = status; this.responseText = text; this.onload?.(); }
}
type Result = { isFinal: boolean; 0: { transcript: string } };
class FakeRec {
  static last: FakeRec | null = null;
  lang = ''; interimResults = false; continuous = false;
  onresult: ((e: { results: Result[] }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null; onend: (() => void) | null = null;
  start = vi.fn(() => { FakeRec.last = this; });
  stop = vi.fn(() => { this.onend?.(); });
}

const say = () => document.querySelector('[data-say]')!.textContent;
const box = () => screen.getByLabelText('給 Claude 的下一句') as HTMLTextAreaElement;
const sendBtn = () => screen.getByRole('button', { name: '送出' }) as HTMLButtonElement;
function pickFiles(files: File[]) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}
const png = (n: string) => new File([n], n + '.png', { type: 'image/png' });

beforeEach(() => {
  FakeXhr.all = [];
  FakeRec.last = null;
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
});
afterEach(() => vi.unstubAllGlobals());

describe('Composer', () => {
  it('typing turns 送出 on, and 送出 hands the trimmed text to onSend and empties the field', () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    expect(sendBtn().disabled).toBe(true);
    expect(say()).toBe('回這個 session 不用先接上，這回合跑完就送進去');
    fireEvent.change(box(), { target: { value: '  先跑 lint  ' } });
    expect(sendBtn().disabled).toBe(false);
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('先跑 lint');
    expect(box().value).toBe('');
  });

  it('a refused send (onSend resolves false) keeps the text and photos and lets it be sent again; an accepted one empties them', async () => {
    let ok = false;
    const onSend = vi.fn(async () => ok);
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    act(() => FakeXhr.all[0].reply(201, 'F:\\ws\\uploads\\1-abcdef.png\n'));
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.change(box(), { target: { value: '寫了很久' } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    expect(box().value).toBe('寫了很久');
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(1);
    ok = true;
    fireEvent.click(sendBtn());
    await waitFor(() => expect(box().value).toBe(''));
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(0);
  });

  it('while a send is pending 送出 is off, so a double tap sends once', async () => {
    let done: (v: boolean) => void = () => {};
    const onSend = vi.fn(() => new Promise<boolean>((r) => { done = r; }));
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    fireEvent.change(box(), { target: { value: '一次' } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(sendBtn().disabled).toBe(true));
    fireEvent.submit(box().closest('form')!);
    expect(onSend).toHaveBeenCalledTimes(1);
    await act(async () => done(true));
    expect(box().value).toBe('');
  });

  it('photos go up to /phone/upload, 送出 waits for them, and each becomes a [圖片] line', async () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    pickFiles([png('a'), new File(['b'], 'b.jpg', { type: 'image/jpeg' })]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    expect(FakeXhr.all[0].url).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png');
    expect(FakeXhr.all[1].headers['content-type']).toBe('image/jpeg');
    act(() => FakeXhr.all[0].upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 }));
    expect(screen.getByRole('img', { name: '上傳中 50%' })).toBeTruthy();
    expect(sendBtn().disabled).toBe(true);
    expect(say()).toBe('第 1 張還在上傳，傳完才能送出');
    act(() => {
      FakeXhr.all[0].reply(201, 'F:\\ws\\uploads\\1-abcdef.png\n');
      FakeXhr.all[1].reply(201, 'F:\\ws\\uploads\\2-012345.jpeg\n');
    });
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.change(box(), { target: { value: '看這兩張' } });
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('看這兩張\n[圖片] F:\\ws\\uploads\\1-abcdef.png\n[圖片] F:\\ws\\uploads\\2-012345.jpeg');
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(0);
  });

  it('on another computer\'s session a photo goes up through /station/peer/<machine>/phone/upload (lib/peers.js FORWARD)', async () => {
    render(<Composer sessionId="s9" root="F:\ws" voice base="/station/peer/lab-pc" onSend={vi.fn()} />);
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    expect(FakeXhr.all[0].url).toBe('/station/peer/lab-pc/phone/upload?root=F%3A%5Cws&id=s9&ext=png');
  });

  it('a fifth photo is not added and the hint says why; the add button goes', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles(['a', 'b', 'c', 'd', 'e'].map(png));
    await waitFor(() => expect(FakeXhr.all).toHaveLength(4));
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(4);
    expect(screen.getAllByRole('status').map((el) => el.textContent)).toContain('最多 4 張：多選的沒有加進來');
    expect(document.querySelector('[data-action="ph-add"]')).toBeNull();
  });

  it('a picker closed with nothing chosen keeps the over hint and the note that were standing', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles(['a', 'b', 'c', 'd', 'e'].map(png));
    await waitFor(() => expect(FakeXhr.all).toHaveLength(4));
    act(() => FakeXhr.all[0].reply(415, 'an image only\n'));
    await waitFor(() => expect(document.querySelectorAll('[data-photo]')).toHaveLength(3));
    pickFiles([]);
    expect(screen.getByText('最多 4 張：多選的沒有加進來')).toBeTruthy();
    expect(say()).toBe('測站沒收下（415）：an image only');
  });

  it('an upload that throws drops the photo with 沒送到 and leaves 送出 usable', async () => {
    vi.stubGlobal('XMLHttpRequest', class extends FakeXhr { send() { throw new Error('blocked'); } });
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles([png('a')]);
    await waitFor(() => expect(document.querySelectorAll('[data-photo]')).toHaveLength(0));
    expect(say()).toBe('沒送到：可以再按一次');
    fireEvent.change(box(), { target: { value: '改用打字' } });
    expect(sendBtn().disabled).toBe(false);
  });

  it('a refused upload drops that photo and says what the station said; ph-x removes one by hand', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles([png('a'), png('b')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    act(() => FakeXhr.all[0].reply(415, 'an image only\n'));
    await waitFor(() => expect(document.querySelectorAll('[data-photo]')).toHaveLength(1));
    expect(say()).toBe('測站沒收下（415）：an image only');
    fireEvent.click(screen.getByRole('button', { name: '拿掉第 1 張' }));
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(0);
  });

  it('the mic fills the field in zh-TW and never sends; a second tap stops it', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    fireEvent.change(box(), { target: { value: '先' } });
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    const rec = FakeRec.last!;
    expect(rec.lang).toBe('zh-TW');
    expect(rec.continuous && rec.interimResults).toBe(true);
    expect(say()).toBe('聆聽中… 再按一次停止');
    act(() => rec.onresult?.({ results: [{ isFinal: true, 0: { transcript: '跑測試' } }] }));
    expect(box().value).toBe('先 跑測試');
    fireEvent.click(screen.getByRole('button', { name: '錄音中，按一下停止' }));
    expect(rec.stop).toHaveBeenCalled();
    expect(say()).toBe('聽好了：可以改字，按送出才會送');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('a refused microphone says how to allow it; no speech API means no mic button', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const { unmount } = render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    act(() => { FakeRec.last!.onerror?.({ error: 'not-allowed' }); FakeRec.last!.onend?.(); });
    expect(say()).toBe('沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵');
    unmount();
    vi.unstubAllGlobals();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    expect(screen.queryByRole('button', { name: '用講的輸入' })).toBeNull();
  });
});

describe('Composer — JUSSAY (design §13, mockup F3)', () => {
  it('with voice false the mic is drawn greyed even without browser speech, the line says why, and a tap opens the hint that links #/set/voice', () => {
    render(<Composer sessionId="s1" root="F:\ws" voice={false} onSend={() => {}} />);
    const mic = screen.getByRole('button', { name: /用講的輸入（還沒裝 JUSSAY/ });
    expect([mic.getAttribute('aria-disabled'), mic.getAttribute('data-state'), mic.getAttribute('aria-expanded')]).toEqual(['true', 'off', 'false']);
    expect(say()).toBe('麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送');
    expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
    fireEvent.click(mic);
    const hint = document.querySelector('[data-block="m-mic-hint"]') as HTMLElement;
    expect(within(hint).getByRole('link', { name: '到設定看語音 JUSSAY' }).getAttribute('href')).toBe('#/set/voice');
    expect(hint.textContent).not.toMatch(/npm|install|winget|pip/);
    expect([mic.getAttribute('aria-expanded'), mic.getAttribute('aria-controls')]).toEqual(['true', hint.id]);
    fireEvent.click(within(hint).getByRole('button', { name: '關上提示' }));
    expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
    expect(document.activeElement).toBe(mic);
  });

  it('Escape inside the open hint closes it and hands focus back to the mic', () => {
    render(<Composer sessionId="s1" root="F:ws" voice={false} onSend={() => {}} />);
    const mic = screen.getByRole('button', { name: /用講的輸入（還沒裝 JUSSAY/ });
    fireEvent.click(mic);
    const link = screen.getByRole('link', { name: '到設定看語音 JUSSAY' });
    link.focus();
    fireEvent.keyDown(link, { key: 'Enter' });
    expect(document.querySelector('[data-block="m-mic-hint"]')).not.toBeNull();
    fireEvent.keyDown(link, { key: 'Escape' });
    expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
    expect([document.activeElement, mic.getAttribute('aria-expanded')]).toEqual([mic, 'false']);
    fireEvent.click(mic);
    fireEvent.keyDown(mic, { key: 'Escape' });
    expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
  });

  it('the hint says how this computer is seen to have JUSSAY: JUSSAY_HOME or a jussay on PATH (lib/jussay.js detect), no install command', () => {
    render(<Composer sessionId="s1" root="F:ws" voice={false} onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /用講的輸入（還沒裝 JUSSAY/ }));
    const text = document.querySelector('[data-block="m-mic-hint"]')!.textContent!;
    expect([text.includes('JUSSAY_HOME'), /PATH 裡有 jussay/.test(text), text.includes('怎麼裝還沒定')]).toEqual([true, true, true]);
  });

  it('a greyed mic never starts listening, and typing still sends', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice={false} onSend={onSend} />);
    fireEvent.click(screen.getByRole('button', { name: /還沒裝 JUSSAY/ }));
    expect(FakeRec.last).toBeNull();
    fireEvent.change(box(), { target: { value: '打字' } });
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('打字');
  });

  it('with voice true the mic is the live one it was', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    expect(screen.getByRole('button', { name: '用講的輸入' }).hasAttribute('aria-disabled')).toBe(false);
  });

  it('with voice not given yet (phone.json still on its way) a skeleton holds the mic place, the line says so, and typing does not wait', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" onSend={onSend} />);
    const form = document.querySelector('[data-block="m-detail-att"]')!;
    expect([form.getAttribute('data-state'), form.getAttribute('aria-busy')]).toEqual(['loading', 'true']);
    expect(form.querySelector('[data-mic="wait"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('button', { name: /用講的輸入/ })).toBeNull();
    expect(say()).toBe('正在看電腦有沒有裝 JUSSAY；打字不用等');
    fireEvent.change(box(), { target: { value: '打字' } });
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('打字');
  });

  it('with voice null the mic is greyed, the line says the computer was not reached, 重新偵測 JUSSAY asks again and 設定 is linked', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const onRetry = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice={null} onRetry={onRetry} onSend={() => {}} />);
    expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-state')).toBe('error');
    const mic = screen.getByRole('button', { name: '用講的輸入（看不出 JUSSAY 裝了沒有）' });
    expect([mic.getAttribute('aria-disabled'), mic.getAttribute('data-state')]).toEqual(['true', 'unknown']);
    fireEvent.click(mic);
    expect(FakeRec.last).toBeNull();
    expect(say()).toBe('看不出 JUSSAY 裝了沒有：連不到電腦。打字照樣能送，電腦醒來會再看一次。');
    fireEvent.click(screen.getByRole('button', { name: '重新偵測 JUSSAY' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: '到設定看語音 JUSSAY' }).getAttribute('href')).toBe('#/set/voice');
  });
});

describe('Composer, the rest of the old /m behaviour', () => {
  it('Enter-submitting the form sends photos alone; an empty form submits nothing', async () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    const form = document.querySelector('form[data-block="m-detail-att"]') as HTMLFormElement;
    fireEvent.submit(form);
    expect(onSend).not.toHaveBeenCalled();
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    fireEvent.submit(form);
    expect(onSend).not.toHaveBeenCalled();
    act(() => FakeXhr.all[0].reply(201, 'F:\\ws\\uploads\\1-abcdef.png\n'));
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.submit(form);
    expect(onSend).toHaveBeenCalledWith('[圖片] F:\\ws\\uploads\\1-abcdef.png');
  });

  it('a photo that never reaches the station is dropped with 沒送到; progress stops at 99 until the reply', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles([png('a'), png('b')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    act(() => FakeXhr.all[1].upload.onprogress?.({ lengthComputable: true, loaded: 2, total: 2 }));
    expect(screen.getByRole('img', { name: '上傳中 99%' })).toBeTruthy();
    act(() => FakeXhr.all[0].onerror?.());
    await waitFor(() => expect(document.querySelectorAll('[data-photo]')).toHaveLength(1));
    expect(say()).toBe('沒送到：可以再按一次');
  });

  it('ph-add opens the picker and says how many more fit; the strip shows the count and the shrink limits', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    expect(document.querySelector('[data-action="ph-add"]')).toBeNull();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    // jsdom 的 file input 讀起來永遠是 ''，只能看有沒有寫進 ''：清掉了，同一張才能再選一次。
    const writes: string[] = [];
    Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: (v: string) => { writes.push(v); } });
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    expect(writes).toEqual(['']);
    expect(input.dataset.action).toBe('pick');
    expect(input.accept).toBe('image/*');
    expect(input.multiple).toBe(true);
    const opened = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: '加照片，還能加 3 張' }));
    expect(opened).toHaveBeenCalledTimes(1);
    expect(screen.getByText('1/4 · 最多 4 張 · 自動縮到 1568px')).toBeTruthy();
    expect(screen.getByText(/長邊 1568px 的 JPEG（品質 0\.85）/)).toBeTruthy();
    expect(screen.getByRole('list', { name: '要附上的照片' })).toBeTruthy();
  });

  it('thumbnails are object URLs, revoked when a photo is removed or sent', async () => {
    let n = 0;
    const made = vi.fn(() => 'blob:' + ++n);
    const freed = vi.fn();
    const had = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
    Object.assign(URL, { createObjectURL: made, revokeObjectURL: freed });
    onTestFinished(() => { Object.assign(URL, had); });
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    pickFiles([png('a'), png('b')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    expect((screen.getByRole('img', { name: '第 1 張照片' }) as HTMLImageElement).src).toBe('blob:1');
    fireEvent.click(screen.getByRole('button', { name: '拿掉第 1 張' }));
    expect(freed).toHaveBeenCalledWith('blob:1');
    act(() => FakeXhr.all[1].reply(201, 'F:\\ws\\uploads\\2-012345.png\n'));
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.click(sendBtn());
    expect(freed).toHaveBeenCalledWith('blob:2');
    expect(onSend).toHaveBeenCalledWith('[圖片] F:\\ws\\uploads\\2-012345.png');
  });

  it('leaving the page revokes every thumbnail still held', async () => {
    let n = 0;
    const freed = vi.fn();
    const had = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
    Object.assign(URL, { createObjectURL: () => 'blob:' + ++n, revokeObjectURL: freed });
    onTestFinished(() => { Object.assign(URL, had); });
    const { unmount } = render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles([png('a'), png('b')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    expect(freed).not.toHaveBeenCalled();
    unmount();
    expect(freed.mock.calls).toEqual([['blob:1'], ['blob:2']]);
  });
});

describe('Composer voice, the rest of the old /m behaviour', () => {
  beforeEach(() => vi.stubGlobal('webkitSpeechRecognition', FakeRec));

  it('with a speech API the idle hint names the mic; words still being heard are set in italics', () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    expect(say()).toBe('回這個 session 不用先接上，這回合跑完就送進去 · 按麥克風用講的');
    const mic = screen.getByRole('button', { name: '用講的輸入' });
    expect(mic.dataset.action).toBe('mic');
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(mic);
    expect(screen.getByRole('button', { name: '錄音中，按一下停止' }).getAttribute('aria-pressed')).toBe('true');
    const rec = FakeRec.last!;
    act(() => rec.onresult?.({ results: [{ isFinal: true, 0: { transcript: '跑' } }, { isFinal: false, 0: { transcript: '測' } }] }));
    expect(box().value).toBe('跑測');
    expect(box().className).toMatch(/\bitalic\b/);
    act(() => rec.onend?.());
    expect(box().className).not.toMatch(/\bitalic\b/);
  });

  it('a mic that heard nothing goes back to the idle hint; any other error says 沒聽清楚', () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    fireEvent.click(screen.getByRole('button', { name: '錄音中，按一下停止' }));
    expect(say()).toBe('回這個 session 不用先接上，這回合跑完就送進去 · 按麥克風用講的');
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    act(() => { FakeRec.last!.onerror?.({ error: 'no-speech' }); FakeRec.last!.onend?.(); });
    expect(say()).toBe('沒聽清楚：再按一次麥克風');
  });

  it('a speech service the browser forbids says the same as a refused microphone', () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    act(() => { FakeRec.last!.onerror?.({ error: 'service-not-allowed' }); FakeRec.last!.onend?.(); });
    expect(say()).toBe('沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵');
  });

  it('picking a photo while listening keeps the listening hint', async () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    expect(say()).toBe('聆聽中… 再按一次停止');
  });

  it('送出 while listening stops the mic, and a late result does not refill the emptied field', () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={onSend} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    const rec = FakeRec.last!;
    act(() => rec.onresult?.({ results: [{ isFinal: true, 0: { transcript: '跑測試' } }] }));
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('跑測試');
    expect(rec.stop).toHaveBeenCalled();
    act(() => rec.onresult?.({ results: [{ isFinal: true, 0: { transcript: '跑測試 還有' } }] }));
    expect(box().value).toBe('');
    expect(say()).toBe('回這個 session 不用先接上，這回合跑完就送進去 · 按麥克風用講的');
    expect(screen.getByRole('button', { name: '用講的輸入' })).toBeTruthy();
  });

  it('leaving the page stops a mic that is still listening', () => {
    const { unmount } = render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    const rec = FakeRec.last!;
    unmount();
    expect(rec.stop).toHaveBeenCalled();
  });
});

describe('Composer touch and focus', () => {
  it('every control is at least 44px and shows a focus ring; the bar keeps clear of the home indicator', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    pickFiles([png('a')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(1));
    const pickLabel = document.querySelector('input[type="file"]')!.closest('label')!;
    const controls = [...document.querySelectorAll('button'), box(), pickLabel, document.querySelector('summary')!];
    expect(controls.length).toBe(7);
    for (const el of controls) {
      expect(el.className, el.outerHTML).toMatch(/(^|\s)(pointer-coarse:)?(size|min-h)-(11|16)(\s|$)/);
      expect(el.className, el.outerHTML).toMatch(/(^|\s)(has-)?focus-visible:outline-2(\s|$)/);
    }
    expect(pickLabel.className).toMatch(/(^|\s)relative(\s|$)/);
    expect(document.querySelector('form')!.className).toContain('pb-[max(0.5rem,env(safe-area-inset-bottom))]');
    expect(box().className).toMatch(/(^|\s)min-w-0(\s|$)/);
  });

  it('the text box starts one row high and grows with what is typed, up to the old 144px cap', () => {
    render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
    expect(box().rows).toBe(1);
    for (const c of ['field-sizing-content', 'max-h-36', 'resize-none']) expect(box().className.split(/\s+/)).toContain(c);
  });
});

describe('ScanQr', () => {
  function camera(caps: object = {}) {
    const track = { stop: vi.fn(), getCapabilities: () => caps, applyConstraints: vi.fn().mockResolvedValue(undefined) };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    return { track, getUserMedia };
  }
  beforeEach(() => {
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });
  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
  });

  it('covers the viewport above the sticky tab bar so 取消 stays on screen', () => {
    camera();
    vi.stubGlobal('BarcodeDetector', class { detect = vi.fn().mockResolvedValue([]); });
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    const root = document.querySelector('[data-block="m-pair-camera"]')!;
    expect(root.classList.contains('fixed')).toBe(true);
    expect(root.classList.contains('inset-0')).toBe(true);
    expect(root.classList.contains('z-30')).toBe(true);
    expect(root.classList.contains('min-h-dvh')).toBe(false);
  });

  it('opens the back camera, skips a QR with no pairing code, and hands back the first that has one', async () => {
    const { track, getUserMedia } = camera();
    const detect = vi.fn().mockResolvedValueOnce([{ rawValue: 'hello' }]).mockResolvedValue([{ rawValue: 'https://pc.ts.net/m#/pair/AB12CD34' }]);
    vi.stubGlobal('BarcodeDetector', class { detect = detect; });
    const onCode = vi.fn();
    render(<ScanQr onCode={onCode} onCancel={() => {}} />);
    expect(document.querySelector('[data-block="m-pair-camera"]')).toBeTruthy();
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' }, audio: false });
    await waitFor(() => expect(onCode).toHaveBeenCalledWith('https://pc.ts.net/m#/pair/AB12CD34'), { timeout: 2000 });
    expect(detect).toHaveBeenCalledTimes(2);
    expect(track.stop).toHaveBeenCalled();
  });

  it('no camera, or a refused one, goes back through onCancel', async () => {
    const onCancel = vi.fn();
    const { unmount } = render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    expect(onCancel).toHaveBeenCalledTimes(1);
    unmount();
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockRejectedValue(new Error('NotAllowedError')) }, configurable: true });
    render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(2));
  });

  it('a read that fails is tried again, and the next code still comes through', async () => {
    camera();
    const detect = vi.fn().mockRejectedValueOnce(new Error('busy')).mockResolvedValue([{ rawValue: 'https://pc.ts.net/m#/pair/AB12CD34' }]);
    vi.stubGlobal('BarcodeDetector', class { detect = detect; });
    const onCode = vi.fn();
    render(<ScanQr onCode={onCode} onCancel={() => {}} />);
    await waitFor(() => expect(onCode).toHaveBeenCalledWith('https://pc.ts.net/m#/pair/AB12CD34'), { timeout: 2000 });
    expect(detect).toHaveBeenCalledTimes(2);
  });

  it('a video that refuses to play leaves no unhandled rejection and scanning goes on', async () => {
    camera();
    // 不用 vi.fn：它為了記 settledResults 會接住回傳的 promise，拒絕就永遠不算沒人處理。
    let played = 0;
    HTMLMediaElement.prototype.play = () => (played++, Promise.reject(new Error('NotAllowedError')));
    const loose = vi.fn();
    process.on('unhandledRejection', loose);
    onTestFinished(() => { process.off('unhandledRejection', loose); });
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([{ rawValue: 'https://pc.ts.net/m#/pair/AB12CD34' }]); });
    const onCode = vi.fn();
    render(<ScanQr onCode={onCode} onCancel={() => {}} />);
    await waitFor(() => expect(onCode).toHaveBeenCalledTimes(1));
    await new Promise((ok) => setTimeout(ok, 0));
    expect(played).toBe(1);
    expect(loose).not.toHaveBeenCalled();
  });

  it('under StrictMode a missing camera cancels once per real mount', () => {
    const onCancel = vi.fn();
    const first = render(<StrictMode><ScanQr onCode={() => {}} onCancel={onCancel} /></StrictMode>);
    expect(onCancel).toHaveBeenCalledTimes(1);
    first.unmount();
    render(<StrictMode><ScanQr onCode={() => {}} onCancel={onCancel} /></StrictMode>);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('with no BarcodeDetector it loads /station/vendor/jsqr.js; a script that fails goes back through onCancel', async () => {
    camera();
    const onCancel = vi.fn();
    render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(document.querySelector('script[src="/station/vendor/jsqr.js"]')).toBeTruthy());
    act(() => { document.querySelector('script[src="/station/vendor/jsqr.js"]')!.dispatchEvent(new Event('error')); });
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
  });

  it('取消 turns the camera off and cancels; leaving the screen turns it off too', async () => {
    const { track } = camera();
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    const onCancel = vi.fn();
    const { unmount } = render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(document.querySelector('video')).toBeTruthy());
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: '取消配對，回到上一頁' }));
    expect(onCancel).toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalledTimes(1);
    unmount();
    const second = camera();
    const again = render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await act(async () => {});
    again.unmount();
    expect(second.track.stop).toHaveBeenCalled();
  });

  it('a camera that can single-shot says 點畫面重新對焦, and a tap focuses there', async () => {
    const { track } = camera({ focusMode: ['single-shot', 'continuous'] });
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('點畫面重新對焦'));
    fireEvent.click(document.querySelector('[data-action="focus"]')!);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('已對焦'));
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ focusMode: 'single-shot' }] });
  });
});

describe('ScanQr, the rest of the old /m behaviour', () => {
  function late() {
    let answer: (s: unknown) => void = () => {};
    const track = { stop: vi.fn(), getCapabilities: () => ({}) };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const getUserMedia = vi.fn(() => new Promise((ok) => { answer = ok; }));
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    return { track, answer: () => answer(stream) };
  }
  beforeEach(() => {
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });
  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
    document.querySelectorAll('script').forEach((s) => s.remove());
  });

  it('a camera that answers after 取消 or after leaving is turned off at once', async () => {
    const one = late();
    const onCancel = vi.fn();
    const first = render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: '取消配對，回到上一頁' }));
    await act(async () => { one.answer(); });
    expect(one.track.stop).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
    first.unmount();
    const two = late();
    const { unmount } = render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    unmount();
    await act(async () => { two.answer(); });
    expect(two.track.stop).toHaveBeenCalledTimes(1);
  });

  it('a decoder that fails after 取消 does not cancel a second time', async () => {
    const one = late();
    const onCancel = vi.fn();
    render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await act(async () => { one.answer(); });
    await waitFor(() => expect(document.querySelector('script[src="/station/vendor/jsqr.js"]')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '取消配對，回到上一頁' }));
    await act(async () => { document.querySelector('script[src="/station/vendor/jsqr.js"]')!.dispatchEvent(new Event('error')); });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('a key press on the camera focuses its middle, a tap focuses where it lands', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const track = { stop: vi.fn(), getCapabilities: () => ({ focusMode: ['single-shot'], pointsOfInterest: {} }), applyConstraints };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockResolvedValue(stream) }, configurable: true });
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('點畫面重新對焦'));
    const tap = document.querySelector('[data-action="focus"]') as HTMLButtonElement;
    tap.getBoundingClientRect = () => ({ left: 0, top: 100, width: 400, height: 800, right: 400, bottom: 900, x: 0, y: 100, toJSON: () => ({}) });
    fireEvent.click(tap, { detail: 0, clientX: 0, clientY: 0 });
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.5, y: 0.5 }] }] });
    fireEvent.click(tap, { detail: 1, clientX: 100, clientY: 300 });
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.25, y: 0.25 }] }] });
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('已對焦'));
  });

  async function focusCam(applyConstraints: ReturnType<typeof vi.fn>) {
    const track = { stop: vi.fn(), getCapabilities: () => ({ focusMode: ['single-shot'], pointsOfInterest: {} }), applyConstraints };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockResolvedValue(stream) }, configurable: true });
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('點畫面重新對焦'));
    return document.querySelector('[data-action="focus"]') as HTMLButtonElement;
  }
  const box = (width: number, height: number) => () => ({ left: 0, top: 100, width, height, right: width, bottom: 100 + height, x: 0, y: 100, toJSON: () => ({}) });

  it('a tap outside the box focuses on its nearest edge, a box with no size on its middle', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const tap = await focusCam(applyConstraints);
    tap.getBoundingClientRect = box(400, 800);
    fireEvent.click(tap, { detail: 1, clientX: 500, clientY: 50 });
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 1, y: 0 }] }] });
    tap.getBoundingClientRect = box(0, 0);
    fireEvent.click(tap, { detail: 1, clientX: 100, clientY: 300 });
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.5, y: 0.5 }] }] });
  });

  it('a focus the camera refuses goes back to 點畫面重新對焦', async () => {
    const tap = await focusCam(vi.fn().mockRejectedValue(new Error('OverconstrainedError')));
    fireEvent.click(tap);
    expect(screen.getByRole('status').textContent).toBe('對焦中');
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('點畫面重新對焦'));
  });

  it('取消 and the camera tap are 44px targets with a focus-visible ring; the frame fits a 412px phone', () => {
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    const cls = (el: Element | null) => (el as HTMLElement).className.split(/\s+/);
    const cancel = cls(document.querySelector('[data-action="cancel-pair"]'));
    expect(cancel).toContain('min-h-11');
    expect(cancel).toContain('focus-visible:outline-2');
    expect(cls(document.querySelector('[data-action="focus"]'))).toContain('focus-visible:outline-2');
    expect(cls(screen.getByRole('img', { name: '相機取景框' }))).toContain('size-60');
    expect(screen.getByRole('heading', { name: '掃桌機測站上的 QR' })).toBeTruthy();
    expect(screen.getByText('設定').tagName).toBe('B');
  });
});
