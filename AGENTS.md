# Piano Backings by Daniele: agent guide

Read this first. It holds what you cannot easily see from the code. Live site:
https://pianobackings.danielebuatti.com

This repo is public. Never commit keys, customer details or private notes.

## What it is

A shop and custom-order service for piano backing tracks. People buy finished
tracks from the shop, or order one on the request form in three tiers. There is
also an admin area (`/admin`) that runs orders, delivery, and publishing to
YouTube, TikTok and Instagram.

Stack: React 18, Vite 6, TypeScript, Tailwind 3, shadcn/ui, React Router,
react-query, Supabase, Stripe, Vercel. Package manager is **pnpm**.

## Commands

| Task | Command |
| --- | --- |
| Install | `pnpm install --frozen-lockfile` |
| Dev server (port 8080) | `pnpm dev` (add `--host 127.0.0.1` where there is no IPv6) |
| Types | `pnpm typecheck` |
| Lint | `pnpm lint` (baseline, January 2027: 0 errors, 11 warnings) |
| Build | `pnpm build` |

There is no test runner. Before you say something is done: run typecheck, lint
and build, then look at the changed screen at 375, 768 and 1280 px wide.

`pnpm build` also prerenders pages for search engines, so it needs
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Without them it stops with
"supabaseUrl is required". With a wrong key it passes but skips the song pages,
so read the output rather than trusting the exit code.

## What goes live, and how

Treat these as production actions.

- **Website:** Vercel hosts it. `VITE_*` values are baked in at build time, so
  changing one needs a redeploy.
- **Edge Functions:** a push to `main` that touches `supabase/functions/**` or
  `supabase/config.toml` deploys **all** of them
  (`.github/workflows/deploy-supabase-functions.yml`).
- **Migrations:** never applied by a push. Someone must run
  `.github/workflows/apply-migration.yml` by hand and name the file. Say so
  clearly whenever you add one.
- **The Supabase project is shared with scales.os.** Do not rename, drop or
  reset a table, policy or bucket until you know which app uses it.

## Where things live

- Routes: all in `src/App.tsx`. Pages in `src/pages/`, components in
  `src/components/`. Do not edit `src/components/ui/**` (shadcn); wrap it.
- A new public route also needs an entry in `vercel.json` rewrites. If search
  engines should see it, check `scripts/prerender-seo.mjs` and
  `shared/sitemap-pages.mjs` too.
- **Prices live in two files that must match:** `src/utils/pricing.ts` (what the
  customer sees) and `supabase/functions/_shared/pricing.ts` (orders,
  invoices, emails and payments).
- Shop data: `src/lib/shop-queries.ts`. After changing a product call
  `invalidateShopProducts(queryClient)`. There are two families of cache keys,
  and clearing one by hand leaves the other stale.
- Home page copy, testimonials and samples: `src/lib/home-content.ts`.
  Placeholders show only in development or with `VITE_SHOW_PLACEHOLDERS=true`.
  Never invent a testimonial or credit.
- Season Pack: credits are added to the buyer's account automatically and spent
  with the credit switch on the request form.

## Interface traps that have already caused bugs

- The `outline` Button has a white background. On a dark section, `text-white`
  alone gives white on white. Add `bg-transparent`.
- Button forces its icons to `size-4`. A size class on the icon may do nothing.
- The header is fixed, about 88 px tall on phones and 96 px on desktop. New
  pages need roughly `pt-28 md:pt-36`.
- The header uses its compact menu below `lg` (1024 px), not `md`. Check tablets.
- Sideways scrolling is clipped on `#main-content` in `App.tsx`. Clipping
  `body` does not work. Fix the element that is too wide first.
- React 18 warns about `fetchPriority`. Use `{...{ fetchpriority: "high" }}`.
- `DialogContent` has its own close button. Pass `hideCloseButton` if you draw
  one, and always include a `DialogTitle`.
- `--muted-foreground` also colours placeholder text. Keep it readable.
- Form fields need a linked label, and errors linked with `aria-describedby`.
- Some systems report no MIME type for audio such as `.m4a`. Do not reject a file
  just because its type is empty (see `src/components/FileInput.tsx`).

## Other documents

- `AI_RULES.md`: the original Dyad rules on structure and libraries.
- `ADMIN_NOTES.md`: Google accounts, secrets and sign-in setup.
- `.env.example`: every variable and where it belongs.
- `docs/`: publishing and scheduling, SEO log, shop catalogue, TikTok.
- `NOTES.md`: a record of one session in July 2026. Parts are out of date (the
  Terms and Privacy pages now exist). Do not treat it as current.

## Working style

- Australian English, plain words, no em dashes in copy or docs.
- Never send an email, publish a post, or take or refund a payment as a test.
- Follow-ups for Daniele go in the central Actionables store with the `act`
  command, if it is available. Check `act list --search` for a duplicate first.
  Do not start a private to-do list in this repo.
- When you learn something here the hard way, add it to this file.
