// station-ui/src/components/GateDrawer.tsx — 閘門抽屜（mockup data-block gate-drawer）與送出後的 toast（toast）。
// 桌面是 Radix Dialog 的右側 sheet，手機（767px 以下）是 Vaul 的底部抽屜；兩者都由 Radix 給焦點鎖、Esc 與
// 焦點歸還，關著時內容不在 DOM 裡，所以不在 Tab 順序上。送出鈕固定在底部，文字就是要送的選項或不能送的原因。
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { optionsOf } from '@/lib/answer.js';
import type { Gate } from '@/lib/model.js';

const NARROW = '(max-width: 767px)';

export function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const m = window.matchMedia(NARROW);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

// F1：關卡整頁送出後扣住的關卡（id@gateAt，與 App 的 heldKey 同一條）。「現在」頁先不列它們，直到被復原或被拒；
// 送到之後不刪，下一個關卡帶新的 gateAt，key 不同就不再被藏。模組層一份，換頁之後還在。
const held = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version += 1;
  listeners.forEach((f) => f());
};
export const heldKey = (s: { id: string; gateAt?: unknown }) => s.id + '@' + s.gateAt;
export function holdGate(key: string) {
  held.add(key);
  changed();
}
export function releaseGate(key: string) {
  if (held.delete(key)) changed();
}
export function useHeld(): ReadonlySet<string> {
  useSyncExternalStore((f) => {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, () => version);
  return held;
}

type Props = {
  gate: Gate | null;
  open: boolean;
  onOpenChange(open: boolean): void;
  onSubmit(answers: Record<string, string>, short: string): void;
};

export function GateDrawer({ gate, open, onOpenChange, onSubmit }: Props) {
  const narrow = useNarrow();
  const qs = gate ? gate.questions : [];
  const lists = useMemo(() => qs.map(optionsOf), [gate]);
  const [picked, setPicked] = useState<Record<string, string>>({});
  useEffect(() => {
    const first: Record<string, string> = {};
    qs.forEach((q, i) => {
      if (lists[i][0]) first[q.question] = lists[i][0].label;
    });
    setPicked(first);
  }, [gate?.id]);

  const multi = qs.some((q) => q.multiSelect);
  const complete = qs.length > 0 && !multi && qs.every((q) => Boolean(picked[q.question]));
  const short = qs.length === 1 ? (lists[0].find((o) => o.label === picked[qs[0].question])?.short ?? '') : '';
  const sendText = multi
    ? '這題可複選，請到完整報告頁回答'
    : !complete
      ? '每一題選一個答案才能送出'
      : qs.length === 1
        ? '送出「' + short + '」'
        : '送出 ' + qs.length + ' 個答案';
  const send = () => {
    if (complete) onSubmit(picked, short || qs.length + ' 個答案');
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      send();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (qs.length === 1 && /^[1-9]$/.test(e.key) && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      const o = lists[0][Number(e.key) - 1];
      if (o) {
        e.preventDefault();
        setPicked({ [qs[0].question]: o.label });
      }
    }
  };

  if (!gate) return null;
  const title = qs[0]?.question ?? '這個關卡沒有問題可答';
  const head = (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {gate.route && <span className="font-medium">{gate.route}</span>}
      {gate.project && <span dir="auto" className="rounded-sm bg-muted px-2 text-xs">{gate.project}</span>}
      <span className="font-mono text-xs text-muted-foreground">{gate.id.slice(0, 8)}</span>
      {gate.waited && <span className="text-muted-foreground">{gate.waited}</span>}
    </div>
  );
  const body = (
    <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-4 pb-4">
      <a
        href={'/f/' + encodeURIComponent(gate.id) + '/gate'}
        className="inline-flex min-h-6 pointer-coarse:min-h-11 items-center gap-2 self-start text-sm text-primary underline-offset-4 hover:underline"
      >
        看完整報告
        <ExternalLink className="size-4" aria-hidden="true" />
      </a>
      {qs.map((q, qi) => (
        <fieldset key={q.question} className="flex flex-col gap-4">
          <legend dir="auto" className={qs.length === 1 ? 'sr-only' : 'font-medium'}>
            {qs.length === 1 ? '選一個答案' : q.question}
          </legend>
          <RadioGroup
            value={picked[q.question] ?? ''}
            onValueChange={(v) => setPicked((p) => ({ ...p, [q.question]: v }))}
            className="flex flex-col gap-2"
          >
            {lists[qi].map((o) => (
              <label
                key={o.label}
                className="flex min-h-11 cursor-pointer items-start gap-4 rounded-md border p-4 transition-colors duration-150 hover:bg-accent active:bg-accent/70 has-[[data-state=checked]]:border-primary"
              >
                <RadioGroupItem value={o.label} className="mt-1" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span dir="auto" className="font-medium">{o.label}</span>
                  {o.description && <span dir="auto" className="text-sm text-muted-foreground">{o.description}</span>}
                </span>
                <kbd className="shrink-0 rounded border px-1 font-mono text-xs text-muted-foreground">{o.n}</kbd>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
      ))}
    </div>
  );
  const foot = (
    <>
      {qs.length === 1 && !multi && lists[0].length > 0 && (
        <span className="hidden text-xs text-muted-foreground md:inline">
          <kbd>1</kbd>–<kbd>{Math.min(9, lists[0].length)}</kbd> 選擇 · <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> 送出
        </span>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" data-action="close-sheet" onClick={() => onOpenChange(false)}>稍後再答</Button>
        <Button data-action="send" disabled={!complete} onClick={send} className="min-w-0 truncate">{sendText}</Button>
      </div>
    </>
  );

  if (narrow) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent data-block="gate-drawer" onKeyDown={onKey} className="max-h-[90dvh]">
          <DrawerHeader className="flex flex-col gap-2 text-start">
            {head}
            <DrawerTitle dir="auto">{title}</DrawerTitle>
            <DrawerDescription dir="auto">{gate.task ?? '未命名的任務'}</DrawerDescription>
          </DrawerHeader>
          {body}
          <DrawerFooter
            className="gap-4 border-t"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
          >
            {foot}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" data-block="gate-drawer" onKeyDown={onKey} className="flex flex-col gap-0">
        <SheetHeader className="flex flex-col gap-2 border-b">
          {head}
          <SheetTitle dir="auto" className="text-lg">{title}</SheetTitle>
          <SheetDescription dir="auto">{gate.task ?? '未命名的任務'}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col pt-4">{body}</div>
        <SheetFooter className="gap-4 border-t">{foot}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** Sonner 的位置：桌面右下；手機貼底部分頁列上方，並讓出 safe-area。 */
export function GateToaster() {
  return (
    <Toaster
      position="bottom-right"
      // md+ main scrolls on its own and its scrollbar runs down the right edge; 32px keeps the toast clear of it.
      offset={{ bottom: 24, right: 32 }}
      mobileOffset={{ bottom: 'calc(env(safe-area-inset-bottom) + 4.5rem)', left: 16, right: 16 }}
    />
  );
}

type Held = { short: string; task: string | null; seconds: number; onUndo(): void; onDismiss(): void };

/** 扣住期間的 toast：寫出送了什麼、給誰、幾秒內能復原。 */
export function HeldToast({ short, task, seconds, onUndo, onDismiss }: Held) {
  return (
    <div data-block="toast" role="status" className="flex w-88 max-w-full items-center gap-4 rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg">
      <span className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">已送出「{short}」</span>
        <span dir="auto" className="truncate text-sm text-muted-foreground">給 {task ?? '這個 session'}，{seconds} 秒內可以復原</span>
      </span>
      <span className="ms-auto flex shrink items-center gap-2">
        {/* A long label wraps at its spaces, never inside a word: sonner's [data-sonner-toast] sets overflow-wrap:anywhere
            and CJK breaks between any two characters, either of which drops the button's min-content to one glyph, so the
            row shrank 復原 to 復/原 and, stressed, past the toast edge. Its width floor is that word (46px at 16px root). */}
        <Button size="sm" variant="outline" data-action="undo" className="h-auto min-h-11 shrink whitespace-normal break-keep wrap-normal" onClick={onUndo}>復原</Button>
        <Button size="icon" variant="ghost" data-action="dismiss" aria-label="關閉通知" className="min-h-11 min-w-11" onClick={onDismiss}>
          <X aria-hidden="true" />
        </Button>
      </span>
    </div>
  );
}
