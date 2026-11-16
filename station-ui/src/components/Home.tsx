// station-ui/src/components/Home.tsx — 首頁（mockup-home.html 的 home-head 與 home-waiting）：只列「等你回答」（design Gate 決定第二條）。
// 在跑、可能停了只在 home-head 的計數列給數字，列表在進行中頁（F2）、花費在 F5；標題「現在」是 App.tsx 的 h1。
// 第一張能回答的卡是實心主按鈕；次要文字用 text-muted-foreground 不用 opacity；每個可點的盒子至少 44x44（min-h-11；只有字寬的帳號鈕另加 min-w-11）。
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, CircleAlert, CirclePause } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import { accountsOf, usd } from '@/lib/model.js';
import type { CardQuestion, RunningRow, Stopped, WaitingCard } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';

const CHIP = 'rounded-sm px-2 text-xs leading-6';

function Route({ c }: { c: WaitingCard }) {
  const n = c.stages.length;
  if (!n) return <span className="flex-1 text-xs text-muted-foreground">初始化中，還沒有路線</span>;
  const label = c.cur >= 0 ? `route：第 ${c.cur + 1} 站 ${c.stages[c.cur]}，停在關卡，共 ${n} 站` : `route：這一站不在 route 上，共 ${n} 站`;
  return (
    <ol data-route aria-label={label} className="flex min-w-0 flex-[1_1_auto] flex-wrap items-center gap-y-1">
      {c.stages.flatMap((s, i) => {
        const at = c.cur < 0 || i > c.cur ? 'todo' : i < c.cur ? 'done' : 'cur';
        const word = at === 'done' ? '走完' : at === 'cur' ? '目前' : '還沒到';
        const step = (
          <li key={i} data-at={at} className="sd-step">
            <span className="sd-step-mark" aria-hidden="true" />
            <span data-name>{s}</span>
            <span className="sr-only">（{word}）</span>
          </li>
        );
        return i !== c.cur ? [step] : [step, (
          <li key="gate" data-at="gate" className="sd-step">
            <span data-name className="bg-primary px-2 font-sans font-medium text-primary-foreground">關卡</span>
            <span className="sr-only">（等你回答）</span>
          </li>
        )];
      })}
    </ol>
  );
}

function Options({ q }: { q: CardQuestion }) {
  return (
    <ol aria-label={q.options.length + ' 個選項'} className="flex flex-col gap-1">
      {q.options.map((o, i) => (
        <li key={i} className="flex min-w-0 items-start gap-2 leading-7">
          <kbd className="mt-0.5 min-w-4 shrink-0 rounded-sm border px-1 text-center font-mono text-xs leading-5 text-muted-foreground">{i + 1}</kbd>
          <span dir="auto" className="min-w-0 break-words">{o.label}</span>
          {o.recommended && <span data-rec className="mt-0.5 max-w-[50%] shrink-0 px-1 text-xs leading-5 ring-1 ring-inset ring-border">建議</span>}
        </li>
      ))}
    </ol>
  );
}

