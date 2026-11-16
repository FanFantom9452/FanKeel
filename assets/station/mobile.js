'use strict';
// assets/station/mobile.js — the phone station, /m
// (docs/99-archive/2026-10-22-mobile-session-design.md; the approved
// mockup's direction A: m-home-a, m-chat-a, m-composer-a, m-tools, m-attach,
// m-background, m-idle, m-gate-inline, and pair-scan / pair-error from the
// remote design; the tab bar, #/ask, #/s/<id>/<pane> and the 測站 sheet from
// .fankeel/build/2026-10-27-mobile-app/mockup.html). The session list reads /station/mobile.json (lib/mobile.js)
// every five seconds; a session's conversation reads
// /station/phone.json?id=<id> every two, and redraws only what changed, so a
// reload never wipes what is being picked, typed or said. Messages go through
// POST /phone/say, which a holding Stop hook hands to the session; a held gate
// is answered through POST /answer. Pairs through POST /station/remote/pair,
// whose 201 sets the device cookie the browser sends itself. Carries its own
// strings — station.js's loc() table is not on this page. The drawing
// functions are pure and exported for the tests; `boot` runs only on a page
// with #app.
(function (w) {
    var STR = {
        zh: {
            'home.title': 'Session', 'home.empty': '沒有在跑的 session',
            'sum.a': '<b>{n}</b>等你', 'sum.r': '<b>{n}</b>在跑', 'sum.i': '<b>{n}</b>停', 'sum.aria': '{a} 個等你，{r} 個在跑，{i} 個停下來',
            'ask.qs': '{n} 題', 'ask.open': '打開關卡：{task}，{what}', 'ask.emptyWhy': '有 gate 等你時會列在這裡，分頁上也會掛數字', 'ask.toRun': '看 {n} 個在跑的',
            'sh.one': '回答', 'sh.many': '回答 {n} 題', 'sh.send': '送出 {n} 個答案', 'sh.close': '關閉',
            'sk.load': '讀取中…',
            'undo.sent': '已送出<b>「{a}」</b>給 {task}', 'undo.s': '{n} 秒', 'undo.go': '復原', 'undo.many': '{n} 個答案',
            'mm.cur': '正在看', 'mm.allWhy': '已連上的合起來 · {n} 個 session', 'mm.aria.all': '全部電腦合起來，{n} 個 session', 'mm.switch': '切到 {name}',
            'mm.add': '新增電腦', 'mm.addWhy': '掃桌機測站上的 QR，或輸入配對碼', 'mm.found': '測站看得到它，還沒配對',
            'tk.use': '用量', 'tk.aria2': '用量：context {c}；點開看 context、5 小時、7 天', 'gk.open': '打開關卡作答：{q}', 'shot.open': '看大圖：傳來的圖片',
            'pair.cancel': '取消', 'pair.cancelAria': '取消配對，回到上一頁', 'pair.focus': '點畫面重新對焦', 'pair.focusing': '對焦中', 'pair.focused': '已對焦',
            'pair.scan': '掃 QR', 'pair.whereType': '在桌機的 <b>設定</b> › <b>手機遠端</b> 看 8 位配對碼',
            'grp.ask': '等你答', 'grp.run': '在跑', 'grp.idle': '停下來', 'grp.gone': '停了但還在等你答',
            'st.ask': '等你答', 'st.held': '手機接著', 'st.run': '跑中', 'st.bg': '背景跑中 · {n}', 'st.idle': '閒置',
            'home.go': '去答', 'home.left': '剩 {t}', 'st.away': '離開中', 'sc.away': '離開 {n} 分 · 代答 {s}', 'sc.stop': '停在 {k}：{c}', 'sc.stuck': '卡住：{w} · {r}',
            'st.waiting': '等鄰座', 'st.waited': '{n} 在等', 'sc.waitOn': '等', 'sc.waitWhyAt': '（{why}，{t} 起）', 'sc.waitWhy': '（{why}）', 'sc.waitAt': '（{t} 起）', 'sc.waitedBy': '有 {n} 個 session 在等你',
            'home.more': '+{n} 個', 'home.stopped': '停下來了，沒有在跑的工作',
            'chat.back': '回 Session 清單', 'chat.log': '對話', 'chat.gone': '這個 session 不在了',
            'who.pc': '電腦', 'who.ph': '手機', 'who.ai': 'Claude',
            'chat.sent': '已送進 session', 'chat.shot': '傳來的圖片', 'chat.queued': '等這回合跑完就送進去', 'chat.work': 'Claude 正在做…',
            'give': '交還電腦', 'ro': '只能看',
            'att.go': '接上這個 session', 'att.run': '下一回合結束時改由手機接手，電腦會顯示它在手機上。', 'att.bg': '背景跑完、Claude 接著做完那一回合時，改由手機接手。',
            'bg.label': '背景工作', 'bg.still': '還在跑', 'bg.head': '背景工作 {n} 個', 'bg.start': '{kind} · {t} 開始', 'bg.run': '跑中',
            'bg.foot': '背景工作完成後 Claude 會自己接著做，不用回覆',
            'idle.title': '閒置的 session 手機推不動', 'idle.why': '停下來了，沒有在跑的工作。它停在電腦的輸入框等你打字，手機送的訊息沒有地方接。',
            'idle.give.t': '交給手機', 'idle.give': '在電腦打 <code>/fankeel-phone</code>，這回合一結束就換手機接。',
            'idle.wait.t': '或等它', 'idle.wait': '電腦那邊再送出任何一句，那回合結束時手機就能接上。',
            'steps.n': '{n} 個步驟', 'steps.files': '改了 {n} 個檔', 'steps.agents': '{n} 個 agent', 'steps.failed': '{n} 個失敗',
            'steps.ran': '跑了 {t}', 'steps.folded': '前 {n} 個收起', 'steps.now': '正在：{label}', 'steps.fail': '失敗',
            'dur.tenths': '{n} 秒', 'dur.sec': '{n} 秒', 'dur.min': '{m} 分 {s} 秒',
            'cmp.label': '給 Claude 的下一句', 'cmp.ph': '給 Claude 的下一句…', 'cmp.send': '送出',
            'cmp.held': '手機接著：送出就是下一句', 'cmp.next': '這回合跑完就送進去', 'cmp.waiting': '上一句還在等這回合跑完', 'cmp.voice': '按麥克風用講的', 'pic.label': '附圖片',
            'mic.label': '用講的輸入', 'mic.answer': '用講的寫答案', 'mic.hint': '想用講的：按麥克風，會自動選這一項',
            'mic.on': '聆聽中… 再按一次停止', 'mic.done': '聽好了：可以改字，按送出才會送',
            'mic.denied': '沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵', 'mic.missed': '沒聽清楚：再按一次麥克風',
            'gc.head': '{stage} gate', 'gc.left': '剩 {t} · 之後轉回電腦',
            'hx.agent': 'agent 回報', 'hx.note': '任務通知', 'hx.sys': '系統提醒',
            'gpin.go': '看選項', 'rep.more': '展開完整報告', 'rep.less': '收起報告',
            'gate.pick': '選一個答案', 'gate.pickMany': '可以選幾個', 'gate.own': '自己寫答案…', 'gate.rec': '建議', 'gate.send': '送出答案',
            'gs.to': '到', 'gs.detail': '細節', 'gs.done': '已答', 'gs.todo': '還沒答', 'gs.why': '已答 {a} / {n}：第 {m} 題還沒答', 'gs.all': '{n} 題都答了', 'gs.sep': '、',
            'gate.sent': '送出了，等 Claude 接著做', 'gate.needAll': '每一題都要有答案',
            'dg.label': '報告裡的流程圖', 'dg.hint': '點圖上的方塊標記它，標記會寫進下面「自己寫答案」', 'dg.marked': '標記：',
            'ph.list': '要附上的照片', 'ph.alt': '第 {n} 張照片', 'ph.x': '拿掉第 {n} 張', 'ph.add': '加照片，還能加 {n} 張', 'ph.over': '最多 {n} 張：多選的沒有加進來',
            'ph.lim': '最多 {n} 張 · 自動縮到 {px}px', 'ph.limWhy': '每張在手機上先縮成長邊 {px}px 的 JPEG（品質 {q}），通常 300–600 KB。這是 Claude 讀圖的大小，再大只多花上傳時間和 token。單張上傳上限 10 MB。',
            'ph.pick': '加照片，一次可選多張', 'ph.up': '上傳中 {n}%', 'ph.wait': '第 {n} 張還在上傳，傳完才能送出',
            'gate.failed': '沒送到：可以再按一次', 'gate.gone': '這個 gate 已經不在等了', 'gate.refused': '測站沒收下（{code}）：{why}',
            'say.empty': '訊息是空的，所以沒送出。打幾個字再送。', 'say.long': '訊息超過 {n} 個字，所以沒送出。刪短或拆成兩則再送。',
            'say.detached': '這支手機還沒接手這個 session，所以沒送出。先按「接手」，接上後再送。',
            'say.waiting': '上一則還在等這一輪結束才會送進去，所以這則沒收下。等它送進去再送，不用重按。',
            'say.gone': '測站找不到這個 session（可能已結束），所以沒送出。回清單重新選一個。',
            'done.title': '完成', 'done.empty': '48 小時內沒有完成的', 'done.end': '任務結束', 'done.today': '今天', 'done.yesterday': '昨天', 'done.upTo': '到 {t}',
            'ago.now': '剛剛', 'ago.min': '{n} 分', 'ago.hour': '{n} 小時', 'ago.day': '{n} 天',
            'host.station': '測站',
            'pair.title': '掃桌機測站上的 QR', 'pair.where': '在 <b>設定</b> › <b>手機遠端</b>', 'pair.frame': '相機取景框', 'pair.type': '輸入配對碼',
            'pair.code': '8 位配對碼', 'pair.go': '配對這支手機', 'pair.busy': '配對中…', 'pair.failed': '連不到測站：再試一次', 'pair.bad': '配對碼是 8 個英文字母或數字', 'pair.refused': '配對沒成功（{code}）：{why}',
            'off.title': '連不到 {host}', 'off.hint': '打開手機的 Tailscale 再試。', 'off.badge': 'Tailscale 未連線', 'off.retry': '重試連線', 'off.repair': '重新配對',
            'tab.nav': '分頁', 'tab.ask': '等你', 'tab.n': '{n} 個等你', 'ask.empty': '沒有在等你答的', 'ask.opts': '{n} 個選項',
            'host.open': '已連上 {host}，看測站與配對', 'done.dn': '完成', 'span.hm': '{h} 小時 {m} 分',
            'sc.more': '展開最新一句與背景工作', 'sc.less': '收起最新一句與背景工作',
            'rs.local': '這台電腦', 'rs.paired': '{d} 配對',
            'rs.noOthers': '這個 tailnet 上沒有其他開著手機遠端的測站；在那台電腦的設定 › 手機遠端打開後，就會列在這裡。',
            'rs.full': '到完整測站的設定頁', 'rs.hold': '每回合結束等你下一句；時間到就交還電腦。',
            'pn.nav': 'session 檢視，左右滑動也能換', 'pn.talk': '對話', 'pn.timeline': '概覽', 'pn.plan': '計畫', 'pn.dispatch': '派工', 'pn.events': '事件', 'pn.gate': '關卡', 'pn.bg': '{n} 個在背景跑',
            'tk.ctx': 'context', 'tk.five': '5 小時', 'tk.seven': '7 天', 'tk.aria': '用量：context {c}，5 小時 {f}，7 天 {s}；點開看重置時間',
            'tk.at': ' · 壓縮線 {n}', 'tk.ofAt': '（到壓縮線）', 'tk.resets': '{t} 重置 · 時間已過 {n}%', 'tk.none': '還沒有讀數',
            'ov.empty': '這個 session 48 小時內沒有完成的站', 'ov.sum': '{n} 站 · {from} 到 {to}', 'ov.doneAt': '{t} 完成', 'ov.at': '完成於', 'ov.took': '這一站', 'ov.tookV': '{t}（從上一站完成算起）',
            'ov.cost': '花費', 'ov.share': ' · 全部的 {n}%', 'ov.full': '在完整頁面打開',
            'pl.empty': '這個 session 沒有路線', 'pl.done': '完成', 'pl.now': '進行中', 'pl.todo': '還沒到', 'pl.notyet': '還沒完成',
            'dp.empty': '沒有在背景跑的 agent 或 shell', 'dp.kind': '種類', 'dp.cmd': '指令', 'dp.start': '開始',
            'ev.empty': '還沒有步驟', 'ev.tool': '工具', 'ev.start': '開始', 'ev.took': '花了', 'gt.empty': '沒有在等你答的關卡',
            'tab.rc': 'RC 對話', 'grp.unreg': '未登記',
            'ur.why': '在電腦上開著、但沒登記在 fankeel 的 Claude Code。點進去可以看對話。', 'ur.busy': '忙碌', 'ur.idle': '閒置', 'ur.rcSr': '，Remote Control 連著', 'ur.seen': '最後看到：{s}',
            'ur.uwhy': '這個 session 沒登記在 fankeel，所以沒有概覽、計畫、派工和關卡。', 'ur.foot': '這裡只能看。它沒開 Remote Control，要回話得回到那台電腦。',
            'ur.footRc': '這裡只能看。它開著 Remote Control，要回話就到 Claude app 接著說。', 'ur.app': '在 Claude app 接著說',
            'host.many': '{n} 台電腦', 'host.off': '{n} 離線', 'host.manyAria': '{n} 台電腦，{k} 台離線，看測站與配對',
            'mf.label': '依電腦篩選', 'mf.all': '全部', 'mf.down': '{name}，離線', 'mf.offNote': '{name} 離線，它的 session 沒列在這裡', 'mf.only': '只看 {name}',
            'acf.label': '依帳號篩選', 'acf.all': '全部', 'acf.unknown': '帳號不明', 'acf.unknownWhy': '讀不到這個 session 的帳號', 'acf.idle': '{name}，現在沒有開著的 session',
            'acf.none': '「{name}」現在沒有開著的 session。', 'acf.noneUnknown': '現在沒有帳號不明的 session。', 'acf.back': '看全部帳號', 'acf.wait': '還在等其他電腦的資料，數字可能不完整', 'acf.one': '帳號：',
            'acct.sr': '，帳號', 'acct.title': '帳號：{name}（{id}）', 'acct.unnamed': '帳號：未命名（{id}）', 'ur.noneAcct': '這個帳號沒有未登記的 session',
            'mo.title': '{name} 連不上', 'mo.seen': '最後連上是 {t}。可能關機、睡眠，或 tailnet 斷了；開機後它的測站會自己回來。',
            'mo.never': '還沒連上過。可能關機、睡眠，或 tailnet 斷了；開機後它的測站會自己回來。', 'mo.retry': '再試一次', 'mo.list': '{t} 看到的',
            'was.st': '最後看到：{s}',
            'rc.title': 'RC 對話', 'rc.why': '每台電腦上開過 Remote Control 的 session，<b>含已結束的</b>。Session 列表上的 RC 小點只表示那一個 session <b>現在</b>連著。',
            'rc.live': '連著', 'rc.endedH': '已結束', 'rc.on': '連著', 'rc.ended': '已結束', 'rc.was': '電腦離線前看到的', 'rc.empty': '沒有開過 Remote Control 的 session',
            'rc.foot': '只含有開 station 的電腦。其他電腦和網頁上開的 RC 對話，這裡看不到。', 'rc.more': '在 claude.ai/code 看其餘',
            'mm.title': '電腦', 'mm.via': '經由 {host}', 'mm.me': '手機經由這台', 'mm.n': '{n} 個 session',
            'mm.on': '已連上', 'mm.off': '離線', 'mm.pair': '去配對', 'mm.waitS': '連線中', 'mm.wait': '剛配對，正在連', 'mm.seen': '最後連上 {t}', 'mm.never': '還沒連上過',
            'mm.refused': '那台不認這台的配對了，再配對一次', 'mm.code': '{name} 的配對碼（在它的 設定 › 手機遠端）',
            'peer.unread': '讀不到 {name}（{code}）：{why}', 'peer.lost': '讀不到 {name}：這台測站沒回話，等一下會再讀', 'mm.paired': '配對好了，下一輪就會讀到它',
        },
        en: {
            'home.title': 'Session', 'home.empty': 'No session is running',
            'sum.a': '<b>{n}</b> need you', 'sum.r': '<b>{n}</b> running', 'sum.i': '<b>{n}</b> stopped', 'sum.aria': '{a} need you, {r} running, {i} stopped',
            'ask.qs': '{n} questions', 'ask.open': 'Open the gate: {task}, {what}', 'ask.emptyWhy': 'A gate waiting for you is listed here, and the tab shows a count', 'ask.toRun': 'See the {n} running',
            'sh.one': 'Answer', 'sh.many': 'Answer {n} questions', 'sh.send': 'Send {n} answers', 'sh.close': 'Close',
            'sk.load': 'Loading…',
            'undo.sent': 'Sent <b>"{a}"</b> to {task}', 'undo.s': '{n} s', 'undo.go': 'Undo', 'undo.many': '{n} answers',
            'mm.cur': 'Viewing', 'mm.allWhy': 'Every connected one together · {n} sessions', 'mm.aria.all': 'All computers together, {n} sessions', 'mm.switch': 'Switch to {name}',
            'mm.add': 'Add a computer', 'mm.addWhy': 'Scan the QR on the desktop station, or type the pairing code', 'mm.found': 'The station sees it; not paired yet',
            'tk.use': 'usage', 'tk.aria2': 'Usage: context {c}; tap for context, 5 hours and 7 days', 'gk.open': 'Open the gate to answer: {q}', 'shot.open': 'Open the picture full size',
            'pair.cancel': 'Cancel', 'pair.cancelAria': 'Cancel pairing and go back', 'pair.focus': 'Tap to focus', 'pair.focusing': 'Focusing', 'pair.focused': 'Focused',
            'pair.scan': 'Scan QR', 'pair.whereType': 'The 8-character code is under <b>Settings</b> › <b>Phone remote</b> on the desktop',
            'grp.ask': 'Needs you', 'grp.run': 'Running', 'grp.idle': 'Stopped', 'grp.gone': 'Stopped, still asking',
            'st.ask': 'Needs you', 'st.held': 'On phone', 'st.run': 'Running', 'st.bg': 'Background · {n}', 'st.idle': 'Idle',
            'home.go': 'Answer', 'home.left': '{t} left', 'st.away': 'away', 'sc.away': 'away {n} min · passed {s}', 'sc.stop': 'stopped at {k}: {c}', 'sc.stuck': 'stuck: {w} · {r}',
            'st.waiting': 'waiting', 'st.waited': '{n} waiting', 'sc.waitOn': 'Waiting on', 'sc.waitWhyAt': '({why}, since {t})', 'sc.waitWhy': '({why})', 'sc.waitAt': '(since {t})', 'sc.waitedBy': '{n} session(s) waiting on you',
            'home.more': '+{n} more', 'home.stopped': 'Stopped, nothing running',
            'chat.back': 'Back to sessions', 'chat.log': 'Conversation', 'chat.gone': 'This session is gone',
            'who.pc': 'Desktop', 'who.ph': 'Phone', 'who.ai': 'Claude',
            'chat.sent': 'Sent to the session', 'chat.shot': 'Photo sent', 'chat.queued': 'Goes in when this turn ends', 'chat.work': 'Claude is working…',
            'give': 'Back to desktop', 'ro': 'Read only',
            'att.go': 'Take over this session', 'att.run': 'The phone takes over when this turn ends; the desktop shows it is on the phone.', 'att.bg': 'The phone takes over once the background work ends and Claude finishes that turn.',
            'bg.label': 'Background work', 'bg.still': 'Still running', 'bg.head': '{n} background jobs', 'bg.start': '{kind} · started {t}', 'bg.run': 'running',
            'bg.foot': 'When the background work ends Claude carries on by itself; no reply needed',
            'idle.title': 'The phone cannot push an idle session', 'idle.why': 'Stopped, nothing running. It waits at the desktop prompt, and a message from the phone has nowhere to go.',
            'idle.give.t': 'Hand it over', 'idle.give': 'Type <code>/fankeel-phone</code> on the desktop; the phone takes over when that turn ends.',
            'idle.wait.t': 'Or wait', 'idle.wait': 'Send anything from the desktop, and the phone can take over when that turn ends.',
            'steps.n': '{n} steps', 'steps.files': '{n} files changed', 'steps.agents': '{n} agents', 'steps.failed': '{n} failed',
            'steps.ran': 'ran {t}', 'steps.folded': 'first {n} folded', 'steps.now': 'Now: {label}', 'steps.fail': 'failed',
            'dur.tenths': '{n} s', 'dur.sec': '{n} s', 'dur.min': '{m} min {s} s',
            'cmp.label': 'Next message to Claude', 'cmp.ph': 'Next message to Claude…', 'cmp.send': 'Send',
            'cmp.held': 'On the phone: what you send is the next message', 'cmp.next': 'Goes in when this turn ends', 'cmp.waiting': 'The last message is still waiting for this turn to end', 'cmp.voice': 'tap the mic to speak', 'pic.label': 'Attach a photo',
            'mic.label': 'Speak instead of typing', 'mic.answer': 'Speak your answer', 'mic.hint': 'Tap the mic to speak; it picks this option',
            'mic.on': 'Listening… tap again to stop', 'mic.done': 'Heard: edit it if you like; only Send sends',
            'mic.denied': 'No microphone permission: allow it in the browser settings, or use the keyboard\'s voice key', 'mic.missed': 'Did not catch that: tap the mic again',
            'gc.head': '{stage} gate', 'gc.left': '{t} left · then back to the desktop',
            'hx.agent': 'Agent report', 'hx.note': 'Task notice', 'hx.sys': 'System reminder',
            'gpin.go': 'See options', 'rep.more': 'Show the full report', 'rep.less': 'Collapse the report',
            'gate.pick': 'Pick one answer', 'gate.pickMany': 'Pick any number', 'gate.own': 'Write your own answer…', 'gate.rec': 'Recommended', 'gate.send': 'Send answer',
            'gs.to': 'to', 'gs.detail': 'Details', 'gs.done': 'Answered', 'gs.todo': 'Not answered yet', 'gs.why': '{a} / {n} answered: question {m} still open', 'gs.all': 'All {n} answered', 'gs.sep': ', ',
            'gate.sent': 'Sent; Claude carries on', 'gate.needAll': 'Every question needs an answer',
            'dg.label': 'Diagrams in the report', 'dg.hint': 'Tap a box on the diagram to mark it; the marks go into "Write your own answer" below', 'dg.marked': 'Marked: ',
            'ph.list': 'Photos to attach', 'ph.alt': 'Photo {n}', 'ph.x': 'Remove photo {n}', 'ph.add': 'Add photos, {n} more allowed', 'ph.over': 'Up to {n} photos: the extra ones were not added',
            'ph.lim': 'Up to {n} · shrunk to {px}px', 'ph.limWhy': 'Each photo is shrunk on the phone to a {px}px long edge as JPEG (quality {q}), usually 300-600 KB. That is the size Claude reads images at; larger only costs upload time and tokens. One upload is capped at 10 MB.',
            'ph.pick': 'Add photos, several at once', 'ph.up': 'Uploading {n}%', 'ph.wait': 'Photo {n} is still uploading; send once it is done',
            'gate.failed': 'Not sent: press again', 'gate.gone': 'This gate is no longer waiting', 'gate.refused': 'The station refused it ({code}): {why}',
            'say.empty': 'The message is empty, so nothing was sent. Type something, then send.', 'say.long': 'The message is over {n} characters, so it was not sent. Shorten it or split it in two, then send.',
            'say.detached': 'This phone has not taken over the session, so nothing was sent. Tap Take over, then send again.',
            'say.waiting': 'The last message is still waiting for this turn to end, so this one was not taken. Wait until it goes in, then send; no need to tap again.',
            'say.gone': 'The station cannot find this session (it may have ended), so nothing was sent. Go back to the list and pick another.',
            'done.title': 'Done', 'done.empty': 'Nothing finished in the last 48 hours', 'done.end': 'Task ended', 'done.today': 'Today', 'done.yesterday': 'Yesterday', 'done.upTo': 'up to {t}',
            'ago.now': 'now', 'ago.min': '{n} min', 'ago.hour': '{n} h', 'ago.day': '{n} d',
            'host.station': 'the station',
            'pair.title': 'Scan the QR on the desktop station', 'pair.where': 'Under <b>Settings</b> › <b>Phone remote</b>', 'pair.frame': 'Camera viewfinder', 'pair.type': 'Type the pairing code',
            'pair.code': '8-character code', 'pair.go': 'Pair this phone', 'pair.busy': 'Pairing…', 'pair.failed': 'Could not reach the station: try again', 'pair.bad': 'A pairing code is 8 letters or digits', 'pair.refused': 'Pairing refused ({code}): {why}',
            'off.title': 'Cannot reach {host}', 'off.hint': 'Turn on Tailscale on this phone and try again.', 'off.badge': 'Tailscale not connected', 'off.retry': 'Retry connection', 'off.repair': 'Pair again',
            'tab.nav': 'Tabs', 'tab.ask': 'Needs you', 'tab.n': '{n} need you', 'ask.empty': 'Nothing is waiting for you', 'ask.opts': '{n} options',
            'host.open': 'Connected to {host}; see the station and pairing', 'done.dn': 'done', 'span.hm': '{h} h {m} min',
            'sc.more': 'Show the latest line and background work', 'sc.less': 'Hide the latest line and background work',
            'rs.local': 'This computer', 'rs.paired': 'paired {d}',
            'rs.noOthers': 'No other station on this tailnet has phone remote on. Turn it on in that computer\'s Settings › Phone remote and it will be listed here.',
            'rs.full': 'Open the station settings', 'rs.hold': 'Each turn waits for your next message; when time runs out it goes back to the desktop.',
            'pn.nav': 'Session views; swipe to switch', 'pn.talk': 'Talk', 'pn.timeline': 'Overview', 'pn.plan': 'Plan', 'pn.dispatch': 'Dispatch', 'pn.events': 'Events', 'pn.gate': 'Gate', 'pn.bg': '{n} running in the background',
            'tk.ctx': 'context', 'tk.five': '5 hours', 'tk.seven': '7 days', 'tk.aria': 'Usage: context {c}, 5 hours {f}, 7 days {s}; tap for reset times',
            'tk.at': ' · compacts at {n}', 'tk.ofAt': ' (to the compact line)', 'tk.resets': 'resets {t} · {n}% of the window gone', 'tk.none': 'No reading yet',
            'ov.empty': 'No stage of this session finished in the last 48 hours', 'ov.sum': '{n} stages · {from} to {to}', 'ov.doneAt': 'done {t}', 'ov.at': 'Done at', 'ov.took': 'This stage', 'ov.tookV': '{t} (since the stage before ended)',
            'ov.cost': 'Cost', 'ov.share': ' · {n}% of the total', 'ov.full': 'Open the full page',
            'pl.empty': 'This session has no route', 'pl.done': 'done', 'pl.now': 'in progress', 'pl.todo': 'not yet', 'pl.notyet': 'not finished',
            'dp.empty': 'No agent or shell is running in the background', 'dp.kind': 'Kind', 'dp.cmd': 'Command', 'dp.start': 'Started',
            'ev.empty': 'No steps yet', 'ev.tool': 'Tool', 'ev.start': 'Started', 'ev.took': 'Took', 'gt.empty': 'No gate is waiting for you',
            'tab.rc': 'RC', 'grp.unreg': 'Not registered',
            'ur.why': 'Claude Code open on a computer but not registered in fankeel. Tap one to read its conversation.', 'ur.busy': 'Busy', 'ur.idle': 'Idle', 'ur.rcSr': ', Remote Control attached', 'ur.seen': 'Last seen: {s}',
            'ur.uwhy': 'This session is not registered in fankeel, so it has no overview, plan, dispatch or gate.', 'ur.foot': 'Read only. Remote Control is off, so replies go on that computer.',
            'ur.footRc': 'Read only. Remote Control is on, so carry on in the Claude app.', 'ur.app': 'Carry on in the Claude app',
            'host.many': '{n} computers', 'host.off': '{n} offline', 'host.manyAria': '{n} computers, {k} offline; open the station and pairing',
            'mf.label': 'Filter by computer', 'mf.all': 'All', 'mf.down': '{name}, offline', 'mf.offNote': '{name} is offline; its sessions are not listed here', 'mf.only': 'Only {name}',
            'acf.label': 'Filter by account', 'acf.all': 'All', 'acf.unknown': 'Unknown', 'acf.unknownWhy': 'This session\'s account could not be read', 'acf.idle': '{name}, no open session now',
            'acf.none': '“{name}” has no open session now.', 'acf.noneUnknown': 'No open session has an unreadable account now.', 'acf.back': 'Show every account', 'acf.wait': 'Still waiting for another computer; the counts may be short', 'acf.one': 'Account: ',
            'acct.sr': ', account', 'acct.title': 'Account: {name} ({id})', 'acct.unnamed': 'Account: unnamed ({id})', 'ur.noneAcct': 'No unregistered session on this account',
            'mo.title': 'Cannot reach {name}', 'mo.seen': 'Last reached {t}. It may be off, asleep, or off the tailnet; its station comes back when it does.',
            'mo.never': 'Never reached yet. It may be off, asleep, or off the tailnet; its station comes back when it does.', 'mo.retry': 'Try again', 'mo.list': 'Seen at {t}',
            'was.st': 'Last seen: {s}',
            'rc.title': 'RC sessions', 'rc.why': 'Sessions on each computer that had Remote Control on, <b>ended ones included</b>. The RC dot on the Session list only says that one session is attached <b>now</b>.',
            'rc.live': 'Attached', 'rc.endedH': 'Ended', 'rc.on': 'Attached', 'rc.ended': 'Ended', 'rc.was': 'Seen before the computer went offline', 'rc.empty': 'No session has had Remote Control on',
            'rc.foot': 'Only computers running a station. RC sessions on other computers or the web are not here.', 'rc.more': 'See the rest on claude.ai/code',
            'mm.title': 'Computers', 'mm.via': 'via {host}', 'mm.me': 'The phone goes through this one', 'mm.n': '{n} sessions',
            'mm.on': 'Connected', 'mm.off': 'Offline', 'mm.pair': 'Pair', 'mm.waitS': 'Connecting', 'mm.wait': 'Just paired, connecting', 'mm.seen': 'Last reached {t}', 'mm.never': 'Never reached yet',
            'mm.refused': 'That computer no longer accepts this one; pair again', 'mm.code': 'Pairing code for {name} (its Settings › Phone remote)',
            'peer.unread': 'Could not read {name} ({code}): {why}', 'peer.lost': 'Could not read {name}: this station did not answer; it is read again shortly', 'mm.paired': 'Paired; it is read on the next round',
        },
    };
    var lang = 'zh';
    var POLL_MS = 5000;
    var CHAT_MS = 2000;
    // A message's photos (round 3): four at most, each shrunk on the phone to the long edge Claude
    // reads images at, as JPEG at this quality — larger only costs upload time and tokens.
    var PH_MAX = 4;
    var PH_EDGE = 1568;
    var PH_Q = 0.85;
    var STAGES = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    var FIVE_MS = 5 * 3600e3;
    var SEVEN_MS = 7 * 864e5;
    // A session's panes in tab order: route key, icon, the pn.<key> label (the desktop focus page's tabs).
    var PANES = [['talk', 'msg'], ['timeline', 'chart'], ['plan', 'checks'], ['dispatch', 'bot'], ['events', 'zap'], ['gate', 'gate']];
    // Each state's screen root, as the mockup names its block.
    var SCREEN = {
        gate: 'data-block="m-gate-inline"', idle: 'data-block="m-idle"', background: 'data-block="m-background"',
        holding: 'data-block="m-chat-a"', attached: 'data-block="m-chat-a"', running: 'data-block="m-attach"',
    };
    var ORDER = { holding: 0, running: 1, background: 2 };
    // An assistant line past this is cut: a phone screen, not the transcript.
    var MSG_CAP = 2000;
    // A label ending in (Recommended) or (建議) is picked before anything is touched.
    var REC = /\s*\((?:Recommended|建議)\)\s*$/;
    var TOOL_IC = { Bash: 'term', Edit: 'pencil', Write: 'pencil', NotebookEdit: 'pencil', Agent: 'bot', Task: 'bot', Read: 'eye' };
    // The mockup's icons: Lucide (ISC) on 24, the station's own set on 16.
    var SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">'
        + '<symbol id="i-gate" viewBox="0 0 16 16"><path d="M8 1.8 13.5 4v4c0 3-2.4 5.3-5.5 6.2C4.9 13.3 2.5 11 2.5 8V4z"/><path d="M8 5.2v3.3M8 10.8v.01"/></symbol>'
        + '<symbol id="i-check" viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 5"/></symbol>'
        + '<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></symbol>'
        + '<symbol id="i-chev" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol>'
        + '<symbol id="i-back" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></symbol>'
        + '<symbol id="i-cc" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol>'
        + '<symbol id="i-kbd" viewBox="0 0 24 24"><path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/></symbol>'
        + '<symbol id="i-pencil" viewBox="0 0 24 24"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></symbol>'
        + '<symbol id="i-laptop" viewBox="0 0 24 24"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/></symbol>'
        + '<symbol id="i-phone" viewBox="0 0 24 24"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></symbol>'
        + '<symbol id="i-up" viewBox="0 0 24 24"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></symbol>'
        + '<symbol id="i-mic" viewBox="0 0 24 24"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></symbol>'
        + '<symbol id="i-image" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></symbol>'
        + '<symbol id="i-hist" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></symbol>'
        + '<symbol id="i-term" viewBox="0 0 24 24"><path d="M12 19h8"/><path d="m4 17 6-6-6-6"/></symbol>'
        + '<symbol id="i-bot" viewBox="0 0 24 24"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></symbol>'
        + '<symbol id="i-pause" viewBox="0 0 24 24"><rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/></symbol>'
        + '<symbol id="i-spin" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></symbol>'
        + '<symbol id="i-eye" viewBox="0 0 24 24"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></symbol>'
        + '<symbol id="i-wifioff" viewBox="0 0 24 24"><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/></symbol>'
        + '<symbol id="i-refresh" viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></symbol>'
        + '<symbol id="i-list" viewBox="0 0 24 24"><path d="M8 6h13"></path><path d="M8 12h13"></path><path d="M8 18h13"></path><path d="M3 6h.01"></path><path d="M3 12h.01"></path><path d="M3 18h.01"></path></symbol>'
        + '<symbol id="i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></symbol>'
        + '<symbol id="i-msg" viewBox="0 0 24 24"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></symbol>'
        + '<symbol id="i-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>'
        + '<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></symbol>'
        + '<symbol id="i-server" viewBox="0 0 24 24"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></symbol>'
        + '<symbol id="i-link" viewBox="0 0 24 24"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/></symbol>'
        + '<symbol id="i-layers" viewBox="0 0 24 24"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/></symbol>'
        + '<symbol id="i-activity" viewBox="0 0 24 24"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></symbol>'
        + '<symbol id="i-checks" viewBox="0 0 24 24"><path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/></symbol>'
        + '<symbol id="i-coins" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/></symbol>'
        + '<symbol id="i-timer" viewBox="0 0 24 24"><line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/></symbol>'
        + '<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></symbol>'
        + '<symbol id="i-out" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></symbol>'
        + '<symbol id="i-qr" viewBox="0 0 24 24"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></symbol>'
        + '<symbol id="i-brain" viewBox="0 0 24 24"><path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 01-3-4 4.17 4.17 0 01-3 4"/><path d="M17.707 6.294A3 3 0 1012 5a3 3 0 10-5.707 1.294"/><path d="M17.996 5.125a4 4 0 012.526 5.77"/><path d="M18 18a4 4 0 002-7.465"/><path d="M19.967 17.482a4 4 0 11-7.967.517 4 4 0 11-7.967-.517"/><path d="M6 18a4 4 0 01-2-7.465"/><path d="M6.004 5.125a4 4 0 00-2.526 5.77"/></symbol>'
        + '<symbol id="i-calclock" viewBox="0 0 24 24"><path d="M16 14v2.2l1.6 1"/><path d="M16 2v3"/><path d="M21 7.338V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h2.338"/><path d="M3 9h5.859"/><path d="M8 2v3"/><circle cx="16" cy="16" r="6"/></symbol>'
        + '<symbol id="i-wifi" viewBox="0 0 24 24"><path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/></symbol>'
        + '<symbol id="i-zap" viewBox="0 0 24 24"><path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/></symbol>'
        + '<symbol id="i-hourglass" viewBox="0 0 24 24"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></symbol>'
        + '<symbol id="i-images" viewBox="0 0 24 24"><path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/></symbol>'
        + '<symbol id="i-ask" viewBox="0 0 24 24"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></symbol>'
        + '<symbol id="i-chart" viewBox="0 0 24 24"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></symbol>'
        + '<symbol id="i-imgplus" viewBox="0 0 24 24"><path d="M16 5h6"/><path d="M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/><circle cx="9" cy="9" r="2"/></symbol>'
        + '<symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></symbol>'
        + '<symbol id="i-flag" viewBox="0 0 24 24"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></symbol>'
        + '<symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></symbol>'
        + '</svg>';
    // The masthead's glyph, as pair-scan's lock-up draws it.
    var GLYPH = '<svg class="glyph" viewBox="0 0 120 120" aria-hidden="true">'
        + '<path class="gseg done" d="M56.50 107.98L20.20 87.02L36.65 77.52L56.50 88.98Z"/><path class="gseg done" d="M16.70 80.96L16.70 39.04L33.15 48.54L33.15 71.46Z"/>'
        + '<path class="gseg done" d="M20.20 32.98L56.50 12.02L56.50 31.02L36.65 42.48Z"/><path class="gseg done" d="M63.50 12.02L99.80 32.98L83.35 42.48L63.50 31.02Z"/>'
        + '<path class="gseg done" d="M103.30 39.04L103.30 80.96L86.85 71.46L86.85 48.54Z"/><path class="gseg done" d="M99.80 87.02L63.50 107.98L63.50 88.98L83.35 77.52Z"/>'
        + '<path class="gedge done" d="M60.00 10.00L103.30 35.00L103.30 85.00L60.00 110.00L16.70 85.00L16.70 35.00Z" stroke-width="8"/>'
        + '<path class="gcore" d="M60.00 39.00L78.19 49.50L78.19 70.50L60.00 81.00L41.81 70.50L41.81 49.50Z"/></svg>';

    function setLang(l) { lang = l === 'en' ? 'en' : 'zh'; return lang; }
    // A string of this page's own; `vars` are put in as given, so a caller
    // escapes any it took from the registry.
    function t(key, vars) {
        var s = STR[lang][key];
        if (s === undefined) s = STR.zh[key];
        return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? String(vars[k]) : m; });
    }
    // lib/phone.js answers in English; each reason it gives becomes a sentence of what happened, why and what next.
    function refusal(code, text) {
        var why = String(text || '').trim(), m = /^a message is at most (\d+) characters$/.exec(why);
        var key = { 'the message is empty': 'say.empty', 'the phone has not attached this session': 'say.detached', 'a message is already waiting for this turn to end': 'say.waiting', 'no such session': 'say.gone' }[why];
        if (m) return t('say.long', { n: m[1] });
        return key ? t(key) : t('gate.refused', { code: code, why: why });
    }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function num(v) { return typeof v === 'number' && isFinite(v); }
    function stVar(stage) { return STAGES.indexOf(stage) >= 0 ? 'var(--st-' + stage + ')' : 'var(--st-none)'; }
    function stw(stage) { return '<span class="hm-stw" style="--c:' + stVar(stage) + '">' + esc(stage) + '</span>'; }
    function ic(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
    function ago(ms) {
        var m = Math.max(0, Math.floor(ms / 60e3));
        if (m < 1) return t('ago.now');
        if (m < 60) return t('ago.min', { n: m });
        if (m < 1440) return t('ago.hour', { n: Math.floor(m / 60) });
        return t('ago.day', { n: Math.floor(m / 1440) });
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function hm(at) { var d = new Date(at); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    // m:ss, for a countdown or a step still running.
    function clock(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + pad(s % 60); }
    function dayOf(at) { var d = new Date(at); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    function usd(v) { return num(v) ? '$' + v.toFixed(2) : '—'; }
    function stwI(stage) { return '<span class="hm-stw stw-i" style="--c:' + stVar(stage) + '">' + ic('layers') + esc(stage) + '</span>'; }
    function md(at) { var d = new Date(at); return (d.getMonth() + 1) + '/' + d.getDate(); }
    // A stage's length: 15 分, 1 小時 30 分.
    function took(ms) {
        var m = Math.max(0, Math.round(ms / 60e3));
        return m < 60 ? t('ago.min', { n: m }) : t('span.hm', { h: Math.floor(m / 60), m: m % 60 });
    }
    function kTok(n) { return n >= 1e6 ? (Math.round(n / 1e5) / 10) + 'M' : Math.round(n / 1e3) + 'k'; }
    function pct(v) { return num(v) ? Math.max(0, Math.min(100, Math.round(v))) : null; }
    // How much of a window that resets at `resets` and lasts `span` has gone by, in percent.
    function paceOf(resets, span, at) { return num(resets) ? pct((1 - (resets - at) / span) * 100) : null; }

    // #/ the session list, #/ask the held gates, #/rc the RC sessions, #/done the history; #/ and
    // #/rc take ?m=<computer> to show one computer. #/s/<id>[/<pane>] one session on this computer on
    // one of its six panes (#/gate/<id> and #/task/<id> land on 對話); #/m/<computer>/<id>[/<pane>]
    // one on another computer — its own prefix, so a bad pane after an id is never read as a
    // computer before one; #/u/<computer>/<id>[/talk|events] an unregistered one, read only;
    // #/pair/<code> the desktop QR's pairing url. `machine` and `pick` are there only when the
    // hash names them.
    function parseRoute(hash) {
        var h = String(hash || '').replace(/^#/, '');
        var q = h.indexOf('?');
        var query = q >= 0 ? h.slice(q + 1) : '';
        var pick = q >= 0 ? ((/(?:^|&)m=([a-z0-9-]+)(?:&|$)/.exec(query) || [])[1] || null) : null;
        // station-accounts: one account's rows, by its uuid's first eight characters or 'unknown'.
        var acct = q >= 0 ? ((/(?:^|&)a=([0-9a-f]{8}|unknown)(?:&|$)/.exec(query) || [])[1] || null) : null;
        if (q >= 0) h = h.slice(0, q);
        var m = /^\/pair\/([A-Za-z0-9]{8})$/.exec(h);
        if (m) return { view: 'home', id: null, pair: m[1].toUpperCase() };
        m = /^\/(?:s|gate|task)\/([0-9A-Za-z-]+)(?:\/(talk|timeline|plan|dispatch|events|gate))?$/.exec(h);
        if (m) return { view: 'chat', id: m[1], pair: null, pane: m[2] || 'talk' };
        m = /^\/m\/([a-z0-9-]+)\/([0-9A-Za-z-]+)(?:\/(talk|timeline|plan|dispatch|events|gate))?$/.exec(h);
        if (m) return { view: 'chat', id: m[2], pair: null, pane: m[3] || 'talk', machine: m[1] };
        m = /^\/u\/([a-z0-9-]+)\/([0-9A-Za-z-]+)(?:\/(talk|events))?$/.exec(h);
        if (m) return { view: 'unreg', id: m[2], pair: null, pane: m[3] || 'talk', machine: m[1] };
        if (h === '/done') return { view: 'done', id: null, pair: null };
        if (h === '/ask') return { view: 'ask', id: null, pair: null };
        var r = { view: h === '/rc' ? 'rc' : 'home', id: null, pair: null };
        if (pick) r.pick = pick;
        if (acct) r.acct = acct;
        return r;
    }

    // The pane a sideways swipe lands on: one over, only for a long and mostly sideways one.
    function swipeTo(pane, dx, dy) {
        if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return null;
        var ids = PANES.map(function (x) { return x[0]; });
        var i = ids.indexOf(pane || 'talk') + (dx < 0 ? 1 : -1);
        return i >= 0 && i < ids.length ? ids[i] : null;
    }

    // A code off the pairing url a QR carries, or eight characters typed.
    function codeIn(text) {
        var s = String(text == null ? '' : text);
        var m = /#\/pair\/([A-Za-z0-9]{8})(?![A-Za-z0-9])/.exec(s) || /^\s*([A-Za-z0-9]{8})\s*$/.exec(s);
        return m ? m[1].toUpperCase() : null;
    }

    // pgAnswers' rule (assets/station/station.js): a single choice is the
    // typed text, else the label picked; a multi-select is the labels and the
    // text, joined ', '. Null while any question has no answer.
    function answersOf(questions, picks, others) {
        var qs = questions || [];
        var answers = {};
        var missing = 0;
        qs.forEach(function (q, i) {
            var labels = ((picks || {})[i] || []).filter(function (l) { return l !== '__other'; });
            var text = String((others || {})[i] || '').trim();
            var a = q.multiSelect ? labels.concat(text ? [text] : []).join(', ') : (text || labels[0] || '');
            if (a) answers[q.question] = a;
            else missing++;
        });
        return missing || !qs.length ? null : answers;
    }

    // The gate card's inputs: every ticked value per question (`q<n>`), and a
    // 自己寫 box's text only where that question's __other is ticked.
    function collect(inputs, count) {
        var picks = {};
        var others = {};
        var ticked = {};
        var i;
        for (i = 0; i < count; i++) picks[i] = [];
        Array.prototype.forEach.call(inputs || [], function (el) {
            var q = /^q(\d+)$/.exec(el.name || '');
            if (!q || !el.checked) return;
            (picks[q[1]] = picks[q[1]] || []).push(el.value);
            if (el.value === '__other') ticked[q[1]] = true;
        });
        Array.prototype.forEach.call(inputs || [], function (el) {
            var own = el.getAttribute ? el.getAttribute('data-own') : null;
            if (own !== null && own !== undefined && ticked[own]) others[own] = el.value;
        });
        return { picks: picks, others: others };
    }

    // Consecutive tool / tool-end lines are one group; an empty assistant
    // line ends a turn and draws nothing.
    function turnsOf(chat) {
        var out = [];
        var group = null;
        (chat || []).forEach(function (x) {
            if (x.role === 'tool' || x.role === 'tool-end') {
                if (!group) { group = { kind: 'steps', items: [], ends: {} }; out.push(group); }
                if (x.role === 'tool') group.items.push(x); else group.ends[x.id] = x;
                return;
            }
            group = null;
            if (x.role === 'assistant' && !String(x.text || '').trim()) return;
            out.push({ kind: 'msg', role: x.role, text: String(x.text || ''), at: x.at });
        });
        out.forEach(function (g) {
            if (g.kind !== 'steps') return;
            g.items = g.items.map(function (s) { var e = g.ends[s.id]; return Object.assign({}, s, { end: e ? e.at : null, ok: e ? e.ok !== false : null }); });
        });
        return out;
    }

    // 「N 個步驟 · 改了 K 個檔 · A 個 agent · F 個失敗」— a part only when it is not zero;
    // a step with no tool-end by the turn's end counts as failed (spec, Not verified).
    function stepsLine(items) {
        var files = {};
        var agents = 0;
        var failed = 0;
        items.forEach(function (s) {
            if (/^(Edit|Write|NotebookEdit)$/.test(s.tool)) files[s.label] = true;
            if (s.tool === 'Agent' || s.tool === 'Task') agents++;
            if (s.ok !== true) failed++;
        });
        var k = Object.keys(files).length;
        return [t('steps.n', { n: items.length })]
            .concat(k ? [t('steps.files', { n: k })] : [], agents ? [t('steps.agents', { n: agents })] : [], failed ? [t('steps.failed', { n: failed })] : [])
            .join(' · ');
    }

    function dur(ms) {
        var s = Math.max(0, ms) / 1000;
        if (s < 10) return t('dur.tenths', { n: s.toFixed(1) });
        if (s < 60) return t('dur.sec', { n: Math.floor(s) });
        return t('dur.min', { m: Math.floor(s / 60), s: Math.floor(s % 60) });
    }

    // A project's tile: initials of a two-part name, else its first two
    // characters, in one of six colours the name always picks.
    function avatar(name) {
        var s = String(name || '');
        var parts = s.split(/[\s._-]+/).filter(Boolean);
        var h = 0;
        for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
        var text = parts.length >= 2 ? parts[0].charAt(0) + parts[1].charAt(0) : s.slice(0, 2);
        return '<span class="av" style="--pc:var(--p-' + (Math.abs(h) % 6) + ')">' + esc(text) + '</span>';
    }

    // One state chip; a session the phone holds or is attached to reads 手機接著.
    function chip(x) {
        if (x.was) return '<span class="st">' + t('was.st', { s: wasName(x) }) + '</span>';
        var bg = (x.background || []).length;
        if (x.state === 'gate') return '<span class="st ask">' + ic('gate') + t('st.ask') + '</span>';
        if (x.state === 'idle') return '<span class="st idle">' + ic('kbd') + t('st.idle') + '</span>';
        if (x.state === 'holding' || x.attached) return '<span class="st held">' + ic('phone') + t('st.held') + '</span>';
        if (x.state === 'background') return '<span class="st bg">' + ic('bot') + t('st.bg', { n: bg }) + '</span>';
        return '<span class="st run">' + ic('activity') + t('st.run') + '</span>';
    }
    // docs/03-decisions/2026-11-05-away-entrance.md: beside the state chip while the user is away.
    function awayChip(x) { return x.away ? '<span class="st away">' + ic('clock') + t('st.away') + '</span>' : ''; }
    // station-102 (neighbour-notify design §D; mockup blocks wait-mark and waited-mark): beside the state
    // chip, the card waits on a neighbour or has some waiting on it. A broken wait never reaches here:
    // lib/station.js reads it through registry.waitersOn, which drops a wait.js that has gone.
    function waitChip(x) {
        if (x.waiting && x.waiting.session) return '<span class="st away" data-block="wait-mark">' + ic('hourglass') + t('st.waiting') + '</span>';
        return x.waitedBy > 0 ? '<span class="st away" data-block="waited-mark">' + ic('user') + t('st.waited', { n: x.waitedBy }) + '</span>' : '';
    }
    function waitsOn(x) { return Boolean((x.waiting && x.waiting.session) || x.waitedBy > 0); }
    // The lines at the top of .cr-more: whom this card waits on, why and since when; or how many wait
    // on it, naming the first from the same list. Each name links to the other card.
    function waitLines(x, m) {
        var out = [], w = x.waiting, toLink = function (id, label) {
            return '<a class="sm-to" href="#m-' + esc(String(id).slice(0, 8)) + '" data-action="jump-waited">' + esc(label) + '</a>';
        };
        if (w && w.session) {
            var at = Date.parse(w.since), tm = num(at) ? hm(at) : '';
            var why = w.why ? (tm ? t('sc.waitWhyAt', { why: w.why, t: tm }) : t('sc.waitWhy', { why: w.why })) : tm ? t('sc.waitAt', { t: tm }) : '';
            out.push('<p class="sm-away sm-wait" data-block="wait-mark">' + ic('hourglass') + '<span class="sm-w"><span class="sm-w1">' + t('sc.waitOn') + ' '
                + toLink(w.session, w.task || String(w.session).slice(0, 8)) + '</span>' + (why ? '<span class="sm-w2">' + esc(why) + '</span>' : '') + '</span></p>');
        }
        if (x.waitedBy > 0) {
            var id = String(x.id), list = ((m && m.tasks) || []).filter(function (y) { return y.waiting && y.waiting.session === id; });
            out.push('<p class="sm-away sm-wait" data-block="waited-mark">' + ic('user') + '<span class="sm-w"><span class="sm-w1">' + esc(t('sc.waitedBy', { n: x.waitedBy })) + '</span>'
                + (list.length ? '<span class="sm-w1 sm-wl">' + toLink(list[0].id, list[0].task || String(list[0].id).slice(0, 8))
                    + (list.length > 1 ? '<span class="more">+' + (list.length - 1) + '</span>' : '') + '</span>' : '') + '</span></p>');
        }
        return out;
    }
    // A wait line's link: scroll to the other card and focus it without touching location.hash —
    // #m-… is no route, and the router would redraw. False when that card is not on the page.
    function jumpTo(d, href) {
        var box = d && d.getElementById ? d.getElementById(String(href || '').replace(/^#/, '')) : null;
        if (!box) return false;
        if (box.scrollIntoView) box.scrollIntoView({ block: 'center' });
        var go = box.querySelector ? box.querySelector('.cr-a') : null;
        if (go && go.focus) go.focus({ preventScroll: true });
        if (box.classList) { box.classList.remove('cr-land'); void box.offsetWidth; box.classList.add('cr-land'); }
        return true;
    }

    // design §2 (docs/99-archive/2026-10-29-mobile-sources.md, Task 4): every row carries the
    // computer it is on; this station's own rows carry m.host. A row from another computer links
    // through it, `#/m/<computer>/<id>`; the tag shows only while more than one computer is listed
    // and none is picked.
    var VIA = { 'claude-desktop': 'Desktop', cli: 'CLI' };
    function lastDir(p) { return String(p || '').split(/[\\/]/).filter(Boolean).pop() || ''; }
    // The computers the phone lists: a station not paired yet is not one.
    function shown(m) { return ((m && m.machines) || []).filter(function (x) { return x.state !== 'unpaired'; }); }
    function many(m) { return shown(m).length > 1; }
    // Whether row x is this station's own: only those have a /f/<id> page or a hold this phone has.
    function here(m, x) { return !(x && x.machine) || x.machine === ((m && m.host) || ''); }
    function shash(m, x) { return here(m, x) ? '#/s/' : '#/m/' + esc(x.machine) + '/'; }
    function mtag(m, x, u) { return many(m) && !(u && u.pick) && x.machine ? '<span class="mtag">' + ic('server') + esc(x.machine) + '</span>' : ''; }
    // A list row's key, `<computer>/<id>`: the refresh (patchList) finds a row by it.
    function rowKey(m, x) { return esc(x.machine || (m && m.host) || '') + '/' + esc(x.id); }
    function wasName(x) { return x.state === 'gate' ? t('st.ask') : x.state === 'idle' ? t('st.idle') : x.state === 'holding' ? t('st.held') : t('st.run'); }
    // station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks m-account-badge
    // and m-account-filter): a row's account is its uuid's first eight characters (`accountId`), named by
    // mobile.json's `accounts` (station.accounts' <id8>=名稱 pairs), else the id in mono; 'unknown' when it
    // could not be read, the error state. A phone whose rows carry no account draws neither.
    function acctId(x) { return x && x.accountId === undefined ? 'none' : x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
    function acctName(m, id) { return id !== 'unknown' && m && m.accounts && Object.prototype.hasOwnProperty.call(m.accounts, id) ? String(m.accounts[id]) : ''; }
    function known(m) {
        return [m.tasks, m.stopped, m.unregistered, m.rc && m.rc.live, m.rc && m.rc.ended]
            .some(function (l) { return (l || []).some(function (x) { return x && x.accountId; }); });
    }
    // Cut in the middle, so two names that differ only at the end still read apart on a narrow row;
    // the whole name is on its chip, or under the title when only one account is open.
    function midCut(s, n) {
        var c = Array.from(String(s || ''));
        return c.length <= n ? c.join('') : c.slice(0, n - 4).join('') + '…' + c.slice(-3).join('');
    }
    function acctBadge(m, x) {
        if (!known(m)) return '';
        var id = acctId(x);
        if (id === 'none') return '';
        if (id === 'unknown') {
            return '<span class="acct err" data-block="m-account-badge" title="' + esc(t('acf.unknownWhy')) + '">' + ic('alert') + '<span class="acct-n">' + t('acf.unknown') + '</span><span class="vh">' + t('acct.sr') + '</span></span>';
        }
        var name = acctName(m, id);
        var tip = name ? t('acct.title', { name: esc(name), id: id }) : t('acct.unnamed', { id: id });
        return '<span class="acct' + (name ? '' : ' un') + '" data-block="m-account-badge" title="' + tip + '">' + ic('user')
            + '<span class="acct-n"' + (name ? ' dir="auto"' : '') + '>' + esc(name ? midCut(name, 10) : id) + '</span><span class="vh">' + t('acct.sr') + '</span></span>';
    }
    // The accounts the rows carry, most rows first and 'unknown' last, then each named account with
    // nothing open, at 0.
    function acctList(m, rows) {
        var n = {}, order = [];
        rows.forEach(function (x) {
            var id = acctId(x);
            if (id === 'none') return;
            if (!Object.prototype.hasOwnProperty.call(n, id)) { n[id] = 0; order.push(id); }
            n[id] += 1;
        });
        var list = order.map(function (id) { return { id: id, n: n[id] }; })
            .sort(function (a, b) { return (a.id === 'unknown') - (b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1); });
        Object.keys((m && m.accounts) || {}).sort().forEach(function (id) { if (!Object.prototype.hasOwnProperty.call(n, id)) list.push({ id: id, n: 0 }); });
        return list;
    }
    function acctOn(m, rows) { return known(m) && acctList(m, rows).filter(function (a) { return a.n > 0; }).length >= 2; }
    function acctHash(pick, id) {
        var q = [];
        if (pick) q.push('m=' + esc(pick));
        if (id) q.push('a=' + esc(id));
        return '#/' + (q.length ? '?' + q.join('&amp;') : '');
    }
    // The account chips under the title (m-account-filter), only while two accounts or more are open:
    // 全部, then each account, its whole name on the chip; a named one with nothing open disabled; the
    // unreadable one in the error colour. With one account open there are no chips, only its whole
    // name in one line (m-acf-one) when the row badge has to cut it (over 10 characters). While a paired computer is still in state 'wait' its rows
    // have not arrived, so the counts are marked loading.
    function acctFilter(m, u, rows) {
        if (!known(m)) return '';
        var list = acctList(m, rows);
        var open = list.filter(function (a) { return a.n > 0; });
        if (open.length < 2) {
            var one = open.length === 1 ? acctName(m, open[0].id) : '';
            return Array.from(one).length > 10 ? '<p class="m-acf-one" data-block="m-account-filter">' + ic('user') + '<span>' + t('acf.one') + '<b dir="auto">' + esc(one) + '</b></span></p>' : '';
        }
        var pick = u.acct || '';
        var wait = shown(m).some(function (x) { return x.state === 'wait'; });
        var count = function (k) { return wait ? ic('spin', 'ld') : '<b class="n">' + k + '</b>'; };
        var total = 0;
        open.forEach(function (a) { total += a.n; });
        var chip = function (a) {
            var unknown = a.id === 'unknown', name = acctName(m, a.id);
            var label = unknown ? ic('alert') + '<span class="acf-n">' + t('acf.unknown') + '</span>'
                : ic('user') + '<span class="acf-n' + (name ? '' : ' mono') + '"' + (name ? ' dir="auto"' : '') + '>' + esc(name || a.id) + '</span>';
            if (!a.n) return '<span class="dis" aria-disabled="true" title="' + esc(t('acf.idle', { name: name || a.id })) + '"><span class="chip">' + label + '<b class="n">0</b></span></span>';
            return '<a href="' + acctHash(u.pick, a.id) + '" data-acct="' + esc(a.id) + '"' + (pick === a.id ? ' aria-current="true"' : '')
                + (unknown ? ' class="err" title="' + esc(t('acf.unknownWhy')) + '"' : '') + '><span class="chip">' + label + count(a.n) + '</span></a>';
        };
        var picked = list.filter(function (a) { return a.id === pick; })[0];
        var none = pick && !(picked && picked.n) ? '<p class="m-acf-none" role="status"><span>'
            + (pick === 'unknown' ? t('acf.noneUnknown') : t('acf.none', { name: esc(acctName(m, pick) || pick) })) + '</span><a href="' + acctHash(u.pick, '') + '" data-acct="">' + t('acf.back') + '</a></p>' : '';
        return '<div class="m-acf" data-block="m-account-filter"><nav class="mf" aria-label="' + t('acf.label') + '"' + (wait ? ' aria-busy="true"' : '') + '>'
            + '<a href="' + acctHash(u.pick, '') + '" data-acct=""' + (pick ? '' : ' aria-current="true"') + '><span class="chip"><span class="acf-n">' + t('acf.all') + '</span>' + count(total) + '</span></a>'
            + list.map(chip).join('') + '</nav>' + (wait ? '<p class="m-acf-wait" role="status">' + ic('spin', 'ld') + '<span>' + t('acf.wait') + '</span></p>' : '') + none + '</div>';
    }

    // 等你's one list (mobile-compact design §1): the badge, the 等你 tab and the home header all count it.
    function waitingOf(m) {
        return (m.tasks || []).filter(function (x) { return x.state === 'gate' && !x.was; })
            .concat((m.stopped || []).filter(function (x) { return !x.was; }));
    }
    function gateFor(m, x) { return ((m.gates || []).filter(function (y) { return y.id === x.id; })[0]) || {}; }

    // An unregistered session's row (list-unregistered), and an RC one's (m-rc-list, o.rc; o.ended
    // for the 已結束 half): the compact row. A registry session in the RC list opens its own screen.
    function urCard(m, x, at, u, o) {
        var busy = x.status === 'busy';
        var label = x.name || x.task || lastDir(x.cwd) || x.id;
        var via = VIA[x.entrypoint] || x.entrypoint || '';
        var stat = o.ended
            ? '<span class="end-s">' + (x.was ? ic('wifioff') + t('rc.was') : ic('check') + t('rc.ended')) + '</span>'
            : x.was ? '<span class="end-s">' + ic('clock') + t('ur.seen', { s: t(busy ? 'ur.busy' : 'ur.idle') }) + '</span>'
                : '<span class="end-s' + (busy ? ' live' : '') + '">' + ic(busy ? 'activity' : 'pause') + (o.rc ? t('rc.on') + ' · ' : '') + t(busy ? 'ur.busy' : 'ur.idle') + '</span>';
        var when = o.ended ? x.at : x.started;
        var href = x.kind === 'reg' ? shash(m, x) + esc(x.id) : '#/u/' + esc(x.machine || m.host || '') + '/' + esc(x.id);
        return '<div class="cr go' + (o.ended ? ' ended' : '') + '" data-row="' + rowKey(m, x) + (o.ended ? '/e' : '') + '"><a class="cr-a" href="' + href + '"><span class="cr-b">'
            + '<span class="cr-1"><span class="cr-t' + (x.name || x.task ? '' : ' un') + '">' + esc(label) + '</span>' + (num(when) ? '<time>' + ic('clock') + esc(ago(at - when)) + '</time>' : '') + '</span>'
            + '<span class="cr-2">' + (via ? '<span class="ent">' + esc(via) + '</span>' : '') + acctBadge(m, x)
            + (!o.rc && x.bridge ? '<span class="rc' + (x.was ? ' gone' : '') + '">' + (x.was ? '' : '<i class="dot live" aria-hidden="true"></i>') + 'RC<span class="vh">' + t('ur.rcSr') + '</span></span>' : '')
            + '<span class="cwd">' + esc(x.cwd || '') + '</span>' + stat + mtag(m, x, u) + '</span></span>'
            + '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span></a></div>';
    }

    // The filter chips under the title (machine-filter; -picked once one is chosen; -rc on the RC tab):
    // 全部, then one a computer, an offline one with its icon. Links, so the hash is the state.
    function filterHtml(m, u, view) {
        var list = shown(m);
        if (list.length < 2) return '';
        var base = view === 'rc' ? '#/rc' : '#/';
        var pick = u.pick || null;
        var a = function (name, label, down) {
            return '<a href="' + base + (name ? '?m=' + esc(name) : '') + '"' + (pick === name ? ' aria-current="true"' : '') + (down ? ' class="down" aria-label="' + esc(t('mf.down', { name: label })) + '"' : '') + '><span class="chip">'
                + (down ? ic('wifioff') : '') + (name ? '<span class="mono">' + esc(label) + '</span>' : esc(label)) + '</span></a>';
        };
        return '<nav class="mf" aria-label="' + t('mf.label') + '" data-block="' + (view === 'rc' ? 'machine-filter-rc' : pick ? 'machine-filter-picked' : 'machine-filter') + '">'
            + a(null, t('mf.all'), false) + list.map(function (x) { return a(x.name, x.name, x.state === 'off'); }).join('') + '</nav>';
    }

    // Under 全部: one line per offline computer, saying its sessions are not in the list (list-offline-note).
    function offNote(m, u) {
        if (u.pick) return '';
        return (m.machines || []).filter(function (x) { return x.state === 'off'; }).map(function (x) {
            return '<p class="offl" data-block="list-offline-note">' + ic('wifioff') + '<span>' + t('mf.offNote', { name: esc(x.name) }) + '</span><a href="#/?m=' + esc(x.name) + '">' + t('mf.only', { name: esc(x.name) }) + '</a></p>';
        }).join('');
    }

    // An offline computer picked (list-machine-offline): when it was last reached, then what it had then.
    function offView(m, mc, rows, unreg, at, u) {
        var when = num(mc.seen) ? md(mc.seen) + ' ' + hm(mc.seen) : '';
        var n = rows.length + unreg.length;
        return '<div data-block="list-machine-offline"><div class="mo"><h2>' + ic('wifioff') + t('mo.title', { name: esc(mc.name) }) + '</h2><p>' + t(when ? 'mo.seen' : 'mo.never', { t: when }) + '</p>'
            + '<button type="button" class="ghost" data-act="retry">' + ic('refresh') + t('mo.retry') + '</button></div>'
            + (n ? '<p class="gh">' + ic('hist') + t('mo.list', { t: when }) + ' <span class="n">' + n + '</span></p><div class="cl">'
                + rows.map(function (x) { return card(x, at, u, 'was', m); }).join('') + unreg.map(function (x) { return urCard(m, x, at, u, {}); }).join('') + '</div>' : '')
            + '</div>';
    }


    // The host pill: opens the 測站 sheet (the mockup's round 2: not a fourth tab).
    function hostHtml(m, u) {
        var list = shown(m);
        if (list.length > 1) {
            var off = list.filter(function (x) { return x.state === 'off'; }).length;
            return '<button type="button" class="host" data-act="sheet" aria-haspopup="dialog" aria-expanded="' + Boolean(u && u.sheet) + '" aria-label="' + esc(t('host.manyAria', { n: list.length, k: off })) + '">'
                + ic('server', 'on') + t('host.many', { n: list.length }) + (off ? '<span class="hoff">' + t('host.off', { n: off }) + '</span>' : '') + ic('down', 'hc') + '</button>';
        }
        var host = m.host || t('host.station');
        return '<button type="button" class="host" data-act="sheet" aria-haspopup="dialog" aria-expanded="' + Boolean(u && u.sheet) + '" aria-label="' + esc(t('host.open', { host: host })) + '">'
            + ic('wifi', 'on') + esc(host) + ic('down', 'hc') + '</button>';
    }

    function bgList(items, at) {
        var shown = items.slice(0, 2).map(function (b) {
            return '<li>' + ic(b.type === 'shell' ? 'term' : 'bot') + '<span class="d">' + esc(b.description || b.command) + '</span>'
                + (num(b.since) ? '<span class="t">' + esc(ago(at - b.since)) + '</span>' : '') + '</li>';
        }).join('');
        return '<ul class="bgl" aria-label="' + t('bg.label') + '">' + shown
            + (items.length > 2 ? '<li class="more">' + t('home.more', { n: items.length - 2 }) + '</li>' : '') + '</ul>';
    }

    // A session row (m-row-compact): the title on one line with its time, then project · stage · state;
    // the latest line and the background list behind the 48px expander, else the row is one link.
    function card(x, at, u, kind, m) {
        var key = 'sc:' + x.id;
        var open = Boolean(u.open && u.open[key]);
        var more = waitLines(x, m);
        if (x.last && x.last.text) {
            more.push('<p class="sm-last">' + ic('msg') + '<span><b>' + t(x.last.role === 'assistant' ? 'who.ai' : x.last.role === 'phone' ? 'who.ph' : 'who.pc') + '</b>' + esc(x.last.text) + '</span></p>');
        }
        if (x.away) {
            more.push('<p class="sm-away">' + ic('clock') + '<span>' + esc(t('sc.away', { n: x.away.minutes, s: x.away.preanswered.length ? x.away.preanswered.join(' ') : '—' }))
                + (x.away.stopped ? ' · ' + esc(t('sc.stop', { k: x.away.stopped.kind, c: x.away.stopped.command })) : '') + '</span></p>');
            // away-stuck design §7: the newest stuck the user has not seen, one more line in the same style.
            if (x.away.stuck) {
                more.push('<p class="sm-away">' + ic('clock') + '<span>' + esc(t('sc.stuck', { w: x.away.stuck.why, r: x.away.stuck.run || '—' })
                    + (x.away.stuck.more > 0 ? ' +' + x.away.stuck.more : '')) + '</span></p>');
            }
        }
        if ((x.background || []).length) more.push(bgList(x.background, at));
        var held = !x.was && (x.state === 'holding' || x.attached) && num(x.holdUntil) && x.holdUntil > at;
        var when = held ? '<time class="left">' + ic('phone') + t('home.left', { t: clock(x.holdUntil - at) }) + '</time>'
            : x.was && x.last && num(x.last.at) ? '<time>' + ic('clock') + md(x.last.at) + ' ' + hm(x.last.at) + '</time>'
                : num(x.updated) ? '<time>' + ic('clock') + esc(ago(at - x.updated)) + '</time>' : '';
        return '<div class="cr' + (kind ? ' ' + kind : '') + (more.length ? '' : ' go') + '"' + (waitsOn(x) ? ' id="m-' + esc(String(x.id).slice(0, 8)) + '"' : '') + ' data-row="' + rowKey(m, x) + '"><a class="cr-a" href="' + shash(m, x) + esc(x.id) + '"><span class="cr-b">'
            + '<span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span>' + when + '</span>'
            + '<span class="cr-2">' + avatar(x.project) + '<span class="pj">' + esc(x.project) + '</span><span class="sep">·</span>' + stwI(x.stage) + acctBadge(m, x) + chip(x) + awayChip(x) + waitChip(x) + mtag(m, x, u) + '</span></span>'
            + (more.length ? '' : '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span>') + '</a>'
            + (more.length ? '<button type="button" class="cr-x" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '" aria-label="' + t(open ? 'sc.less' : 'sc.more') + '">' + ic('down') + '</button>'
                + (open ? '<div class="cr-more">' + more.join('') + '</div>' : '') : '')
            + '</div>';
    }

    // A held gate on a list (m-home-ask, m-home-gone, m-ask-inline): the whole card is one button that
    // opens the answer sheet (design §2) — title and time left, project · stage, how much it asks, the
    // question in two lines. Nothing is answered on the list.
    function askCard(x, m, at, u) {
        var g = gateFor(m, x);
        var qs = g.questions || [];
        var q = qs[0];
        var opts = q && Array.isArray(q.options) ? q.options : [];
        var what = qs.length > 1 ? t('ask.qs', { n: qs.length }) : t('ask.opts', { n: opts.length });
        var left = num(g.until) ? '<time class="left">' + ic('timer') + t('home.left', { t: clock(g.until - at) }) + '</time>' : '';
        return '<div class="qkw" data-row="' + rowKey(m, x) + '"><button type="button" class="qk qb" data-action="open-gate" data-id="' + esc(x.id) + '" aria-haspopup="dialog" aria-label="' + esc(t('ask.open', { task: x.task || '', what: what })) + '">'
            + '<span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span>' + left + '</span>'
            + '<span class="cr-2">' + avatar(x.project) + '<span class="pj">' + esc(x.project) + '</span><span class="sep">·</span>' + stwI(x.stage) + acctBadge(m, x) + mtag(m, x, u) + '<span class="qk-n">' + what + ' ›</span></span>'
            + '<span class="qk-q">' + ic('ask') + '<span>' + esc((q && q.question) || '') + '</span></span></button></div>';
    }

    // The bottom tab bar: Session, 等你 with the one badge (m-tab-badge, waitingOf), RC, 完成.
    function tabbar(view, m) {
        var n = waitingOf(m).length;
        var tab = function (href, v, icon, label, badge) {
            return '<a href="' + href + '"' + (view === v ? ' aria-current="page"' : '') + '><span class="tab-ico">' + ic(icon) + (badge || '') + '</span><span>' + label + '</span></a>';
        };
        return '<nav class="tabbar" aria-label="' + t('tab.nav') + '">' + tab('#/', 'home', 'list', t('home.title'))
            + tab('#/ask', 'ask', 'gate', t('tab.ask'), n ? '<b class="tab-n" data-block="m-tab-badge" aria-label="' + esc(t('tab.n', { n: n })) + '">' + n + '</b>' : '')
            + tab('#/rc', 'rc', 'link', t('tab.rc'))
            + tab('#/done', 'done', 'hist', t('done.title')) + '</nav>';
    }

    // The answer sheet's form (m-ask-sheet): every question a step (n / N and answered or not, design
    // 2026-11-08 §3), every option with its consequence first and its long rest behind 細節, 自己寫答案
    // with its 48px mic and photo, one send stuck to the bottom with the line saying which question is
    // still open. The ids and data- hooks are the ones answer(), collect(), the mic and the diagram marks read.
    function whyOf(qs, picks, others) {
        var miss = [];
        qs.forEach(function (q, i) {
            var labels = ((picks || {})[i] || []).filter(function (l) { return l !== '__other'; });
            if (!labels.length && !String((others || {})[i] || '').trim()) miss.push(i + 1);
        });
        return miss.length ? t('gs.why', { a: qs.length - miss.length, n: qs.length, m: miss.join(t('gs.sep')) }) : t('gs.all', { n: qs.length });
    }
    function gateForm(id, qs, u) {
        var n = qs.length, picks = {};
        qs.forEach(function (q, qi) {
            picks[qi] = (Array.isArray(q.options) ? q.options : []).map(function (o) { return String((o && o.label) || ''); }).filter(function (l) { return REC.test(l); });
        });
        var body = '<ol class="gs-steps" data-block="gate-steps">' + qs.map(function (q, qi) {
            var opts = Array.isArray(q.options) ? q.options : [], type = q.multiSelect ? 'checkbox' : 'radio', done = picks[qi].length > 0;
            var head = n > 1 ? '<div class="gs-sh"><span class="gs-no">' + (qi + 1) + ' / ' + n + '</span>' + (q.header ? '<span class="chip">' + esc(q.header) + '</span>' : '')
                + '<span class="gs-state" data-state-of="' + qi + '">' + t(done ? 'gs.done' : 'gs.todo') + '</span></div>' : '';
            return '<li class="gs-step' + (done ? ' is-done' : '') + '" data-step="' + qi + '">' + head
                + (qi > 0 ? '<p class="gc-q" id="gc-q' + qi + '">' + esc(q.question || '') + '</p>' : '')
                + '<fieldset class="opts" data-voice><legend class="vh">' + t(q.multiSelect ? 'gate.pickMany' : 'gate.pick') + '</legend>'
                + opts.map(function (o, j) { return optionHtml(q, qi, o, REC.test(String((o && o.label) || '')), j); }).join('')
                + '<label class="opt other"><input type="' + type + '" name="q' + qi + '" value="__other"><span class="rd" aria-hidden="true"></span>'
                + '<textarea class="own" id="gc-own' + qi + '" data-own="' + qi + '" rows="1" placeholder="' + t('gate.own') + '" aria-label="' + t('gate.own') + '"></textarea>'
                + (u.mic ? '<button type="button" class="gmic" data-mic="gc-own' + qi + '" aria-label="' + t('mic.answer') + '">' + ic('mic') + '</button>' : '')
                + '</label><label class="gmic" aria-label="' + t('pic.label') + '"><input type="file" accept="image/*" hidden data-pic>' + ic('image') + '</label><p class="gc-say" data-say>' + (u.mic ? t('mic.hint') : '') + '</p></fieldset></li>';
        }).join('') + '</ol>';
        var ready = !!answersOf(qs, picks, {});
        return '<form class="qsh-f gopts" id="gate-card" data-id="' + esc(id) + '" aria-labelledby="qsh-t">' + body
            + '<p class="gc-st" role="status">' + (n > 1 ? esc(whyOf(qs, picks, {})) : '') + '</p><button type="submit" class="cta" data-action="answer"' + (ready ? '' : ' disabled') + '>' + (n > 1 ? t('sh.send', { n: n }) : t('gate.send')) + '</button></form>';
    }
    // The send button, the steps' marks and the line under send follow the form: enabled once every
    // question has an answer (a ticked option, or __other with text), the same rule answer() checks.
    function gateSync(f, qs) {
        var send = f.querySelector('button[data-action="answer"]');
        var got = collect(f.querySelectorAll('input,textarea'), qs.length);
        if (send) send.disabled = !answersOf(qs, got.picks, got.others);
        if (qs.length < 2) return;
        [].forEach.call(f.querySelectorAll('[data-step]'), function (li) {
            var i = Number(li.getAttribute('data-step')), s = li.querySelector('.gs-state');
            var done = ((got.picks[i] || []).filter(function (l) { return l !== '__other'; }).length > 0) || Boolean(String(got.others[i] || '').trim());
            if (li.classList) li.classList.toggle('is-done', done);
            if (s) s.textContent = t(done ? 'gs.done' : 'gs.todo');
        });
        var why = f.querySelector('.gc-st');
        if (why) why.textContent = whyOf(qs, got.picks, got.others);
    }
    // x: the row (id, task); g: its gate (questions). One .rs sheet, a close, at most 76% high.
    function askSheet(x, g, u) {
        var qs = g.questions || [], p = stemParts(qs[0] && qs[0].question, x.task);
        return '<div class="rs-scrim" data-act="gate-x" aria-hidden="true"></div><section class="rs qsh" role="dialog" aria-modal="true" aria-labelledby="qsh-t" data-block="m-ask-sheet"><span class="rs-grab" aria-hidden="true"></span>'
            + '<div class="rs-h"><h2 id="qsh-t">' + (qs.length > 1 ? t('sh.many', { n: qs.length }) : t('sh.one')) + '</h2><span class="sp"></span>'
            + '<button type="button" class="qsh-x" data-act="gate-x">' + ic('x') + t('sh.close') + '</button></div>'
            + (p.from ? '' : '<p class="qsh-s"><span class="cr-t">' + esc(x.task) + '</span></p>') + stemHtml(p) + gateForm(x.id, qs, u) + '</section>';
    }
    // The sheet over a list screen, for the gate u.gate names while it still waits.
    function listSheet(m, at, u) {
        if (!u.gate) return '';
        var x = waitingOf(m).filter(function (y) { return y.id === u.gate; })[0];
        var g = x ? gateFor(m, x) : null;
        return x && g && (g.questions || []).length ? askSheet(x, g, u) : '';
    }
    // What was just sent, for the 5 s it can still be taken back (m-undo; Task 2 wires u.undo and its countdown; nothing sets u.undo yet).
    function undoHtml(u) {
        var x = u.undo;
        if (!x) return '';
        return '<div class="ut" role="status" data-block="m-undo">' + ic('check') + '<span class="ut-t">' + t('undo.sent', { a: esc(x.label), task: esc(x.task) }) + '</span>'
            + '<span class="ut-s">' + t('undo.s', { n: x.s }) + '</span><button type="button" data-act="undo">' + t('undo.go') + '</button></div>';
    }

    // Guide rule 5: until the first mobile.json arrives, draw the list's shape rather than an empty page.
    function skelHtml() {
        var row = '<div class="sk-row"><span class="sk-b sk-t"></span><span class="sk-b sk-m"></span></div>';
        return '<div class="scr"><div class="pg"><div class="body" role="status" aria-busy="true"><span class="vh">'
            + t('sk.load') + '</span>' + row + row + row + '</div></div></div>';
    }
    function homeHtml(m, at, u) {
        var pick = u.pick || null;
        var mc = pick ? (m.machines || []).filter(function (x) { return x.name === pick; })[0] || null : null;
        var mine = function (x) { return pick ? (x.machine || m.host) === pick : !x.was; };
        var tasks = (m.tasks || []).filter(mine);
        var gone = (m.stopped || []).filter(mine);
        var unreg = (m.unregistered || []).filter(mine);
        // station-accounts: the chips count what the computer pick shows, then narrow it to one account.
        var pool = tasks.concat(gone, unreg);
        var acct = u.acct && acctOn(m, pool) ? u.acct : '';
        var ofAcct = function (x) { return !acct || acctId(x) === acct; };
        var unregAll = unreg.length;
        tasks = tasks.filter(ofAcct);
        gone = gone.filter(ofAcct);
        unreg = unreg.filter(ofAcct);
        var asks = tasks.filter(function (x) { return x.state === 'gate'; });
        var idle = tasks.filter(function (x) { return x.state === 'idle'; });
        var live = tasks.filter(function (x) { return x.state !== 'gate' && x.state !== 'idle'; })
            .map(function (x, i) { return { x: x, i: i }; })
            .sort(function (a, b) {
                var oa = ORDER[a.x.state] === undefined ? 3 : ORDER[a.x.state];
                var ob = ORDER[b.x.state] === undefined ? 3 : ORDER[b.x.state];
                return oa - ob || a.i - b.i;
            }).map(function (o) { return o.x; });
        var waits = asks.concat(gone);
        var ask = function (x) { return askCard(x, m, at, u); };
        var one = function (x) { return card(x, at, u, x.state === 'idle' ? 'idle' : '', m); };
        // A group: its sticky head with the count, then a .cl of rows (gate cards stand on their own).
        function group(block, icon, key, list, draw, gates) {
            return list.length ? '<div class="grp-b" data-block="' + block + '"><p class="gh">' + ic(icon) + t(key) + ' <span class="n">' + list.length + '</span></p>'
                + (gates ? list.map(draw).join('') : '<div class="cl">' + list.map(draw).join('') + '</div>') + '</div>' : '';
        }
        var any = tasks.length || gone.length || unreg.length || (acct && unregAll);
        var body;
        if (mc && mc.state === 'off') body = offView(m, mc, tasks.concat(gone), unreg, at, u);
        else if (!any) body = '<div class="empty"><h2>' + t('home.empty') + '</h2></div>';
        else {
            body = '<div data-block="list-merged">' + group('m-home-ask', 'ask', 'grp.ask', asks, ask, true) + group('m-row-compact', 'activity', 'grp.run', live, one)
                + group('m-home-idle', 'pause', 'grp.idle', idle, one) + group('m-home-gone', 'gate', 'grp.gone', gone, ask, true) + '</div>'
                + (unregAll ? '<div class="grp-b" data-block="list-unregistered"><p class="gh">' + ic('term') + t('grp.unreg') + ' <span class="n">' + unreg.length + '</span></p><p class="ur-why">' + t('ur.why') + '</p>'
                    + (unreg.length ? '<div class="cl">' + unreg.map(function (x) { return urCard(m, x, at, u, {}); }).join('') + '</div>' : '<p class="ur-none" role="status">' + t('ur.noneAcct') + '</p>') + '</div>' : '');
        }
        body += offNote(m, u);
        // One line of counts (m-group-head), each the length of the group it names.
        var sum = any && !(mc && mc.state === 'off') ? '<p class="sum" aria-label="' + esc(t('sum.aria', { a: waits.length, r: live.length, i: idle.length })) + '">'
            + '<span class="a">' + t('sum.a', { n: waits.length }) + '</span><span class="r">' + t('sum.r', { n: live.length }) + '</span><span class="i">' + t('sum.i', { n: idle.length }) + '</span>'
            + '</p>' : '';
        return '<div class="pg" data-block="m-home-a"><header class="ab hd"><div class="hd-r" data-block="m-group-head"><h1>' + t('home.title') + '</h1>' + sum
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div>' + filterHtml(m, u, 'home') + acctFilter(m, u, pool) + '</header>'
            + '<div class="ha-body" data-block="m-home-list">' + body + '</div>' + undoHtml(u) + '</div>' + tabbar('home', m) + listSheet(m, at, u);
    }

    // The RC 對話 tab (m-rc-list, design §3): every computer's sessions with Remote Control on,
    // attached now and ended, with what the list cannot hold said at its foot.
    function rcHtml(m, at, u) {
        var rc = m.rc || {};
        var mine = function (x) { return !u.pick || (x.machine || m.host) === u.pick; };
        var live = (rc.live || []).filter(mine);
        var ended = (rc.ended || []).filter(mine);
        var n = live.length + ended.length;
        var row = function (o) { return function (x) { return urCard(m, x, at, u, o); }; };
        return '<div class="pg" data-block="m-rc-a"><header class="ab hd"><div class="hd-r" data-block="m-rc-head"><h1>' + t('rc.title') + '</h1>' + (n ? '<span class="n">' + n + '</span>' : '')
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div>' + filterHtml(m, u, 'rc') + '</header>'
            + '<div class="ha-body" data-block="m-rc-list"><p class="rcx">' + ic('info') + '<span>' + t('rc.why') + '</span></p>'
            + (live.length ? '<div class="grp-b" data-block="m-rc-live"><p class="gh"><i class="dot live" aria-hidden="true"></i>' + t('rc.live') + ' <span class="n">' + live.length + '</span></p><div class="cl">' + live.map(row({ rc: true })).join('') + '</div></div>' : '')
            + (ended.length ? '<div class="grp-b" data-block="m-rc-ended"><p class="gh">' + ic('hist') + t('rc.endedH') + ' <span class="n">' + ended.length + '</span></p><div class="cl">' + ended.map(row({ rc: true, ended: true })).join('') + '</div></div>' : '')
            + (n ? '' : '<div class="empty"><h2>' + t('rc.empty') + '</h2></div>')
            + '<div class="rcfoot" data-block="m-rc-foot"><p>' + ic('info') + '<span>' + t('rc.foot') + '</span></p><a class="ghost" href="https://claude.ai/code" target="_blank" rel="noopener">' + ic('out') + t('rc.more') + '</a></div>'
            + '</div></div>' + tabbar('rc', m);
    }

    // 等你 (m-ask-a): waitingOf's cards, the same count as the badge; empty, why and a way to what runs.
    function askHtml(m, at, u) {
        var list = waitingOf(m);
        var run = (m.tasks || []).filter(function (x) { return !x.was && x.state !== 'gate' && x.state !== 'idle'; }).length;
        return '<div class="pg" data-block="m-ask-a"><header class="ab hd"><div class="hd-r" data-block="m-ask-head"><h1>' + t('grp.ask') + '</h1>' + (list.length ? '<span class="n">' + list.length + '</span>' : '')
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div></header><div class="ha-body">'
            + (list.length ? '<div class="grp-b" data-block="m-ask-inline">' + list.map(function (x) { return askCard(x, m, at, u); }).join('') + '</div>'
                : '<div class="empty" data-block="m-ask-empty"><h2>' + t('ask.empty') + '</h2><p>' + t('ask.emptyWhy') + '</p>' + (run ? '<a class="ghost" href="#/">' + t('ask.toRun', { n: run }) + '</a>' : '') + '</div>')
            + '</div>' + undoHtml(u) + '</div>' + tabbar('ask', m) + listSheet(m, at, u);
    }

    function hostOf(url) { try { return new URL(url).hostname; } catch (e) { return ''; } }
    // The machine sheet from the host pill (m-machine-sheet, design §5): this phone on one line, 全部 and
    // one row a paired computer — a tap switches the list to it (switch-machine), the one looked at says
    // 正在看 — then 新增電腦 and any station found but not paired (its code box behind 去配對), and at the
    // foot the session this phone holds and the desktop settings. Only an https url is offered for pairing.
    function sheetHtml(m, at, u) {
        var me = m.device || null;
        var held = (m.tasks || []).filter(function (x) { return here(m, x) && num(x.holdUntil) && x.holdUntil > at; })[0] || null;
        var list = Array.isArray(m.machines) && m.machines.length ? m.machines
            : (Array.isArray(m.others) ? m.others : []).map(function (o) { return { name: o.name, url: o.url, state: 'unpaired', me: false }; });
        var https = function (x) { return typeof x.url === 'string' && /^https:\/\//.test(x.url); };
        var paired = list.filter(function (x) { return x.state !== 'unpaired' && !x.refused; });
        var pick = u.pick || null;
        var total = paired.reduce(function (s, x) { return s + (x.state === 'on' && num(x.n) ? x.n : 0); }, 0);
        var curMark = '<span class="mms-cur">' + ic('check') + t('mm.cur') + '</span>';
        var all = paired.length > 1 ? '<div class="cr all' + (pick ? '' : ' cur') + '"><a class="cr-a" href="#/" data-action="switch-machine"' + (pick ? '' : ' aria-current="true"') + ' aria-label="' + esc(t('mm.aria.all', { n: total })) + '">'
            + '<span class="cr-b"><span class="cr-1"><span class="mms-allt">' + t('mf.all') + '</span><span class="mms-alld">' + t('mm.allWhy', { n: total }) + '</span>' + (pick ? '' : curMark) + '</span></span></a></div>' : '';
        var rows = paired.map(function (x) {
            var cur = paired.length > 1 ? pick === x.name : true;
            var n = num(x.n) ? t('mm.n', { n: x.n }) : '';
            var d = x.me ? '<b>' + t('mm.me') + '</b>' + (n ? ' · ' + n : '')
                : x.state === 'on' ? (num(x.paired) ? t('rs.paired', { d: md(x.paired) }) + (n ? ' · ' + n : '') : n)
                    : x.state === 'off' ? (num(x.seen) ? t('mm.seen', { t: md(x.seen) + ' ' + hm(x.seen) }) : t('mm.never')) : t('mm.wait');
            var st = x.state === 'on' ? '<span class="st run">' + ic('wifi') + t('mm.on') + '</span>'
                : x.state === 'off' ? '<span class="st lost">' + ic('wifioff') + t('mm.off') + '</span>' : '<span class="st">' + ic('clock') + t('mm.waitS') + '</span>';
            return '<div class="cr' + (cur ? ' cur' : '') + (x.state === 'off' ? ' mms-off' : '') + '"><a class="cr-a" href="#/?m=' + esc(x.name || '') + '" data-action="switch-machine"' + (cur ? ' aria-current="true"' : '') + ' aria-label="' + esc(t('mm.switch', { name: x.name || '' })) + '">'
                + '<span class="cr-b"><span class="cr-1"><span class="cr-t">' + esc(x.name || '') + '</span>' + (cur ? curMark : '') + '</span><span class="cr-2"><span class="mms-d">' + d + '</span>' + st + '</span></span></a></div>';
        }).join('');
        var solid = true;
        var found = list.filter(function (x) { return (x.state === 'unpaired' || x.refused) && https(x); }).map(function (x) {
            var key = 'mm:' + (x.name || '');
            var open = Boolean(u.open && u.open[key]);
            var id = 'mm-c-' + esc(x.name || '');
            var cls = open && solid ? 'cta' : 'ghost';
            if (open) solid = false;
            return '<div class="cr up"><span class="cr-a"><span class="mms-ico">' + ic('laptop') + '</span><span class="cr-b"><span class="cr-t">' + esc(x.name || '') + '</span><span class="mms-new-d">' + t(x.refused ? 'mm.refused' : 'mm.found') + '</span></span></span>'
                + '<button type="button" class="mms-pair" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '">' + ic('qr') + t('mm.pair') + '</button>'
                + (open ? '<form class="mm-pair" data-peer-form="' + esc(hostOf(x.url)) + '"><label for="' + id + '">' + t('mm.code', { name: esc(x.name || '') }) + '</label>'
                    + '<input id="' + id + '" name="code" autocomplete="one-time-code" autocapitalize="characters" maxlength="8" inputmode="text"><button type="submit" class="' + cls + '">' + t('pair.go') + '</button></form>' : '') + '</div>';
        }).join('');
        function row(key, icon, k, v, side, body) {
            var open = Boolean(u.open && u.open[key]);
            return '<li class="rs-i' + (open ? ' open' : '') + '"><button type="button" class="rs-row" data-act="fold" data-key="' + key + '" aria-expanded="' + open + '">' + ic(icon)
                + '<span class="rs-m"><span class="rs-k">' + k + '</span><span class="rs-v">' + v + '</span></span><span class="rs-side">' + side + '</span>' + ic('down', 'tgl') + '</button>'
                + (open ? '<div class="rs-x">' + body + '</div>' : '') + '</li>';
        }
        var meLine = me ? ic('phone') + esc(me.name) + (num(me.paired) ? ' · ' + t('rs.paired', { d: md(me.paired) }) : '') + ' · ' + esc(t('mm.via', { host: m.host || '' }))
            : ic('laptop') + t('rs.local');
        return '<div class="rs-scrim" data-act="sheet" data-block="m-machine-scrim" aria-hidden="true"></div><section class="rs mms" role="dialog" aria-modal="true" aria-labelledby="mms-t" data-block="m-machine-sheet"><span class="rs-grab" aria-hidden="true"></span>'
            + '<div class="rs-h"><h2 id="mms-t">' + t('mm.title') + (paired.length ? '<span class="n">' + paired.length + '</span>' : '') + '</h2><span class="sp"></span>'
            + '<button type="button" class="qsh-x" data-act="sheet">' + ic('x') + t('sh.close') + '</button></div>'
            + '<p class="mms-me">' + meLine + '</p><div class="mms-f">'
            + (all || rows ? '<div class="cl">' + all + rows + '</div>' : '<p class="mm-empty">' + ic('info') + '<span>' + t('rs.noOthers') + '</span></p>')
            + '<div class="cl mms-add"><div class="cr"><button type="button" class="cr-a mms-new" data-act="repair"><span class="mms-ico">' + ic('plus') + '</span>'
            + '<span class="cr-b"><span class="mms-new-t">' + t('mm.add') + '</span><span class="mms-new-d">' + t('mm.addWhy') + '</span></span>' + ic('chev', 'go') + '</button></div>' + found + '</div></div>'
            + '<ul class="rs-list mms-foot">' + (held ? row('rs:held', 'link', t('st.held'), esc(held.task), t('home.left', { t: clock(held.holdUntil - at) }),
                '<p>' + ic('hourglass') + '<span>' + t('rs.hold') + '</span></p><button type="button" class="give" data-act="detach" data-id="' + esc(held.id) + '">' + ic('laptop') + t('give') + '</button>') : '')
            + '<li class="rs-i"><a class="rs-row" href="/?full=1#/settings">' + ic('laptop') + '<span class="rs-m"><span class="rs-v">' + t('rs.full') + '</span></span>' + ic('chev', 'go') + '</a></li></ul>'
            + (u.note ? '<p class="note" role="status">' + esc(u.note) + '</p>' : '') + '</section>';
    }

    // Claude's words: paragraphs on blank lines, `code`, line breaks; cut long.
    function prose(text) {
        var s = String(text || '');
        if (s.length > MSG_CAP) s = s.slice(0, MSG_CAP) + '…';
        return s.split(/\n\s*\n/).map(function (p) {
            return '<p>' + esc(p.trim()).replace(/`([^`\n]+)`/g, '<code>$1</code>')
                .replace(/(^|[\s(])(\/station\/page\/[0-9A-Za-z-]+\/[^\s<>"')]+)/g, function (all, pre, url) {
                    // The text is already esc()'d: cut at a quote/angle entity, then give trailing punctuation back.
                    var cut = url.search(/&(?:quot|#39|lt|gt);/);
                    if (cut >= 0) url = url.slice(0, cut);
                    url = url.replace(/(?:[.,;:!?]|&amp;)+$/, '');
                    if (!/^\/station\/page\/[0-9A-Za-z-]+\/./.test(url)) return all;
                    return pre + '<a class="pg-link" href="' + url + '" target="_blank" rel="noopener">' + url + '</a>' + all.slice(pre.length + url.length);
                })
                .replace(/\n/g, '<br>') + '</p>';
        }).join('');
    }

    // A turn the harness injected through UserPromptSubmit (a subagent's hand-back, a background-task
    // notice, a system reminder) is logged as the desktop user's text; it is not something the user said.
    var HARNESS = /^\s*<(agent-message|task-notification|system-reminder)\b/;
    function harness(text) {
        var m = HARNESS.exec(String(text || ''));
        if (!m) return null;
        var s = String(text).trim(), kind = m[1], body;
        if (kind === 'agent-message') {
            var f = s.slice(0, 600).search(/follows:/);
            body = f >= 0 ? s.slice(f + 8) : s.replace(/^<agent-message\b[^>]*>/, '');
            body = body.replace(/<\/agent-message>\s*$/, '');
            var lines = body.replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
            var ind = Math.min.apply(null, lines.filter(function (l) { return l.trim(); }).map(function (l) { return /^ */.exec(l)[0].length; }));
            body = lines.map(function (l) { return isFinite(ind) ? l.slice(ind) : l; }).join('\n');
        } else if (kind === 'task-notification') {
            var sm = /<summary>([\s\S]*?)<\/summary>/.exec(s), rs = /<result>([\s\S]*?)<\/result>/.exec(s);
            body = sm || rs ? [sm && sm[1], rs && rs[1]].filter(Boolean).map(function (x) { return x.trim(); }).join('\n\n') : s.replace(/<[^>]+>/g, '');
        } else body = s.replace(/<[^>]+>/g, '');
        return { label: t(kind === 'agent-message' ? 'hx.agent' : kind === 'task-notification' ? 'hx.note' : 'hx.sys'), body: body.trim() };
    }

    // A phone message's "[圖片] <saved path>" lines are the photos it carried (say() in the composer).
    // Only a name shaped like what /phone/upload saves counts; any other line stays text.
    var SHOT_LINE = /^\[圖片\] (.+)$/;
    var SHOT_NAME = /^\d+-[0-9a-f]{6}\.(?:png|jpeg|gif|webp)$/;
    function shotsOf(text) {
        var names = [];
        var rest = String(text).split('\n').filter(function (line) {
            var m = SHOT_LINE.exec(line);
            var name = m ? m[1].trim().split(/[\\/]/).pop() : '';
            if (!SHOT_NAME.test(name)) return true;
            names.push(name);
            return false;
        }).join('\n').trim();
        return names.length ? { text: rest, names: names } : { text: String(text), names: names };
    }
    // A photo the phone sent: its thumbnail, a link to the picture itself.
    function shotsHtml(names, img) {
        return '<span class="shots">' + names.map(function (n) {
            var src = (img.via || '') + '/phone/img?root=' + encodeURIComponent(img.root) + '&amp;id=' + encodeURIComponent(img.id) + '&amp;name=' + encodeURIComponent(n);
            return '<a class="shot-b" href="' + src + '" target="_blank" rel="noopener" aria-label="' + t('shot.open') + '"><img class="shot" loading="lazy" alt="' + t('chat.shot') + '" src="' + src + '"></a>';
        }).join('') + '</span>';
    }

    function bubble(role, text, at, sent, fold, img) {
        var when = num(at) ? ' <time>' + hm(at) + '</time>' : '';
        var hx = role === 'desktop' ? harness(text) : null;
        if (hx) {
            var one = hx.body.replace(/\s+/g, ' ').slice(0, 60);
            return '<div class="msg rpt-row"><details data-k="' + esc(String(at) + ':' + String(text).length) + '"><summary><b>' + hx.label + '</b>' + when + '<span class="ex">' + esc(one) + '</span></summary>'
                + '<div class="rpt-b">' + prose(hx.body) + '</div></details></div>';
        }
        if (role === 'assistant') {
            var more = fold ? '<button type="button" class="rep-more" data-act="more"' + (fold.key ? ' data-key="' + esc(fold.key) + '"' : '') + ' aria-expanded="' + (fold.open ? 'true' : 'false') + '">' + t(fold.open ? 'rep.less' : 'rep.more') + '</button>' : '';
            return '<div class="msg ai' + (fold ? ' rep' + (fold.open ? ' open' : '') : '') + '"><span class="who">' + t('who.ai') + when + '</span><div class="bub">' + prose(text) + '</div>' + more + '</div>';
        }
        var pc = role === 'desktop';
        var got = img ? shotsOf(text) : { text: String(text), names: [] };
        return '<div class="msg me ' + (pc ? 'pc' : 'ph') + '"><span class="who">' + ic(pc ? 'laptop' : 'phone') + t(pc ? 'who.pc' : 'who.ph') + when + '</span>'
            + (got.text || !got.names.length ? '<p class="bub">' + esc(got.text) + '</p>' : '')
            + (got.names.length ? shotsHtml(got.names, img) : '')
            + (sent ? '<span class="sent">' + sent + '</span>' : '') + '</div>';
    }

    function stepRow(s, at) {
        if (s.end === null || s.end === undefined) {
            return '<li class="tl-row now">' + ic('spin') + '<span class="lb"><span><b>' + t('steps.now', { label: esc(s.label) }) + '</b></span></span>'
                + '<span class="tm">' + (num(s.at) ? clock(at - s.at) : '') + '</span></li>';
        }
        var took = num(s.at) && num(s.end) ? dur(s.end - s.at) : '';
        if (s.ok === false) {
            return '<li class="tl-row fail">' + ic(TOOL_IC[s.tool] || 'chev') + '<span class="lb"><span>' + esc(s.label) + '</span></span>'
                + '<span class="tm"><span class="bad"><i></i>' + t('steps.fail') + '</span>' + took + '</span></li>';
        }
        return '<li class="tl-row done">' + ic('check') + '<span class="lb"><span>' + esc(s.label) + '</span></span><span class="tm">' + took + '</span></li>';
    }

    // A turn's steps: one line once it is over (a tap opens them all); the
    // turn still running shows its last three rows under how long it has run.
    function stepsHtml(g, live, at, open) {
        var items = g.items;
        var key = String((items[0] && items[0].id) || '');
        if (live) {
            var first = items[0] && num(items[0].at) ? items[0].at : at;
            var head = [t('steps.n', { n: items.length }), t('steps.ran', { t: clock(at - first) })]
                .concat(items.length > 3 ? [t('steps.folded', { n: items.length - 3 })] : []).join(' · ');
            return '<div class="tl" data-block="m-tools" role="status"><p class="tl-sum">' + head + '</p><ol class="tl-list">'
                + items.slice(-3).map(function (s) { return stepRow(s, at); }).join('') + '</ol></div>';
        }
        var shown = Boolean(open && open[key]);
        return '<div class="tl" data-block="m-tools"><button type="button" class="tl-sum" data-act="steps" data-key="' + esc(key) + '" aria-expanded="' + shown + '">'
            + ic('chev', 'chev') + esc(stepsLine(items)) + '</button>'
            + (shown ? '<ol class="tl-list">' + items.map(function (s) { return stepRow(s, at); }).join('') + '</ol>' : '') + '</div>';
    }

    function bgPanel(items, at) {
        return '<section class="bgp" aria-label="' + t('bg.label') + '"><div class="bgp-h"><span class="st bg"><i class="lv"></i>' + t('bg.still') + '</span><b>'
            + t('bg.head', { n: items.length }) + '</b><span class="sp"></span></div><ol>'
            + items.map(function (b) {
                return '<li class="bgp-i"><span class="k">' + ic(b.type === 'shell' ? 'term' : 'bot') + '</span><span class="d"><b>' + esc(b.description || b.command) + '</b>'
                    + '<small>' + t('bg.start', { kind: esc(b.type), t: num(b.since) ? hm(b.since) : '' }) + '</small></span>'
                    + '<span class="t">' + (num(b.since) ? esc(ago(at - b.since)) : '') + '<span><i class="lv"></i>' + t('bg.run') + '</span></span></li>';
            }).join('') + '</ol><p class="bgp-f">' + ic('cc') + t('bg.foot') + '</p></section>';
    }

    // diagram.js (FK_DIAGRAM): the window global on the page, the file beside this one under node's tests.
    function DG() {
        var dg = w && w.FK_DIAGRAM ? w.FK_DIAGRAM : typeof require === 'function' ? require('./diagram.js') : null;
        // diagram.js words its buttons from FK_I18N.lang; this page loads no i18n.js, so the language is ours.
        if (w && dg) w.FK_I18N = { lang: lang };
        return dg;
    }

    // The gate report's mermaid diagrams (phone.json `diagrams`, lib/mobile.js), over the gate card:
    // drawn after the page is written (drawDiagrams), a tap on a node marks it into the card's own box.
    function diagramsHtml(p) {
        var list = (p.diagrams || []).filter(function (x) { return x && typeof x.code === 'string'; });
        var dg = DG();
        if (!list.length || !dg) return '';
        return '<section class="gc-dg" data-block="m-gate-diagrams" aria-label="' + t('dg.label') + '"><p class="gc-dgh">' + ic('gate') + t('dg.hint') + '</p>'
            + list.map(function (x) { return dg.fence(x.code, x.line); }).join('') + '</section>';
    }

    // A gate at the end of the conversation (design §2, §3): one button opening the answer sheet.
    function gkCard(p, at) {
        var g = p.gate || {};
        var qs = g.questions || [];
        var q = qs[0] || {};
        var opts = Array.isArray(q.options) ? q.options : [];
        var what = qs.length > 1 ? t('ask.qs', { n: qs.length }) : t('ask.opts', { n: opts.length });
        return '<button type="button" class="gk" data-action="open-gate" data-id="' + esc(p.id) + '" aria-haspopup="dialog" aria-label="' + esc(t('gk.open', { q: q.question || '' })) + '">'
            + '<span class="gk-h">' + ic('gate') + '<b>' + t('gc.head', { stage: esc(p.stage) }) + '</b>'
            + (num(g.until) ? '<span class="gk-t">' + ic('timer') + t('home.left', { t: clock(g.until - at) }) + '</span>' : '')
            + '<span class="gk-n">' + what + ' ›</span></span><span class="gk-q"><span>' + esc(q.question || '') + '</span></span></button>';
    }

    // What .cv holds: the conversation, the steps, and the state's own last
    // card — the one part a poll redraws while the bar below stays.
    function cvInner(p, at, u, pre) {
        var turns = turnsOf(p.chat);
        var live = p.state === 'running' || p.state === 'gate';
        var lastPhone = -1;
        turns.forEach(function (g, i) { if (g.kind === 'msg' && g.role === 'phone') lastPhone = i; });
        var lastAi = -1;
        turns.forEach(function (g, i) { if (g.kind === 'msg' && g.role === 'assistant') lastAi = i; });
        // The gate's last reply folds on u.rep as before; any other long reply folds to three lines on its own key.
        var fold = function (i, g) {
            if (p.state === 'gate' && i === lastAi) return { open: Boolean(u.rep) };
            var text = String(g.text || '');
            if (g.role !== 'assistant' || (text.length <= 120 && !/\n\s*\n/.test(text))) return null;
            var key = 'rep:' + g.at;
            return { open: Boolean(u.open && u.open[key]), key: key };
        };
        var openLast = live && turns.length && turns[turns.length - 1].kind === 'steps';
        var out = turns.map(function (g, i) {
            if (g.kind === 'steps') return stepsHtml(g, openLast && i === turns.length - 1, at, u.open);
            if (g.role !== 'desktop' && g.role !== 'phone' && g.role !== 'assistant') return '';
            return bubble(g.role, g.text, g.at, i === lastPhone ? ic('check') + t('chat.sent') : '', fold(i, g), { root: p.root, id: p.id, via: pre });
        }).join('');
        if (p.state === 'running' && !openLast) {
            var start = null;
            turns.forEach(function (g) { if (g.kind === 'msg' && g.role !== 'assistant' && num(g.at)) start = g.at; });
            out += '<div class="work" role="status"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><b>' + t('chat.work') + '</b>'
                + (start !== null ? '<span class="mono">' + esc(ago(at - start)) + '</span>' : '') + '</div>';
        }
        if (p.waiting) out += bubble('phone', p.waiting.text, p.waiting.at, t('chat.queued'), null, { root: p.root, id: p.id, via: pre });
        if (p.state === 'background') out += bgPanel(p.background || [], at);
        if (p.state === 'idle') out += '<p class="ev"><span>' + ic('pause') + t('home.stopped') + '</span></p>';
        if (p.state === 'gate') out += diagramsHtml(p) + gkCard(p, at);
        return out;
    }

    function fitEdge(w, h, edge) {
        var s = Math.min(1, edge / Math.max(w, h));
        return { w: Math.round(w * s), h: Math.round(h * s) };
    }

    // The photo drawn on a canvas at PH_EDGE as JPEG PH_Q, on white (a transparent PNG would turn
    // black). A browser with no createImageBitmap, or one that cannot decode the photo, sends it as picked.
    function shrink(win, file) {
        if (!win || !win.createImageBitmap || !win.document || !win.document.createElement) return Promise.resolve(file);
        return win.createImageBitmap(file).then(function (bmp) {
            var to = fitEdge(bmp.width, bmp.height, PH_EDGE);
            var c = win.document.createElement('canvas');
            c.width = to.w;
            c.height = to.h;
            var g = c.getContext('2d');
            g.fillStyle = '#fff';
            g.fillRect(0, 0, to.w, to.h);
            g.drawImage(bmp, 0, 0, to.w, to.h);
            if (bmp.close) bmp.close();
            return new Promise(function (ok) { c.toBlob(function (b) { ok(b || file); }, 'image/jpeg', PH_Q); });
        }, function () { return file; });
    }

    function pending(u) {
        var at = -1;
        (u.photos || []).forEach(function (x, i) { if (!x.path && at < 0) at = i; });
        return at;
    }
    function canSend(p, u) { return !p.waiting && pending(u) < 0 && Boolean(String(u.draft || '').trim() || (u.photos || []).length); }
    function hintOf(p, u) {
        var waiting = Boolean(p.waiting);
        var up = pending(u);
        var hint = waiting ? t('cmp.waiting') : up >= 0 ? t('ph.wait', { n: up + 1 }) : p.state === 'holding' ? t('cmp.held') : t('cmp.next');
        return ic('phone') + hint + (u.mic && !waiting && up < 0 ? ' · ' + t('cmp.voice') : '');
    }
    function ring(pct) {
        return '<span class="ring" role="img" aria-label="' + esc(t('ph.up', { n: pct })) + '"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" pathLength="100"/>'
            + '<circle class="v" cx="18" cy="18" r="15" pathLength="100" style="stroke-dasharray:' + pct + ' 100"/></svg><b>' + pct + '</b></span>';
    }
    // The strip, the fifth-photo hint, the count and the limits: what a pick, a remove or an
    // upload's progress draws again into #ph-box, never touching the field.
    function photosHtml(u) {
        var list = u.photos || [];
        if (!list.length) return '';
        return '<ul class="ph-strip" aria-label="' + t('ph.list') + '">' + list.map(function (x, i) {
            return '<li class="ph">' + (x.url ? '<img src="' + esc(x.url) + '" alt="' + esc(t('ph.alt', { n: i + 1 })) + '">' : ic('image')) + (x.path ? '' : ring(x.pct || 0))
                + '<button type="button" class="ph-x" data-act="ph-x" data-key="' + esc(x.key) + '" aria-label="' + esc(t('ph.x', { n: i + 1 })) + '"><span>' + ic('x') + '</span></button></li>';
        }).join('')
            + (list.length < PH_MAX ? '<li><button type="button" class="ph-add" data-act="ph-add" aria-label="' + esc(t('ph.add', { n: PH_MAX - list.length })) + '">' + ic('imgplus') + '</button></li>' : '') + '</ul>'
            + (u.over ? '<p class="ph-hint" role="status">' + ic('alert') + t('ph.over', { n: PH_MAX }) + '</p>' : '')
            + '<div class="ph-meta"><span class="ph-n">' + ic('images') + list.length + '/' + PH_MAX + '</span><span class="sep">·</span>'
            + '<details class="ph-lim"' + (u.lim ? ' open' : '') + '><summary data-act="lim">' + ic('info') + t('ph.lim', { n: PH_MAX, px: PH_EDGE }) + ic('down', 'tgl') + '</summary>'
            + '<p>' + t('ph.limWhy', { px: PH_EDGE, q: PH_Q }) + '</p></details></div>';
    }

    function composer(p, u) {
        var waiting = Boolean(p.waiting);
        return '<form class="cmp" id="composer" data-block="m-detail-att"><div class="ph-box" id="ph-box">' + photosHtml(u) + '</div>'
            + '<div class="cmp-row v2' + (u.mic ? '' : ' no-mic') + '">'
            + (u.mic ? '<button type="button" class="mic" data-mic="cmp-box" aria-label="' + t('mic.label') + '">' + ic('mic') + '</button>' : '')
            + '<div class="cmp-field"><label class="vh" for="cmp-box">' + t('cmp.label') + '</label>'
            + '<textarea id="cmp-box" name="text" rows="1" placeholder="' + t('cmp.ph') + '"' + (waiting ? ' disabled' : '') + '>' + esc(String(u.draft || '')) + '</textarea>'
            + '<label class="gmic" aria-label="' + t('ph.pick') + '"><input type="file" id="cmp-file" accept="image/*" multiple hidden>' + ic('imgplus') + '</label></div>'
            + '<button type="submit" class="send" aria-label="' + t('cmp.send') + '"' + (canSend(p, u) ? '' : ' disabled') + '>' + ic('up') + '</button></div>'
            + '<p class="cmp-hint" data-say>' + hintOf(p, u) + '</p></form>';
    }

    // The question stays under the header while the report scrolls; 看選項 jumps to the answers.
    function gpinHtml(p, at, u) {
        var g = p.gate || {}, q = (g.questions || [])[0];
        if (!q) return '';
        return '<div class="gpin' + (u.pin ? ' open' : '') + '" role="region" aria-labelledby="gpin-q"><p class="gpin-h">' + ic('gate') + t('gc.head', { stage: esc(p.stage) })
            + (num(g.until) ? '<span class="left">' + t('gc.left', { t: clock(g.until - at) }) + '</span>' : '') + '<span class="sp"></span>'
            + '<button type="button" class="gpin-go" data-act="gate">' + t('gpin.go') + ic('chev') + '</button></p>'
            + '<p class="gpin-q" id="gpin-q" data-act="gpin" tabindex="0" role="button" aria-expanded="' + (u.pin ? 'true' : 'false') + '">' + esc(q.question || '') + '</p></div>';
    }

    // The TokenBar: context against the compact line (or the window when the pane knows it),
    // and the 5h and 7d limits with where the time says they should be.
    function meters(p, at) {
        var c = p.context || null;
        var l = p.limits || {};
        var wnd = c && num(c.window) && c.window > 0 ? c.window : null;
        var line = c && num(c.at) && c.at > 0 ? c.at : null;
        var of = wnd || line;
        var resets = function (r, span) {
            return num(r) ? t('tk.resets', { t: (span === SEVEN_MS ? md(r) + ' ' : '') + hm(r), n: paceOf(r, span, at) }) : t('tk.none');
        };
        return [
            { icon: 'brain', label: t('tk.ctx'), v: c && of ? pct(c.tokens / of * 100) : null, mark: wnd && line ? pct(line / wnd * 100) : null,
                sub: c ? kTok(c.tokens) + (of ? ' / ' + kTok(of) : '') + (wnd && line ? t('tk.at', { n: kTok(line) }) : !wnd && line ? t('tk.ofAt') : '') : t('tk.none') },
            { icon: 'timer', label: t('tk.five'), v: pct(l.five), mark: paceOf(l.fiveResets, FIVE_MS, at), sub: resets(l.fiveResets, FIVE_MS) },
            { icon: 'calclock', label: t('tk.seven'), v: pct(l.seven), mark: paceOf(l.sevenResets, SEVEN_MS, at), sub: resets(l.sevenResets, SEVEN_MS) },
        ];
    }

    // The TokenBar, folded (design §3): NN% 用量 in the head's corner over a 3px bar of the three meters;
    // a tap opens the three labelled rows under the head.
    function tokenInner(p, at, u) {
        var ms = meters(p, at);
        var open = Boolean(u.open && u.open.tk);
        var val = function (v) { return v === null ? '—' : v + '%'; };
        return '<button type="button" class="tku" data-act="fold" data-key="tk" aria-expanded="' + open + '" aria-controls="tkx" aria-label="' + esc(t('tk.aria2', { c: val(ms[0].v) })) + '">'
            + '<b>' + ic('brain') + val(ms[0].v) + '</b><span>' + t('tk.use') + '</span></button>'
            + '<span class="tkl" aria-hidden="true">' + ms.map(function (x) { return '<i style="--v:' + (x.v || 0) + '%"></i>'; }).join('') + '</span>'
            + (open ? '<div class="tkx" id="tkx">' + ms.map(function (x) {
                return '<div class="tkx-r">' + ic(x.icon) + '<span class="tkx-l">' + x.label + '</span><b class="tk-v">' + val(x.v) + '</b>'
                    + '<span class="tk-bar"><i style="--v:' + (x.v || 0) + '%"></i>' + (x.mark === null ? '' : '<b style="--p:' + x.mark + '%"></b>') + '</span>'
                    + '<span class="tk-s">' + esc(x.sub) + '</span></div>';
            }).join('') + '</div>' : '');
    }

    // The six panes as a chip row that scrolls sideways and sticks under the head (m-pane-tabs).
    function panesNav(p, pane, m) {
        var bg = (p.background || []).length;
        return '<nav class="mf pc" aria-label="' + t('pn.nav') + '" data-block="m-pane-tabs">' + PANES.map(function (x) {
            return '<a href="' + shash(m, p) + esc(p.id) + '/' + x[0] + '"' + (x[0] === pane ? ' aria-current="true"' : '') + '><span class="chip">' + ic(x[1]) + t('pn.' + x[0])
                + (x[0] === 'dispatch' && bg ? '<i class="dot live" aria-label="' + esc(t('pn.bg', { n: bg })) + '"></i>' : '') + '</span></a>';
        }).join('') + '</nav>';
    }

    // The desktop page for what the phone draws only a summary of.
    function full(p, tab, m) { return here(m, p) ? '<a class="ov-link" href="/f/' + esc(p.id) + '/' + tab + '">' + ic('laptop') + t('ov.full') + '</a>' : ''; }
    function empty(key) { return '<p class="ov-empty">' + ic('info') + t(key) + '</p>'; }
    // One summary row of the list panes: an icon, a label over its time, the chevron; open, its details.
    function evRow(key, u, icon, label, time, side, more) {
        var open = Boolean(u.open && u.open[key]);
        return '<li class="ov-r ev' + (open ? ' open' : '') + '"><button type="button" class="ov-b ev" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '">' + icon
            + '<span class="lb">' + label + '</span><span class="tm">' + time + '</span>' + (side ? '<b class="usd">' + side + '</b>' : '') + ic('down', 'tgl') + '</button>'
            + (open ? more : '') + '</li>';
    }
    function dl(rows) {
        return '<dl class="ov-x">' + rows.filter(Boolean).map(function (r) { return '<div><dt>' + ic(r[0]) + r[1] + '</dt><dd>' + r[2] + '</dd></div>'; }).join('') + '</dl>';
    }

    // 概覽: this session's finished stages from mobile.json's done rows, how long each took and what it cost.
    function overviewInner(p, m, at, u) {
        var rows = (m.done || []).filter(function (x) { return x.id === p.id && x.kind === 'stage'; }).sort(function (a, b) { return a.at - b.at; });
        var end = (m.done || []).filter(function (x) { return x.id === p.id && x.kind === 'end'; })[0];
        if (!rows.length) return empty('ov.empty') + full(p, 'timeline', m);
        var total = 0;
        var top = 0;
        rows.forEach(function (x) { if (num(x.usd)) { total += x.usd; top = Math.max(top, x.usd); } });
        var list = rows.map(function (x, i) {
            var key = 'ov:' + x.stage + ':' + x.at;
            var open = Boolean(u.open && u.open[key]);
            var span = i ? x.at - rows[i - 1].at : null;
            var share = total > 0 && num(x.usd) ? Math.round(x.usd / total * 100) : null;
            return '<li class="ov-r' + (open ? ' open' : '') + '"><button type="button" class="ov-b" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '">'
                + stwI(x.stage) + '<span class="tm">' + ic('clock') + (span === null ? t('ov.doneAt', { t: hm(x.at) }) : esc(took(span))) + '</span>'
                + '<span class="bar" style="--c:' + stVar(x.stage) + '"><i style="--v:' + (top > 0 && num(x.usd) ? Math.round(x.usd / top * 100) : 0) + '%"></i></span>'
                + '<b class="usd">' + usd(x.usd) + '</b>' + ic('down', 'tgl') + '</button>'
                + (open ? dl([['cc', t('ov.at'), hm(x.at)], span === null ? null : ['timer', t('ov.took'), t('ov.tookV', { t: esc(took(span)) })],
                    ['coins', t('ov.cost'), usd(x.usd) + (share === null ? '' : t('ov.share', { n: share }))]]) : '') + '</li>';
        }).join('');
        return '<p class="ov-sum">' + ic('coins') + '<b class="usd">' + usd(total) + '</b><span>' + t('ov.sum', { n: rows.length, from: hm(rows[0].at), to: hm(rows[rows.length - 1].at) }) + '</span></p>'
            + '<ol class="ov-list">' + list + '</ol>'
            + (end ? '<p class="ov-end"><span class="end">' + ic('flag') + t('done.end') + '</span><span>' + hm(end.at) + '</span></p>' : '') + full(p, 'timeline', m);
    }

    // A cost with its context: its share of the group it sits in, so a bare dollar figure never stands alone.
    function usdIn(v, total) {
        return usd(v) + (num(v) && total > 0 ? ' · ' + Math.round(v / total * 100) + '%' : '');
    }

    // 計畫: phone.json carries no plan tasks, so the route — done, in progress, not yet — and the desktop plan page.
    function planInner(p, m, at, u) {
        var route = (p.route || []).filter(function (s) { return typeof s === 'string'; });
        if (!route.length) return empty('pl.empty') + full(p, 'plan', m);
        var cur = route.indexOf(p.stage);
        var done = (m.done || []).filter(function (x) { return x.id === p.id && x.kind === 'stage'; });
        var total = done.reduce(function (s, x) { return s + (num(x.usd) ? x.usd : 0); }, 0);
        return '<ol class="ov-list">' + route.map(function (s, i) {
            var hit = done.filter(function (x) { return x.stage === s; }).pop();
            var state = hit || (cur >= 0 && i < cur) ? 'done' : i === cur ? 'now' : 'todo';
            return evRow('pl:' + s, u, ic(state === 'done' ? 'cc' : state === 'now' ? 'activity' : 'clock'), stwI(s), t('pl.' + state), hit ? usdIn(hit.usd, total) : '',
                dl([['cc', t('ov.at'), hit ? hm(hit.at) : t('pl.notyet')]]));
        }).join('') + '</ol>' + full(p, 'plan', m);
    }

    // 派工: the agents and shells still running in the background.
    function dispatchInner(p, at, u, m) {
        var list = p.background || [];
        if (!list.length) return empty('dp.empty') + full(p, 'dispatch', m);
        return '<ol class="ov-list">' + list.map(function (b, i) {
            return evRow('dp:' + (b.id || i), u, ic(b.type === 'shell' ? 'term' : 'bot'), esc(b.description || b.command), (num(b.since) ? esc(ago(at - b.since)) + ' · ' : '') + t('bg.run'), '',
                dl([['layers', t('dp.kind'), esc(b.type || '')], b.command ? ['term', t('dp.cmd'), esc(b.command)] : null, num(b.since) ? ['clock', t('dp.start'), hm(b.since)] : null]));
        }).join('') + '</ol>' + full(p, 'dispatch', m);
    }

    // 事件: the conversation's tool steps, newest first.
    function eventsInner(p, at, u) {
        var steps = [];
        turnsOf(p.chat).forEach(function (g) { if (g.kind === 'steps') steps = steps.concat(g.items); });
        steps = steps.slice(-30).reverse();
        if (!steps.length) return empty('ev.empty');
        return '<ol class="ov-list">' + steps.map(function (s) {
            var live = s.end === null || s.end === undefined;
            var icon = live ? ic('spin') : s.ok === false ? ic('alert') : ic(TOOL_IC[s.tool] || 'check');
            var time = live ? (num(s.at) ? clock(at - s.at) : '') : num(s.at) && num(s.end) ? dur(s.end - s.at) : '';
            return evRow('ev:' + s.id, u, icon, esc(s.label), (s.ok === false ? t('steps.fail') + ' · ' : '') + time, '',
                dl([['term', t('ev.tool'), esc(s.tool || '')], num(s.at) ? ['clock', t('ev.start'), hm(s.at)] : null, time ? ['timer', t('ev.took'), time] : null]));
        }).join('') + '</ol>';
    }

    // 關卡: the held gate's questions, each opening on its options; 去答 goes to the card in 對話.
    function gateInner(p, at, u, m) {
        var qs = (p.gate && p.gate.questions) || [];
        if (!qs.length) return empty('gt.empty');
        var links = [];
        qs.forEach(function (q) {
            var text = String(q.question || '') + ' ' + (Array.isArray(q.options) ? q.options : []).map(function (o) { return String((o && o.description) || ''); }).join(' ');
            (text.match(/\/station\/page\/[0-9A-Za-z-]+\/[^\s<>"')]+/g) || []).forEach(function (h) { if (links.indexOf(h) < 0) links.push(h); });
        });
        var plain = Array.isArray(p.gate.plain) && p.gate.plain.length
            ? '<div data-block="m-gate-plain">' + p.gate.plain.map(function (l) { return '<p class="m-gp">' + esc(l) + '</p>'; }).join('') + '</div>' : '';
        return (num(p.gate.until) ? '<p class="sc-left">' + ic('timer') + t('gc.left', { t: clock(p.gate.until - at) }) + '</p>' : '')
            + plain + '<ol class="ov-list">' + qs.map(function (q, qi) {
                var opts = Array.isArray(q.options) ? q.options : [];
                return evRow('gt:' + qi, u, ic('ask'), esc(q.question || ''), t('ask.opts', { n: opts.length }), '', '<ul class="gopt">' + optList(opts) + '</ul>');
            }).join('') + '</ol>' + (links.length ? '<p class="gt-links">' + links.map(function (h) { return '<a class="pg-link" href="' + esc(h) + '" target="_blank" rel="noopener">' + esc(h.split('/').pop()) + '</a>'; }).join('') + '</p>' : '') + (p.gate.page && links.indexOf(p.gate.page) < 0 ? '<a class="ghost" href="' + esc(p.gate.page) + '" target="_blank" rel="noopener">' + ic('out') + esc(p.gate.page.split('/').pop()) + '</a>' : '') + '<p class="ov-end"><a class="sc-btn" href="' + shash(m, p) + esc(p.id) + '/talk">' + t('home.go') + ic('chev') + '</a></p>';
    }

    function paneInner(p, pane, at, u, m) {
        if (pane === 'timeline') return overviewInner(p, m || {}, at, u);
        if (pane === 'plan') return planInner(p, m || {}, at, u);
        if (pane === 'dispatch') return dispatchInner(p, at, u, m);
        if (pane === 'events') return eventsInner(p, at, u);
        if (pane === 'gate') return gateInner(p, at, u, m);
        return cvInner(p, at, u);
    }

    // Why the computer a session lives on could not be read (loadChat).
    function peerNote(u) { return u.peer ? '<p class="note" role="status">' + esc(u.peer) + '</p>' : ''; }
    function goneHtml(back, u) {
        return '<div class="pg dt"><header class="ch-h">' + back + '<span></span><span></span></header>' + (u.peer ? peerNote(u) : '<div class="empty"><h2>' + t('chat.gone') + '</h2></div>') + '</div>';
    }

    // One session: its header, the TokenBar and the pane tabs on top, then the pane; 對話 keeps
    // the gate pin, the composer or the attach / idle card. No tab bar: it is a drill-down.
    function peerPre(m, machine) { return here(m, { machine: machine }) ? '' : '/station/peer/' + encodeURIComponent(machine); }
    function chatHtml(m, id, at, u, P, pane, machine) {
        var row = (m.tasks || []).concat(m.stopped || []).filter(function (x) { return x.id === id; })[0];
        // Until its phone.json arrives, the session's mobile.json row stands in.
        var p = P || (row ? Object.assign({}, row, { chat: row.last ? [row.last] : [], waiting: null, gate: null }) : null);
        var back = '<a class="bk" href="#/" aria-label="' + t('chat.back') + '">' + ic('back') + '</a>';
        if (!p) return goneHtml(back, u);
        if (p.state === 'gate' && !p.gate) p = Object.assign({}, p, { gate: (m.gates || []).filter(function (g) { return g.id === id; })[0] || null });
        var attached = p.attached && p.state !== 'gate' && p.state !== 'idle';
        var side = attached ? '<button type="button" class="give" data-act="detach">' + ic('laptop') + t('give') + '</button>'
            : p.state === 'idle' ? '<span class="ro">' + ic('eye') + t('ro') + '</span>' : '';
        var body;
        if (pane === 'talk') {
            var bottom = '';
            if (p.state === 'idle') {
                bottom = '<div class="idl" role="note"><h3><span class="ic-w">' + ic('kbd') + '</span>' + t('idle.title') + '</h3><p>' + t('idle.why') + '</p>'
                    + '<dl><dt>' + t('idle.give.t') + '</dt><dd>' + t('idle.give') + '</dd><dt>' + t('idle.wait.t') + '</dt><dd>' + t('idle.wait') + '</dd></dl></div>';
            } else if (p.state === 'holding' || attached) {
                bottom = composer(p, u);
            } else if (p.state === 'running' || p.state === 'background') {
                bottom = '<div class="att"><button type="button" class="cta" data-act="attach">' + ic('phone') + t('att.go') + '</button><p>'
                    + t(p.state === 'background' ? 'att.bg' : 'att.run') + '</p></div>';
            }
            body = (p.state === 'gate' && p.gate ? gpinHtml(p, at, u) : '')
                + '<div class="cv" data-block="m-detail-cv" role="log" aria-label="' + t('chat.log') + '">' + cvInner(p, at, u, peerPre(m, machine)) + '</div>'
                + (u.note ? '<p class="note" role="status">' + esc(u.note) + '</p>' : '') + bottom;
        } else {
            body = '<div class="ov" data-block="m-pane-' + pane + '" role="region" aria-label="' + t('pn.' + pane) + '">' + paneInner(p, pane, at, u, m) + '</div>';
        }
        return '<div class="pg dt" ' + SCREEN[attached ? 'attached' : p.state] + '><div class="dt-top" data-block="m-detail-head"><header class="ch-h dh' + (side ? ' sd' : '') + '">' + back
            + '<div class="dh-m"><p class="ch-t">' + esc(p.task) + '</p><p class="ch-m">' + avatar(p.project) + esc(p.project) + stwI(p.stage) + chip(p) + '</p></div>' + side
            + '<div class="tkb tkb-c" data-block="m-tokenbar">' + tokenInner(p, at, u) + '</div></header>' + panesNav(p, pane, m) + '</div>'
            + peerNote(u) + body + undoHtml(u) + (u.gate === p.id && p.gate ? askSheet(p, p.gate, u) : '') + '</div>';
    }

    // An unregistered session (design §1; Task 5): its own head — how it was started, RC, the computer,
    // busy or idle, its cwd — then 對話 or 事件 read from its transcript, and a foot saying it is read
    // only; with Remote Control on, the reply goes to the Claude app. Until its json arrives, its row
    // from mobile.json stands in.
    function unregHtml(m, r, at, u, P) {
        var row = (m.unregistered || []).concat((m.rc && m.rc.ended) || []).filter(function (x) { return x.id === r.id && (x.machine || m.host) === r.machine; })[0];
        var p = P || (row ? Object.assign({}, row, { chat: [], state: row.at ? 'ended' : row.status === 'busy' ? 'running' : 'idle', context: null, limits: null }) : null);
        var back = '<a class="bk" href="#/" aria-label="' + t('chat.back') + '">' + ic('back') + '</a>';
        if (!p) return goneHtml(back, u);
        var pane = r.pane === 'events' ? 'events' : 'talk';
        var to = '#/u/' + esc(r.machine) + '/' + esc(p.id) + '/';
        var via = VIA[p.entrypoint] || p.entrypoint || '';
        var stat = p.state === 'ended' ? '<span class="st">' + ic('check') + t('rc.ended') + '</span>'
            : p.state === 'running' ? '<span class="st run">' + ic('activity') + t('ur.busy') + '</span>' : '<span class="st idle">' + ic('pause') + t('ur.idle') + '</span>';
        var head = '<div class="dt-top" data-block="session-head-unregistered"><header class="ch-h">' + back + '<div><p class="ch-t">' + esc(p.name || p.task || lastDir(p.cwd) || p.id) + '</p><p class="ch-m">'
            + (via ? '<span class="ent">' + esc(via) + '</span>' : '')
            + (p.bridge ? '<span class="rc"><i class="dot live" aria-hidden="true"></i>RC<span class="vh">' + t('ur.rcSr') + '</span></span>' : '')
            + '<span class="mtag">' + ic('server') + esc(r.machine) + '</span>' + stat + '<span class="cwd">' + esc(p.cwd || '') + '</span></p></div><span></span></header>'
            + '<div class="tkb" data-block="m-tokenbar">' + tokenInner(p, at, u) + '</div>'
            + '<nav class="panes two" aria-label="' + t('pn.nav') + '"><a href="' + to + 'talk"' + (pane === 'talk' ? ' aria-current="page"' : '') + '>' + ic('msg') + '<span>' + t('pn.talk') + '</span></a>'
            + '<a href="' + to + 'events"' + (pane === 'events' ? ' aria-current="page"' : '') + '>' + ic('zap') + '<span>' + t('pn.events') + '</span></a></nav></div>';
        var body = pane === 'events'
            ? '<div class="ov" data-block="m-pane-events" role="region" aria-label="' + t('pn.events') + '">' + eventsInner(p, at, u) + '</div>'
            : '<div class="cv" role="log" aria-label="' + t('chat.log') + '" data-block="session-chat-unregistered"><p class="uwhy">' + ic('info') + '<span>' + t('ur.uwhy') + '</span></p>' + cvInner(p, at, u, peerPre(m, r.machine)) + '</div>';
        var foot = '<div class="ufoot" data-block="session-foot-unregistered"><p>' + ic('eye') + '<span>' + t(p.bridge ? 'ur.footRc' : 'ur.foot') + '</span></p>'
            + (p.bridge ? '<a class="ghost" href="https://claude.ai/code" target="_blank" rel="noopener">' + ic('out') + t('ur.app') + '</a>' : '') + '</div>';
        return '<div class="pg dt" data-block="m-unreg">' + head + peerNote(u) + body + foot + '</div>';
    }

    function optList(opts) {
        return opts.map(function (o) {
            var l = String((o && o.label) || '');
            var rec = REC.test(l);
            return '<li>' + ic('cc', rec ? '' : 'no') + '<span>' + esc(l.replace(REC, '')) + '</span>' + (rec ? '<span class="gq-rec">' + t('gate.rec') + '</span>' : '') + '</li>';
        }).join('');
    }

    // design 2026-11-08 §1-§3 on the phone: the stem split as gate-frame.js splits it (the task title
    // marks where the task ends, else the first \uff0c), and a description's lead up to the first
    // \uff1b or \u3002 with the rest folded behind 細節 past 60 characters.
    var STEM = /^(\S+) -> (\S+) \| (.+?) : (.+)$/;
    function stemParts(question, task) {
        var q = String(question || ''), m = STEM.exec(q);
        if (!m) return { from: '', to: '', project: '', task: '', decision: q };
        var rest = m[4], tt = String(task || ''), decision = '', at = rest.indexOf('\uff0c');
        if (tt && rest.indexOf(tt) === 0) {
            decision = rest.slice(tt.length).replace(/^\s*[\uff0c,\u2014-]\s*/, '');
            rest = tt;
        } else if (at >= 0) {
            decision = rest.slice(at + 1);
            rest = rest.slice(0, at);
        }
        return { from: m[1], to: m[2], project: m[3], task: rest, decision: decision };
    }
    function descParts(d) {
        var s = String(d || ''), i = s.search(/[\uff1b\u3002]/);
        var rest = i < 0 ? '' : s.slice(i + 1).trim();
        return { lead: i < 0 ? s : s.slice(0, i), rest: rest, fold: Array.from(rest).length > 60 };
    }
    function stemHtml(p) {
        var sep = '<span class="sep" aria-hidden="true">·</span>';
        var meta = p.from ? '<p class="gs-meta"><span class="gt-st" style="--c:var(--st-' + esc(p.from.toLowerCase()) + ')">' + esc(p.from) + '</span><span class="gs-arw" aria-label="' + t('gs.to') + '">→</span>'
            + '<span class="gt-st" style="--c:var(--st-' + esc(p.to.toLowerCase()) + ')">' + esc(p.to) + '</span>' + sep + '<span>' + esc(p.project) + '</span>'
            + (p.decision ? sep + '<span class="gs-tt">' + esc(p.task) + '</span>' : '') + '</p>' : '';
        return '<div class="gs-stem" data-block="gate-stem">' + meta + '<h3 class="gt-q" id="gc-stem">' + esc(p.decision || p.task) + '</h3></div>';
    }
    function optionHtml(q, qi, o, on, j) {
        var label = String((o && o.label) || ''), shown = label.replace(REC, ''), d = descParts(o && o.description), id = 'gc-d' + qi + '-' + j;
        var desc = o && o.description ? '<div class="gs-desc" data-block="gate-desc"><span class="opt-d">' + esc(d.lead) + '</span>'
            + (d.rest ? '<span class="opt-d gs-rest" id="' + id + '"' + (d.fold ? ' hidden' : '') + '>' + esc(d.rest) + '</span>' : '')
            + (d.fold ? '<button type="button" class="gs-dt" data-act="dt" data-dt="' + id + '" aria-expanded="false" aria-controls="' + id + '">' + t('gs.detail') + ic('chev') + '</button>' : '') + '</div>' : '';
        return '<div class="opt gs-o' + (shown !== label ? ' is-rec' : '') + '"><label class="gs-hit"><input type="' + (q.multiSelect ? 'checkbox' : 'radio') + '" name="q' + qi + '" value="' + esc(label) + '"' + (on ? ' checked' : '') + '>'
            + '<span class="rd" aria-hidden="true"></span><span class="opt-l">' + esc(shown) + (shown !== label ? '<span class="gq-rec">' + t('gate.rec') + '</span>' : '') + '</span></label>' + desc + '</div>';
    }

    // A finished stage (m-done-rows): the compact row — task and its USD, then stage · 完成 · project · time.
    function doneRow(x, m, dayTotal) {
        var st = x.kind === 'end' ? '<span class="end-s dn fin">' + ic('flag') + t('done.end') + '</span>'
            : stw(x.stage) + '<span class="end-s dn">' + ic('cc') + t('done.dn') + '</span>';
        var tag = here(m, x) ? 'a' : 'span';
        return '<div class="cr go' + (x.kind === 'end' ? ' fin' : '') + '"><' + tag + ' class="cr-a"' + (tag === 'a' ? ' href="/f/' + esc(x.id) + '/' + esc(x.stage || 'gate') + '"' : '') + '>'
            + '<span class="cr-b"><span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span><span class="usd">' + (x.kind === 'end' ? usd(x.usd) : usdIn(x.usd, dayTotal)) + '</span></span>'
            + '<span class="cr-2">' + st + '<span class="pj">' + esc(x.project) + '</span><time class="t-r">' + hm(x.at) + '</time></span></span>'
            + (tag === 'a' ? '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span>' : '') + '</' + tag + '></div>';
    }

    function doneScreen(m, at, u) {
        return '<div class="pg" data-block="m-done-a"><header class="ab hd"><div class="hd-r" data-block="m-done-head"><h1>' + t('done.title') + '</h1><span class="sp"></span>' + hostHtml(m, u) + '</div></header>'
            + doneHtml(m, at) + '</div>' + tabbar('done', m);
    }

    // Newest first as mobile.json sends it, under one sticky head per day.
    function doneHtml(M, now) {
        var done = M.done || [];
        if (!done.length) return '<div class="ha-body" data-block="m-done-rows"><div class="empty"><h2>' + t('done.empty') + '</h2></div></div>';
        var today = dayOf(now);
        var yday = dayOf(now - 864e5);
        var perDay = {};
        done.forEach(function (x) { if (x.kind !== 'end' && num(x.usd)) perDay[dayOf(x.at)] = (perDay[dayOf(x.at)] || 0) + x.usd; });
        var out = '';
        var open = null;
        done.forEach(function (x) {
            var day = dayOf(x.at);
            if (day !== open) {
                var d = new Date(x.at);
                var head = day === today ? t('done.today') + '<span class="n">' + t('done.upTo', { t: hm(now) }) + '</span>'
                    : day === yday ? t('done.yesterday') : (d.getMonth() + 1) + '/' + d.getDate();
                out += (open === null ? '' : '</div>') + '<p class="gh">' + ic('calclock') + head + '</p><div class="cl">';
                open = day;
            }
            out += doneRow(x, M, perDay[day]);
        });
        return '<div class="ha-body" data-block="m-done-rows">' + out + '</div></div>';
    }

    // Pairing (design §5): the camera with 取消 and tap-to-focus (m-pair-camera), or, with no camera or
    // after 輸入配對碼, the 8-cell code page (m-pair-code). The video goes into .pcam-tap (scan()).
    function pairHtml(ui) {
        var u = ui || {};
        if (u.manual || !u.camera) return codeHtml(u);
        return '<div class="pcam" data-block="m-pair-camera"><button type="button" class="pcam-tap" data-action="focus" aria-label="' + t('pair.focus') + '"></button>'
            + '<div class="vf" role="img" aria-label="' + t('pair.frame') + '"><i></i><i></i><i></i><i></i><span class="scan"></span></div>'
            + '<span class="pcam-ret" hidden><span></span></span>'
            + '<div class="pcam-top"><h2>' + t('pair.title') + '</h2><p>' + t('pair.where') + '</p></div>'
            + '<button type="button" class="pcam-bk" data-action="cancel-pair" aria-label="' + t('pair.cancelAria') + '">' + ic('x') + t('pair.cancel') + '</button>'
            + '<div class="pcam-bot"><p class="pcam-cap"></p><div class="pcam-acts"><button type="button" class="ghost" data-act="manual">' + ic('kbd', 'g24') + t('pair.type') + '</button></div></div></div>';
    }
    function codeHtml(u) {
        var back = u.camera ? '<button type="button" class="pcode-bk" data-act="scan">' + ic('back') + t('pair.scan') + '</button>'
            : '<button type="button" class="pcode-bk" data-action="cancel-pair" aria-label="' + t('pair.cancelAria') + '">' + ic('back') + t('pair.cancel') + '</button>';
        var cells = '';
        for (var i = 0; i < 8; i++) cells += '<i></i>';
        var bad = u.say && u.say !== t('pair.busy');
        return '<div class="pg pcode" data-block="m-pair-code"><header class="pcode-h">' + back + '</header><div class="pcode-b"><h2>' + t('pair.type') + '</h2><p>' + t('pair.whereType') + '</p>'
            + '<form class="pcode-f" data-pair-form="1"><label for="pcode-in">' + t('pair.code') + '</label><div class="pcode-box' + (bad ? ' bad' : '') + '">'
            + '<input id="pcode-in" class="pcode-in" name="code" autocapitalize="characters" autocomplete="one-time-code" maxlength="8" aria-describedby="pcode-err">'
            + '<span class="pcode-cells" aria-hidden="true">' + cells + '</span></div>'
            + '<p class="pcode-err" id="pcode-err" role="alert">' + (u.say ? esc(u.say) : '') + '</p><button type="submit" class="cta" data-action="pair">' + t('pair.go') + '</button></form></div></div>';
    }

    // The station cannot be reached (m-offline): the Tailscale badge, then 重試 and 重新配對.
    function offHtml(host) {
        return '<div class="pg ofl" data-block="m-offline"><header class="ab hd"><div class="hd-r"><h1>' + t('home.title') + '</h1><span class="sp"></span>'
            + '<span class="tsx" role="status"><i class="dot"></i>' + t('off.badge') + '</span></div></header>'
            + '<div class="ofl-b"><div class="mo"><h2>' + ic('wifioff') + '<span>' + t('off.title', { host: esc(host || t('host.station')) }) + '</span></h2><p>' + t('off.hint') + '</p></div></div><span class="sp"></span>'
            + '<div class="ofl-acts"><button type="button" class="cta" data-act="retry">' + ic('refresh', 'g24') + t('off.retry') + '</button>'
            + '<button type="button" class="ghost" data-act="repair">' + t('off.repair') + '</button></div></div>';
    }

    // A tap on the camera (design §5): one single-shot focus at the tapped point (0..1), then back to
    // continuous. A camera that cannot single-shot is left alone: null, and nothing is called.
    function focusAt(track, x, y) {
        var caps = track && track.getCapabilities ? track.getCapabilities() : null;
        var modes = (caps && caps.focusMode) || [];
        if (modes.indexOf('single-shot') < 0 || !track.applyConstraints) return null;
        var one = { focusMode: 'single-shot' };
        if (caps.pointsOfInterest) one.pointsOfInterest = [{ x: x, y: y }];
        return Promise.resolve(track.applyConstraints({ advanced: [one] })).then(function () {
            if (modes.indexOf('continuous') >= 0) return track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
        });
    }

    // What #app holds: m-pair-camera / m-pair-code, m-offline, a tab view (Session, 等你, 完成, RC) with the tab bar under it
    // (and the 測站 sheet over it), or one session's screen drawn from its phone.json `P`.
    function screen(M, R, now, ui, P) {
        var u = ui || {};
        if (u.mode === 'pair') return pairHtml(u);
        if (u.mode === 'off') return offHtml(u.host);
        var m = M || {};
        var r = R || parseRoute('');
        if (M === null && u.mode === 'app' && r.view !== 'chat' && r.view !== 'unreg') return skelHtml();
        var at = num(now) ? now : Date.now();
        if (r.view === 'chat') return chatHtml(m, r.id, at, u, P, r.pane || 'talk', r.machine);
        if (r.view === 'unreg') return unregHtml(m, r, at, u, P);
        var v = Object.assign({}, u, { pick: r.pick || null, acct: r.acct || null });
        var sheet = u.sheet ? sheetHtml(m, at, v) : '';
        if (r.view === 'done') return doneScreen(m, at, v) + sheet;
        if (r.view === 'ask') return askHtml(m, at, v) + sheet;
        if (r.view === 'rc') return rcHtml(m, at, v) + sheet;
        return homeHtml(m, at, v) + sheet;
    }

    // Voice fills the field and never sends; in a gate card it ticks 自己寫 first.
    function listen(win, btn, boxId, said, ended) {
        var SR = win.SpeechRecognition || win.webkitSpeechRecognition;
        var box = win.document.getElementById(boxId);
        if (!SR || !box) return null;
        var opt = btn.closest && btn.closest('.opt');
        var other = opt ? opt.querySelector('input[value="__other"]') : null;
        if (other) other.checked = true;
        var base = box.value ? box.value.replace(/\s*$/, ' ') : '';
        var failed = false;
        var rec = new SR();
        rec.lang = 'zh-TW';
        rec.interimResults = true;
        rec.continuous = true;
        btn.classList.add('on');
        said(t('mic.on'));
        rec.onresult = function (e) {
            var fin = '';
            var mid = '';
            for (var i = 0; i < e.results.length; i++) {
                if (e.results[i].isFinal) fin += e.results[i][0].transcript; else mid += e.results[i][0].transcript;
            }
            box.value = base + fin + mid;
            box.classList.toggle('interim', Boolean(mid));
            // The page's own input listener keeps the draft and the send button.
            if (win.Event) box.dispatchEvent(new win.Event('input', { bubbles: true }));
        };
        rec.onerror = function (e) {
            failed = true;
            said(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? t('mic.denied') : t('mic.missed'));
        };
        rec.onend = function () {
            btn.classList.remove('on');
            box.classList.remove('interim');
            if (!failed) said(box.value.trim() ? t('mic.done') : '');
            ended();
        };
        rec.start();
        return rec;
    }

    function pickLang(win) {
        var saved = null;
        try { saved = win.localStorage.getItem('station.lang'); } catch (e) { saved = null; }
        if (saved === 'zh' || saved === 'en') return saved;
        return /^zh/i.test(String((win.navigator && win.navigator.language) || '')) ? 'zh' : 'en';
    }

    // What the desktop card lists the phone as: the model Android names, or
    // the platform when Chrome's reduced user agent says only `K`.
    function deviceName(ua) {
        var s = String(ua || '');
        var m = /Android[^;)]*;\s*([^;)]+)/.exec(s);
        if (m && m[1].trim() !== 'K' && m[1].trim() !== 'wv') return m[1].trim().slice(0, 40);
        m = /iPhone|iPad|Android/.exec(s);
        return m ? m[0] : 'phone';
    }

    // A list screen cut into what a refresh compares (Task 4, refreshing in place): its header, its
    // scrolling body with every row left as a slot, its tab bar, the rest of the page, and each row's
    // html by its data-row key. null when the html is not a list screen. A key seen twice stays inline.
    function divEnd(h, from) {
        var re = /<(\/?)div\b/g, depth = 1, x;
        re.lastIndex = from;
        while ((x = re.exec(h))) { depth += x[1] ? -1 : 1; if (!depth) return x.index; }
        return -1;
    }
    function cut(html) {
        var h = String(html || '');
        var hd = /<header class="ab[^"]*">[\s\S]*?<\/header>/.exec(h);
        var bo = /<div class="ha-body"[^>]*>/.exec(h);
        var tb = /<nav class="tabbar"[\s\S]*?<\/nav>/.exec(h);
        if (!hd || !bo || !tb || !(hd.index < bo.index && bo.index < tb.index)) return null;
        var from = bo.index + bo[0].length;
        var to = divEnd(h, from);
        if (to < 0) return null;
        var inner = h.slice(from, to);
        var rows = {};
        var body = '';
        var at = 0;
        var re = /<div [^>]*data-row="([^"]*)"[^>]*>/g, m;
        while ((m = re.exec(inner))) {
            var end = divEnd(inner, re.lastIndex);
            if (end < 0) return null;
            end += 6;
            var k = m[1];
            var row = inner.slice(m.index, end);
            body += inner.slice(at, m.index) + (rows[k] === undefined ? '<i data-slot="' + k + '"></i>' : row);
            if (rows[k] === undefined) rows[k] = row;
            at = end;
            re.lastIndex = end;
        }
        body += inner.slice(at);
        return {
            head: hd[0], body: body, tabs: tb[0], rows: rows,
            rest: h.slice(0, hd.index) + '<header>' + h.slice(hd.index + hd[0].length, from) + '<body>' + h.slice(to, tb.index) + '<nav>' + h.slice(tb.index + tb[0].length),
        };
    }
    // The screens a poll refreshes in place.
    var LISTS = { home: true, ask: true, rc: true };

    // A session's phone.json less its read time, so an unchanged one compares equal.
    function sameKey(p) { return JSON.stringify(Object.assign({}, p, { at: 0 })); }

    function boot(win) {
        var d = win.document;
        var app = d.getElementById('app');
        setLang(pickLang(win));
        if (d.documentElement) d.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
        if (d.body && d.body.insertAdjacentHTML) d.body.insertAdjacentHTML('afterbegin', SPRITE);
        var camera = Boolean(win.navigator && win.navigator.mediaDevices && win.navigator.mediaDevices.getUserMedia);
        // The app's own ui lives across pair-error and back, so a draft survives a lost station.
        var APP = { mode: 'app', mic: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition), draft: '', open: {}, note: '', sheet: false, photos: [], over: false, lim: false };
        var st = { M: null, P: null, ui: APP, loading: false, chatLoading: false, tried: null, stream: null, rec: null, gone: null };
        function store(k, v) {
            try {
                if (v === undefined) return win.localStorage.getItem(k);
                win.localStorage.setItem(k, v);
            } catch (e) { /* private mode: nothing kept */ }
            return null;
        }
        function route() { return parseRoute(win.location.hash); }
        // A session on another computer is read and acted on through this station (Task 5).
        function via(R) { return R && R.machine && st.M && R.machine !== st.M.host ? '/station/peer/' + encodeURIComponent(R.machine) : ''; }
        function talking(R) { return R.view === 'chat' || R.view === 'unreg'; }
        function post(url, fields) {
            return win.fetch(via(route()) + url, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new win.URLSearchParams(fields).toString() });
        }
        function upUrl(file, p) {
            var ext = (String(file.type || '').split('/')[1] || 'png').replace(/[^a-z0-9]/g, '');
            return via(route()) + '/phone/upload?root=' + encodeURIComponent(p.root) + '&id=' + encodeURIComponent(p.id) + '&ext=' + encodeURIComponent(ext);
        }
        function refused(code, text) {
            var bad = new Error(refusal(code, text));
            bad.refused = true;
            return bad;
        }
        // A photo goes up raw, not through post(): the station answers the saved file's path.
        function upload(file, p) {
            return win.fetch(upUrl(file, p), { method: 'POST', credentials: 'same-origin', headers: { 'content-type': file.type }, body: file })
                .then(function (r) { return r.text().then(function (text) { if (!r.ok) throw refused(r.status, text); return String(text).trim(); }); });
        }
        // The same with its progress, 0 to 1, where XMLHttpRequest can report it.
        function push(blob, p, prog) {
            if (!win.XMLHttpRequest) return upload(blob, p);
            return new Promise(function (ok, no) {
                var x = new win.XMLHttpRequest();
                x.open('POST', upUrl(blob, p));
                x.setRequestHeader('content-type', blob.type);
                x.upload.onprogress = function (e) { if (e.lengthComputable && e.total) prog(e.loaded / e.total); };
                x.onload = function () {
                    var text = String(x.responseText || '').trim();
                    if (x.status >= 200 && x.status < 300) ok(text); else no(refused(x.status, text));
                };
                x.onerror = function () { no(new Error('network')); };
                x.send(blob);
            });
        }
        var seq = 0;
        // Only #ph-box, the send button and the hint: the field keeps its focus, its text and its mic.
        function strip() {
            var box = d.getElementById('ph-box');
            if (box) box.innerHTML = photosHtml(st.ui);
            var p = current();
            var send = d.querySelector ? d.querySelector('#composer .send') : null;
            if (send && p) send.disabled = !canSend(p, st.ui);
            var line = d.querySelector ? d.querySelector('#composer .cmp-hint') : null;
            if (line && p && !st.rec) line.innerHTML = hintOf(p, st.ui);
        }
        function drop(key) {
            st.ui.photos = st.ui.photos.filter(function (x) {
                if (x.key !== key) return true;
                if (x.url && win.URL && win.URL.revokeObjectURL) win.URL.revokeObjectURL(x.url);
                return false;
            });
        }
        // Up to PH_MAX in the strip; past that the rest are named in the hint, not added.
        function pick(files, p, input) {
            var room = PH_MAX - st.ui.photos.length;
            st.ui.over = files.length > room;
            files.slice(0, Math.max(0, room)).forEach(function (file) {
                var x = { key: 'ph' + (++seq), url: win.URL && win.URL.createObjectURL ? win.URL.createObjectURL(file) : '', pct: 0, path: null };
                st.ui.photos.push(x);
                shrink(win, file).then(function (blob) {
                    return push(blob, p, function (f) { x.pct = Math.min(99, Math.round(f * 100)); strip(); });
                }).then(function (where) {
                    x.path = where;
                    x.pct = 100;
                    strip();
                }).catch(function (err) {
                    drop(x.key);
                    st.ui.note = err && err.refused ? err.message : t('gate.failed');
                    draw();
                });
            });
            if (input) input.value = '';
            strip();
        }
        function rethrow(e) { win.setTimeout(function () { throw e; }); }
        function pairUi(extra) {
            var u = { mode: 'pair', camera: camera, manual: !camera, say: '' };
            for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) u[k] = extra[k];
            return u;
        }
        function offline() { st.ui = { mode: 'off', host: store('station.m.host') }; draw(); }
        function stopScan() {
            if (!st.stream) return;
            st.stream.getTracks().forEach(function (k) { k.stop(); });
            st.stream = null;
        }
        // BarcodeDetector where the browser has it; else the vendored jsQR (iOS Safari), loaded once from the
        // station before the phone is paired. Resolves a function (video) -> Promise of the raw strings found,
        // rejects when the decoder cannot be had, and the typed code is what is left.
        function reader(v) {
            if (win.BarcodeDetector) {
                var det = new win.BarcodeDetector({ formats: ['qr_code'] });
                return Promise.resolve(function () { return det.detect(v).then(function (codes) { return (codes || []).map(function (c) { return c.rawValue; }); }); });
            }
            return new Promise(function (ok, no) {
                if (win.jsQR) return ok();
                var s = d.createElement('script');
                s.src = '/station/vendor/jsqr.js';
                s.onload = function () { return win.jsQR ? ok() : no(new Error('jsQR missing')); };
                s.onerror = function () { no(new Error('jsQR did not load')); };
                (d.head || d.body).appendChild(s);
            }).then(function () {
                var cv = d.createElement('canvas');
                return function () {
                    var w = v.videoWidth || 0, h = v.videoHeight || 0;
                    if (!w || !h) return Promise.resolve([]);
                    cv.width = Math.min(w, 480);
                    cv.height = Math.round(h * cv.width / w);
                    var cx = cv.getContext('2d');
                    cx.drawImage(v, 0, 0, cv.width, cv.height);
                    var img = cx.getImageData(0, 0, cv.width, cv.height);
                    var hit = win.jsQR(img.data, img.width, img.height);
                    return Promise.resolve(hit && hit.data ? [hit.data] : []);
                };
            });
        }
        // The camera in .pcam-tap, read by BarcodeDetector every 300 ms until a pairing url turns up;
        // refused or absent, the typed code instead. 點畫面重新對焦 shows only on a camera that can.
        function scan() {
            var box = d.querySelector ? d.querySelector('.pcam-tap') : null;
            if (!box || st.stream || !st.ui.camera || st.ui.manual) return;
            win.navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (stream) {
                st.stream = stream;
                var v = d.createElement('video');
                v.setAttribute('playsinline', '');
                v.muted = true;
                v.srcObject = stream;
                box.insertBefore(v, box.firstChild);
                v.play();
                var tr = stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
                var caps = tr && tr.getCapabilities ? tr.getCapabilities() : null;
                var cap = d.querySelector('.pcam-cap');
                if (cap && caps && (caps.focusMode || []).indexOf('single-shot') >= 0) cap.textContent = t('pair.focus');
                reader(v).then(function (read) {
                    (function tick() {
                        if (!st.stream) return;
                        read().then(function (raws) {
                            var hit = null;
                            (raws || []).forEach(function (raw) { hit = hit || codeIn(raw); });
                            if (hit) { stopScan(); pairWith(hit); } else win.setTimeout(tick, 300);
                        }, function () { win.setTimeout(tick, 300); });
                    }());
                }, function () { stopScan(); st.ui = pairUi({ camera: false, manual: true }); draw(); });
            }, function () { st.ui = pairUi({ camera: false, manual: true }); draw(); });
        }
        // The session the chat route names: its phone.json, else its mobile.json row.
        function current() {
            var id = route().id;
            if (st.P && st.P.id === id) return st.P;
            return ((st.M && st.M.tasks) || []).concat((st.M && st.M.stopped) || []).filter(function (x) { return x.id === id; })[0] || null;
        }
        function cv() { return d.querySelector ? d.querySelector('.cv') : null; }
        function toEnd() { var c = cv(); if (c) c.scrollTop = c.scrollHeight; }
        // The question being asked, so a new gate in the same session does not open already expanded.
        function gateKey(p) {
            var g = p && p.state === 'gate' ? p.gate || ((st.M && st.M.gates) || []).filter(function (x) { return x.id === p.id; })[0] : null;
            var q = g && (g.questions || [])[0];
            return q ? g.until + '|' + q.question : '';
        }
        // The report rows the user opened, put back after .cv is written again.
        function keepOpen(c) {
            var opened = {};
            Array.prototype.forEach.call(c.querySelectorAll ? c.querySelectorAll('details[open]') : [], function (x) { opened[x.getAttribute('data-k')] = 1; });
            return function (to) {
                Array.prototype.forEach.call(to && to.querySelectorAll ? to.querySelectorAll('details') : [], function (x) { if (opened[x.getAttribute('data-k')]) x.setAttribute('open', ''); });
            };
        }
        // The one 標記 line the marks own in question 1's own box, as the desktop gate page writes it
        // (assets/station/gate-frame.js markLine); the reader's other lines stay, and no marks removes the line.
        function markText(text, list) {
            var lines = String(text || '').split('\n'), at = -1, head = t('dg.marked');
            var line = list.length ? head + list.map(function (m) { return m.id + '「' + m.label + '」'; }).join('、') : null;
            lines.forEach(function (l, i) { if (at < 0 && (l.indexOf('標記：') === 0 || l.indexOf('Marked: ') === 0)) at = i; });
            if (at >= 0 && line === null) lines.splice(at, 1);
            else if (at >= 0) lines[at] = line;
            else if (line !== null) return text + (text && !/\n$/.test(text) ? '\n' : '') + line;
            return lines.join('\n');
        }
        function writeMarks(list) {
            var own = d.querySelector ? d.querySelector('#gc-own0') : null;
            if (!own) return;
            own.value = markText(own.value, list);
            typed({ target: own, type: 'input' });
            gateChanged({ target: own });
        }
        // After .cv is written: the figures over the gate card drawn, with the nodes this gate had marked put back.
        function drawDiagrams() {
            var dg = DG(), root = d.querySelector ? d.querySelector('.gc-dg') : null;
            if (!dg || !root) return;
            var marks = st.ui.marks || [];
            dg.draw(root, { mark: true, marked: marks, onMark: function (list) { st.ui.marks = list; writeMarks(list); } });
            if (marks.length) writeMarks(marks);
        }
        function draw() {
            stopScan();
            if (st.rec) st.rec.stop();
            var R = route(), c = cv();
            // Rows are kept only while the same session stays on screen.
            var keep = c && R.view === 'chat' && st.shown === R.id ? keepOpen(c) : null;
            var gk = gateKey(R.view === 'chat' ? current() : null);
            if (gk !== st.gk) { st.ui.pin = false; st.ui.marks = []; st.gk = gk; }
            var html = screen(st.M, R, Date.now(), st.ui, talking(R) && st.P && st.P.id === R.id ? st.P : null);
            app.innerHTML = html;
            st.cut = LISTS[R.view] ? cut(html) : null;
            st.listed = st.cut ? listKey(R) : null;
            st.shown = R.view === 'chat' ? R.id : null;
            if (keep) keep(cv());
            drawDiagrams();
            if (st.ui.mode === 'pair') scan();
            if (talking(R) && R.pane === 'talk') toEnd();
        }
        // What a list screen's refresh must match to write in place: the screen, the computer picked,
        // the sheet open or shut, the language. Anything else changing draws the page whole.
        function listKey(R) { return [R.view, R.pick || '', st.ui.sheet ? 1 : 0, lang].join('|'); }
        function swap(sel, html) { var el = d.querySelector ? d.querySelector(sel) : null; if (el) el.outerHTML = html; }
        // The list's own element stays, so its scroll does; its rows are written again around the
        // nodes of the ones that did not change, which are put back as they were.
        function refill(body, next) {
            var top = body.scrollTop;
            var old = {};
            Array.prototype.forEach.call(body.querySelectorAll('[data-row]'), function (el) { old[el.getAttribute('data-row')] = el; });
            body.innerHTML = next.body;
            Array.prototype.forEach.call(body.querySelectorAll('[data-slot]'), function (slot) {
                var k = slot.getAttribute('data-slot');
                if (old[k] && st.cut.rows[k] === next.rows[k]) slot.replaceWith(old[k]);
                else slot.outerHTML = next.rows[k];
            });
            body.scrollTop = top;
        }
        // mobile.json read again on a list screen (the user's 2026-10-29 ask: a refresh must not reset
        // the scroll): only what changed is written — the header and its counts, the tab bar and its
        // badge, a row — and a row that did not change keeps its node. Anything else draws whole.
        function patchList() {
            // The answer sheet or the undo toast is up: what is picked, and the count, stay as they are.
            if (st.ui.gate || st.ui.undo) return;
            var R = route();
            var body = d.querySelector ? d.querySelector('.ha-body') : null;
            if (!body || !st.cut || st.listed !== listKey(R) || st.ui.mode !== 'app') return draw();
            var next = cut(screen(st.M, R, Date.now(), st.ui, null));
            if (!next || next.rest !== st.cut.rest) return draw();
            if (next.head !== st.cut.head) swap('header.ab', next.head);
            if (next.tabs !== st.cut.tabs) swap('.tabbar', next.tabs);
            if (next.body !== st.cut.body) refill(body, next);
            else {
                Object.keys(next.rows).forEach(function (k) {
                    if (next.rows[k] === st.cut.rows[k]) return;
                    var el = body.querySelector('[data-row="' + k + '"]');
                    if (el) el.outerHTML = next.rows[k];
                });
            }
            st.cut = next;
        }
        // The pane's own contents and the TokenBar, never the composer: what is typed, picked or said stays.
        function pv() { return d.querySelector ? d.querySelector('.cv') || d.querySelector('.ov') : null; }
        function patch() {
            var c = pv();
            if (!c) return draw();
            var R = route();
            var at = Date.now();
            var talk = !R.pane || R.pane === 'talk';
            var end = c.scrollHeight - c.scrollTop - c.clientHeight < 48;
            var keep = keepOpen(c);
            c.innerHTML = talk ? cvInner(st.P, at, st.ui, peerPre(st.M, R.machine)) : paneInner(st.P, R.pane, at, st.ui, st.M);
            keep(c);
            if (talk) drawDiagrams();
            var tk = d.querySelector('.tkb');
            if (tk) tk.innerHTML = tokenInner(st.P, at, st.ui);
            if (end && talk) toEnd();
        }
        // A gate card is never redrawn while its gate stands, so what is
        // picked, typed or said stays; a new reply patches only .cv while the
        // state, the attach and the queued message are the same.
        function refresh(before, P) {
            st.P = P;
            if (!before || before.id !== P.id) return draw();
            if (sameKey(before) === sameKey(P)) return;
            if (st.ui.gate === P.id && P.state === 'gate' && P.gate) return;
            if (route().view === 'unreg') return draw();
            if (gateKey(before) !== gateKey(P)) return draw();
            if (before.state === 'gate' && P.state === 'gate' && before.gate && P.gate && before.gate.until === P.gate.until) return;
            if (before.state === P.state && before.attached === P.attached && JSON.stringify(before.waiting) === JSON.stringify(P.waiting)) return patch();
            draw();
        }
        function pairWith(code) {
            st.ui = pairUi({ manual: true, say: t('pair.busy') });
            draw();
            post('/station/remote/pair', { code: code, name: deviceName(win.navigator && win.navigator.userAgent) }).then(function (r) {
                if (r.status === 201) {
                    st.ui = APP;
                    win.location.hash = '#/';
                    return load();
                }
                return r.text().then(function (text) { st.ui = pairUi({ manual: true, say: t('pair.refused', { code: r.status, why: String(text || '').trim() }) }); draw(); });
            }, function () { st.ui = pairUi({ manual: true, say: t('pair.failed') }); draw(); });
        }
        // 401 is an unpaired phone; anything else that is not a 2xx, or no
        // whole reply at all, is a station this phone cannot reach. Only the
        // request is judged so: a drawing error is a bug, thrown where the
        // console shows it, never a pair-error screen.
        var UNPAIRED = {};
        var GONE = {};
        function load() {
            st.loading = true;
            return win.fetch('/station/mobile.json', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
                if (r.status === 401) return UNPAIRED;
                if (!r.ok) throw new Error(String(r.status));
                return r.json();
            }).then(function (M) {
                st.loading = false;
                if (M === UNPAIRED) {
                    var R = route();
                    if (R.pair && st.tried !== R.pair) { st.tried = R.pair; return pairWith(R.pair); }
                    st.ui = pairUi({});
                    return draw();
                }
                st.M = M;
                st.ui = APP;
                if (M && M.host) store('station.m.host', String(M.host));
                if (talking(route())) return loadChat();
                patchList();
            }, function () {
                st.loading = false;
                offline();
            }).then(null, rethrow);
        }
        // Through /station/peer/ a 403, 404 or 502 is that computer unread (unreachable, kicked, refusing
        // this station's token), not this station lost nor the session gone: a note names it, the head stays.
        // Drawn once a reason, as GONE is, so a poll does not take the composer's focus.
        function unread(id, why) {
            if (st.ui.mode !== 'app' || route().id !== id || st.ui.peer === why) return null;
            st.ui.peer = why;
            return draw();
        }
        function loadChat() {
            var R0 = route(); var id = R0.id;
            if (!id) return null;
            var peer = via(R0);
            st.chatLoading = true;
            return win.fetch(peer + (R0.view === 'unreg' ? '/station/unreg.json?id=' : '/station/phone.json?id=') + encodeURIComponent(id), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
                if (r.status === 401) return UNPAIRED;
                if (peer && (r.status === 403 || r.status === 404 || r.status === 502)) {
                    return r.text().then(function (text) { return { unread: t('peer.unread', { name: R0.machine, code: r.status, why: String(text || '').trim() }) }; });
                }
                if (r.status === 404) return GONE;
                if (!r.ok) throw new Error(String(r.status));
                return r.json();
            }).then(function (P) {
                st.chatLoading = false;
                if (P === UNPAIRED) { st.ui = pairUi({}); return draw(); }
                if (P && peer && typeof P.unread === 'string') return unread(id, P.unread);
                if (st.ui.mode !== 'app' || route().id !== id) return null;
                // Gone is drawn once: a redraw every read would take the composer's focus.
                if (P === GONE) {
                    if (st.gone === id) return null;
                    st.gone = id;
                    st.P = null;
                    return draw();
                }
                st.gone = null;
                if (R0.machine && !P.machine) P.machine = R0.machine;
                if (st.ui.peer) { st.ui.peer = ''; st.P = P; return draw(); }
                return refresh(st.P && st.P.id === id ? st.P : null, P);
            }, function () {
                st.chatLoading = false;
                if (peer) return unread(id, t('peer.lost', { name: R0.machine }));
                offline();
            }).then(null, rethrow);
        }
        // A refusal or a lost station says so under the conversation; `undo` gives back what the
        // caller took out of the page before sending.
        function act(url, fields, done, undo) {
            st.ui.note = '';
            return post(url, fields).then(function (r) {
                if (r.ok) { if (done) done(); return talking(route()) ? loadChat() : load(); }
                return r.text().then(function (text) { if (undo) undo(); st.ui.note = refusal(r.status, text); draw(); });
            }, function () { if (undo) undo(); st.ui.note = t('gate.failed'); draw(); });
        }
        // phone.json first: a conversation never reads mobile.json again, so
        // its gates still hold the gate before this one for the same session.
        function gateOf(id) {
            var p = st.P && st.P.id === id && st.P.gate ? st.P : null;
            if (p) return { id: p.id, root: p.root, task: p.task, questions: p.gate.questions };
            return ((st.M && st.M.gates) || []).filter(function (x) { return x.id === id; })[0] || null;
        }
        // 送出答案 (design §2, m-undo): checked as before, then held for UNDO_S seconds under the toast;
        // 復原 inside them opens the sheet again and nothing is sent. A refusal or a lost station opens
        // the sheet again with the reason on its one line.
        var UNDO_S = 5;
        function answer(f) {
            var say = f.querySelector('.gc-st');
            var g = gateOf(f.getAttribute('data-id'));
            if (!g) { say.textContent = t('gate.gone'); return; }
            var got = collect(f.querySelectorAll('input,textarea'), (g.questions || []).length);
            var answers = answersOf(g.questions, got.picks, got.others);
            if (!answers) { say.textContent = t('gate.needAll'); return; }
            var keys = Object.keys(answers);
            var h = { g: g, answers: answers, left: UNDO_S, timer: null };
            // Only one answer is held: an earlier one still inside its five seconds goes out now.
            var prev = st.held;
            if (prev) { if (win.clearTimeout) win.clearTimeout(prev.timer); send(prev); }
            st.held = h;
            st.ui.gate = null;
            st.ui.undo = { label: keys.length === 1 ? String(answers[keys[0]]) : t('undo.many', { n: keys.length }), task: g.task || '', s: UNDO_S };
            draw();
            (function tick() {
                h.timer = win.setTimeout(function () {
                    if (st.held !== h) return;
                    h.left -= 1;
                    if (h.left > 0) {
                        if (st.ui.undo) st.ui.undo.s = h.left;
                        var s = d.querySelector ? d.querySelector('.ut .ut-s') : null;
                        if (s) s.textContent = t('undo.s', { n: h.left });
                        tick();
                        return;
                    }
                    st.held = null;
                    st.ui.undo = null;
                    send(h);
                }, 1000);
            }());
        }
        function reopen(g, why) {
            st.ui.gate = g.id;
            draw();
            var line = d.querySelector ? d.querySelector('#gate-card .gc-st') : null;
            if (line) line.textContent = why;
        }
        function send(h) {
            var g = h.g;
            post('/answer', { root: g.root, id: g.id, answers: JSON.stringify(h.answers) }).then(function (r) {
                if (r.status === 201) { draw(); return talking(route()) ? loadChat() : load(); }
                return r.text().then(function (text) { reopen(g, t('gate.refused', { code: r.status, why: String(text || '').trim() })); });
            }, function () { reopen(g, t('gate.failed')); });
        }
        // The text, then one [圖片] line per photo; nothing goes while a photo is still uploading.
        function say(f) {
            var p = current();
            var box = f.querySelector('textarea');
            var text = String((box && box.value) || '').trim();
            var list = st.ui.photos || [];
            if (!p || (!text && !list.length) || pending(st.ui) >= 0) return;
            var body = [text].concat(list.map(function (x) { return '[圖片] ' + x.path; })).filter(Boolean).join('\n');
            // Out of the field the moment it is queued, so no redraw can put it back; a refusal or a
            // lost station gives it back in front of whatever was typed since.
            st.ui.draft = '';
            if (box) box.value = '';
            act('/phone/say', { root: p.root, id: p.id, text: body }, function () {
                list.forEach(function (x) { drop(x.key); });
                st.ui.over = false;
                st.P = null;
            }, function () {
                st.ui.draft = st.ui.draft ? text + '\n' + st.ui.draft : text;
            });
        }
        d.addEventListener('submit', function (e) {
            var f = e.target;
            if (!f || !f.getAttribute) return;
            if (f.id === 'gate-card') { e.preventDefault(); answer(f); return; }
            if (f.id === 'composer') { e.preventDefault(); say(f); return; }
            if (f.getAttribute('data-peer-form') !== null) {
                e.preventDefault();
                var pin = f.querySelector('input');
                var pc = codeIn(pin ? pin.value : '');
                if (!pc) { st.ui.note = t('pair.bad'); draw(); return; }
                post('/station/peers/pair', { dnsName: f.getAttribute('data-peer-form'), code: pc }).then(function (r) {
                    return r.text().then(function (text) {
                        st.ui.note = r.status === 201 ? t('mm.paired') : t('pair.refused', { code: r.status, why: String(text || '').trim() });
                        return load();
                    });
                }, function () { st.ui.note = t('pair.failed'); draw(); });
                return;
            }
            if (f.getAttribute('data-pair-form') !== null) {
                e.preventDefault();
                var input = f.querySelector('input');
                var code = codeIn(input ? input.value : '');
                if (code) pairWith(code);
                else { st.ui = pairUi({ manual: true, say: t('pair.bad') }); draw(); }
            }
        });
        function pinToggle(el) {
            st.ui.pin = !st.ui.pin;
            var pin = el.closest('.gpin');
            if (pin && pin.classList) pin.classList.toggle('open', st.ui.pin);
            el.setAttribute('aria-expanded', st.ui.pin ? 'true' : 'false');
        }
        d.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && (st.ui.sheet || st.ui.gate)) { st.ui.sheet = false; st.ui.gate = null; draw(); return; }
            var el = e.target && e.target.closest ? e.target.closest('[data-act=gpin]') : null;
            if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            pinToggle(el);
        });
        d.addEventListener('click', function (e) {
            var el = e.target && e.target.closest ? e.target.closest('[data-act],[data-mic],[data-action]') : null;
            if (!el) return;
            var mic = el.getAttribute('data-mic');
            if (mic) {
                if (st.rec) { st.rec.stop(); return; }
                var wrap = (el.closest && (el.closest('fieldset') || el.closest('form'))) || null;
                var line = wrap ? wrap.querySelector('[data-say]') : null;
                st.rec = listen(win, el, mic, function (text) { if (line) line.textContent = text; }, function () { st.rec = null; });
                return;
            }
            var action = el.getAttribute('data-action');
            if (action === 'jump-waited') { if (e.preventDefault) e.preventDefault(); jumpTo(d, el.getAttribute('href')); return; }
            if (action === 'open-gate') { st.ui.gate = el.getAttribute('data-id'); st.ui.sheet = false; draw(); return; }
            if (action === 'cancel-pair') { stopScan(); st.ui = APP; draw(); load(); return; }
            if (action === 'switch-machine') {
                if (e.preventDefault) e.preventDefault();
                st.ui.sheet = false;
                var to = el.getAttribute('href') || '#/';
                if (win.location.hash === to) draw(); else win.location.hash = to;
                return;
            }
            if (action === 'focus') {
                var tr = st.stream && st.stream.getVideoTracks ? st.stream.getVideoTracks()[0] : null;
                var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
                var fx = r && r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0.5;
                var fy = r && r.height ? Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) : 0.5;
                var asked = tr ? focusAt(tr, fx, fy) : null;
                var ret = asked && d.querySelector ? d.querySelector('.pcam-ret') : null;
                if (ret) {
                    ret.hidden = false;
                    if (ret.style && ret.style.setProperty) { ret.style.setProperty('--x', (e.clientX || 0) + 'px'); ret.style.setProperty('--y', (e.clientY || 0) + 'px'); }
                    if (ret.firstChild) ret.firstChild.textContent = t('pair.focusing');
                }
                if (asked) asked.then(function () { if (ret && ret.firstChild) ret.firstChild.textContent = t('pair.focused'); }, function () { if (ret) ret.hidden = true; });
                return;
            }
            var what = el.getAttribute('data-act');
            if (what === 'dt') {
                var dtId = el.getAttribute('data-dt'), dtOpen = el.getAttribute('aria-expanded') !== 'true', dtRest = d.getElementById ? d.getElementById(dtId) : null;
                el.setAttribute('aria-expanded', String(dtOpen));
                if (dtRest) dtRest.hidden = !dtOpen;
                return;
            }
            var p = current();
            if (what === 'scan') { st.ui = pairUi({ manual: false }); draw(); return; }
            if (what === 'gate-x') { st.ui.gate = null; draw(); return; }
            if (what === 'undo' && st.held) {
                var hold = st.held;
                st.held = null;
                if (win.clearTimeout) win.clearTimeout(hold.timer);
                st.ui.undo = null;
                st.ui.gate = hold.g.id;
                draw();
                return;
            }
            if (what === 'manual') { st.ui = pairUi({ manual: true }); draw(); }
            else if (what === 'retry') load();
            else if (what === 'repair') { st.ui = pairUi({}); draw(); }
            else if (what === 'attach' && p) act('/phone/attach', { root: p.root, id: p.id });
            else if (what === 'detach') {
                var did = el.getAttribute('data-id');
                var dp = did ? ((st.M && st.M.tasks) || []).filter(function (x) { return x.id === did; })[0] : p;
                if (dp) act('/phone/detach', { root: dp.root, id: dp.id }, function () { st.ui.sheet = false; });
            } else if (what === 'sheet') {
                st.ui.sheet = !st.ui.sheet;
                draw();
            } else if (what === 'fold') {
                var fk = el.getAttribute('data-key');
                st.ui.open[fk] = !st.ui.open[fk];
                // The TokenBar opens in place: a full draw would build the composer again.
                var tkb = fk === 'tk' && d.querySelector ? d.querySelector('.tkb') : null;
                var tp = tkb ? current() : null;
                if (tkb && tp) { tkb.innerHTML = tokenInner(tp, Date.now(), st.ui); return; }
                if (el.closest && el.closest('.cv,.ov') && st.P) patch(); else draw();
            } else if (what === 'ph-x') {
                drop(el.getAttribute('data-key'));
                st.ui.over = false;
                strip();
            } else if (what === 'ph-add') {
                var inp = d.getElementById('cmp-file');
                if (inp && inp.click) inp.click();
            } else if (what === 'lim') {
                if (e.preventDefault) e.preventDefault();
                st.ui.lim = !st.ui.lim;
                strip();
            } else if (what === 'steps') {
                var key = el.getAttribute('data-key');
                st.ui.open[key] = !st.ui.open[key];
                if (st.P) patch(); else draw();
            } else if (what === 'more') {
                var rk = el.getAttribute('data-key');
                if (rk) st.ui.open[rk] = !st.ui.open[rk]; else st.ui.rep = !st.ui.rep;
                if (st.P) patch(); else draw();
            } else if (what === 'gpin') {
                pinToggle(el);
            } else if (what === 'gate') {
                st.ui.gate = p ? p.id : null;
                draw();
            }
        });
        function grow(el) {
            if (!el.style) return;
            el.style.height = 'auto';
            el.style.height = el.scrollHeight + 'px';
        }
        // Typing in a 自己寫 box ticks its own radio or checkbox; the
        // composer's text is the draft a redraw puts back.
        function typed(e) {
            var el = e.target;
            if (!el || !el.getAttribute) return;
            if (el.id === 'cmp-box') {
                st.ui.draft = el.value;
                var send = d.querySelector ? d.querySelector('#composer .send') : null;
                var cp = current();
                if (send) send.disabled = !cp || !canSend(cp, st.ui);
                grow(el);
                return;
            }
            if (el.id === 'pcode-in') {
                var v = String(el.value || '').toUpperCase();
                var cs = d.querySelectorAll ? d.querySelectorAll('.pcode-cells i') : [];
                Array.prototype.forEach.call(cs, function (c, i) { c.textContent = v.charAt(i); c.className = i === Math.min(v.length, 7) ? 'at' : ''; });
                return;
            }
            if (el.getAttribute('data-own') === null) return;
            var box = el.closest ? el.closest('label') : null;
            var pick = box ? box.querySelector('input[value="__other"]') : null;
            if (pick) pick.checked = true;
            if (e.type === 'input') grow(el);
        }
        d.addEventListener('change', function (e) {
            var el = e.target;
            var p = current();
            if (!el || !el.files || !el.files.length || !p) return;
            if (el.id === 'cmp-file') return pick(Array.prototype.slice.call(el.files), p, el);
            // A gate question's own photo: one, its path into that question's box.
            if (!el.getAttribute || el.getAttribute('data-pic') === null) return;
            var box = (el.closest('fieldset') || el.closest('form')).querySelector('.own');
            if (!box) return;
            shrink(win, el.files[0]).then(function (b) { return upload(b, p); }).then(function (where) {
                box.value += (box.value ? '\n' : '') + '[圖片] ' + where;
                typed({ target: box, type: 'input' });
                gateChanged({ target: box });
            }).catch(function (err) { st.ui.note = err && err.refused ? err.message : t('gate.failed'); draw(); });
        });
        d.addEventListener('input', typed);
        function gateChanged(e) {
            var f = e.target && e.target.closest ? e.target.closest('#gate-card') : null;
            var g = f ? gateOf(f.getAttribute('data-id')) : null;
            if (g) gateSync(f, g.questions || []);
        }
        d.addEventListener('change', gateChanged);
        d.addEventListener('input', gateChanged);
        d.addEventListener('focusin', typed);
        function poll(view) {
            if (d.visibilityState !== 'visible' || st.ui.mode !== 'app') return;
            var chat = talking(route());
            if (view === 'chat' && chat && !st.chatLoading) loadChat();
            else if (view === 'home' && !chat && !st.loading) load();
        }
        d.addEventListener('visibilitychange', function () {
            if (d.visibilityState !== 'visible' || st.ui.mode !== 'app') return;
            if (talking(route())) loadChat(); else load();
        });
        var inId = route().id;
        win.addEventListener('hashchange', function () {
            // The strip belongs to the session it was picked in; a pane change inside it keeps them.
            if (route().id !== inId) { inId = route().id; (st.ui.photos || []).slice().forEach(function (x) { drop(x.key); }); st.ui.over = false; }
            st.ui.note = '';
            st.ui.peer = '';
            st.ui.rep = false;
            st.ui.pin = false;
            st.ui.sheet = false;
            st.ui.gate = null;
            draw();
            if (st.ui.mode !== 'app') return;
            // The list drawn before a conversation is stale by now: read it again.
            if (talking(route())) loadChat(); else load();
        });
        // A sideways swipe on a pane moves to the pane beside it (the mockup's scroll-snap, note 6).
        var touch = null;
        d.addEventListener('touchstart', function (e) {
            var p0 = e.touches && e.touches[0];
            touch = p0 && e.target && e.target.closest && e.target.closest('.cv,.ov') ? { x: p0.clientX, y: p0.clientY } : null;
        }, { passive: true });
        d.addEventListener('touchend', function (e) {
            var p1 = e.changedTouches && e.changedTouches[0];
            var R = route();
            if (!touch || !p1 || R.view !== 'chat') { touch = null; return; }
            var to = swipeTo(R.pane, p1.clientX - touch.x, p1.clientY - touch.y);
            touch = null;
            if (to) win.location.hash = (R.machine ? '#/m/' + R.machine + '/' : '#/s/') + R.id + '/' + to;
        }, { passive: true });
        win.setInterval(function () { poll('home'); }, POLL_MS);
        win.setInterval(function () { poll('chat'); }, CHAT_MS);
        if (win.navigator && win.navigator.serviceWorker) win.navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { /* the page works without it */ });
        if (!talking(route())) draw();
        load();
    }

    var api = {
        parseRoute: parseRoute, screen: screen, answersOf: answersOf, collect: collect, codeIn: codeIn, setLang: setLang, STR: STR,
        turnsOf: turnsOf, stepsLine: stepsLine, dur: dur, SCREEN: SCREEN, swipeTo: swipeTo, PANES: PANES,
        shrink: shrink, fitEdge: fitEdge, focusAt: focusAt, gateForm: gateForm, gateSync: gateSync, jumpTo: jumpTo,
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_M = api;
    if (w && w.document && w.document.getElementById && w.document.getElementById('app')) boot(w);
}(typeof window !== 'undefined' ? window : null));
