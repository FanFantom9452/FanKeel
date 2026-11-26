// stage.js <list> : per stage (brain units by description/prompt, main sessions), the cost of
// "scripted" model calls (only fankeel-script / git-state Bash) sitting in runs of >=2 — the part a
// single REPL script could do in one call.
const fs=require('fs'),path=require('path');
const W=u=>(u.input_tokens||0)+2*(u.cache_creation_input_tokens||0)+0.1*(u.cache_read_input_tokens||0)+5*(u.output_tokens||0);
const SCRIPT=/^(?:\s*(?:cd [^;&]+(?:;|&&)\s*|unset [^;]+;\s*|export [^;]+;\s*|[A-Z_]+=\S+\s+))*node\s+\S*scripts[\/]([\w.-]+\.js)|^(?:\s*cd [^;&]+(?:;|&&)\s*)*git\s+(status|log|rev-parse|branch|diff --stat|show --stat|add|commit)/;
function cls(tools){if(!tools.length)return 'none';const k=[];for(const t of tools){if(t.name==='Bash'||t.name==='PowerShell'){const m=SCRIPT.exec(String(t.input.command||''));if(m){k.push('S:'+(m[1]||'git '+m[2]));continue}return 'other'}
 if(/^(Agent|SendMessage|Workflow)$/.test(t.name)){k.push('D:'+t.name);continue}return 'other'}return k}
const st={};const add=(s,k,v)=>{const o=st[s]||(st[s]={units:0,w:0,sw:0,collapse:0,scripts:{}});o[k]+=v;return o};
function stageOf(meta,prompt){const d=((meta&&meta.description)||'')+' '+(prompt||'');const m=/\b(survey|design|plan|build|verify|audit|land)\b/i.exec(d);return m?m[1].toLowerCase():'?'}
function one(file,stage){const L=fs.readFileSync(file,'utf8').split('\n');const calls=new Map(),order=[];
 for(const l of L){if(!l)continue;let e;try{e=JSON.parse(l)}catch{continue}if(e.type==='assistant'&&e.message&&e.message.model!=='<synthetic>'){const id=e.message.id;if(!calls.has(id)){calls.set(id,{u:{},t:[]});order.push(id)}const k=calls.get(id);k.u=e.message.usage||k.u;for(const c of e.message.content||[])if(c.type==='tool_use')k.t.push(c)}}
 const o=add(stage,'units',1);let run=[];
 const flush=()=>{if(run.length>=2){o.collapse+=run.slice(1).reduce((a,k)=>a+W(k.u),0)}run=[]};
 for(const id of order){const k=calls.get(id);const w=W(k.u);o.w+=w;const c=cls(k.t);
  if(Array.isArray(c)&&c.every(x=>x.startsWith('S:'))){o.sw+=w;run.push(k);for(const x of c){o.scripts[x]=(o.scripts[x]||0)+1;o.sc=o.sc||{};o.sc[x]=(o.sc[x]||0)+w/c.length}}else flush()}flush()}
const files=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(Boolean);
for(const f of files){try{one(f,'main')}catch{}const sd=f.replace(/\.jsonl$/,'')+'/subagents';if(!fs.existsSync(sd))continue;
 for(const s of fs.readdirSync(sd).filter(x=>x.endsWith('.jsonl'))){let meta=null;try{meta=JSON.parse(fs.readFileSync(path.join(sd,s.replace('.jsonl','.meta.json')),'utf8'))}catch{}
  if(!meta||meta.agentType!=='fankeel:fankeel-brain')continue;let p='';try{const first=fs.readFileSync(path.join(sd,s),'utf8').split('\n',3).map(x=>{try{return JSON.parse(x)}catch{return {}}}).find(e=>e.type==='user');p=typeof first.message.content==='string'?first.message.content:first.message.content.map(x=>x.text||'').join('')}catch{}
  try{one(path.join(sd,s),'brain:'+stageOf(meta,p.slice(0,300)))}catch{}}}
const usd=w=>'$'+(w*1.85e-6).toFixed(0);
console.log('stage | units | total | scripted calls | collapsible (runs >=2) | top scripts');
for(const [k,o] of Object.entries(st).sort((a,b)=>b[1].w-a[1].w))console.log(k,'|',o.units,'|',usd(o.w),'|',usd(o.sw),'('+(100*o.sw/o.w).toFixed(1)+'%)','|',usd(o.collapse),'('+(100*o.collapse/o.w).toFixed(1)+'%)','|',Object.entries(o.scripts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0].slice(2)+' '+x[1]).join(', '));
console.log('\ncost of scripted calls by script (main, brain:build, brain:survey):');
for(const s of ['main','brain:build','brain:survey','brain:verify'])console.log(s,Object.entries(st[s].sc||{}).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0].slice(2)+' '+usd(x[1])).join(', '));
