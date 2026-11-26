// usage.js <transcript.jsonl> → one JSON line: turns, tokens, tool chars, wall secs, final text length, done
const fs=require('fs');const f=process.argv[2];
const L=fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
const seen=new Map();const real=new Set();let toolChars=0,tools={},t0=null,t1=null,last=null;
for(const e of L){const ts=e.timestamp&&Date.parse(e.timestamp);if(ts){t0=t0??ts;if(e.type==='assistant'&&e.message?.model!=='<synthetic>')t1=ts}
 if(e.type==='assistant'&&e.message&&e.message.model!=='<synthetic>'){seen.set(e.message.id,e.message.usage);for(const c of e.message.content||[]){if(c.type==='tool_use'){tools[c.name]=(tools[c.name]||0)+1;real.add(c.id)}if(c.type==='text')last={text:c.text,stop:e.message.stop_reason}}
  if(e.message.stop_reason)last&&(last.stop=e.message.stop_reason)}
 if(e.type==='user'&&Array.isArray(e.message?.content))for(const c of e.message.content)if(c.type==='tool_result'&&real.has(c.tool_use_id)){const v=typeof c.content==='string'?c.content:JSON.stringify(c.content);toolChars+=v.length}}
const u={in:0,cw:0,cr:0,out:0};for(const x of seen.values()){if(!x)continue;u.in+=x.input_tokens||0;u.cw+=x.cache_creation_input_tokens||0;u.cr+=x.cache_read_input_tokens||0;u.out+=x.output_tokens||0}
// weights fitted to one -p costUSD (1h cache write = 2x input, read = 0.1x, output = 5x)
const w=u.in+2*u.cw+0.1*u.cr+5*u.out;const cost=w*1.85e-6;
console.log(JSON.stringify({calls:seen.size,...u,wtok:Math.round(w),cost:+cost.toFixed(3),toolChars,tools,secs:Math.round((t1-t0)/1000),answerLen:last?.text?.length||0,done:last?.stop==='end_turn'}));
if(process.argv[3])fs.writeFileSync(process.argv[3],last?.text||'');
