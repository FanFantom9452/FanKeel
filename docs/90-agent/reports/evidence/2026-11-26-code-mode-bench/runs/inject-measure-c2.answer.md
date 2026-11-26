**Unit:** every cap is JavaScript `.length` (UTF-16 code units, called "chars"), not tokens. The one exception is the rules-only budget, which is in UTF-8 bytes. `sizeAtReference` counts each plugin root as 59 chars (`lib/render.js:842-847`). The tests assert `<`, so the largest passing size is cap − 1. I didn't run the tests.

**Caps**
- `BLOCK_CAP = 2640` (`lib/render.js:843`).
- Per-stage full block: **survey 2720, land 2670, others 2640** (`tests/render.test.js:582`).
- Controlled blocks: 2400 (`:802`, `:806`, `:826`). A marked controlled build: 2542 (`:856`).
- Worst case with everything populated: 3400 (`:528`). Init: 1400 (`:607`, `:619`, `:629`, `:746`, `:765`); init with the input line: 2400 (`:636`).
- Special cases: 2640 (`:942`, `:956`) and `BLOCK_CAP` (`:971`).
- Rules only: under 2000 chars (`tests/stages.test.js:102`). Byte budgets (`:1263`; values at `lib/stages.js:235,273,303,328,353,382,422`), as used/budget: survey 695/2820, design 708/2790, plan 980/2760, build 900/2760, verify 814/2790, audit 497/2790, land 681/2900.
- `task.js profile set` compares with a flat 2640 (`scripts/task.js:1626`). Survey with no profile (2708) and land with this project's profile (2661) reach it, although both are under their test limits.

**Sizes** (headroom is cap − size). The project profile runs survey, build and verify with stage agents ("controlled"). "Slim" is `renderMachine`, used on repeat machine turns in controlled stages (`hooks/inject.js:343-357`).

| stage | test profiles, worst / cap / headroom | project full / cap / headroom | project slim | no profile (`blockSizes`) | after a gate answer (`renderResume`, project) |
|---|---|---|---|---|---|
| survey | 2708 / 2720 / 12 | 2204 / 2400 / 196 | 1359 | 2708 | 2504 |
| design | 2611 / 2640 / 29 | 2611 / 2640 / 29 | none | 2451 | 2911 |
| plan | 2610 / 2640 / 30 | 2610 / 2640 / 30 | none | 2610 | 2910 |
| build | 2613 / 2640 / 27 | 2196 / 2400 / 204 | 1363 | 2613 | 2496 |
| verify | 2523 / 2640 / 117 | 2061 / 2400 / 339 | 1226 | 2523 | 2361 |
| audit | 2617 / 2640 / 23 | 2617 / 2640 / 23 | none | 2617 | 2917 |
| land | 2661 / 2670 / 9 | 2661 / 2670 / 9 | none | 2533 | 2961 |

I found no cap for the slim variant in the lines I searched. The project column applies the test limits to a different profile and root for comparison; no test asserts that exact render. `init` is 1233 / 1400.

**Three largest blocks** (a block is one line or rule; the whole output shape counts as one). Sources: `ALWAYS[0]` is `lib/stages.js:125`; the plain-language rule is added at `lib/render.js:263`.

| stage | largest three |
|---|---|
| survey, no profile | shape 587, `ALWAYS[0]` 398, "Scope from the tree" 251 |
| design | shape 428, `ALWAYS[0]` 396, plain 222 |
| plan | `ALWAYS[0]` 434, "Every `## Task N`" 223, plain 222 |
| build, no profile | `ALWAYS[0]` 398, shape 313, plain 222 |
| verify, no profile | `ALWAYS[0]` 397, shape 291, adversary 233 |
| audit | shape 687, `ALWAYS[0]` 396, plain 222 |
| land | `ALWAYS[0]` 380, shape 314, plain 222 |
| survey, controlled | returned path 353, await 298, survey gate links 282 |
| build, controlled | returned path 352, await 297, stage word 260 |
| verify, controlled | returned path 353, await 298, stage word 260 |

