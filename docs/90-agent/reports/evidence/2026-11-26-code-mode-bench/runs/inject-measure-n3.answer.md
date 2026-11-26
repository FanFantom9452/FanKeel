**Unit:** every cap on the injected block counts JavaScript `.length` (UTF-16 code units, which the tests call "chars"), not bytes or tokens. Sizes assume a 59-character plugin root (`lib/render.js:842-847`). The assertions use a strict `<`, so you can add at most headroom − 1.

**Caps**
- `BLOCK_CAP = 2640` is at `lib/render.js:843`. `blockSizes` (`:853-861`) returns only one total per stage, so I split the blocks myself. Your `:844-911` range covers only part of this; lines `:20-30` and `:420` of the test file aren't cap assertions, and `:603` starts the init-block test.
- Full turn: `<2720` for survey, `<2670` for land and `<2640` for the rest (`tests/render.test.js:582`). With everything populated it's `<3400` (`:528`).
- Controlled stages: `<2400` (`:826`; also `:802`, `:806`), or `<2542` for build with a running-agent mark (`:856`). Resume is `<2880` (`tests/resume.test.js:331`). Slim is `<1400` and under 70% of full (`tests/render-machine.test.js:42-43`).
- Init block: `<1400` (`tests/render.test.js:607`), or `<2400` with the input warning (`:636`).
- Other limits cover rules only: `<2000` chars (`tests/stages.test.js:100-102`), and per-stage `budget` in **UTF-8 bytes** (`:1263`; for example, land's is 2900 at `lib/stages.js:422`).

**Command** (Git Bash, from `F:/ymlab/fankeel`; nothing written):
```bash
node -e '
const R=require("./lib/render.js"),S=require("./lib/stages.js"),P=R.sizeAtReference,N=S.FULL_ROUTE,t=Date.parse("2026-08-21T12:00:00Z");
const mk=(v)=>({values:v,sources:Object.fromEntries(Object.keys(v).map(k=>[k,"project"])),unreadable:[]});
const data=(stage)=>({task:"rework the colour ramp",claims:["statusline.ps1","statusline.sh"],stage,class:"architectural",route:N.slice(),active:true,started:new Date(t-7200e3).toISOString(),updated:new Date(t-60e3).toISOString()});
const mine=(s)=>({sessionId:"aaaaaaaa-0000-4000-8000-000000000001",data:data(s)});
const full=(s,p)=>R.render({mine:mine(s),others:[],now:t,root:"/r",profile:p});
const base={"land.integration":"merge","land.push":false,guard:"ask","dispatch.floor":"sonnet","judge.model":"fable"};
const TP=[true,false].flatMap(a=>[false,"opus"].map(m=>mk({...base,"land.archivePlan":a,"design.mockup":m})));
const ctl=mk({"stage.agents":N.slice()});
console.log("blockSizes({})",JSON.stringify(R.blockSizes({},"/r",t)));
const real=require("./lib/profile.js").read(process.cwd(),require("./lib/profile.js").configDirOf());
console.log("blockSizes(repo profile)",JSON.stringify(R.blockSizes(real,"/r",t)),"stage.agents=",JSON.stringify(real.values["stage.agents"]),"mockup=",real.values["design.mockup"],"workflow=",real.values["dispatch.workflow"]);
const cut=(o)=>{const L=o.split("\n"),i=L.indexOf("output shape:");const b=L.slice(0,i<0?L.length:i).filter(x=>x);if(i>=0)b.push(L.slice(i).join("\n"));return b};
for(const [name,fn] of [["DEFAULT",s=>full(s,mk({}))],["TESTWORST",s=>TP.map(p=>full(s,p)).reduce((a,b)=>P(b)>P(a)?b:a)],["CTL_FULL",s=>full(s,ctl)],["CTL_RESUME",s=>R.renderResume({mine:mine(s),profile:ctl,root:"/r"})],["CTL_SLIM",s=>R.renderMachine({mine:mine(s),profile:ctl,root:"/r"})]]){
const O=Object.fromEntries(N.map(s=>[s,fn(s)])),B=Object.fromEntries(N.map(s=>[s,cut(O[s])]));
const fixed=B[N[0]].filter(x=>N.every(s=>B[s].includes(x)));
console.log("\n== "+name);
for(const x of fixed)console.log("FIXED",P(x),JSON.stringify(x.slice(0,70)));
for(const s of N){const f=fixed.reduce((n,x)=>n+P(x),0),tot=P(O[s]),inb=B[s].reduce((n,x)=>n+P(x),0);
console.log(s,"total="+tot,"fixed="+f,"specificBlocks="+(inb-f),"newlines="+(tot-inb),"| top: "+B[s].filter(x=>!fixed.includes(x)).sort((a,b)=>P(b)-P(a)).slice(0,3).map(x=>P(x)+" "+JSON.stringify(x.replace(/^  - /,"").slice(0,38))).join(" ; "),"| topAll: "+B[s].slice().sort((a,b)=>P(b)-P(a)).slice(0,3).map(x=>P(x)+" "+JSON.stringify(x.replace(/^  - /,"").slice(0,22))).join(" ; "))}}
'
```
A second `node -e` call measured the individual rules listed under conditional blocks.

**Sizes (size / headroom).** "Full" is the worst of the test's four profiles with stage agents off (cap at `tests/render.test.js:582`). The other columns turn stage agents on for all seven stages. Slim applies only to controlled stages on machine turns (`hooks/inject.js:344-357`); its limit is only tested on one sample entry.

| stage | full / room (cap) | controlled full, <2400 | resume, <2400 | slim, <1400 |
|---|---|---|---|---|
| survey | 2708 / 12 (2720) | 2204 / 196 | 2392 / 8 | 1359 / 41 |
| design | 2611 / 29 (2640) | 2071 / 329 | 2259 / 141 | 1226 / 174 |
| plan | 2610 / 30 (2640) | 2054 / 346 | 2242 / 158 | 1218 / 182 |
| build | 2613 / 27 (2640) | 2196 / 204 | 2384 / 16 | 1363 / 37 |
| verify | 2523 / 117 (2640) | 2061 / 339 | 2249 / 151 | 1226 / 174 |
| audit | 2617 / 23 (2640) | 1938 / 462 | 2126 / 274 | 1100 / 300 |
| land | 2661 / 9 (2670) | 1905 / 495 | 2093 / 307 | 1069 / 331 |

- **Defaults:** `blockSizes({})` gives 2708, 2451, 2610, 2613, 2523, 2617, 2533, in table order.
- **This repo's profile** (controlled: survey, build, verify): 2204, 2611, 2610, 2196, 2061, 2617, **2661**. Land passes its test cap but is 21 over `BLOCK_CAP`, which `scripts/task.js:1626` counts as over.

**Three largest blocks, full turn** ("shape" is the whole output template, counted as one block; "ask" is the first shared gate rule, whose text varies by stage, `lib/stages.js:125`)

| stage | top three | next stage-specific block, where a shared one is in the top three |
|---|---|---|
| survey | shape 587, ask 397, scope rule 250 (`lib/stages.js:231`) | — |
| design | shape 428, ask 395, `plain` rule 221 | mockup 159 (`:275`) |
| plan | ask 433, `Files` rule 222 (`:299`), `plain` 221 | pre-gate check 211 |
| build | ask 397, shape 313, `plain` 221 | "From a plan" 201 (`:321`) |
| verify | ask 396, shape 291, adversary 232 (`:349`) | — |
| audit | shape 687, ask 395, `plain` 221 | Fortnightly 140 (`:376`) |
| land | ask 379, shape 314, `plain` 221 | archive rule 176 (`:425`) |

**Identical in all seven stages (full turn): 666**
- `plain` rule 221 (`lib/plain.js:217`).
- Shared rules: "Say what you did" 194, CJK 114, "Background" 87 (`lib/stages.js:126-128`).
- `stage rules:` 12, and `touched:` 38 (`lib/render.js:335`). `touched:` depends on the sample entry; without it the overhead is 628.
- The `<plugin> =` line (70, `lib/render.js:260`) appears in every stage but design, so it isn't counted.
- Controlled full has 562 identical, resume 750 and slim 150. For controlled full that's `touched:` 38, plugin line 70, header 12, TODO rule 115, stage-move rule 259 and shape 68. Resume swaps `touched:` for a 226 missing-`gateAt` notice, which appeared because the sample has no `gateAt`. Slim keeps only the plugin line, header and shape.

**Fixed vs. the rest** (the rest includes newlines, stage headers and the near-identical ask rule)

| stage | full: fixed + rest (% fixed) | controlled full: 562 + rest | slim: 150 + rest |
|---|---|---|---|
| survey | 666 + 2042 (24.6%) | 1642 (25.5%) | 1209 (11.0%) |
| design | 666 + 1945 (25.5%) | 1509 (27.1%) | 1076 (12.2%) |
| plan | 666 + 1944 (25.5%) | 1492 (27.4%) | 1068 (12.3%) |
| build | 666 + 1947 (25.5%) | 1634 (25.6%) | 1213 (11.0%) |
| verify | 666 + 1857 (26.4%) | 1499 (27.3%) | 1076 (12.2%) |
| audit | 666 + 1951 (25.5%) | 1376 (29.0%) | 950 (13.6%) |
| land | 666 + 1995 (25.0%) | 1343 (29.5%) | 919 (14.0%) |

**Sent every turn but only sometimes relevant.** Full-turn rules are rendered at `lib/render.js:251,263`; the source line is in `lib/stages.js`. Sizes are in chars.
- **Frontend:** the mockup rule (159, `:275`) depends only on `design.mockup` being on (`:141-148`, `:653`). Neither that check nor the rule text looks for a frontend task.
- **Workflow:** wording in survey (`:231`, inside the 250), verify (`:349`, inside the 232) and audit (`:378`, 66) appears whatever `dispatch.workflow` says. That setting is only read for the stage agent's brief (`lib/render.js:712,775`).
- **Only in the fankeel repo:** survey `:228` (56) and audit `:377` (59).
- **Only in certain situations:**
  - Survey's capped, truncated or skipped-scan clauses (`:231`).
  - Design's independent-work rule (138, `:269`).
  - Build "From a plan" (201, `:321`).
  - Verify "Half-built" (76, `:346`).
  - Audit "Fortnightly" (140, `:376`).
  - Land's archive rule, which needs a plan that chose an approach (`:425-427`).
- **Controlled, tied to an event** (sizes from build):
  - TODO wanted (115, `:924`).
  - Dispatch, including the deep-thought ask (192, `:930`).
  - Build groups (140, `:931`; build only).
  - Commit file (148, `:932`).
  - Returned path and relay handling (351, `:935`).
  - Stage move or down (259, `:937`).
  - Any other answer (81, `:938`).
  - Slim drops TODO, Dispatch, stage move and Any other answer (`lib/render.js:207,216`).
- **Survey links:** this rule (281, `:936`) depends on the `station.link` setting, not on a station actually running. It stays in slim.
- **Away mode:** I saw no away-only rule in the per-turn blocks; the away rule is described as printed at stage entry (`lib/stages.js:708-712`).
- **Stage agents:** the controller block is correctly limited to controlled stages (`lib/render.js:146-157`, `lib/stages.js:945`).

I made no changes and created no scratch file. `git status` already showed modified docs and `.fankeel` files and many untracked tests; the part filtered to `lib/`, `tests/` and `hooks/` showed only untracked entries.

could not check: I didn't run the test suite; I didn't measure the 2542, 2880 or 3400 cases or init blocks; per-block figures use the sample entry with no notes, neighbours, worktree or custom prompts; I didn't check whether the mockup or other skills limit these rules further.