function Questions({ qs }: { qs: CardQuestion[] }) {
  return (
    <ol aria-label={qs.length + ' 個問題'} className="flex flex-col border-t">
      {qs.map((q, i) => {
        const rec = q.options.find((o) => o.recommended);
        return (
          <li key={i} className="grid gap-1 border-b py-2 text-sm leading-7 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-4">
            <span className="font-mono text-xs leading-7">{q.header}</span>
            <span dir="auto" title={q.question} className="truncate">{q.question}</span>
            <span className="text-muted-foreground">{q.options.length} 個選項{rec && <> · 建議 {rec.label}</>}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Account({ id }: { id: string }) {
  if (id === 'unknown') {
    return (
      <span data-acct className="inline-flex items-center gap-1 text-sd-warn" title="讀不到這個 session 的帳號：它的設定目錄沒有 .claude.json，或裡面沒有 oauthAccount">
        <CircleAlert className="size-3.5" aria-hidden="true" />帳號不明
      </span>
    );
  }
  return <code data-acct className="font-mono text-xs" title={'帳號：' + id}>{id}</code>;
}

// Button 預設 nowrap、shrink-0、h-9：字長到一行放不下時（render.js --stress）要能折行，不撐出卡片。
const FOOT_BTN = 'ms-auto h-auto min-h-11 shrink whitespace-normal';

function Card({ c, lead, onOpen }: { c: WaitingCard; lead: boolean; onOpen(id: string): void }) {
  const qs = c.questions;
  return (
    <article aria-label={c.task ?? '未命名的 session'} className="flex flex-col gap-4 rounded-lg border bg-card p-4 transition-colors duration-150 md:p-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span className={'inline-flex items-center gap-1 bg-primary font-medium text-primary-foreground ' + CHIP}>
          <CirclePause className="size-3.5" aria-hidden="true" />等你回答
        </span>
        {c.route && <span className="font-mono">{c.route}</span>}
        {c.project && <span dir="auto" className={'bg-muted ' + CHIP}>{c.project}</span>}
        <code className="font-mono text-muted-foreground">{c.id.slice(0, 8)}</code>
        {c.account && <Account id={c.account} />}
        <span className="ms-auto text-muted-foreground"><span data-waited className="tabular-nums">{c.waited ?? <Missing />}</span></span>
      </div>
      <h3 dir="auto" className="text-sm font-medium break-words text-muted-foreground">{c.task ?? '未命名的任務'}</h3>
      {qs.length === 1 ? (
        <>
          <p dir="auto" className="max-w-prose text-lg font-medium">{qs[0].question}</p>
          <Options q={qs[0]} />
        </>
      ) : qs.length > 1 ? (
        <>
          <p className="text-lg font-medium">{qs.length} 個問題，每題選一個答案</p>
          <Questions qs={qs} />
        </>
      ) : (
        <p className="flex max-w-prose items-start gap-2 leading-7">
          <CircleAlert className="mt-1.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>這個關卡的問題沒有交到 station，這裡沒有選項可看。到它的終端回答；答完這張卡就會離開這一欄。</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4">
        <Route c={c} />
        <span data-cost className="text-sm text-muted-foreground">花了 <span className="tabular-nums">{usd(c.cost) ?? <Missing />}</span></span>
        {c.answerable ? (
          <Button className={FOOT_BTN} variant={lead ? 'default' : 'outline'} data-action="open-gate" onClick={() => onOpen(c.id)}>
            回答這個關卡<ArrowRight aria-hidden="true" />
          </Button>
        ) : (
          <Button className={FOOT_BTN} variant="outline" asChild>
            <a href={hrefOf('session', c.id)}>打開 session 看它停在哪</a>
          </Button>
        )}
      </div>
    </article>
  );
}

const SEG = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md border px-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground aria-pressed:bg-foreground aria-pressed:font-medium aria-pressed:text-background';

function Head({ waiting, running, stopped, load, pick, onPick }: Pick<Props, 'waiting' | 'running' | 'stopped' | 'load'> & { pick: string; onPick(id: string): void }) {
  const has = load.hasData;
  const parts: [number | null, string][] = [
    [has ? waiting.length : null, '個關卡等你'],
    [has && running ? running.length : null, '個在跑'],
    [has && stopped ? stopped.count : null, '個可能停了'],
    // 未登記的 session 不在 App 交進來的資料裡：寫缺值，不寫 0。
    [null, '個未登記'],
  ];
  const accounts = accountsOf(waiting);
  const total = accounts.reduce((n, a) => n + a.n, 0);
  // -mt-7 收掉 App 那層 gap-8 的大半，計數列貼著 h1（mockup .hm-head-t 的 4px）。
  // sm 以下計數列自己佔一行、不畫點（折行時點會掛在行尾），帳號篩選排到它下面。
  return (
    <div data-block="home-head" className="-mt-7 flex flex-wrap items-end gap-x-8 gap-y-4">
      <p className="flex w-full min-w-0 flex-wrap gap-x-4 gap-y-1 text-muted-foreground sm:w-auto sm:flex-1 sm:gap-x-2">
        {parts.map(([n, word], i): ReactNode[] => [
          i > 0 && <span key={'d' + i} aria-hidden="true" className="hidden sm:inline">·</span>,
          <span key={word}><b className="font-semibold tabular-nums text-foreground">{n ?? <Missing />}</b> {word}</span>,
        ])}
      </p>
      {accounts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span id="hm-acf-l" className="text-muted-foreground">帳號</span>
          <div role="group" aria-labelledby="hm-acf-l" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={pick === ''} onClick={() => onPick('')} className={SEG}>
              全部 <span className="text-xs tabular-nums">{total}</span>
            </button>
            {accounts.map((a) => (
              <button key={a.id} type="button" aria-pressed={pick === a.id} onClick={() => onPick(a.id)} className={SEG}
                title={a.id === 'unknown' ? '讀不到這個 session 的帳號' : undefined}>
                {a.id === 'unknown' ? <><CircleAlert className="size-3.5" aria-hidden="true" />帳號不明</> : <code className="font-mono text-xs">{a.id}</code>}
                {' '}<span className="text-xs tabular-nums">{a.n}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type Props = { waiting: WaitingCard[]; load: Load; onOpen(id: string): void; running?: RunningRow[]; stopped?: Stopped; spend?: unknown };

export function Home({ waiting, running, stopped, load, onOpen }: Props) {
  const [want, setPick] = useState('');
  // 選的帳號的卡都答完了就回到全部，免得它再出現時不問自來地又被篩掉。
  const pick = waiting.some((c) => c.account === want) ? want : '';
  const shown = pick ? waiting.filter((c) => c.account === pick) : waiting;
  const lead = shown.findIndex((c) => c.answerable);
  return (
    <>
      <Head waiting={waiting} running={running} stopped={stopped} load={load} pick={pick} onPick={setPick} />
      <section data-block="home-waiting" id="home-waiting" aria-labelledby="hw-h" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 id="hw-h" className="text-base font-semibold">等你回答</h2>
          {load.hasData ? <span className="rounded-sm bg-primary px-2 text-xs tabular-nums text-primary-foreground">{waiting.length}</span> : <Missing />}
          {waiting[0]?.waited && <span className="ms-auto text-sm text-muted-foreground">最久的{waiting[0].waited}</span>}
        </div>
        <BlockState load={load} empty={waiting.length === 0} emptyText="沒有關卡在等你。session 停在 gate 時會排在這裡，等最久的在最上面。">
          <ul className="flex flex-col gap-4">
            {shown.map((c, i) => (
              <li key={c.id}>
                <Card c={c} lead={i === lead} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </BlockState>
      </section>
    </>
  );
}
