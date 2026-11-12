// station-ui/src/components/Palette.tsx — ⌘K（mockup data-block cmdk-palette）。shadcn 的 CommandDialog 只給 Radix
// Dialog 與 DialogContent，cmdk 的 Command 根由這裡補上；焦點鎖、Esc 與焦點歸還由 Radix 給。每個項目 44px 高、有 active 樣式。
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import type { PaletteGroup, PaletteItem } from '@/lib/palette.js';

type Props = { open: boolean; onOpenChange(open: boolean): void; groups: PaletteGroup[]; onPick(item: PaletteItem): void };

export function Palette({ open, onOpenChange, groups, onPick }: Props) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="搜尋" description="找 session、任務、頁面或動作；Enter 開啟，Esc 關閉">
      {/* this shadcn CommandDialog does not render cmdk's root itself; without Command the parts have no store */}
      <Command data-block="cmdk-palette">
        <CommandInput placeholder="搜尋 session、任務、頁面或動作" />
        <CommandList>
          <CommandEmpty>找不到符合的項目。試試任務名、專案名或 session id 的前 8 碼。</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.heading} heading={g.heading}>
              {g.items.map((it) => (
                <CommandItem
                  key={it.key}
                  value={it.value}
                  onSelect={() => onPick(it)}
                  className="min-h-11 gap-4 transition-colors duration-150 active:bg-accent/70"
                >
                  {it.sub ? (
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span dir="auto" className="truncate">{it.label}</span>
                      <span dir="auto" className="truncate text-xs text-muted-foreground">{it.sub}</span>
                    </span>
                  ) : (
                    <span dir="auto" className="min-w-0 flex-1 truncate">{it.label}</span>
                  )}
                  {it.hint && <span className="shrink-0 text-xs text-muted-foreground">{it.hint}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
