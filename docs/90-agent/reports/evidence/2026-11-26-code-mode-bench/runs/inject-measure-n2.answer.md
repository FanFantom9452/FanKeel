**Caps.** The unit is characters (JavaScript `.length`, so not bytes or tokens), adjusted as if the plugin root were 59 characters long (`lib/render.js:842-846`).
- **Code constant:** `BLOCK_CAP = 2640` (`lib/render.js:843`).
- **Per-stage full block:** `size < (survey 2720 : land 2670 : 2640)` (`tests/render.test.js:582`).
- **Other full-block caps:** worst case with everything filled in `< 3400` (`:528`); stage-agent (controlled) block `< 2400` (`:802,806,826`); the same with a running-agent mark `< 2542` (`:856`); init `< 1400` (`:607,619`) or `< 2400` with the input line (`:636`).
- **Slim block:** `< 1400` (`tests/render-machine.test.js:42`).
- **A separate cap in bytes:** each stage's joined rules must fit `stage.budget` in UTF-8 bytes (`tests/stages.test.js:1263`; values at `lib/stages.js:235,273,303,328,353,382,422`).

**Sizes.** Headroom is cap minus size. The tests use `<`, so you can add one character fewer. "Full" is the largest of the four profiles at `tests/render.test.js:568-572`. "Controlled" means every stage has a stage agent. "Slim" is `renderMachine` (`lib/render.js:209`), which `hooks/inject.js:349-357` uses only for controlled stages on machine events.

| stage | full | cap / headroom | controlled / headroom (cap 2400) | slim / headroom (cap 1400) |
|---|---|---|---|---|
| survey | 2708 | 2720 / 12 | 2204 / 196 | 1359 / 41 |
| design | 2611 | 2640 / 29 | 2071 / 329 | 1226 / 174 |
| plan | 2610 | 2640 / 30 | 2054 / 346 | 1218 / 182 |
| build | 2613 | 2640 / 27 | 2196 / 204 | 1363 / 37 |
| verify | 2523 | 2640 / 117 | 2061 / 339 | 1226 / 174 |
| audit | 2617 | 2640 / 23 | 1938 / 462 | 1100 / 300 |
| land | 2661 | 2670 / 9 | 1905 / 495 | 1069 / 331 |

- `task.js profile set` compares every stage with 2640 (`scripts/task.js:1625-1630`). With these inputs, survey would count as 68 over and land as 21 over, although both pass their test caps.
- The slim test uses a different fixture (6-stage route; agents on survey, build and verify only). Its 1400 cap is applied to my numbers only for comparison.

**Three largest blocks per stage** (single lines with the `  - ` prefix, without the newline). A0 is the gate rule (`lib/stages.js:125`), P the `plain` rule (`lib/plain.js:217`) and A2 the "say what you did" rule (`lib/stages.js:127`).

| stage | first | second | third |
|---|---|---|---|
| survey | A0 397 | scoping rule 250 (`stages.js:231`) | P 221 |
| design | A0 395 | P 221 | A2 194 |
| plan | A0 433 | Dispatch line 222 (`:299`) | P 221 |
| build | A0 397 | P 221 | ledger rule 201 (`:321`) |
| verify | A0 396 | adversary 232 (`:349`) | P 221 |
| audit | A0 395 | P 221 | A2 194 |
| land | A0 379 | P 221 | A2 194 |

**Lines identical in all seven stages** (701 characters before newlines):
- **Rules:** P 221; A2 194; CJK rule 114 (`stages.js:128`); background rule 87 (`:126`).
- **Fixture data:** `touched:` 38 (`render.js:335`). It matches only because every sample claims the same files.
- **Framing:** `then AskUserQuestion` 22 (each template); `output shape:` 13 (`render.js:267`); `stage rules:` 12 (`:262`); blank lines 0.

**Fixed versus stage-specific** (newlines included; the total varies with the number of blank lines):

| stage | fixed | stage-specific | fixed share |
|---|---|---|---|
| survey | 713 | 1995 | 26.3% |
| design | 713 | 1898 | 27.3% |
| plan | 713 | 1897 | 27.3% |
| build | 712 | 1901 | 27.3% |
| verify | 712 | 1811 | 28.2% |
| audit | 716 | 1901 | 27.4% |
| land | 711 | 1950 | 26.8% |

"Stage-specific" means any line that isn't identical everywhere. It includes A0, which is mostly shared wording with per-stage values filled in, plus the header, route and class lines. The `<plugin> =` line (70, `render.js:260`) appears in every stage except design.

