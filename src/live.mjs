// Snapshot of live, verifiable data for the case studies: chain reads + public CI status.
// Run: node src/live.mjs  →  research/live-data.json (merged with the previous snapshot; a failed read keeps the old value).
import fs from 'fs';
import { execFileSync } from 'child_process';
import { SNTRY, ONAIR, LASTWORD, HEIRLOOM } from './chains.mjs';
const OUT = 'research/live-data.json';
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const rpc = async (url, method, params, ms = 12000) => {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: ac.signal }); const j = await r.json(); if (j.error) throw new Error(JSON.stringify(j.error)); return j.result; } finally { clearTimeout(t); }
};
const now = new Date().toISOString();
const out = { ...prev };
const ok = (k, v) => { out[k] = { ...v, at: now }; console.log('ok', k); };
const fail = (k, e) => console.log('FAIL', k, String(e).slice(0, 160), prev[k] ? '(kept previous)' : '(none)');

// Sntry.Fun — Monad mainnet (chain 143)
try {
  const chain = parseInt(await rpc(SNTRY.rpc, 'eth_chainId', []), 16); if (chain !== 143) throw new Error('chain ' + chain);
  const block = parseInt(await rpc(SNTRY.rpc, 'eth_blockNumber', []), 16);
  const coins = Number(BigInt(await rpc(SNTRY.rpc, 'eth_call', [{ to: SNTRY.factory, data: SNTRY.countSel }, 'latest'])));
  const code = {}; for (const [n, a] of SNTRY.contracts) { const c = await rpc(SNTRY.rpc, 'eth_getCode', [a, 'latest']); code[n] = (c.length - 2) / 2; }
  if (Object.values(code).some(v => v < 100)) throw new Error('missing bytecode');
  ok('sntry', { chain, block, coins, code });
} catch (e) { fail('sntry', e); }

// Onair — Solana devnet programs
try {
  const progs = {}; let lastTs = 0; let proof24 = null;
  for (const [n, a] of ONAIR.programs) {
    const info = await rpc(ONAIR.rpc, 'getAccountInfo', [a, { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }]);
    const sig = await rpc(ONAIR.rpc, 'getSignaturesForAddress', [a, { limit: n === 'onair_proof' ? 1000 : 1 }]);
    const ts = sig[0]?.blockTime || 0; lastTs = Math.max(lastTs, ts);
    if (n === 'onair_proof') { const cut = Date.now() / 1000 - 86400; const c = sig.filter(s => s.blockTime >= cut).length; proof24 = { n: c, capped: c >= 1000 }; }
    progs[n] = { executable: !!info.value?.executable, last: ts ? new Date(ts * 1000).toISOString() : null };
  }
  if (!Object.values(progs).every(p => p.executable)) throw new Error('not all executable');
  ok('onair', { programs: progs, last: new Date(lastTs * 1000).toISOString(), proof24 });
} catch (e) { fail('onair', e); }

// LastWord — NEAR testnet
try {
  const acc = await rpc(LASTWORD.rpc, 'query', { request_type: 'view_account', finality: 'final', account_id: LASTWORD.account });
  const keys = await rpc(LASTWORD.rpc, 'query', { request_type: 'view_access_key_list', finality: 'final', account_id: LASTWORD.account });
  const full = keys.keys.filter(k => k.access_key.permission === 'FullAccess').length;
  const r = await rpc(LASTWORD.rpc, 'query', { request_type: 'call_function', finality: 'final', account_id: LASTWORD.account, method_name: 'get_vaults', args_base64: Buffer.from(JSON.stringify({ from_index: 0, limit: 200 })).toString('base64') });
  const vaults = JSON.parse(Buffer.from(r.result).toString());
  const states = {}; vaults.forEach(v => states[v.state] = (states[v.state] || 0) + 1);
  ok('lastword', { codeHash: acc.code_hash, hashMatches: acc.code_hash === LASTWORD.publishedHash, fullAccessKeys: full, vaults: vaults.length, states });
} catch (e) { fail('lastword', e); }

// Heirloom — QoreChain testnet (EVM chain 9800)
try {
  const chain = parseInt(await rpc(HEIRLOOM.rpc, 'eth_chainId', []), 16); if (chain !== 9800) throw new Error('chain ' + chain);
  const end = parseInt(await rpc(HEIRLOOM.rpc, 'eth_blockNumber', []), 16);
  const code = (await rpc(HEIRLOOM.rpc, 'eth_getCode', [HEIRLOOM.vault, 'latest'])).length / 2 - 1;
  const ranges = []; for (let b = HEIRLOOM.deployBlock; b <= end; b += 10000) ranges.push([b, Math.min(end, b + 9999)]);
  const logs = [];
  for (let i = 0; i < ranges.length; i += 12) { const part = await Promise.all(ranges.slice(i, i + 12).map(([a, z]) => rpc(HEIRLOOM.rpc, 'eth_getLogs', [{ address: HEIRLOOM.vault, fromBlock: '0x' + a.toString(16), toBlock: '0x' + z.toString(16) }], 20000))); part.forEach(p => logs.push(...p)); }
  const created = logs.filter(l => l.topics[0] === HEIRLOOM.topics.created), deposits = logs.filter(l => l.topics[0] === HEIRLOOM.topics.deposited).length;
  ok('heirloom', { chain, block: end, code, vaults: created.length, vaultIds: created.map(l => l.topics[1]), deposits, events: logs.length });
} catch (e) { fail('heirloom', e); }

// CI evidence (GitHub Actions, main branch). Public repos link to their runs; private ones are counts and dates only.
const gh = (args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf8' }));
const CI = { onair: ['onair', 'ci', false], 'oath-table': ['Oathtable', 'CI', false], heirloom: ['Heirloom', '__wf__', true, 'ci.yml'], lastword: ['Will-wallet', '__wf__', true, 'keeper.yml'], 'driven-grow': ['Driven-grow', 'CI', false], civicard: ['Civicard', 'ci', false] };
const ci = {};
for (const [slug, [repo, wf, pub, file]] of Object.entries(CI)) {
  try {
    const runs = gh(['run', 'list', '-R', `bigbenny1231/${repo}`, '-L', '200', ...(file ? ['-w', file] : []), '--json', 'conclusion,workflowName,createdAt,headBranch,status']).filter(r => (wf === '__wf__' || r.workflowName === wf) && ['main', 'master'].includes(r.headBranch) && r.status === 'completed' && r.conclusion !== 'skipped' && r.conclusion !== 'cancelled');
    if (!runs.length) throw new Error('no runs');
    const recent = runs.slice(0, 50);
    ci[slug] = { repo: pub ? repo : null, workflow: wf === '__wf__' ? runs[0].workflowName : wf, file: pub ? file : null, last: runs[0].createdAt, lastOk: runs[0].conclusion === 'success', recentOk: recent.filter(r => r.conclusion === 'success').length, recentN: recent.length };
    console.log('ci', slug, ci[slug].recentOk + '/' + ci[slug].recentN, ci[slug].lastOk);
  } catch (e) { console.log('FAIL ci', slug, String(e).slice(0, 100)); if (prev.ci?.[slug]) ci[slug] = prev.ci[slug]; }
}
out.ci = ci; out.ciAt = now;
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('wrote', OUT);
