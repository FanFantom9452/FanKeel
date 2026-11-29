// The words the band and the Pane draw, in the two languages the station
// offers, and which one this machine picked: lib/profile.js KEYS['pane.lang']
// (else KEYS['ui.lang'], which the station's globe menu writes to the machine profile). No engine call
// here, so tests/pane-lang.test.js runs it under plain node; hooks/pane.ts
// hands langAt the file reads, as it hands hooks/compact.ts thresholdWith.

export type Lang = 'zh' | 'en' | 'both'

const ZH = {
  // the band's first row as text; the band is gone and the Pane overview draws it
  'band.here': '本站',
  'band.min': '分',
  'band.gate': ' gate 在等 ',
  'band.left': '還 {n} 秒',
  'band.you': '等你',
  'band.youFor': '等你 {n} 分',
  'band.remote': '遠端',
  // design §4: a Remote Control state that could not be read
  'band.remoteUnknown': '不明',
  // docs/03-decisions/2026-11-05-away-entrance.md: the band's away group and the Pane's away block
  'band.away': ' 離開中 {n} 分 ',
  'band.passed': '代答 {s}',
  'band.stopped': '停在 {k}：{c}',
  'status.away': '離開中 {n} 分',
  'status.passed': '代答過：{s}',
  'status.stopped': '停在 {k}：{c}',
  'status.stuck': '卡住：{w} · {r}',
  // F12: the overview's gate row and its one-row away brief
  'status.gateWait': 'gate 在等 · 已等 {n} 秒',
  'status.awayBrief': '離開中 {n} 分：{s}',
  'status.briefPassed': '代答 {n} 站',
  'status.briefStopped': '停在 {n} 個',
  'status.briefStuck': '卡住 {n}',
  // hooks/pane-svg.ts, the Desktop band and the Pane's route
  'svg.gate': 'gate 在等',
  'svg.secs': '{n} 秒',
  'route.min': '{n}分',
  'route.wait': '等{n}',
  // hooks/pane-svg.ts, the overview's count cards and the spend block
  'card.run': '{n} 在跑',
  'card.done': '{n} 完成',
  'card.ended': '{n} 結束',
  'card.failed': '{n} 失敗',
  'card.go': '前往{w}',
  'spend.head': '花費',
  'spend.main': '主對話',
  'spend.foreground': '前景 agent',
  'spend.background': '背景 agent',
  'spend.workflow': 'Workflow',
  'spend.rep': '回報 {n} 次',
  'spend.repIn': '收回報 {n} 次',
  'spend.none': '尚無資料',
  'spend.known': '已知 {t}',
  'spend.agents': '代理',
  // hooks/pane-status.ts, the Pane
  'status.min': '{n} 分',
  'status.out': ' · 出去 {n} 分',
  'status.yours': ' · 你的',
  'status.done': ' 完成 {n}',
  'status.rest': ' 還有 {n} 個',
  'status.restYours': '，{n} 個是你的',
  'status.agents': '  {r} 在跑 · {d} 完成',
  'status.kidsMore': ' └ 還有 {n} 個',
  'status.rootsMore': '還有 {n} 個',
  // design §3: a stalled agent, the head's count with them, and a collapsed agent's subtree in dollars
  'status.agentsStalled': '  {r} 在跑 · {s} 停住 · {d} 完成',
  'status.stalled': ' · 停住',
  'status.sum': ' · Σ ${v}',
  // design §3: the stalled mark on an agent card (hooks/pane-svg.ts, P2)
  'card.stalled': '停住',
  'status.shells': '  {r} 在跑 · {d} 結束',
  'status.ended': '結束',
  'status.exit': '結束碼 {n}',
  'status.next': '下一步：',
  'status.main': '主對話',
  'status.empty': '這個 session 沒有進行中的任務',
  'status.start': '/fankeel 開一個',
  'status.close': '{id} · /fankeel-panel 關閉',
  'status.noRoom': ' · 列數不夠',
  // pane-31: the tasks block of an index-plus-groups build, its bar's word and its total row's
  'status.build': 'build',
  'status.total': '總計',
  // hooks/pane-status.ts statusRows: a tab with nothing of its own to list says what fills it
  'view.agents': '目前沒有代理。派出代理後，這裡會列出來。',
  'view.shell': '目前沒有背景終端。開背景指令後，這裡會列出來。',
  'view.tasks': '還沒有計畫步驟。plan 站寫好計畫後，這裡列出每一步和誰在做。',
  'view.notes': '這個任務還沒有筆記。',
  'view.spend': '還沒有額度或花費的讀數。',
  // design-2 §2: the TODO tab that took the notes tab's place (.fankeel/build/2026-11-25-pane-survey/mockup.html)
  'view.todo': 'survey 還沒寫報告。',
  'ask.todo': '這輪要做哪幾條 TODO？',
  'tab.todo': 'TODO',
  'fold.survey': '讀檔',
  'survey.head': 'survey 挑的這輪任務',
  'survey.n': '{n} 條',
  'survey.none': '這輪沒挑 TODO：survey 判斷這輪不必帶 TODO，看下面的結論。',
  'survey.rest': '還有 {n} 條',
  'survey.cls': '分類 ',
  'survey.reads': '讀了 {n} 個檔',
  'survey.miss': '讀不到 {a} · 不確定 {b} · 略過 {c}',
  'survey.allRead': '都讀到了',
  'survey.loading': 'survey 讀取中…',
  'survey.back': '‹ 回到 TODO 清單',
  'survey.gone': '? {id}.md 不在 TODO 資料夾裡',
  'survey.pick': 'survey 挑它：',
  // pane-39: an entry in three sections shows its ## 驗收 items under 驗收; 完成條件 is for an older entry's line,
  // which hooks/pane-status.ts tells by a 完成條件 line left in the body.
  'survey.done': '完成條件：',
  'survey.accept': '驗收：',
  // The rows outside the picks, grouped by verdict as the mockup's T_GROUP; other is a verdict A1 could not name.
  'survey.g.ask': '要你決定',
  'survey.g.wait': '等',
  'survey.g.keep': '保留',
  'survey.g.other': '其他',
  // design §1: the question each tab but the overview answers, its first row
  'ask.agents': '誰在跑、跑多久、誰派了誰？',
  'ask.shell': '哪些背景指令還在跑、結果如何？',
  'ask.tasks': '走到哪、還剩什麼？',
  'ask.notes': '這個任務記下了什麼？',
  'ask.spend': '錢和額度花在哪？',
  'summary.agents': '代理 {n}',
  'summary.shells': '背景終端 {n}',
  'summary.notes': '筆記 {n}',
  'summary.tasks': '計畫步驟 {d}/{n}',
  'tab.overview': '總覽',
  'tab.agents': '代理',
  'tab.shell': 'Shell',
  'tab.tasks': '任務',
  'tab.notes': '筆記',
  'tab.spend': '花費',
  // the Desktop sidebar Pane: fold headers, the four TODO states and the footer
  'fold.task': '任務',
  'fold.route': '路線',
  'fold.tasks': '計畫步驟',
  'fold.agents': '代理',
  'fold.shells': '背景終端',
  'fold.notes': '筆記',
  'fold.todo': '待辦',
  'fold.files': '撞檔',
  'todo.ready': '可做',
  'todo.decide': '待決定',
  'todo.blocked': '卡住',
  'todo.watch': '觀察',
  // hooks/pane-svg.ts todoSvg and the terminal TODO block (.fankeel/build/2026-11-18-pane-foot-todo/mockup.html):
  // the unit after a count, the block's aside, its empty line, its hint with no station and a state's press name
  'todos.word': '條',
  'todos.aside': '這個專案的待辦',
  'todos.none': '沒有待處理的項目',
  'todos.hint': '開監控站後，點一類看清單',
  'todos.open': '{w} {n}，在監控站打開',
  // the Agents tab's three folds, and a Workflow row's total of its steps (its script runs no model)
  'fold.agRun': '在跑',
  'fold.agDone': '完成',
  'fold.agWf': 'Workflow 步驟',
  'agents.total': '共 ${v}',
  // hooks/pane-svg.ts spendSvg: the aside, the hint under the ring on the spend tab, the list's × and an empty list
  'spend.aside': '這個任務',
  'spend.pick': '點一類，列出是誰花的；再點一次或按 Esc 收起',
  'spend.close': '收起{w}的明細',
  'spend.nobody': '這一類還沒有花費',
  // hooks/pane-svg.ts askSvg (design §4, F10): the overview's first row — nothing on you, the remote chip's states,
  // and what its two targets say to a reader.
  'pend.none': '沒有要你處理的',
  'pend.on': '已連',
  'pend.off': '未連',
  'pend.remoteSay': '遠端{s}。按一下開 Remote Control',
  'pend.gateSay': '{w}，還 {n} 秒。打開 station 的關卡頁',
  // hooks/pane-svg.ts footSvg's short labels and what its two buttons say to a reader
  'foot.short': '監控站',
  'foot.stationSay': '打開監控站，看所有對話',
  'foot.idleLong': '監控站沒開 · 輸入 /fankeel',
  'foot.idleShort': '監控站沒開 · /fankeel',
  'foot.langShort': 'EN',
  'foot.langSay': '介面改成英文',
  'foot.station': '開啟 station',
  'foot.noStation': 'station 未啟動',
  'foot.lang': '換語言：中→EN',
  // hooks/pane.ts: Open station pressed, the browser not open yet (at most 5 s)
  'foot.opening': '開啟中…',
  // hooks/pane.ts, its toast, its command and the command's replies
  'pane.toast': 'station：開不了瀏覽器，也複製不了網址 {url}',
  'pane.command': 'fankeel 面板：任務、撞檔、計畫步驟、用量額度與筆記',
  'pane.closed': 'fankeel 面板已關閉。',
  'pane.opened': 'fankeel 面板已開啟。',
  'pane.noSurface': 'fankeel 面板開不了：這裡畫不了面板，請在終端或 Claude Desktop 開。',
  'pane.reason': 'fankeel 面板開不了：{reason}',
  'pane.narrow': 'fankeel 面板開不了：終端太窄。',
}

