import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Clock, Key, Mic2, Music, ShoppingCart, Check, Sparkles, Headphones, Mic } from 'lucide-react';
import Header from '@/components/Header';
import Seo from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { useCart } from '@/hooks/useCart';
import { MAX_CART_ITEMS } from '@/contexts/cart-context';
import { useAppSettings } from '@/hooks/useAppSettings';
import { SITE_URL } from '@/lib/site';
import { trackConversion } from '@/lib/analytics';
import { songIntro, useSongCatalog, type ShopSong } from '@/lib/songs';
import type { ShopProduct } from '@/lib/shop-queries';
import {
  CATEGORY_LABELS,
  CUSTOM_TIERS,
  findSong,
  formatDuration,
  formatKey,
  relatedSongs,
  songLabel,
  songPath,
  songSeo,
} from '../../shared/song-catalog.mjs';
import NotFound from './NotFound';
import Breadcrumb from '@/components/Breadcrumb';
import { ShareButton } from '@/components/ShareButton';
import SongPreviewPlayer from '@/components/SongPreviewPlayer';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIER_ICONS: Record<string, React.ElementType> = { 'note-bash': Mic, 'audition-ready': Headphones, 'full-song': Sparkles };

const variantLabel = (v: ShopProduct) =>
  [CATEGORY_LABELS[v.category] || 'Backing track', formatKey(v.key_signature), (v.vocal_ranges || []).join(' / '), formatDuration(v.duration_seconds)]
    .filter(Boolean)
    .join(' · ');

const Fact: React.FC<{ icon: React.ElementType; label: string; value: string }> = ({ icon: Icon, label, value }) => (
  <div className="rounded-2xl bg-white border border-primary/10 p-4 shadow-[0_4px_18px_rgba(28,3,87,0.04)]">
    <dt className="flex items-center gap-2 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] sm:tracking-[0.2em] text-gray-400">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent/10">
        <Icon size={13} className="text-accent" aria-hidden="true" />
      </span>
      {label}
    </dt>
    <dd className={value ? 'mt-2.5 text-[15px] sm:text-base font-black leading-snug text-primary' : 'mt-2.5 text-[15px] font-semibold leading-snug text-gray-400'}>
      {value || 'Not listed yet'}
    </dd>
  </div>
);

