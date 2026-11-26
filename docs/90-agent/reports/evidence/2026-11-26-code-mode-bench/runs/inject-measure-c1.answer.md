**Size result:** the project's current profile puts `land` at 2661 characters. That passes its test cap of 2670 (`tests/render.test.js:582`) but is 21 over `BLOCK_CAP` 2640 (`lib/render.js:843`), which `scripts/task.js:1625-1630` uses to report room.

**Caps.** The unit is JavaScript `.length` (UTF-16 code units, called "chars"), with each plugin root counted as 59 (`lib/render.js:842-847`). All assertions are strict `<`.
- **Full block:** survey 2720, land 2670, others 2640 (`tests/render.test.js:582`). A worst case with notes, a neighbour session and a context line must be under 3400 (`:528`).
- **Other design/verify cases:** 2640 (`:942`, `:956`, `:971`; `tests/profile.test.js:649`).
- **Stage-agent (controlled) blocks:** 2400 for full and resume (`:802`, `:806`, `:826`); 2542 with a running-agent line (`:856`).
- **Other blocks:** init 1400 (`:607`, `:619`), or 2400 with the input warning (`:636`). Uncontrolled resume is under 2880 (`tests/resume.test.js:331`).
- **Slim block:** under 1400 and under 70% of full (`tests/render-machine.test.js:42-43`), checked on a `build` fixture only.
- **Separate byte budget:** UTF-8 bytes of the raw stage rules (`tests/stages.test.js:1263`). Used/limit: survey 695/2820, design 708/2790, plan 980/2760, build 900/2760, verify 814/2790, audit 497/2790, land 681/2900 (limits at `lib/stages.js:235-422`).

**Sizes.** "Test worst" is the largest of the test's four profiles; its headroom is cap − size, so one character less is usable. "Real" is this machine's merged profile, where survey, build and verify use stage agents.

| stage | no profile | test worst / cap / headroom | real | real headroom vs test cap | slim (all controlled; headroom vs 1400) |
|---|---|---|---|---|---|
| survey | 2708 | 2708 / 2720 / 12 | 2204, controlled | 196 (cap 2400) | 1359; 41 |
| design | 2451 | 2611 / 2640 / 29 | 2611 | 29 | 1226; 174 |
| plan | 2610 | 2610 / 2640 / 30 | 2610 | 30 | 1218; 182 |
| build | 2613 | 2613 / 2640 / 27 | 2196, controlled | 204 (cap 2400) | 1363; 37 |
| verify | 2523 | 2523 / 2640 / 117 | 2061, controlled | 339 (cap 2400) | 1226; 174 |
| audit | 2617 | 2617 / 2640 / 23 | 2617 | 23 | 1100; 300 |
| land | 2533 | 2661 / 2670 / 9 | 2661 | 9 | 1069; 331 |

- **Slim in real use:** only survey, build and verify get it (`hooks/inject.js:349-357`, `lib/render.js:209-225`).
- **All stages controlled, full / resume (cap 2400):** survey 2204/2392, design 2071/2259, plan 2054/2242, build 2196/2384, verify 2061/2249, audit 1938/2126, land 1905/2093. The tightest is survey resume, with 8 spare.
- **`BLOCK_CAP` with no profile:** survey's 2708 is 68 over, although its test passes.

**Three largest blocks, no profile** (T = output shape; A0 = first shared rule, `lib/stages.js:125`; P = plain-language rule, `lib/plain.js:217`):

| stage | blocks |
|---|---|
| survey | T 588, A0 397, "Scope from the tree" 250 |
| design | T 429, A0 395, P 221 |
| plan | A0 433, "Every Task" 222, P 221 |
| build | A0 397, T 314, P 221 |
| verify | A0 396, T 292, adversary 232 |
| audit | T 688, A0 395, P 221 |
| land | A0 379, T 315, P 221 |

**Real controlled stages, three largest** (path, wait, links and stage-move rules, `lib/stages.js:935`, `:878`, `:896`, `:937`):
- **survey:** path 352, wait 297, links 281.
- **build:** path 351, wait 296, stage move 259.
- **verify:** path 352, wait 297, stage move 259.
- **Others:** design is T 429, A0 395, P 221; plan and audit match the table above; land is A0 379, T 315, P 221.

**Identical in all seven, no profile:** `touched:` 38 (sample data, `lib/render.js:335`), `stage rules:` 12 (`:262`), shared rules 87, 194 and 114 (`lib/stages.js:126-128`), and P 221 (`lib/render.js:263`). That is 666, or **672 with newlines**; without `touched:` it is 633. With the real profile, all seven share only 52, because controlled stages drop these rules.

| stage (no profile) | fixed | stage-specific | fixed share |
|---|---|---|---|
| survey | 672 | 2036 | 24.8% |
| design | 672 | 1779 | 27.4% |
| plan | 672 | 1938 | 25.7% |
| build | 672 | 1941 | 25.7% |
| verify | 672 | 1851 | 26.6% |
| audit | 672 | 1945 | 25.7% |
| land | 672 | 1861 | 26.5% |

"Stage-specific" includes the header and A0. A0 is mostly the same wording, but its next-stage label changes. The `<plugin>` line (70) appears everywhere except design (`lib/render.js:260`).