export type Word = keyof typeof ZH

const EN: Record<Word, string> = {
    'band.here': 'stage',
    'band.min': 'min',
    'band.gate': ' gate waiting ',
    'band.left': '{n}s left',
    'band.you': 'on you',
    'band.youFor': 'on you {n} min',
    'band.remote': 'remote',
    'band.remoteUnknown': 'unknown',
    'band.away': ' away {n} min ',
    'band.passed': 'passed {s}',
    'band.stopped': 'stopped at {k}: {c}',
    'status.away': 'away {n} min',
    'status.passed': 'passed: {s}',
    'status.stopped': 'stopped at {k}: {c}',
    'status.stuck': 'stuck: {w} · {r}',
    'status.gateWait': 'gate waiting · {n}s so far',
    'status.awayBrief': 'away {n} min: {s}',
    'status.briefPassed': '{n} passed',
    'status.briefStopped': '{n} stopped',
    'status.briefStuck': '{n} stuck',
    'svg.gate': 'gate waiting',
    'svg.secs': '{n}s',
    'route.min': '{n}m',
    'route.wait': 'wait {n}',
    'card.run': '{n} running',
    'card.done': '{n} done',
    'card.ended': '{n} ended',
    'card.failed': '{n} failed',
    'card.go': 'Go to {w}',
    'spend.head': 'Spend',
    'spend.main': 'Main session',
    'spend.foreground': 'Foreground agent',
    'spend.background': 'Background agent',
    'spend.workflow': 'Workflow',
    'spend.rep': '{n} reports',
    'spend.repIn': '{n} reports in',
    'spend.none': 'No data',
    'spend.known': 'known {t}',
    'spend.agents': 'Agents',
    'status.min': '{n} min',
    'status.out': ' · out {n} min',
    'status.yours': ' · yours',
    'status.done': ' {n} done',
    'status.rest': ' {n} more',
    'status.restYours': ', {n} yours',
    'status.agents': '  {r} running · {d} done',
    'status.kidsMore': ' └ {n} more',
    'status.rootsMore': '{n} more',
    'status.agentsStalled': '  {r} running · {s} stalled · {d} done',
    'status.stalled': ' · stalled',
    'status.sum': ' · Σ ${v}',
    'card.stalled': 'stalled',
    'status.shells': '  {r} running · {d} ended',
    'status.ended': 'ended',
    'status.exit': 'exit {n}',
    'status.next': 'next:',
    'status.main': 'main',
    'status.empty': 'No task in progress in this session',
    'status.start': '/fankeel to start one',
    'status.close': '{id} · /fankeel-panel to close',
    'status.noRoom': ' · out of rows',
    'status.build': 'build',
    'status.total': 'total',
    'view.agents': 'No agents yet. They are listed here once one is sent.',
    'view.shell': 'No background shells yet. They are listed here once one is started.',
    'view.tasks': 'No plan steps yet. Once the plan stage writes a plan, each step and who works on it is listed here.',
    'view.notes': 'This task has no notes yet.',
    'view.spend': 'No quota or spend reading yet.',
    'view.todo': 'No survey report yet.',
    'ask.todo': 'Which TODO does this round take?',
    'tab.todo': 'TODO',
    'fold.survey': 'reads',
    'survey.head': "this round's picks",
    'survey.n': '{n}',
    'survey.none': 'No TODO picked this round: the survey carries none; see the conclusion below.',
    'survey.rest': '{n} more',
    'survey.cls': 'class ',
    'survey.reads': 'read {n} files',
    'survey.miss': 'not found {a} · unknown {b} · skipped {c}',
    'survey.allRead': 'all read',
    'survey.loading': 'survey is reading…',
    'survey.back': '‹ back to the TODO list',
    'survey.gone': '? {id}.md is not in the TODO folder',
    'survey.pick': 'picked because: ',
    'survey.done': 'done when: ',
    'survey.accept': 'acceptance: ',
    'survey.g.ask': 'needs you',
    'survey.g.wait': 'waiting',
    'survey.g.keep': 'kept',
    'survey.g.other': 'other',
    'ask.agents': 'Who is running, for how long, and who sent whom?',
    'ask.shell': 'Which background commands still run, and how did they end?',
    'ask.tasks': 'Where is the task, and what is left?',
    'ask.notes': 'What has this task noted?',
    'ask.spend': 'Where did the money and the quota go?',
    'summary.agents': 'agents {n}',
    'summary.shells': 'shells {n}',
    'summary.notes': 'notes {n}',
    'summary.tasks': 'tasks {d}/{n}',
    'tab.overview': 'Overview',
    'tab.agents': 'Agents',
    'tab.shell': 'Shell',
    'tab.tasks': 'Tasks',
    'tab.notes': 'Notes',
    'tab.spend': 'Spend',
    'fold.task': 'task',
    'fold.route': 'route',
    'fold.tasks': 'tasks',
    'fold.agents': 'Agents',
    'fold.shells': 'shells',
    'fold.notes': 'notes',
    'fold.todo': 'TODO',
    'fold.files': 'shared files',
    'todo.ready': 'Ready',
    'todo.decide': 'Needs a decision',
    'todo.blocked': 'Blocked',
    'todo.watch': 'Watch',
    'todos.word': '',
    'todos.aside': "this project's TODO",
    'todos.none': 'nothing open',
    'todos.hint': 'open the station to list a state',
    'todos.open': '{w} {n}, open in the station',
    'fold.agRun': 'Running',
    'fold.agDone': 'Done',
    'fold.agWf': 'Workflow steps',
    'agents.total': 'total ${v}',
    'spend.aside': 'this task',
    'spend.pick': 'Press a category to list who spent it; again or Esc closes',
    'spend.close': 'Close the {w} list',
    'spend.nobody': 'Nothing spent here yet',
    'pend.none': 'Nothing needs you',
    'pend.on': 'on',
    'pend.off': 'off',
    'pend.remoteSay': 'Remote {s}. Press to open Remote Control',
    'pend.gateSay': '{w}, {n}s left. Open the gate page in the station',
    'foot.short': 'Station',
    'foot.stationSay': 'Open the station to see every session',
    'foot.idleLong': 'No station · type /fankeel',
    'foot.idleShort': 'No station · /fankeel',
    'foot.langShort': 'Both',
    'foot.langSay': 'Show both languages',
    'foot.station': 'Open station',
    'foot.noStation': 'station not running',
    'foot.lang': 'Lang: EN→雙語',
    'foot.opening': 'Opening…',
    'pane.toast': 'station: could not open a browser or copy the url {url}',
    'pane.command': 'fankeel panel: task, shared files, tasks, quota and notes',
    'pane.closed': 'fankeel panel closed.',
    'pane.opened': 'fankeel panel opened.',
    'pane.noSurface': 'fankeel panel cannot open here: open it in a terminal or Claude Desktop.',
    'pane.reason': 'fankeel panel cannot open: {reason}',
    'pane.narrow': 'fankeel panel cannot open: the terminal is too narrow.',
}

