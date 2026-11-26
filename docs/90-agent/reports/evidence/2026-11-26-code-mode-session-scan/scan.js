// scan.js <list> <out.jsonl> : per transcript (main + subagents), find chains of consecutive
// "mechanical" model calls (tool_use, little text, little output) and record what each chain ran.
const fs = require('fs'), path = require('path'), readline = require('readline');
const [list, outFile] = process.argv.slice(2);
const out = fs.createWriteStream(outFile);
const W = (u) => (u.input_tokens||0) + 2*(u.cache_creation_input_tokens||0) + 0.1*(u.cache_read_input_tokens||0) + 5*(u.output_tokens||0);
function head(name, inp) {
  if (name === 'Bash' || name === 'PowerShell') {
    let c = String(inp.command||'').replace(/^\s*(cd\s+[^;&]+(;|&&)\s*)+/,'').replace(/^\s*(unset|export|\$env:)[^;]*;\s*/,'');
    const m = /^(?:\S+=\S+\s+)*(\S+)(?:\s+(\S+))?/.exec(c) || [];
    let a = (m[1]||'').replace(/.*[\/]/,''), b = (m[2]||'');
    if (/^(node|npx|npm|git|claude|python|py|gh)$/.test(a)) return name+':'+a+' '+b.replace(/.*[\/]/,'').replace(/^-.*/,'-').slice(0,30);
    return name+':'+a.slice(0,30);
  }
  if (name === 'Read' || name === 'Edit' || name === 'Write') return name+':'+path.extname(String(inp.file_path||''));
  if (name.startsWith('mcp__')) return name.replace(/^mcp__[^_]+__/,'mcp:');
  return name;
}
async function one(file, meta) {
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  const calls = new Map(); const order = []; const resLen = new Map(); let prompt = null; let turn = 0; const turnOf = new Map();
  for await (const line of rl) {
    if (!line) continue; let e; try { e = JSON.parse(line); } catch { continue; }
    if (e.type === 'user' && e.message && !e.isMeta) {
      const c = e.message.content;
      if (typeof c === 'string' || (Array.isArray(c) && c.some(x => x.type === 'text'))) {
        const t = typeof c === 'string' ? c : c.filter(x=>x.type==='text').map(x=>x.text).join(' ');
        if (!/^<(local-command|system-reminder|task-notification)/.test(t.trim())) { turn++; if (!prompt) prompt = t.slice(0,160); }
      }
      if (Array.isArray(c)) for (const x of c) if (x.type === 'tool_result') resLen.set(x.tool_use_id, JSON.stringify(x.content||'').length);
    }
    if (e.type === 'assistant' && e.message && e.message.model !== '<synthetic>') {
      const id = e.message.id; if (!calls.has(id)) { calls.set(id, { u: e.message.usage||{}, tools: [], text: 0, turn }); order.push(id); }
      const k = calls.get(id); k.u = e.message.usage || k.u;
      for (const c of e.message.content||[]) { if (c.type==='text') k.text += c.text.length; if (c.type==='tool_use') k.tools.push({ id: c.id, h: head(c.name, c.input||{}) }); }
    }
  }
  let total = 0; for (const id of order) total += W(calls.get(id).u);
  const unit = { file: path.basename(file), proj: meta.proj, agent: meta.agent, prompt, calls: order.length, wtok: Math.round(total) };
  // chains: consecutive calls with tools, text<=300, out<=600, same turn
  let chain = [];
  const flush = () => { if (chain.length >= 3) {
      const heads = {}; let res = 0, w = 0, o = 0, cr = 0, w1 = W(chain[0].u); const seq = [];
      for (const k of chain) { w += W(k.u); o += k.u.output_tokens||0; cr += k.u.cache_read_input_tokens||0; for (const t of k.tools) { heads[t.h] = (heads[t.h]||0)+1; res += resLen.get(t.id)||0; if (seq.length < 12) seq.push(t.h); } }
      out.write(JSON.stringify({ ...unit, type: 'chain', n: chain.length, heads, seq, o, cr, res, w: Math.round(w), save: Math.round(w - w1) }) + '\n'); }
    chain = []; };
  let last = -1;
  for (const id of order) { const k = calls.get(id);
    const mech = k.tools.length && k.text <= 300 && (k.u.output_tokens||0) <= 600;
    if (!mech || k.turn !== last) flush(); last = k.turn; if (mech) chain.push(k); }
  flush();
  out.write(JSON.stringify({ ...unit, type: 'unit' }) + '\n');
}
(async () => {
  const files = fs.readFileSync(list, 'utf8').split('\n').filter(Boolean);
  let i = 0;
  for (const f of files) {
    const proj = f.split(/[\/]/).slice(-2)[0];
    try { await one(f, { proj, agent: 'main' }); } catch (e) {}
    const sd = f.replace(/\.jsonl$/, '') + '/subagents';
    if (fs.existsSync(sd)) for (const s of fs.readdirSync(sd).filter(x => x.endsWith('.jsonl'))) {
      let agent = 'sub'; try { agent = JSON.parse(fs.readFileSync(path.join(sd, s.replace('.jsonl','.meta.json')),'utf8')).agentType || 'sub'; } catch {}
      try { await one(path.join(sd, s), { proj, agent }); } catch (e) {}
    }
    if (++i % 50 === 0) console.error(i);
  }
  out.end(); console.log('done', i);
})();
