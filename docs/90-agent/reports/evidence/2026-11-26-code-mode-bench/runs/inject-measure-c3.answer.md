**Caps** (the unit is JS `.length`, i.e. UTF-16 characters, not bytes or tokens). `sizeAtReference` counts each plugin root as 59 characters (`lib/render.js:842-847`). Test limits are strict `<`.
- `BLOCK_CAP = 2640` (`lib/render.js:843`). `blockSizes` only returns one total per stage (`:853-861`); I split the blocks myself, one per output line, with the whole output template as one block.
- Full block: 2640, except survey 2720 and land 2670 (`tests/render.test.js:582`). Worst case with everything filled in: 3400 (`:528`). Controlled stage, from `render` and `renderResume`: 2400 (`:826`). Slim machine block: 1400 (`tests/render-machine.test.js:42`).
- A separate **UTF-8 byte** budget is set per stage in `lib/stages.js:235,273,303,328,353,382,422`, measured at `lib/stage-registry.js:61-65` and asserted at `tests/stage-registry.test.js:32`. Used/budget: survey 2810/2820, design 2707/2790, plan 2730/2760, build 2721/2760, verify 2621/2790, audit 2717/2790, land 2899/2900.

**This project's profile** (agents run survey, build and verify; workflow on; mockup `opus`). Headroom is cap minus size, so under `<` you can add one character fewer.

| stage | full turn | slim | cap, full / slim | headroom, full / slim |
|---|---|---|---|---|
| survey | 2204 (controlled) | 1359 | 2400 / 1400 | 196 / 41; `renderResume` 2392, so **8** |
| design | 2611 | none | 2640 | 29 |
| plan | 2610 | none | 2640 | 30 |
| build | 2196 (controlled) | 1363 | 2400 / 1400 | 204 / 37; resume 2384, so 16 |
| verify | 2061 (controlled) | 1226 | 2400 / 1400 | 339 / 174; resume 2249, so 151 |
| audit | 2617 | none | 2640 | 23 |
| land | 2661 | none | 2670 | **9**; 21 over `BLOCK_CAP` (warning only, `scripts/task.js:1626-1631`) |

The caps are asserted on test fixtures, not this live profile, and the slim test covers one fixture. The three selected tests (`:445`-area worst case, `:582`, `:826`) passed 3/3; worst case was 3386 of 3400. I didn't run the slim or byte-budget tests.

**Three largest blocks per stage** (project profile; sizes include the newline). Refs are `lib/stages.js` unless noted; "gate rule" is `PLAIN_RULE` at `lib/plain.js:217`, added at `lib/render.js:263`.
- survey: print-path 353 (`:935`), await 298 (`:878`, `:933`), survey links 282 (`:896`, `:936`)
- design: template 428 (`:277-289`), never-end-silently rule 396 (`:125`), gate rule 222
- plan: `:125` 434, per-task rule 223 (`:299`), gate rule 222
- build: print-path 352 (`:935`), await 297 (`:933`), stage command 260 (`:937`)
- verify: print-path 353 (`:935`), await 298 (`:933`), stage command 260 (`:937`)
- audit: template 687 (`:383-405`), `:125` 396, gate rule 222
- land: `:125` 380, template 314 (`:429-442`), gate rule 222

**Fixed overhead:** only **54** characters are identical in all seven stages: the sample's `touched:` line 39 (`lib/render.js:335`), `stage rules:` 13 (`:262`) and two blank lines. Controlled and in-session stages share little else, so compare within each group:

| group | identical blocks | fixed | stage-specific (fixed share) |
|---|---|---|---|
| in-session | `touched` 39, `stage rules:` 13, `stages.js:126` 88, `:127` 195, `:128` 115, gate rule 222, blanks 2 | **674** | design 1937 (25.8%), plan 1936 (25.8%), audit 1943 (25.8%), land 1987 (25.3%) |
| controlled | `touched` 39, `stage rules:` 13, plugin root 71 (`render.js:260`), TODO 116 (`stages.js:924`), stage command 260 (`:937`), template 68 (`:940`), blanks 2 | **569** | survey 1635 (25.8%), build 1627 (25.9%), verify 1492 (27.6%) |

- With the built-in profile (no agents), all seven share 674: survey 24.9%, design 27.5%, plan 25.8%, build 25.8%, verify 26.7%, audit 25.8%, land 26.6%.
- "Identical" means exact text. `:125` (380–434) is mostly shared wording, but the next-stage name changes it, so it counts as stage-specific.