// `both` is 「中文(English)」 for the labels the Pane puts on tabs, folds and
// TODO states; the footer's own forms are spelled out, and any other word is
// the Chinese (summary.* is one compact line, so it stays Chinese only), as the band and the TUI have no room for two languages.
const JOINED = /^(tab|fold|todo)\./
const BOTH_OWN: Partial<Record<Word, string>> = {
  'foot.station': '開啟(Open) station',
  'foot.noStation': 'station 未啟動(not running)',
  'foot.lang': '換語言(Lang)：雙語→中',
  'spend.head': '花費(Spend)',
  'spend.none': '尚無資料(No data)',
  'foot.langShort': '中',
  'foot.langSay': '介面改回中文(Chinese)',
}
const BOTH = Object.fromEntries(
  (Object.keys(ZH) as Word[]).map((k) => [k, BOTH_OWN[k] ?? (JOINED.test(k) && ZH[k] !== EN[k] ? `${ZH[k]}(${EN[k]})` : ZH[k])]),
) as Record<Word, string>

export const STRINGS: Record<Lang, Record<Word, string>> = { zh: ZH, en: EN, both: BOTH }

// The word in `lang` with its {vars} filled. Anything but en or both is Chinese, so an
// unset ui.lang draws what the mod drew before it had a second language.
export function say(lang: Lang | null | undefined, key: Word, vars: Record<string, string | number> = {}): string {
  const s = (lang === 'en' ? EN : lang === 'both' ? BOTH : ZH)[key]
  return s.replace(/\{(\w+)\}/g, (m: string, k: string) => (Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m))
}

// The file reads langAt needs, as plain functions: the engine refuses $ passed to an imported function.
export type LangIo = {
  exists(path: string): Promise<boolean>
  read(path: string): Promise<string>
  log(text: string): void
}

// The machine profile's pane.lang, else its ui.lang (lib/profile.js machineFile: <configDir>/fankeel/profile.json),
// read on every call so a pick shows on the next tick. A missing file, any
// other value, or a file that does not parse is zh. ui.lang has no both.
export async function langAt(io: LangIo, configDir: string): Promise<Lang> {
  if (!configDir) return 'zh'
  const file = `${configDir.replace(/[\\/]+$/, '')}/fankeel/profile.json`
  try {
    if (!(await io.exists(file))) return 'zh'
    const obj = JSON.parse(String(await io.read(file)).replace(/^\uFEFF/, '')) as Record<string, unknown>
    const norm = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '')
    const pane = norm(obj['pane.lang'])
    if (pane === 'zh' || pane === 'en' || pane === 'both') return pane
    return norm(obj['ui.lang']) === 'en' ? 'en' : 'zh'
  } catch (err) {
    io.log(`fankeel pane: unreadable profile ${file}: ${String(err)}`)
    return 'zh'
  }
}
