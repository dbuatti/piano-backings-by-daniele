-- Fix typo artist name "Flloyd Collins" -> "Floyd Collins" (act 129).
-- The slug /shop/through-the-mountain-flloyd-collins is generated from
-- artist_name by api/sitemap.xml.ts, so the redirect alone never removed
-- it from the sitemap. One-row UPDATE; sitemap self-cleans afterwards.
update public.products
set artist_name = 'Floyd Collins'
where artist_name = 'Flloyd Collins';