**Emitted every turn, but only sometimes relevant** (`lib/stages.js` unless noted; "in-session" means no stage agent runs that stage):
- **Frontend:** `:275`, the mockup rule (160 here), depends on the project's `design.mockup`, not on whether the task is frontend. Survey's `users:` and `scale:` template lines (`:247-248`) appear in-session even with no screen.
- **Workflow:** `:231` (survey), `:349` (verify) and `:378` (audit) don't check `dispatch.workflow`, so they appear with it off. Here only `:378` shows, because survey and verify are controlled.
- **Away or handover:** `:415` (land's `收工清單` list) and template line `:436-440`'s remaining-work entry (`還剩什麼`) are always present; the list mainly fills after handover or away. The main away rule is not in this block (`:709-711`).
- **Only when working on fankeel itself:** `:228` (survey, in-session) and `:377` (audit).
- **Only on certain events, controlled stages:** TODO `:924`; deep-thought clause `:930`; commit `:932` (build, design, plan, verify); survey links `:936` (needs `station.link`, but not a running station); neighbour pause within `:937`; other answers `:938`. The slim block drops `:924`, `:930`, `:937` and `:938` (`lib/render.js:207,221`).
- **Other:** the gate rule is on every in-session turn (`lib/render.js:263`), though it matters only at a gate. Also build's "From a plan" (`:321`), audit's "Fortnightly" (`:376`), verify's docs-only or half-built route (`:346`) and land's deferred-step clause (`:425`).
- **Properly conditional:** stage-agent rules (`:953`), `security.local` (`:355`) and gate page links (`lib/render.js:395-398`).

**Command** (Git Bash, from `F:/ymlab/fankeel`; this is the main run, passed as one argument):
```bash
node -e 'const R=require("./lib/render.js"),P=require("./lib/profile.js"),S=require("./lib/stages.js");
const now=Date.parse("2026-08-21T12:00:00.000Z"),id="aaaaaaaa-0000-4000-8000-000000000001",cfg=P.configDirOf();
const profs={builtin:P.read(null,null),project:P.read(process.cwd(),cfg),agents:{values:{"stage.agents":S.NAMES.slice()},sources:{},unreadable:[]}};
for(const [pn,p] of Object.entries(profs)){
console.log("== "+pn+" stage.agents="+JSON.stringify(p.values["stage.agents"])+" workflow="+p.values["dispatch.workflow"]+" mockup="+p.values["design.mockup"]);
console.log("blockSizes",JSON.stringify(R.blockSizes(p,"/r",now)));
const all={};
for(const stage of S.FULL_ROUTE){
const data={task:"rework the colour ramp",claims:["statusline.ps1","statusline.sh"],stage,class:"architectural",route:S.FULL_ROUTE.slice(),active:true,started:new Date(now-72e5).toISOString(),updated:new Date(now-6e4).toISOString()};
const out=R.render({mine:{sessionId:id,data},others:[],now,root:"/r",profile:p}),m=R.renderMachine({mine:{sessionId:id,data},profile:p,root:"/r"});
const ls=out.split("\n"),t=ls.indexOf("output shape:"),bl=t<0?ls:ls.slice(0,t).concat(ls.slice(t).join("\n"));
all[stage]=bl.map((x,i)=>[x,R.sizeAtReference(x)+(i<bl.length-1?1:0)]);
console.log(stage,"full="+R.sizeAtReference(out),"raw="+out.length,"slim="+(m?R.sizeAtReference(m):"none"),"sum="+all[stage].reduce((a,b)=>a+b[1],0));}
const st=Object.keys(all),common=all[st[0]].filter(([x])=>st.every(s=>all[s].some(y=>y[0]===x))),fixed=common.reduce((a,b)=>a+b[1],0);
console.log("FIXED total="+fixed);for(const [x,n] of common)console.log("  F",n,JSON.stringify(x.slice(0,70)));
for(const s of st){const tot=all[s].reduce((a,b)=>a+b[1],0),f=all[s].filter(([x])=>common.some(c=>c[0]===x)).reduce((a,b)=>a+b[1],0);
console.log(s,"fixed="+f,"specific="+(tot-f),"pct="+(100*f/tot).toFixed(1));console.log("  blocks "+all[s].map(b=>b[1]).join(","));
for(const [x,n] of [...all[s]].sort((a,b)=>b[1]-a[1]).slice(0,3))console.log("  top",n,JSON.stringify(x.slice(0,70)));}}'
```
**Raw numbers** (order: survey, design, plan, build, verify, audit, land; each block list matched its total):
- Totals: built-in `2708,2451,2610,2613,2523,2617,2533`; project `2204,2611,2610,2196,2061,2617,2661`; all agents `2204,2071,2054,2196,2061,1938,1905`.
- Slim, all agents: `1359,1226,1218,1363,1226,1100,1069`. Project: survey, build and verify match; the rest have none.
- Project blocks, survey: `59,64,95,39,1,71,13,149,116,199,298,353,282,260,136,1,68`
- design: `59,64,95,39,1,13,396,88,195,115,65,97,113,103,139,78,140,160,222,1,428`
- plan: `57,64,90,39,1,71,13,434,88,195,115,141,109,156,212,223,86,92,222,1,201`
- build: `58,64,90,39,1,71,13,148,116,193,141,149,297,352,260,135,1,68`
- verify: `59,64,90,39,1,71,13,149,116,194,149,298,353,260,136,1,68`
- audit: `58,64,95,39,1,71,13,396,88,195,115,81,57,141,60,67,86,80,222,1,687`
- land: `57,64,95,39,1,71,13,380,88,195,115,123,167,72,49,26,67,131,52,56,86,177,222,1,314`

I got the two-group split from a second `node -e` with the same sample data, intersecting lines within each group. Byte figures came from `buildRegistry(process.cwd())`; tests ran with `node --test --test-name-pattern="readable preamble|stays a readable size|under the 2,400-character cap at a real" tests/render.test.js`. I wrote no scratch script; the tests use temporary fixtures. The tree already had changes, and the `git status` hash matched before and after the test run and at later checks (none taken before the first `node -e`).

could not check: real live-turn sizes, since the sample leaves out other sessions, notes, context warnings, gate links and text `hooks/inject.js` adds (stuck, back, queued, tune, waiting); the slim and byte-budget tests, which I didn't run; and whether each conditional rule is also needed for something I didn't trace.