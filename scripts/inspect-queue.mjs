import { readFileSync } from 'node:fs';
const SUPABASE_URL = 'https://kyfofikkswxtwgtqutdu.supabase.co';
let key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
if (!key) {
  const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  const m = envText.match(/^SUPABASE_SERVICE_ROLE_KEY=(.+)$/m);
  if (m) key = m[1].trim().replace(/^['"]|['"]$/g, '');
}
const headers = { apikey: key, Authorization: `Bearer ${key}` };
async function sb(path) { const r = await fetch(SUPABASE_URL+path,{headers}); const t=await r.text(); if(!r.ok){console.error(r.status,t);process.exit(1);} return JSON.parse(t); }
const pubs = await sb('/rest/v1/publications?select=id,platform,status,scheduled_for,asset_id,metadata,content_assets(song_title,show,request_id,storage_path)&order=created_at.asc&limit=1000');
console.log('Total publications:', pubs.length);
const byPlatform = {};
for (const p of pubs) { byPlatform[p.platform] = (byPlatform[p.platform]||0)+1; }
console.log('By platform:', byPlatform);
const byStatus = {};
for (const p of pubs) { byStatus[p.status] = (byStatus[p.status]||0)+1; }
console.log('By status:', byStatus);
console.log('\nAll YouTube rows:');
for (const p of pubs.filter(x=>x.platform==='youtube')) {
  const a = p.content_assets||{};
  console.log(`  ${p.id} | ${p.status} | slot=${p.scheduled_for||'none'} | ${a.song_title||'?'} — ${a.show||''} | req=${a.request_id||'none'} | path=${a.storage_path?'yes':'no'}`);
}
console.log('\nDelivered tracks count (backing_requests):');
const reqs = await sb('/rest/v1/backing_requests?select=id,song,show,no_socials&limit=1000');
console.log('  total requests:', reqs.length);
console.log('  no_socials:', reqs.filter(r=>r.no_socials).length);