**Sent every full turn but only sometimes relevant.** Sizes are for the whole line. Stage rules render at `lib/render.js:263`; the `:N` references below are in `lib/stages.js`.
- **Frontend:** the mockup rule (159, `:275`) depends on `design.mockup`, not on whether the task has a frontend. Stage-agent design turns it off (`:653`).
- **Workflow:** wording inside survey "Scope" (250, `:231`), the verify adversary rule (232, `:349`) and an audit rule (66, `:378`) ignores `dispatch.workflow`.
- **fankeel repo only:** survey (56, `:228`) and audit (59, `:377`).
- **Occasional work:** the fortnightly audit (140, `:376`), "From a plan" (201, `:321`), independent design rows (138, `:269`) and the half-built/docs-only verify rule (76, `:346`).
- **Stage agents:** these rules appear only when the stage is controlled, but some events they cover are occasional: new TODO (115, `:924`), build groups (140, `:931`; needs plan groups), commit request (148, `:932`) and survey links (281, `:936`). The relay-file and neighbour-pause clauses are at `:935` and `:937`. The slim block drops the TODO line and the whole stage-move line, including neighbour pause (`lib/render.js:207`, `:217`).
- **Away mode:** I found no per-turn call to `awayRule`; the search shows it at stage entry (`scripts/task.js:900`).

**Command**, run from `F:/ymlab/fankeel` as ``await $`cd ${R} && node -e ${js}` ``. The raw totals are in the tables above (`ctlFull`/`ctlResume`/`ctlSlim` mean all stages controlled). `blockSizes(real)` matched the Real column, and `realSlim` was 1359, 1363 and 1226 for survey, build and verify, `-` elsewhere. This is `js`:
```js
const R=require("./lib/render.js"),P=require("./lib/profile.js"),S=require("./lib/stages.js");
const NOW=Date.parse("2026-08-21T12:00:00.000Z"),sz=R.sizeAtReference,ST=S.NAMES;
const mine=(stage,o)=>({sessionId:"aaaaaaaa-0000-4000-8000-000000000001",data:Object.assign({task:"rework the colour ramp",claims:["statusline.ps1","statusline.sh"],stage,class:"architectural",route:S.FULL_ROUTE.slice(),active:true,started:"2026-09-19T09:30:12.345Z",updated:new Date(NOW-60e3).toISOString()},o)});
const full=(s,p,root)=>R.render({mine:mine(s),others:[],now:NOW,profile:p,root});
const T=[true,false].flatMap(a=>[false,"opus"].map(m=>({values:{"land.integration":"merge","land.push":false,"land.archivePlan":a,guard:"ask","dispatch.floor":"sonnet","judge.model":"fable","design.mockup":m},sources:{"land.integration":"project","land.push":"project","land.archivePlan":"project",guard:"project","dispatch.floor":"machine","judge.model":"machine","design.mockup":m===false?"builtin":"project"},unreadable:[]})));
const real=P.read(process.cwd(),P.configDirOf()),ctl={values:{"stage.agents":ST.slice()},sources:{},unreadable:[]};
console.log("blockSizes(null)",JSON.stringify(R.blockSizes(null,"/r",NOW)));
console.log("blockSizes(real)",JSON.stringify(R.blockSizes(real,"/r",NOW)));
console.log("real stage.agents",JSON.stringify(real.values["stage.agents"]),"mockup",real.values["design.mockup"],"security.local",JSON.stringify(real.values["security.local"]));
for(const s of ST){const m=(p)=>{const o=R.renderMachine({mine:mine(s),profile:p,root:"/r"});return o?sz(o):"-"};
const rr=(p)=>{const o=R.renderResume({mine:mine(s),profile:p,root:"/r"});return o?sz(o):"-"};
console.log(s,"testWorst",Math.max(...T.map(p=>sz(full(s,p)))),"real",sz(full(s,real,"/r")),"ctlFull",sz(full(s,ctl,"/r")),"ctlResume",rr(ctl),"ctlSlim",m(ctl),"realSlim",m(real),"budgetB",S.byName(s).budget,"rulesB",Buffer.byteLength(S.byName(s).rules.join("\n")))}
const dump=(tag,p,root,list)=>{const L={};for(const s of list){const a=full(s,p,root).split("\n"),i=a.indexOf("output shape:");const body=i<0?a:a.slice(0,i-1);L[s]=body.filter(x=>x);if(i>=0)L[s].push(a.slice(i-1).join("\n"));}
const common=L[list[0]].filter(x=>list.every(s=>L[s].includes(x)));
console.log("== "+tag+" common blocks");for(const c of common)console.log(sz(c),c.slice(0,70));
for(const s of list){const t=sz(full(s,p,root)),f=common.reduce((n,c)=>n+sz(c)+1,0);console.log(tag,s,"total",t,"fixed(+NL)",f,"specific",t-f);L[s].forEach((x,k)=>console.log("  ",sz(x),x.replace(/\n/g," / ").slice(0,75)))}};
dump("sample",null,"/r",ST);
dump("real",real,"/r",ST);
```
I changed no files. I didn't run the test suite, so caps come from reading the assertions and sizes from the command. The working tree already had uncommitted changes, including `.fankeel/profile.json`, so "real" reflects that modified file.

could not check: whether the tests pass; slim or resume sizes with live notes, context or running agents; the 3400 worst case; what `prompt_bytes` counts in the stage registry.