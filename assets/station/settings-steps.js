'use strict';
// assets/station/settings-steps.js — the step table of 詳細設定 (station-39;
// mockup .fankeel/build/2026-10-21-station-redesign/route-settings-v9.html,
// its v9-data JSON and step markup). chapters() is the ten chapters, order()
// every step as [id, chapter, rail name] — the ten quick questions
// FK_SETTINGS.questions() owns and the 23 steps() carries here with their
// question, why, options (label, effect, short answer for the rail, writes,
// rec, risk, pending tag) and input field. A write value `$in` is the text
// typed into the field, `$each` the prompt.<stage> fields, `$git` the commit
// format GET /station/suggest inferred; `prompt.*` is a key
// settings-detail.js expands. STY / SKEYS / TIE are the style step's three
// styles, the keys a style is compared on, and the order ties go in.
// Strings are built on each call, so the language switch reaches them.
(function (w) {
    var EN = {
        'ss.chQuick': 'Quick setup',
        'ss.chInteg': 'Integrating and landing',
        'ss.chParallel': 'Parallel work and isolation',
        'ss.chVerify': 'Verification and flow',
        'ss.chCost': 'Cost and models',
        'ss.chContext': 'Context and autonomy',
        'ss.chAway': 'Away from the computer',
        'ss.chText': 'Reports and text',
        'ss.chSafety': 'Safety',
        'ss.chOther': 'Other',
        'ss.rMain': 'Into main',
        'ss.rPush': 'Push to remote',
        'ss.rSessions': 'Sessions at once',
        'ss.rGates': 'Stages to pass',
        'ss.rFloor': 'Subagent models',
        'ss.rCtx': 'Main conversation',
        'ss.rWhere': 'Where you are at a gate',
        'ss.rScreen': 'Draw mockups',
        'ss.rStyle': 'Closest style',
        'ss.rArchive': 'Archive plans',
        'ss.rCommitfmt': 'Commit format',
        'ss.rWt': 'Worktrees for',
        'ss.rInflight': 'Agents at once',
        'ss.rSreview': 'Sensitive review',
        'ss.rSeclocal': 'Local security screen',
        'ss.rSkill': 'Mockup skills',
        'ss.rPrompt': 'Extra prompts',
        'ss.rJudge': 'Judge model',
        'ss.rAgents': 'Single subagents',
        'ss.rCompact': 'Auto compact',
        'ss.rLink': 'Links in chat',
        'ss.rRemote': 'Phone remote',
        'ss.rHold': 'Phone wait',
        'ss.rLang': 'Report language',
        'ss.rProse': 'Prose style',
        'ss.rUilang': 'Interface language',
        'ss.rSmode': 'Sensitive words',
        'ss.rHide': 'Hide from station',
        'ss.rInitskip': 'Onboarding hint',
        'ss.rec': 'Recommended',
        'ss.recGit': 'From git',
        'ss.riskCost': 'Cost',
        'ss.riskNo': 'Not recommended',
        'ss.riskOpen': 'Opens it up',
        'ss.riskHide': 'Needs a command to undo',
        'ss.styleT': 'What should fill the questions you did not answer?',
        'ss.styleY': 'A style compares only 7 settings: stages, subagent model, handed-off stages, file clashes, before you leave, mockups and the sensitive review. How work reaches main, pushing and worktrees are facts of the repo and are not compared. A style only fills what you did not answer; your answers stay.',
        'ss.styleSteady': 'Steady',
        'ss.styleSteadyE': 'Every step in view, generous models',
        'ss.styleBalanced': 'Balanced',
        'ss.styleBalancedE': 'Reading and doing handed off, decisions left to you',
        'ss.styleFree': 'Hands-off',
        'ss.styleFreeE': 'The main session only relays paths and goes on without you',
        'ss.styleNone': 'Only my answers',
        'ss.styleNoneE': 'Unasked settings keep their current values',
        'ss.styleNoneS': 'Answers only',
        'ss.archiveT': 'After land, move the plan into the archive?',
        'ss.archiveY': 'Only tasks that ran the plan stage (architectural) have a plan to archive.',
        'ss.archiveTrue': 'Archive',
        'ss.archiveTrueE': 'Moved into the archive when done',
        'ss.archiveFalse': 'Keep for now, ask at land',
        'ss.archiveFalseE': 'Plan stays put; at land you decide whether to archive',
        'ss.archiveCited': 'By what cites it',
        'ss.archiveCitedE': 'Deleted if nothing cites it, archived if something does',
        'ss.archiveAsk': 'Ask me each time',
        'ss.archiveAskE': 'Asked at land',
        'ss.archiveAskS': 'Ask',
        'ss.fmtT': 'Check the format of a commit\'s first line?',
        'ss.fmtY': 'Only commits sent by commit.js and land.js merge are checked, not a git commit you type yourself. A pattern without merge blocks land.js merge, so the format read from git already includes merge.',
        'ss.fmtNone': 'Don\'t check',
        'ss.fmtNoneE': 'The format is not looked at',
        'ss.fmtGit': 'The format git history uses',
        'ss.fmtGitE': 'Starts with type:, merge included',
        'ss.fmtGitS': 'type: format',
        'ss.fmtOwn': 'My own pattern',
        'ss.fmtOwnE': 'The first line must match yours',
        'ss.fmtOwnS': 'Custom',
        'ss.fmtField': 'Pattern the first line must match',
        'ss.wtT': 'Which tasks get their own worktree?',
        'ss.wtY': 'Starting a task opens .fankeel/worktrees/<id> and a fk/<id> branch, decided once at the start. A task with no class runs all 7 stages and counts as architectural.',
        'ss.wtFalse': 'None',
        'ss.wtFalseE': 'Everything in the current checkout',
        'ss.wtBounded': 'bounded and up',
        'ss.wtBoundedE': 'Every task with a clear scope or larger',
        'ss.wtArch': 'architectural only',
        'ss.wtArchE': 'Tasks with no class count too',
        'ss.wtTrue': 'Always',
        'ss.wtTrueE': 'Even a spike gets its own worktree',
        'ss.sreviewT': 'Add a sensitive-data pass to reviews?',
        'ss.sreviewY': 'Reviewers at plan, build and verify run one more Sensitive lens. It finds something only when .fankeel/sensitive.txt exists.',
        'ss.yes': 'Yes',
        'ss.no': 'No',
        'ss.sreviewTrueE': 'One more pass every review',
        'ss.sreviewFalseE': 'A normal review',
        'ss.secT': 'Screen security with a local model first?',
        'ss.secY': 'Verify first screens security candidates with a local ollama model, then hands them to the reviewer. Unset keeps the usual flow.',
        'ss.secNoneE': 'The usual verify flow',
        'ss.secOllama': 'An ollama model',
        'ss.secOllamaE': 'Screened once, then handed to the reviewer',
        'ss.secField': 'ollama model name',
        'ss.skillT': 'Which skills load when a mockup is drawn?',
        'ss.skillY': 'Pick several or none. fankeel\'s own design guide always loads. Not asked when question 8 says no mockups.',
        'ss.skillImpE': 'Review, polish and simplify an interface',
        'ss.skillTasteE': 'Layout and style direction that avoids the template look',
        'ss.skillFrontE': 'Set a direction first, one bold move',
        'ss.skillUiE': 'Colour, type and accessibility checklists',
        'ss.promptT': 'Add your own rule to a stage?',
        'ss.promptY': 'Written as prompt.all or prompt.<stage>: one sentence appended to that stage\'s injected rules, injected and paid for on every turn.',
        'ss.promptAdv': 'Advanced, not recommended',
        'ss.promptWarn': 'Injected every turn, it overrides the stage\'s rules and is hard to debug; better left alone for now.',
        'ss.promptNone': 'None',
        'ss.promptNoneE': 'Each stage keeps its own rules',
        'ss.promptAdd': 'I\'ll write my own',
        'ss.promptAddE': 'Opens a field per stage; only what you fill in is written',
        'ss.promptAddS': 'Custom',
        'ss.promptAll': 'Every stage gets',
        'ss.promptAllPh': 'One sentence, e.g. run npm test before a change',
        'ss.promptOne': 'Only one stage gets',
        'ss.promptOnePh': 'Only {stage}',
        'ss.judgeT': 'Which model judges /fankeel-ask?',
        'ss.judgeY': 'It costs only when you ask the judge yourself. The judge answers once; the answer is filed verbatim and followed.',
        'ss.judgeFableE': 'Strongest; spends only when you ask',
        'ss.judgeOpusE': 'A little cheaper',
        'ss.judgeSonnetE': 'Cheapest',
        'ss.agentsT': 'Which model and effort for each subagent?',
        'ss.agentsY': 'A change is written as agent.<name>.model / effort, and a copy in .claude/agents/ overrides the plugin\'s agent file; it takes effect in a new session. Default means unset, as the agent file says.',
        'ss.agentsCol': 'Subagent',
        'ss.agentsModel': 'Model',
        'ss.agentsDef': 'Default · {v}',
        'ss.agentsAriaM': '{a} model',
        'ss.agentsAriaE': '{a} effort',
        'ss.agentsNote': 'Bold means changed; Default means unset, as the plugin\'s agent file says.',
        'ss.compactT': 'At what size does the main conversation compact?',
        'ss.compactY': 'Only for sessions running a fankeel task. Earlier keeps context small; later keeps more of the original text.',
        'ss.c350': '350k tokens',
        'ss.c350E': 'Built-in; fewest tokens, enough for long tasks',
        'ss.c350S': '350k',
        'ss.c450': '450k tokens',
        'ss.c450E': 'Keeps a little more original text',
        'ss.c450S': '450k',
        'ss.c1m': '1M tokens',
        'ss.c1mE': 'Keeps as much original text as it can',
        'ss.c1mS': '1M',
        'ss.cOff': 'Never',
        'ss.cOffE': 'Context keeps growing',
        'ss.cOffS': 'Off',
        'ss.linkT': 'For handed-off stages, print only links in chat?',
        'ss.linkY': 'Only for stages handed to a stage agent: chat prints the path and a station link instead of the full report. With the station closed it prints in full.',
        'ss.linkLink': 'Links only',
        'ss.linkLinkE': 'Read reports on the station',
        'ss.linkFull': 'Full text',
        'ss.linkFullE': 'The full report prints in chat too',
        'ss.linkNote': 'Question 6 keeps every stage in the main conversation, so nothing is handed off and this has no effect.',
        'ss.remoteT': 'Should your phone reach the station?',
        'ss.remoteY': 'The phone sees the station once paired. It connects through Tailscale; Cloudflare Tunnel + Access is a later advanced option, not supported yet. ZeroTier and WireGuard are not offered: neither puts an HTTPS proxy in front of the station.',
        'ss.remoteFalse': 'No',
        'ss.remoteFalseE': 'The station opens on this machine only',
        'ss.remoteTrueE': 'Through Tailscale (the default)',
        'ss.holdT': 'With the phone attached, how long to wait for you?',
        'ss.holdY': 'With a phone attached, each turn waits this long for the phone\'s next message, then hands the session back to the computer.',
        'ss.h300': '5 minutes',
        'ss.h300E': 'Hands back early when you don\'t answer',
        'ss.h300S': '5 min',
        'ss.h600': '10 minutes',
        'ss.h600E': 'Time to step away briefly',
        'ss.h600S': '10 min',
        'ss.h1800': '30 minutes',
        'ss.h1800E': 'Built-in, and the maximum',
        'ss.h1800S': '30 min',
        'ss.proseT': 'How should text for people be written?',
        'ss.proseY': 'Stage agents and the writer use this style for text people read; the build stage does not.',
        'ss.pWriterE': 'Conclusion first, then an example',
        'ss.pPlainE': 'Plain short sentences',
        'ss.pSepiaE': 'Long and short sentences mixed',
        'ss.pCustomE': 'As .fankeel/prose.md says',
        'ss.uiT': 'Which language does the station use?',
        'ss.uiY': 'The language of station pages, the panel and the band; read from this machine only. The globe at the top right switches it too.',
        'ss.uiAuto': 'Follow the browser',
        'ss.uiAutoE': 'The panel stays Chinese',
        'ss.uiZh': 'Chinese',
        'ss.uiZhE': 'Chinese whatever the browser',
        'ss.uiEnE': 'English whatever the browser',
        'ss.smodeT': 'What happens when a commit carries a sensitive word?',
        'ss.smodeY': 'Sensitive words are listed in .fankeel/sensitive.txt, made by fankeel-init\'s sensitive-words step. With a warning only, the word still goes into the commit.',
        'ss.smWarn': 'Warn only',
        'ss.smWarnE': 'The commit still goes in',
        'ss.smWarnS': 'Warn',
        'ss.smBlock': 'Block',
        'ss.smBlockE': 'The commit is not sent',
        'ss.hideT': 'Hide this project from the station?',
        'ss.hideY': 'Hidden, its sessions and settings leave the station and only a command brings them back.',
        'ss.hideFalse': 'Show',
        'ss.hideFalseE': 'Shown as usual',
        'ss.hideFalseS': 'Shown',
        'ss.hideTrue': 'Hide',
        'ss.hideTrueE': 'Only a command brings it back',
        'ss.initT': 'Still hint at onboarding when a task starts?',
        'ss.initY': 'For a project not yet onboarded, task.js start prints an onboard: line reminding you to run fankeel-init.',
        'ss.initFalse': 'Hint me',
        'ss.initFalseS': 'Hint',
        'ss.initFalseE': 'Projects not yet onboarded get a reminder',
        'ss.initTrueE': 'No more fankeel-init reminders',
        'ss.initTrueS': 'No hint',
    };
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function kit() { return (w && w.FK_KIT) || {}; }
    function loc(key, zh, vars) {
        var I = w && w.FK_I18N;
        var s = I && I.lang === 'en' && has(EN, key) ? EN[key] : zh;
        return kit().fillVars ? kit().fillVars(s, vars) : s;
    }
    // One option: its value, label, effect, writes, then anything else
    // (s: the short answer the rail prints, rec, risk, pend, input).
    function O(o, label, effect, writes, x) {
        var r = { o: o, label: label, effect: effect, s: label, w: writes || {}, rec: '', risk: '', pend: '', pendWhy: '', input: false };
        Object.keys(x || {}).forEach(function (k) { r[k] = x[k]; });
        return r;
    }
    // The style step compares a style with the answers on these keys only
    // (v9-data `skeys`); a style also fills land.archivePlan and compact.at,
    // which every style writes as 350000 so the host's compact window is synced.
    var SKEYS = ['class.default', 'dispatch.floor', 'stage.agents', 'guard', 'gate.away', 'design.mockup', 'sensitive.review'];
    var STY = {
        steady: { 'class.default': '', 'dispatch.floor': 'opus', 'stage.agents': '', 'guard': 'ask', 'gate.away': 'hint', 'design.mockup': 'opus', 'sensitive.review': 'true', 'land.archivePlan': '', 'compact.at': '350000' },
        balanced: { 'class.default': '', 'dispatch.floor': 'sonnet', 'stage.agents': 'survey,build,verify', 'guard': 'ask', 'gate.away': 'hint', 'design.mockup': 'auto', 'sensitive.review': 'false', 'land.archivePlan': 'true', 'compact.at': '350000' },
        free: { 'class.default': 'bounded', 'dispatch.floor': 'sonnet', 'stage.agents': 'survey,design,plan,build,verify,audit,land', 'guard': 'deny', 'gate.away': 'ask', 'design.mockup': 'auto', 'sensitive.review': 'false', 'land.archivePlan': 'true', 'compact.at': '350000' },
    };
    // A tie between two styles goes to the first in this order.
    var TIE = ['balanced', 'free', 'steady'];
    var LINK_ALL = 'survey,design,plan,build,verify,land';

    function chapters() {
        return [
            { id: 'quick', n: loc('ss.chQuick', '快速設定') },
            { id: 'integ', n: loc('ss.chInteg', '整合收尾') },
            { id: 'parallel', n: loc('ss.chParallel', '平行與隔離') },
            { id: 'verify', n: loc('ss.chVerify', '驗證與流程') },
            { id: 'cost', n: loc('ss.chCost', '成本與模型') },
            { id: 'context', n: loc('ss.chContext', 'Context 與自主') },
            { id: 'away', n: loc('ss.chAway', '離開電腦時'), machine: true },
            { id: 'text', n: loc('ss.chText', '報告與文字') },
            { id: 'safety', n: loc('ss.chSafety', '安全') },
            { id: 'other', n: loc('ss.chOther', '其他') },
        ];
    }
    function order() {
        return [
            ['main', 'quick', loc('ss.rMain', '怎麼進 main')],
            ['push', 'quick', loc('ss.rPush', '推不推遠端')],
            ['sessions', 'quick', loc('ss.rSessions', '同時幾個 session')],
            ['gates', 'quick', loc('ss.rGates', '過幾關')],
            ['floor', 'quick', loc('ss.rFloor', '子代理省或穩')],
            ['ctx', 'quick', loc('ss.rCtx', '主對話留多少')],
            ['where', 'quick', loc('ss.rWhere', 'gate 等你時你在哪')],
            ['screen', 'quick', loc('ss.rScreen', '畫不畫 mockup')],
            ['style', 'quick', loc('ss.rStyle', '最接近的風格')],
            ['archive', 'integ', loc('ss.rArchive', '計畫封存')],
            ['commitfmt', 'integ', loc('ss.rCommitfmt', 'commit 格式')],
            ['wt', 'parallel', loc('ss.rWt', '哪些任務開 worktree')],
            ['inflight', 'parallel', loc('ss.rInflight', '一次派幾個')],
            ['sreview', 'verify', loc('ss.rSreview', '查敏感資料')],
            ['seclocal', 'verify', loc('ss.rSeclocal', '本機安全初篩')],
            ['skill', 'verify', loc('ss.rSkill', 'mockup 另載 skill')],
            ['prompt', 'verify', loc('ss.rPrompt', '附加 prompt')],
            ['judge', 'cost', loc('ss.rJudge', '判官模型')],
            ['agents', 'cost', loc('ss.rAgents', '個別子代理')],
            ['compact', 'context', loc('ss.rCompact', '自動壓縮')],
            ['link', 'context', loc('ss.rLink', 'chat 只印連結')],
            ['remote', 'away', loc('ss.rRemote', '手機遠端')],
            ['hold', 'away', loc('ss.rHold', '手機等你多久')],
            ['lang', 'text', loc('ss.rLang', '報告語言')],
            ['prose', 'text', loc('ss.rProse', '文字風格')],
            ['uilang', 'text', loc('ss.rUilang', '介面語言')],
            ['smode', 'safety', loc('ss.rSmode', '敏感詞 commit')],
            ['hide', 'other', loc('ss.rHide', '監控站隱藏')],
            ['initskip', 'other', loc('ss.rInitskip', '首次整理提示')],
        ];
    }
    function steps() {
        var rec = loc('ss.rec', '推薦'), cost = loc('ss.riskCost', '花費');
        var list = [
            { id: 'style', kind: 'style', title: loc('ss.styleT', '沒問到的，照哪種風格補？'), why: loc('ss.styleY', '風格只比 7 項：走幾站、子代理模型、交出去的站、撞檔、離開前、mockup、敏感資料審查。怎麼進 main、推不推、worktree 是 repo 的事實，不拿來比。採用只補沒答到的，你答的不變。'), opts: [
                O('steady', loc('ss.styleSteady', '穩健'), loc('ss.styleSteadyE', '每一步看得到，模型給足')),
                O('balanced', loc('ss.styleBalanced', '平衡'), loc('ss.styleBalancedE', '讀和做交出去，決策留給你')),
                O('free', loc('ss.styleFree', '放手'), loc('ss.styleFreeE', '主控只轉路徑，你不在也繼續')),
                O('none', loc('ss.styleNone', '只用我的答案'), loc('ss.styleNoneE', '沒問到的維持現在的值'), {}, { s: loc('ss.styleNoneS', '只用答案') })] },
            { id: 'archive', kind: 'one', title: loc('ss.archiveT', 'land 完，計畫要移進 archive 嗎？'), why: loc('ss.archiveY', '只有走了 plan 站的任務（architectural）才有計畫可封存。'), opts: [
                O('true', loc('ss.archiveTrue', '封存'), loc('ss.archiveTrueE', '做完就移進 archive'), { 'land.archivePlan': 'true' }),
                O('false', loc('ss.archiveFalse', '先留著，收尾再問封存'), loc('ss.archiveFalseE', '計畫先不動，收尾時再決定封不封'), { 'land.archivePlan': 'false' }),
                O('cited', loc('ss.archiveCited', '依引用處置'), loc('ss.archiveCitedE', '沒人引用就刪，有人引用就封存'), { 'land.archivePlan': 'cited' }),
                O('ask', loc('ss.archiveAsk', '每次問我'), loc('ss.archiveAskE', '收尾時再問'), { 'land.archivePlan': '' }, { s: loc('ss.archiveAskS', '每次問') })] },
            { id: 'commitfmt', kind: 'one', title: loc('ss.fmtT', 'commit 第一行要檢查格式嗎？'), why: loc('ss.fmtY', '只檢查 commit.js 與 land.js merge 送出的 commit，你自己打的 git commit 不檢查。正規式沒包含 merge 會擋住 land.js merge，所以從 git 推出的格式已經加上 merge。'),
                field: { label: loc('ss.fmtField', '第一行要符合的正規式'), ph: '^(feat|fix): ', mono: true }, opts: [
                O('none', loc('ss.fmtNone', '不檢查'), loc('ss.fmtNoneE', '送出時不看格式'), { 'commit.format': '' }),
                O('git', loc('ss.fmtGit', '照 git 紀錄的格式'), loc('ss.fmtGitE', 'type: 開頭，含 merge'), { 'commit.format': '$git' }, { s: loc('ss.fmtGitS', 'type: 格式'), rec: loc('ss.recGit', 'git 推薦') }),
                O('own', loc('ss.fmtOwn', '自己寫正規式'), loc('ss.fmtOwnE', '第一行要符合你寫的'), { 'commit.format': '$in' }, { s: loc('ss.fmtOwnS', '自訂'), input: true })] },
            { id: 'wt', kind: 'one', title: loc('ss.wtT', '哪些任務要另開 worktree？'), why: loc('ss.wtY', '起任務時開 .fankeel/worktrees/<id> 與 fk/<id> 分支，只在開始時判斷一次。沒指定類別的任務走全部 7 站，會被當成 architectural。'), opts: [
                O('false', loc('ss.wtFalse', '不開'), loc('ss.wtFalseE', '都在目前的 checkout 裡做'), { worktree: 'false' }),
                O('bounded', loc('ss.wtBounded', 'bounded 以上'), loc('ss.wtBoundedE', '範圍清楚以上的任務都開'), { worktree: 'bounded' }),
                O('architectural', loc('ss.wtArch', '只有 architectural'), loc('ss.wtArchE', '沒指定類別的任務也算在內'), { worktree: 'architectural' }, { s: 'architectural' }),
                O('true', loc('ss.wtTrue', '一律開'), loc('ss.wtTrueE', '連 spike 也開自己的 worktree'), { worktree: 'true' })] },
            { id: 'sreview', kind: 'one', title: loc('ss.sreviewT', 'review 時要多查一輪敏感資料嗎？'), why: loc('ss.sreviewY', 'plan、build、verify 的 reviewer 多跑一輪 Sensitive lens。要有 .fankeel/sensitive.txt 才查得到東西。'), opts: [
                O('true', loc('ss.yes', '要'), loc('ss.sreviewTrueE', '每次 review 多一輪'), { 'sensitive.review': 'true' }, { risk: cost }),
                O('false', loc('ss.no', '不用'), loc('ss.sreviewFalseE', '照一般 review'), { 'sensitive.review': 'false' })] },
            { id: 'seclocal', kind: 'one', title: loc('ss.secT', '安全審查要先用本機模型篩嗎？'), why: loc('ss.secY', 'verify 先用本機的 ollama 模型篩一輪 security 候選，再交給 reviewer。不設就照原本流程。'),
                field: { label: loc('ss.secField', 'ollama 模型名稱'), ph: 'qwen2.5-coder:14b', mono: true }, opts: [
                O('none', loc('ss.no', '不用'), loc('ss.secNoneE', '照原本的 verify 流程'), { 'security.local': '' }),
                O('ollama', loc('ss.secOllama', '用 ollama 模型'), loc('ss.secOllamaE', '先篩一輪，再交給 reviewer'), { 'security.local': '$in' }, { s: 'ollama', input: true })] },
            { id: 'skill', kind: 'multi', key: 'design.skill', cond: 'skill', title: loc('ss.skillT', '畫 mockup 時，另外載哪些 skill？'), why: loc('ss.skillY', '可以多選，也可以都不載。fankeel 自己的設計指南一律會載。第 8 題選「不畫」時不問這題。'), opts: [
                O('impeccable:impeccable', 'impeccable', loc('ss.skillImpE', '審查、修整、精簡介面')),
                O('taste-skill:taste-skill', 'taste-skill', loc('ss.skillTasteE', '版面與風格方向，避開範本感')),
                O('frontend-design:frontend-design', 'frontend-design', loc('ss.skillFrontE', '先定方向，一處大膽')),
                O('ui-ux-pro-max:ui-ux-pro-max', 'ui-ux-pro-max', loc('ss.skillUiE', '配色、字體與無障礙清單'))] },
            { id: 'prompt', kind: 'one', title: loc('ss.promptT', '要替某一站加自訂規則嗎？'), why: loc('ss.promptY', '寫成 prompt.all 或 prompt.<站>：一句話附在那一站注入規則的最後，每一輪都注入，每輪都付 token。'),
                adv: loc('ss.promptAdv', '進階・不建議'), warn: loc('ss.promptWarn', '每輪都注入，會蓋過站的規則、難除錯；建議先別用。'),
                field: { each: true, label: loc('ss.promptAll', '每一站都附加'), ph: loc('ss.promptAllPh', '一句話，例如：改動前先跑 npm test'), one: loc('ss.promptOne', '只附加在某一站'), onePh: loc('ss.promptOnePh', '只附加在 {stage}') }, opts: [
                O('none', loc('ss.promptNone', '不加'), loc('ss.promptNoneE', '照各站原本的規則'), { 'prompt.*': '' }, { rec: rec }),
                O('add', loc('ss.promptAdd', '我要自訂'), loc('ss.promptAddE', '展開每一站的欄位，只寫你填了的'), { 'prompt.$each': '$each' }, { s: loc('ss.promptAddS', '自訂'), risk: loc('ss.riskNo', '不建議'), input: true })] },
            { id: 'judge', kind: 'one', title: loc('ss.judgeT', '/fankeel-ask 交給哪個模型判？'), why: loc('ss.judgeY', '只有你手動問判官時才會花。判官只答一次，答案原文存檔後照著做。'), opts: [
                O('fable', 'fable', loc('ss.judgeFableE', '最強；只在你問時才花'), { 'judge.model': 'fable' }),
                O('opus', 'opus', loc('ss.judgeOpusE', '便宜一些'), { 'judge.model': 'opus' }),
                O('sonnet', 'sonnet', loc('ss.judgeSonnetE', '最省'), { 'judge.model': 'sonnet' })] },
            { id: 'agents', kind: 'table', title: loc('ss.agentsT', '個別子代理要用哪個模型、多少 effort？'), why: loc('ss.agentsY', '改了的寫成 agent.<名字>.model／effort，在 .claude/agents/ 放一份副本蓋過 plugin 的 agent 檔；要開新的 session 才生效。選「預設」就是不設，照 agent 檔。'), opts: [],
                table: { agent: loc('ss.agentsCol', '子代理'), model: loc('ss.agentsModel', '模型'), effort: 'effort', def: loc('ss.agentsDef', '預設 · {v}'),
                    ariaM: loc('ss.agentsAriaM', '{a} 的模型'), ariaE: loc('ss.agentsAriaE', '{a} 的 effort'), note: loc('ss.agentsNote', '粗體是改過的；選「預設」就是不設，照 plugin 的 agent 檔。') } },
            { id: 'compact', kind: 'one', title: loc('ss.compactT', '主對話多大時自動壓縮？'), why: loc('ss.compactY', '只對正在跑 fankeel 任務的 session。壓得早，context 小；壓得晚，保留的原文多。'), opts: [
                O('350000', loc('ss.c350', '35 萬 token'), loc('ss.c350E', '內建值，最省 token，長任務夠用'), { 'compact.at': '350000' }, { s: loc('ss.c350S', '35 萬'), rec: rec }),
                O('450000', loc('ss.c450', '45 萬 token'), loc('ss.c450E', '多留一點原文'), { 'compact.at': '450000' }, { s: loc('ss.c450S', '45 萬') }),
                O('1000000', loc('ss.c1m', '100 萬 token'), loc('ss.c1mE', '盡量保留原文'), { 'compact.at': '1000000' }, { s: loc('ss.c1mS', '100 萬') }),
                O('off', loc('ss.cOff', '不自動壓縮'), loc('ss.cOffE', 'context 一路長'), { 'compact.at': 'off' }, { s: loc('ss.cOffS', '不壓') })] },
            { id: 'link', kind: 'one', title: loc('ss.linkT', '交出去的站，chat 只印連結嗎？'), why: loc('ss.linkY', '只對交給站 agent 的站有效：chat 只印路徑和監控站連結，不印報告全文。監控站沒開時照印。'),
                note: loc('ss.linkNote', '第 6 題選了「留在主對話」，沒有交出去的站，這題不作用。'), opts: [
                O('link', loc('ss.linkLink', '只印連結'), loc('ss.linkLinkE', '報告到監控站看'), { 'station.link': LINK_ALL }),
                O('full', loc('ss.linkFull', '印全文'), loc('ss.linkFullE', '報告全文也印在 chat'), { 'station.link': '' })] },
            { id: 'remote', kind: 'one', title: loc('ss.remoteT', '手機要能連進監控站嗎？'), why: loc('ss.remoteY', '手機配對後才看得到監控站。走 Tailscale；Cloudflare Tunnel + Access 是之後的進階選項，現在還不支援。ZeroTier、WireGuard 不列：它們沒有替監控站掛 HTTPS 的代理。'), opts: [
                O('false', loc('ss.remoteFalse', '不要'), loc('ss.remoteFalseE', '監控站只在這台機器開'), { 'station.remote': 'false' }),
                O('true', loc('ss.yes', '要'), loc('ss.remoteTrueE', '經 Tailscale 連進來（預設）'), { 'station.remote': 'true' },
                    { risk: loc('ss.riskOpen', '對外開放') })] },
            { id: 'hold', kind: 'one', title: loc('ss.holdT', '手機接上時，要等你多久？'), why: loc('ss.holdY', '手機接上 session 時，每回合結束後最多等手機的下一句這麼久；逾時就把 session 交還電腦。'), opts: [
                O('300', loc('ss.h300', '5 分鐘'), loc('ss.h300E', '沒回就早點交還電腦'), { 'phone.hold': '300' }, { s: loc('ss.h300S', '5 分') }),
                O('600', loc('ss.h600', '10 分鐘'), loc('ss.h600E', '走開一下還來得及'), { 'phone.hold': '600' }, { s: loc('ss.h600S', '10 分') }),
                O('1800', loc('ss.h1800', '30 分鐘'), loc('ss.h1800E', '內建值，也是上限'), { 'phone.hold': '1800' }, { s: loc('ss.h1800S', '30 分') })] },
            { id: 'prose', kind: 'one', title: loc('ss.proseT', '寫給人看的文字要怎麼寫？'), why: loc('ss.proseY', '站 agent 與 writer 寫給人看的文字照這個風格；build 站不套用。'), opts: [
                O('writer', 'writer', loc('ss.pWriterE', '先結論，再附例子'), { 'prose.style': 'writer' }),
                O('plain', 'plain', loc('ss.pPlainE', '白話短句'), { 'prose.style': 'plain' }),
                O('sepia', 'sepia', loc('ss.pSepiaE', '長短句交錯'), { 'prose.style': 'sepia' }),
                O('custom', 'custom', loc('ss.pCustomE', '照 .fankeel/prose.md 寫'), { 'prose.style': 'custom' })] },
            { id: 'uilang', kind: 'one', title: loc('ss.uiT', '監控站介面用什麼語言？'), why: loc('ss.uiY', '監控站頁、面板與 band 的語言；只讀這台機器。右上角的地球也能切換。'), opts: [
                O('auto', loc('ss.uiAuto', '跟著瀏覽器'), loc('ss.uiAutoE', '面板照中文'), { 'ui.lang': '' }),
                O('zh', loc('ss.uiZh', '中文'), loc('ss.uiZhE', '不管瀏覽器，一律中文'), { 'ui.lang': 'zh' }),
                O('en', 'English', loc('ss.uiEnE', '不管瀏覽器，一律英文'), { 'ui.lang': 'en' })] },
            { id: 'smode', kind: 'one', title: loc('ss.smodeT', 'commit 帶到敏感詞時怎麼辦？'), why: loc('ss.smodeY', '敏感詞列在 .fankeel/sensitive.txt，由 fankeel-init 的敏感詞步驟建立。只提醒的話，敏感詞照樣進 commit。'), opts: [
                O('warn', loc('ss.smWarn', '只提醒'), loc('ss.smWarnE', 'commit 照樣進去'), { 'sensitive.mode': 'warn' }, { s: loc('ss.smWarnS', '提醒') }),
                O('block', loc('ss.smBlock', '擋下'), loc('ss.smBlockE', '這個 commit 不送出'), { 'sensitive.mode': 'block' })] },
            { id: 'hide', kind: 'one', title: loc('ss.hideT', '要從監控站隱藏這個專案嗎？'), why: loc('ss.hideY', '隱藏後，這個專案的 session 與設定都不出現在監控站，要用指令才叫得回來。'), opts: [
                O('false', loc('ss.hideFalse', '不隱藏'), loc('ss.hideFalseE', '照常顯示'), { 'station.hide': 'false' }, { s: loc('ss.hideFalseS', '顯示') }),
                O('true', loc('ss.hideTrue', '隱藏'), loc('ss.hideTrueE', '要用指令才叫得回來'), { 'station.hide': 'true' }, { risk: loc('ss.riskHide', '要用指令叫回') })] },
            { id: 'initskip', kind: 'one', title: loc('ss.initT', '起任務時還要提示整理專案嗎？'), why: loc('ss.initY', '沒整理過的專案，task.js start 會印一行 onboard: 提醒你跑 fankeel-init。'), opts: [
                O('false', loc('ss.initFalse', '要提示'), loc('ss.initFalseE', '還沒整理的專案會提醒'), { 'init.skip': 'false' }, { s: loc('ss.initFalseS', '提示') }),
                O('true', loc('ss.no', '不用'), loc('ss.initTrueE', '不再提醒 fankeel-init'), { 'init.skip': 'true' }, { s: loc('ss.initTrueS', '不提示') })] },
        ];
        var at = {};
        order().forEach(function (e) { at[e[0]] = e; });
        list.forEach(function (s) { s.ch = at[s.id][1]; s.r = at[s.id][2]; });
        return list;
    }

    var api = { chapters: chapters, order: order, steps: steps, STY: STY, SKEYS: SKEYS, TIE: TIE, EN: EN };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_SETSTEPS = api;
}(typeof window !== 'undefined' ? window : null));