const SongView: React.FC<{ song: ShopSong; catalog: ShopSong[] }> = ({ song, catalog }) => {
  const cart = useCart();
  const { toast } = useToast();
  const { isServiceClosed } = useAppSettings();
  const intro = songIntro(song);
  const seo = songSeo(song, SITE_URL, intro);
  const related = relatedSongs(catalog, song, 3);

  const addToCart = (v: ShopProduct, buyNow = false) => {
    trackConversion('buy_click', { where: 'song_page', what: buyNow ? 'buy_now' : 'add_to_cart', song: song.slug, price: v.price });
    const already = cart.isInCart(v.id);
    if (!already && cart.count >= MAX_CART_ITEMS) {
      toast({ title: 'Cart is full', description: `You can buy up to ${MAX_CART_ITEMS} items at once.`, variant: 'destructive' });
      return;
    }
    cart.addItem({
      productId: v.id,
      title: v.title,
      artistName: v.artist_name,
      variantLabel: (v.vocal_ranges || []).join('/') || formatKey(v.key_signature) || null,
      price: v.price,
      currency: v.currency || 'AUD',
      productType: v.product_type,
    });
    if (buyNow) {
      cart.setOpen(true);
      return;
    }
    toast({
      title: already ? 'Already in your cart' : 'Added to cart',
      description: v.title,
      action: <ToastAction altText="View cart" onClick={() => cart.setOpen(true)}>View cart</ToastAction>,
    });
  };

  const orderLink = (tierId: string) =>
    `/form-page?${new URLSearchParams({ tier: tierId, song: song.title, show: song.show }).toString()}`;

  return (
    <div className="min-h-screen bg-[#FDFCF7]">
      <Seo 
        title={seo.title} 
        description={seo.description} 
        canonicalUrl={seo.url}
        alternateLanguages={[
          { hrefLang: 'en-AU', href: seo.url },
          { hrefLang: 'en-US', href: seo.url },
          { hrefLang: 'en-GB', href: seo.url },
          { hrefLang: 'x-default', href: seo.url },
        ]}
      />
      <Header />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-24">
        <Breadcrumb items={[
          { label: 'Home', href: '/' },
          { label: 'Backing track library', href: '/shop' },
          { label: songLabel(song), href: `/shop/${song.slug}` },
        ]} />

        <div className="mt-2">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.22em] text-accent">Piano backing track</p>
          <h1 className="mt-3 text-4xl sm:text-5xl md:text-6xl font-black text-primary tracking-tighter leading-[0.98]">
            {song.title}
            {song.show && (
              <span className="mt-3 block text-xl sm:text-2xl md:text-3xl font-black text-primary/55 tracking-tight">
                from {song.show}
              </span>
            )}
          </h1>
        </div>

        <p className="mt-5 sm:mt-6 text-base sm:text-lg md:text-xl text-gray-600 font-medium leading-relaxed max-w-3xl">{intro}</p>

        <dl className="mt-7 sm:mt-8 grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <Fact icon={Key} label={song.keys.length > 1 ? 'Keys' : 'Key'} value={song.keys.join(' / ')} />
          <Fact icon={Mic2} label="Voice type" value={song.voices.join(' / ')} />
          <Fact icon={Clock} label="Duration" value={song.durations.join(' / ')} />
          <Fact icon={Music} label="Track" value={song.categories.map((c) => CATEGORY_LABELS[c] || c).join(' / ')} />
        </dl>

        <div className="mt-7 sm:mt-8">
          <ShareButton 
            url={`${SITE_URL}/shop/${song.slug}`} 
            title={songLabel(song)} 
            description={`Piano backing track of "${song.title}"${song.show ? ` from ${song.show}` : ''}. Instant download from $${song.minPrice.toFixed(2)} ${song.currency}.`}
          />
        </div>

        <SongPreviewPlayer src={song.previewUrl} title={song.title} />

        <section className="mt-12 sm:mt-14" aria-labelledby="buy-recorded">
          <h2 id="buy-recorded" className="text-2xl md:text-3xl font-black text-primary tracking-tight">Buy this recording</h2>
          <p className="mt-2 text-sm sm:text-base text-gray-600 font-medium">Instant download after checkout. MP3 320kbps, prices in AUD.</p>
          <ul className="mt-5 sm:mt-6 space-y-3">
            {song.variants.map((v) => {
              const inCart = cart.isInCart(v.id);
              return (
                <li key={v.id} className="rounded-2xl sm:rounded-3xl bg-white border border-primary/10 p-4 sm:p-5 shadow-[0_4px_18px_rgba(28,3,87,0.04)]">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-black text-primary leading-snug">{variantLabel(v)}</p>
                        {inCart && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary/30 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-primary">
                            <Check className="h-3 w-3" /> In cart
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-primary tracking-tight">${Number(v.price).toFixed(2)}</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">AUD</span>
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:w-auto">
                      <Button
                        variant="outline"
                        onClick={() => inCart ? cart.setOpen(true) : addToCart(v)}
                        className="h-11 rounded-xl border-2 border-primary/20 text-primary font-black"
                      >
                        {inCart ? <Check className="mr-2 h-4 w-4" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
                        {inCart ? 'View cart' : 'Add to cart'}
                      </Button>
                      <Button onClick={() => addToCart(v, true)} className="h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-black">
                        Buy now
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-12 sm:mt-14" aria-labelledby="buy-custom">
          <h2 id="buy-custom" className="text-2xl md:text-3xl font-black text-primary tracking-tight">Or have it recorded in your key</h2>
          <p className="mt-2 text-sm sm:text-base text-gray-600 font-medium">
            A new recording made for you: your key, your cut, your tempo. Free transposition, delivered worldwide.
          </p>
          {isServiceClosed && (
            <p className="mt-3 text-sm font-bold text-accent">Custom orders are paused at the moment. The recorded tracks above are still available.</p>
          )}
          <div className="mt-5 sm:mt-6 grid gap-3 sm:gap-4 md:grid-cols-3">
            {CUSTOM_TIERS.map((tier) => {
              const Icon = TIER_ICONS[tier.id] || Music;
              return (
                <div key={tier.id} className="flex flex-col rounded-3xl bg-white border border-primary/10 p-5 sm:p-6 shadow-[0_4px_18px_rgba(28,3,87,0.04)]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/10">
                    <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-xl font-black text-primary">{tier.name}</h3>
                  <p className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-primary tracking-tight">${tier.price}</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">AUD</span>
                  </p>
                  <p className="mt-2 text-sm sm:text-base text-gray-600 font-medium flex-1">{tier.blurb}</p>
                  <Button asChild className="mt-5 h-11 rounded-xl bg-accent hover:bg-accent/90 text-white font-black">
                    <Link
                      to={orderLink(tier.id)}
                      onClick={() => trackConversion('buy_click', { where: 'song_page', what: tier.id, song: song.slug, price: tier.price })}
                    >
                      Order {tier.name} – ${tier.price}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14 sm:mt-16" aria-labelledby="related">
            <h2 id="related" className="text-2xl md:text-3xl font-black text-primary tracking-tight">You might also like</h2>
            <ul className="mt-5 sm:mt-6 grid gap-3 sm:gap-4 md:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link to={songPath(r)} className="block h-full rounded-3xl bg-white border border-primary/10 p-5 sm:p-6 hover:border-accent hover:shadow-lg transition-all">
                    <p className="font-black text-primary text-lg leading-snug">{r.title}</p>
                    {r.show && <p className="text-sm font-bold text-gray-500 mt-1">{r.show}</p>}
                    <p className="text-xs font-bold text-gray-400 mt-3">
                      {[r.keys.join(' / '), r.voices.join(' / ')].filter(Boolean).join(' · ') || CATEGORY_LABELS[r.categories[0]]}
                    </p>
                    <p className="mt-3 text-sm font-black text-accent">From ${r.minPrice.toFixed(2)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
};

/** /shop/:slug — one song, with all its recorded versions and custom-order tiers. */
const SongPage = () => {
  const { slug = '' } = useParams();
  const { catalog, isLoading, error } = useSongCatalog();

  if (isLoading || (error && !catalog.length)) {
    return (
      <div className="min-h-screen bg-[#FDFCF7]">
        <Header />
        <div className="max-w-5xl mx-auto px-4 pt-32" role="status" aria-live="polite">
          <div className="h-12 w-3/4 rounded-2xl bg-primary/5 animate-pulse" />
          <div className="mt-6 h-24 rounded-2xl bg-primary/5 animate-pulse" />
          <span className="sr-only">Loading…</span>
        </div>
      </div>
    );
  }

  // Old links used the product id: send them to the song's page.
  if (UUID.test(slug)) {
    const owner = catalog.find((s) => s.variants.some((v) => v.id === slug));
    return owner ? <Navigate to={songPath(owner)} replace /> : <NotFound />;
  }

  const match = findSong(catalog, slug);
  if (!match) return <NotFound />;
  if (match.redirect) return <Navigate to={`/shop/${match.redirect}`} replace />;
  return <SongView song={match.song} catalog={catalog} />;
};

export default SongPage;