**Fixed overhead** (text identical in every stage of the group; sizes include newlines)
- **No profile, all 7: 674.** Four rules make up 620: background 88 (`lib/stages.js:126`), "Say what you did" 195 (`:127`), CJK 115 (`:128`) and plain 222. The rest is two blank lines (2), the `stage rules:` heading (13) and the sample `touched:` line (39, which varies with real claims).
- **Project, all 7: only 54** (`touched:`, blanks, heading), because controlled stages use different rules.
- **Project, design/plan/audit/land: 674. Controlled stages: 569.** The 569 is the 54, plugin root 71, TODO rule 116, stage-word rule 260 and output shape 68.
- `ALWAYS[0]` (380–434) and the header, route and class lines differ by stage, so they count as stage-specific.

| stage | no profile: fixed + specific (fixed %) | project: fixed + specific (fixed %), within its group |
|---|---|---|
| survey | 674 + 2034 (24.9%) | 569 + 1635 (25.8%) |
| design | 674 + 1777 (27.5%) | 674 + 1937 (25.8%) |
| plan | 674 + 1936 (25.8%) | 674 + 1936 (25.8%) |
| build | 674 + 1939 (25.8%) | 569 + 1627 (25.9%) |
| verify | 674 + 1849 (26.7%) | 569 + 1492 (27.6%) |
| audit | 674 + 1943 (25.8%) | 674 + 1943 (25.8%) |
| land | 674 + 1859 (26.6%) | 674 + 1987 (25.3%) |

**Sent every turn in the stage but only sometimes relevant.** All are rendered at `lib/render.js:263`; the source line is given below. Where only a clause is conditional, the size is not the possible saving.
- **Frontend only:** design's mockup rule, 160 (`lib/stages.js:275`). It checks only `design.mockup`, not whether the task is frontend.
- **Workflow:** clauses in survey's 251 rule (`:231`), verify's 233 (`:349`) and audit's 67 (`:378`) have no `dispatch.workflow` condition. The key's rendering uses I found are in briefs (`lib/render.js:776,1038`).
- **Working on fankeel itself:** survey 57 (`:228`), audit 60 (`:377`).
- **Other occasional cases:** build "From a plan" 202 (`:321`), design independent rows 139 (`:269`), audit fortnightly pass, part of a 141 rule (`:376`).
- **Stage agents:** these rules are correctly limited to controlled stages (`lib/render.js:148`), but some apply only on some turns:
  - TODO rule, 116 (`:924`); the slim variant drops it.
  - Build groups, 141 (`:931`).
  - `commit <file>` reply, 149 (`:932`).
  - Survey gate links, 282 (`:936`): conditional on `station.link`, not on a station running.
  - Clauses for deep thought (`:930`), relay files (`:935`) and neighbor pauses (`:937`).
  - "Any other answer", about 135 (`:938`); the slim variant drops it.
- **Away mode:** I saw no away-only rule in these renders. The "user is back" line is conditional (`hooks/inject.js:302,382`).

