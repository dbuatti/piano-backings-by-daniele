import { readFileSync } from 'node:fs';

const SUPABASE_URL = 'https://kyfofikkswxtwgtqutdu.supabase.co';
// Read key from env first, then fall back to .env in the project root (one-time setup).
let key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
if (!key) {
  try {
    const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    const m = envText.match(/^SUPABASE_SERVICE_ROLE_KEY=(.+)$/m);
    if (m) key = m[1].trim().replace(/^['"]|['"]$/g, '');
  } catch {}
}
if (!key || key.includes('NEED_FROM_USER')) {
  console.error('SUPABASE_SERVICE_ROLE_KEY not set. Edit .env once to add it (Supabase → Project Settings → API → service_role).');
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

async function sb(path, opts = {}) {
  const res = await fetch(SUPABASE_URL + path, { headers, ...opts });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  if (!res.ok) { console.error('HTTP', res.status, path, text.slice(0,500)); process.exit(1); }
  return json;
}

// --- slot maths (port of src/utils/nextWeeklySlot.ts) ---
function zonedTimeToUtc(year, month, day, hour, minute, timeZone) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone, hour12: false, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit' });
  const parts = Object.fromEntries(dtf.formatToParts(new Date(guess)).map(p => [p.type, Number(p.value)]));
  const hourClear = parts.hour === 24 ? 0 : parts.hour;
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, hourClear, parts.minute, parts.second);
  const offset = asUtc - guess;
  return new Date(guess - offset);
}
function todayInZone(timeZone, from) {
  const dtf = new Intl.DateTimeFormat('en-CA', { timeZone, year:'numeric', month:'2-digit', day:'2-digit' });
  const [y,m,d] = dtf.format(from).split('-').map(Number);
  return { y, m, d };
}
function getZonedParts(d, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone, hour12:false, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
  const p = Object.fromEntries(dtf.formatToParts(d).map(x => [x.type, Number(x.value)]));
  return { y:p.year, mo:p.month, d:p.day, h:p.hour===24?0:p.hour, mi:p.minute };
}
function addDaysInZone(d, days, timeZone) {
  const { y, mo, d: day, h, mi } = getZonedParts(d, timeZone);
  const base = new Date(Date.UTC(y, mo-1, day+days));
  return zonedTimeToUtc(base.getUTCFullYear(), base.getUTCMonth()+1, base.getUTCDate(), h, mi, timeZone);
}
function nextDailyTime(cfg, from) {
  const [h,m] = cfg.weekly_time.split(':').map(Number);
  const today = todayInZone(cfg.timezone, from);
  for (let off=0; off<=2; off++) {
    const base = new Date(Date.UTC(today.y, today.m-1, today.d+off));
    const cand = zonedTimeToUtc(base.getUTCFullYear(), base.getUTCMonth()+1, base.getUTCDate(), h, m, cfg.timezone);
    if (cand.getTime() > from.getTime()) return cand;
  }
  throw new Error('no daily time');
}
const DAY_MS = 86400000;
function nextPublishingSlot(cfg, from=new Date()) {
  const [h,m] = cfg.weekly_time.split(':').map(Number);
  if (cfg.schedule_mode === 'interval') return nextDailyTime(cfg, from);
  const today = todayInZone(cfg.timezone, from);
  for (let off=0; off<=8; off++) {
    const base = new Date(Date.UTC(today.y, today.m-1, today.d) + off*DAY_MS);
    if (base.getUTCDay() !== cfg.weekly_dow) continue;
    const cand = zonedTimeToUtc(base.getUTCFullYear(), base.getUTCMonth()+1, base.getUTCDate(), h, m, cfg.timezone);
    if (cand.getTime() > from.getTime()) return cand;
  }
  throw new Error('no weekly slot');
}
function clampInterval(days) { return Math.min(Math.max(Number(days ?? 5), 1), 90); }
function allocateSlots(cfg, count, existing, from=new Date()) {
  const tz = cfg.timezone;
  const taken = new Set(existing.filter(d => d.getTime() > from.getTime()).map(d => d.getTime()));
  const slots = [];
  if (cfg.schedule_mode === 'interval') {
    const step = clampInterval(cfg.interval_days);
    const anchors = existing.map(d => d.getTime());
    let candidate = anchors.length ? addDaysInZone(new Date(Math.max(...anchors)), step, tz) : nextDailyTime(cfg, from);
    while (candidate.getTime() <= from.getTime()) candidate = addDaysInZone(candidate, step, tz);
    for (let i=0; i<count; i++) {
      while (taken.has(candidate.getTime())) candidate = addDaysInZone(candidate, step, tz);
      slots.push(candidate); taken.add(candidate.getTime());
      candidate = addDaysInZone(candidate, step, tz);
    }
    return slots;
  }
  let cursor = new Date(from);
  for (let i=0; i<count; i++) {
    const s = nextPublishingSlot(cfg, cursor);
    if (taken.has(s.getTime())) { cursor = new Date(s.getTime()+1); i--; continue; }
    slots.push(s); taken.add(s.getTime());
    cursor = new Date(s.getTime()+1);
  }
  return slots;
}

// --- main ---
const settingsRows = await sb('/rest/v1/publishing_settings?select=*&id=eq.1');
const settings = Array.isArray(settingsRows) ? settingsRows[0] : settingsRows;
const cfg = {
  schedule_mode: settings.schedule_mode || 'weekly',
  interval_days: settings.interval_days,
  weekly_dow: settings.weekly_dow ?? 2,
  weekly_time: settings.weekly_time || '09:00',
  timezone: settings.timezone || 'Australia/Sydney',
};
console.log('Cadence:', cfg.schedule_mode, cfg.schedule_mode==='weekly' ? `dow=${cfg.weekly_dow}` : `every ${cfg.interval_days}d`, cfg.weekly_time, cfg.timezone);
console.log('auto_book:', settings.auto_book, 'social_auto_post:', settings.social_auto_post);

const pubs = await sb('/rest/v1/publications?select=id,platform,status,scheduled_for,asset_id,metadata,content_assets(storage_path,request_id,song_title,show,mime_type,aspect)&platform=eq.youtube&order=created_at.asc&limit=500');
const yt = Array.isArray(pubs) ? pubs : [];

const existingSlots = yt.filter(p => p.scheduled_for && ['approved','scheduled','publishing'].includes(p.status)).map(p => new Date(p.scheduled_for));
const bookable = yt.filter(p => ['draft','pending_approval','approved'].includes(p.status) && !p.scheduled_for);

console.log('\nExisting future slots:', existingSlots.map(d=>d.toISOString()));
console.log('Bookable videos:', bookable.length);
for (const p of bookable) {
  const a = p.content_assets || {};
  console.log(`  - ${p.id} | ${a.song_title || '?'} — ${a.show || ''} | path=${a.storage_path?'yes':'no'} | desc=${p.metadata?.description?'yes':'no'}`);
}

if (bookable.length < 4) {
  console.log(`\nOnly ${bookable.length} bookable video(s); need 4. Record more videos first (or mark existing rows bookable). Aborting without changes.`);
  process.exit(0);
}

const chosen = bookable.slice(0,4);
const slots = allocateSlots(cfg, 4, existingSlots, new Date());
console.log('\nComputed 4 slots:');
slots.forEach((s,i) => console.log(`  ${i+1}. ${s.toISOString()} (${s.toLocaleString('en-AU',{timeZone:cfg.timezone})}) -> ${chosen[i].content_assets?.song_title}`));

const nowIso = new Date().toISOString();
// Update each chosen row
for (let i=0; i<chosen.length; i++) {
  const p = chosen[i];
  const slotIso = slots[i].toISOString();
  const res = await fetch(SUPABASE_URL + `/rest/v1/publications?id=eq.${p.id}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'approved', approved_at: nowIso, scheduled_for: slotIso, error: null, attempts: 0 }),
  });
  if (!res.ok) { console.error('PATCH failed', p.id, res.status, await res.text()); process.exit(1); }
  console.log(`Booked ${p.id} -> ${slotIso}`);
}

// Reset failed teasers for chosen request ids
const reqIds = [...new Set(chosen.map(p => p.content_assets?.request_id).filter(Boolean))];
if (reqIds.length) {
  // fetch teaser rows for those requests
  const inList = reqIds.map(id => `"${id}"`).join(',');
  const teasers = await sb(`/rest/v1/publications?select=id,platform,status,content_assets(request_id)&platform=in.(tiktok,instagram)&content_assets.request_id=in.(${reqIds.join(',')})`);
  // simpler: fetch all tiktok/instagram rows and filter client-side
  const allTeasers = await sb('/rest/v1/publications?select=id,platform,status,content_assets(request_id)&platform=in.(tiktok,instagram)&limit=500');
  const failedTeaserIds = (Array.isArray(allTeasers)?allTeasers:[]).filter(t => t.status==='failed' && reqIds.includes(t.content_assets?.request_id)).map(t=>t.id);
  if (failedTeaserIds.length) {
    const res = await fetch(SUPABASE_URL + `/rest/v1/publications?id=in.(${failedTeaserIds.join(',')})`, {
      method: 'PATCH',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'pending_approval', attempts: 0, error: null, scheduled_for: null }),
    });
    if (!res.ok) console.error('teaser reset failed', res.status, await res.text());
    else console.log(`Reset ${failedTeaserIds.length} failed teaser(s) to pending_approval.`);
  }
}

console.log('\nDone. Booked 4 videos. Teasers will be armed by run-social-queue if social_auto_post is on.');
console.log('Run the workers to process: run-publish-queue and run-social-queue.');