**Sent every turn but only sometimes relevant.** In the full block, rules are output at `render.js:263` and template lines at `:268`. Source lines below are in `lib/stages.js`.
- **Only when working on fankeel itself:** survey `:228` (56) and audit `:377` (59).
- **Only when the fortnightly audit runs:** audit rule `:376` (140) and its template lines `:393-394`. The knip/deptry lines `:390-391` (85, 37) have no condition in the template.
- **Workflows:** audit `:378` (66) and the last sentence of verify `:349` apply only where the host allows a workflow. The workflow clause in survey `:231` also needs wide reading or no match.
- **Only with two or more independent file rows:** design `:269` (138). It asks to add `plan` to the route, and it was sent even though the sample route already has `plan`.
- **Marked "omit this line" when empty:** `:336`, `:400`, `:402`.
- **Already conditional:** the frontend mockup rule (`:275`, filtered at `:654`), `security.local` (`:355`), the stage-agent block (`render.js:148`) and gate links (`:395-397`). The away rule isn't in the per-turn rules; its comment says it prints at stage entry (`stages.js:708-711`). `away=<y|n>` (`:249`) is a survey field that always needs an answer.

**Command**, run in Git Bash. It wrote no files; the `git status` changes I saw aren't from these commands.
```bash
cd F:/ymlab/fankeel && node -e '
const R=require("./lib/render.js"),S=require("./lib/stages.js");
console.log("NAMES",S.NAMES.join(","),"FULL",S.FULL_ROUTE.join(","),"BLOCK_CAP",R.BLOCK_CAP,"root len",R.PLUGIN_ROOT.length,"mark occurrences->59");
const now=Date.parse("2026-08-21T12:00:00.000Z");
console.log("blockSizes(undefined)",JSON.stringify(R.blockSizes(undefined,"/r",now)));
const P=[true,false].flatMap(a=>[false,"opus"].map(m=>({values:{"land.integration":"merge","land.push":false,"land.archivePlan":a,guard:"ask","dispatch.floor":"sonnet","judge.model":"fable","design.mockup":m},sources:{"land.integration":"project","land.push":"project","land.archivePlan":"project",guard:"project","dispatch.floor":"machine","judge.model":"machine","design.mockup":m===false?"builtin":"project"},unreadable:[]})));
const mk=s=>({sessionId:"aaaaaaaa-0000-4000-8000-000000000001",data:{task:"rework the colour ramp",claims:["statusline.ps1","statusline.sh"],stage:s,class:"architectural",route:S.FULL_ROUTE.slice(),active:true,started:new Date(now-72e5).toISOString(),updated:new Date(now-6e4).toISOString()}});
const sz=R.sizeAtReference; const per={};
for(const s of S.NAMES){const outs=P.map(p=>R.render({mine:mk(s),others:[],now,profile:p}));const i=outs.reduce((b,o,j)=>sz(o)>sz(outs[b])?j:b,0);const out=outs[i];
 const on={values:{"stage.agents":S.NAMES.slice()},sources:{},unreadable:[]};const c=R.render({mine:mk(s),others:[],now,root:"/r",profile:on}),mc=R.renderMachine({mine:mk(s),profile:on,root:"/r"});
 console.log(s,"profiles",outs.map(sz).join("/"),"raw",out.length,"controlled",sz(c),"machine",mc&&sz(mc),"bs",R.blockSizes(P[i],"/r",now)[s]);per[s]=out.split("\n").map(t=>({t,n:sz(t)}));}
const common=S.NAMES.map(s=>new Set(per[s].map(x=>x.t))).reduce((a,b)=>new Set([...a].filter(x=>b.has(x))));
for(const s of S.NAMES){const b=per[s];const fx=b.filter(x=>common.has(x.t));const fixed=fx.reduce((a,x)=>a+x.n,0)+fx.length;const total=b.reduce((a,x)=>a+x.n,0)+b.length-1;
 console.log("##",s,"total",total,"fixed(incl newline)",fixed,"specific",total-fixed,"lines",b.length);for(const x of [...b].sort((p,q)=>q.n-p.n).slice(0,3))console.log("  top",x.n,common.has(x.t)?"[fixed]":"",x.t.slice(0,90));}
console.log("COMMON");for(const t of common)console.log(sz(t),JSON.stringify(t.slice(0,100)));
for(const s of S.NAMES){console.log("== lines",s);for(const x of per[s])if(!common.has(x.t))console.log(" ",x.n,x.t.slice(0,70));}'
```
**Raw numbers** (order: survey, design, plan, build, verify, audit, land). `BLOCK_CAP` is 2640 and the local root is 16 characters.
- **Four profiles:** all four match for each stage except design (`2451/2611/2451/2611`) and land (`2661/2661/2600/2600`).
- **Unadjusted largest:** 2665, 2611, 2567, 2570, 2480, 2574, 2618. `blockSizes` with each stage's largest profile matched "full".
- **`blockSizes(undefined)`:** 2708, 2451, 2610, 2613, 2523, 2617, 2533.
- **Other output:** controlled, slim, fixed and specific values are in the tables. The per-line sizes I relied on are quoted above; the rest of that list is left out for length.

could not check: I ran no tests; I didn't measure the 3400 worst case, `renderResume`, init, the running-agent mark or the byte budgets; I didn't list every block for controlled or slim output, or split their fixed overhead.