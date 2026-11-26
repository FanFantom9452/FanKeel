const fs=require('fs');const L=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(Boolean).map(JSON.parse);
const units=L.filter(x=>x.type==='unit'),chains=L.filter(x=>x.type==='chain');
const tot=units.reduce((a,u)=>a+u.wtok,0);const usd=w=>'$'+(w*1.85e-6).toFixed(0);
console.log('units',units.length,'main',units.filter(u=>u.agent==='main').length,'total',usd(tot),'(sonnet-equivalent weights; opus calls cost more)');
const ag={};for(const u of units){const a=ag[u.agent]||(ag[u.agent]={n:0,w:0,cw:0,save:0});a.n++;a.w+=u.wtok}
for(const c of chains){const a=ag[c.agent];a.cw+=c.w;a.save+=c.save}
console.log('\nagent | units | total | in chains | chain-collapse upper bound');
for(const [k,a] of Object.entries(ag).sort((x,y)=>y[1].w-x[1].w).slice(0,14))console.log(k,'|',a.n,'|',usd(a.w),'|',(100*a.cw/a.w).toFixed(0)+'%','|',usd(a.save));
// signature: dominant head family
const fam=h=>h.replace(/:(\.\w+)$/,'').replace(/^(mcp:browser)_.*/,'$1').replace(/^(mcp:computer)_?.*/,'$1');
const sig={};for(const c of chains){const e=Object.entries(c.heads).sort((a,b)=>b[1]-a[1]);const tot=e.reduce((a,b)=>a+b[1],0);
 const top=e[0][0];const k=(e[0][1]/tot>=0.6?top:'mixed:'+e.slice(0,2).map(x=>x[0]).join('+'));const s=sig[k]||(sig[k]={n:0,calls:0,save:0,res:0,agents:{},ex:[]});
 s.n++;s.calls+=c.n;s.save+=c.save;s.res+=c.res;s.agents[c.agent]=(s.agents[c.agent]||0)+1;if(s.ex.length<3&&c.n>=5)s.ex.push((c.prompt||'').replace(/\s+/g,' ').slice(0,70))}
console.log('\nchain signature | chains | avg len | upper-bound save | tool chars | top agents');
for(const [k,s] of Object.entries(sig).sort((a,b)=>b[1].save-a[1].save).slice(0,int=+process.argv[3]||30))
 console.log(k,'|',s.n,'|',(s.calls/s.n).toFixed(1),'|',usd(s.save),'|',Math.round(s.res/1e6)+'M','|',Object.entries(s.agents).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0].replace('fankeel:','')+' '+x[1]).join(', '));