**Command** (from `F:/ymlab/fankeel`, as `node -e "$js"`; the harness passed this string as one quoted argument). The raw sizes and splits are in the tables above.
```js
const R=require('./lib/render.js'),S=require('./lib/stages.js'),P=require('./lib/profile.js');
const NOW=Date.parse('2026-08-21T12:00:00.000Z');
const mk=(stage)=>({sessionId:'aaaaaaaa-0000-4000-8000-000000000001',data:{task:'rework the colour ramp',claims:['statusline.ps1','statusline.sh'],stage,class:'architectural',route:S.FULL_ROUTE.slice(),active:true,started:new Date(NOW-72e5).toISOString(),updated:new Date(NOW-6e4).toISOString()}});
const TP=[true,false].flatMap(a=>[false,'opus'].map(m=>({values:{'land.integration':'merge','land.push':false,'land.archivePlan':a,guard:'ask','dispatch.floor':'sonnet','judge.model':'fable','design.mockup':m},sources:{'land.integration':'project','land.push':'project','land.archivePlan':'project',guard:'project','dispatch.floor':'machine','judge.model':'machine','design.mockup':m===false?'builtin':'project'},unreadable:[]})));
const proj=P.profileFor(process.cwd(),mk('build').data);
const full=(st,p)=>R.render({mine:mk(st),others:[],now:NOW,root:'/r',profile:p});
console.log('NAMES',S.NAMES.join(),'BLOCK_CAP',R.BLOCK_CAP,'PLUGIN_ROOT.length',R.PLUGIN_ROOT.length);
console.log('blockSizes none',JSON.stringify(R.blockSizes(undefined,'/r',NOW)));
console.log('blockSizes project',JSON.stringify(R.blockSizes(proj,'/r',NOW)));
console.log('stage.agents',JSON.stringify(proj.values['stage.agents']),'design.mockup',proj.values['design.mockup'],'sec',proj.values['security.local'],'prompt',Object.keys(proj.values).filter(k=>k.startsWith('prompt.')&&proj.values[k]).join());
for(const st of S.NAMES){const t=TP.map(p=>R.sizeAtReference(R.render({mine:mk(st),others:[],now:NOW,profile:p})));const m=R.renderMachine({mine:mk(st),profile:proj,root:'/r'});const rs=R.renderResume({mine:mk(st),profile:proj,root:'/r'});console.log('SIZE',st,'testProfilesMax',Math.max(...t),'machine',m?R.sizeAtReference(m):'-','resume',R.sizeAtReference(rs))}
console.log('init',R.sizeAtReference(R.renderInit({sessionId:mk('build').sessionId})));
const split=(out)=>{const L=out.split('\n'),i=L.indexOf('output shape:'),b=i<0?L:L.slice(0,i).concat(L.slice(i).join('\n'));return b.map((x,k)=>({x,n:R.sizeAtReference(x)+(k<b.length-1?1:0)}))};
for(const [label,p] of [['none',undefined],['project',proj]]){const B=Object.fromEntries(S.NAMES.map(s=>[s,split(full(s,p))]));
const groups={all:S.NAMES};if(p){groups.uncontrolled=S.NAMES.filter(s=>!S.controlling(s,p.values));groups.controlled=S.NAMES.filter(s=>S.controlling(s,p.values))}
for(const [g,names] of Object.entries(groups)){const common=B[names[0]].filter(c=>names.every(s=>B[s].some(d=>d.x===c.x)));console.log('== '+label+' fixed across '+g+' '+names.join());for(const c of common)console.log('  F',c.n,JSON.stringify(c.x.slice(0,60)));
for(const s of names){const tot=B[s].reduce((a,c)=>a+c.n,0),f=B[s].filter(c=>common.some(d=>d.x===c.x)).reduce((a,c)=>a+c.n,0);console.log('  SPLIT',s,'total',tot,'fixed',f,'specific',tot-f)}}
for(const s of S.NAMES){console.log('-- '+label+' '+s);B[s].slice().sort((a,b)=>b.n-a.n).slice(0,3).forEach(c=>console.log('  TOP',c.n,JSON.stringify(c.x.slice(0,60))));console.log('  ALL',B[s].map(c=>c.n+':'+c.x.slice(0,22).replace(/\n/g,' ')).join(' | '))}}
```
The byte figures came from a second `node -e` that applied `Buffer.byteLength(s.rules.join('\n'),'utf8')` to each entry in `S.STAGES`. I wrote no files and changed none. The tree already had uncommitted changes at my first status check.

could not check: whether the tests pass (not run); live-turn sizes with real claims, neighbors, notes, context or gate-page lines, or a real registry path (samples use `/r` and a fixed task); slim-variant caps in test files I didn't search.