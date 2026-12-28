// Canonical production site URL for customer-facing links.
//
// The SITE_URL secret has been left pointing at the retired
// pianobackingsbydaniele.vercel.app alias before, which sent buyers to the old
// domain and to dashboard links they couldn't open as guests. Normalise it in
// one place so emails, invoices and Stripe redirects always use the live domain.
export const CANONICAL_SITE_URL = 'https://pianobackings.danielebuatti.com';

const LEGACY_HOSTS = new Set([
  'pianobackingsbydaniele.vercel.app',
  'www.pianobackingsbydaniele.vercel.app',
]);

export function siteUrlFrom(raw?: string | null): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return CANONICAL_SITE_URL;
  try {
    const parsed = new URL(trimmed);
    if (LEGACY_HOSTS.has(parsed.hostname.toLowerCase())) return CANONICAL_SITE_URL;
    return trimmed;
  } catch {
    return CANONICAL_SITE_URL;
  }
}

export const SITE_URL = siteUrlFrom(
  typeof Deno !== 'undefined' ? Deno.env.get('SITE_URL') : undefined,
);
