// Bespoke quote pages: /quote/<slug> renders the matching QuoteConfig as a
// customer-facing quote + order form. To send a new quote, add an entry here
// (and upload any sheet music to the `sheet-music` bucket, linking its public URL).
//
// Pricing note: the customer-facing breakdown is `lineItems`. On submit the page
// sends `submitTrackType` + `submitServices` through the normal order flow, so
// pick values whose server price equals the quote total (full-song $50 +
// rush-order $15 = $65 for Loren's harmony pack).

export interface QuoteLineItem {
  label: string;
  detail?: string;
  price: number;
}

export interface QuoteConfig {
  slug: string;
  clientName: string;
  clientEmail: string;
  heading: string;
  subheading: string;
  songTitle: string;
  musicalOrArtist: string;
  songKey: string;
  lineItems: QuoteLineItem[];
  included: string[];
  sheetMusicUrl?: string;
  sheetCaption?: string;
  sheetPreviewUrl?: string;
  /** Prefilled (editable) order notes sent with the order. */
  notes: string;
  submitTrackType: string;
  submitServices: string[];
}

const LOREN_SHEET =
  'https://kyfofikkswxtwgtqutdu.supabase.co/storage/v1/object/public/sheet-music/1796943255689-Never_Shut_Up_Again___Heathers_Loren_Hunter.pdf';

export const QUOTES: Record<string, QuoteConfig> = {
  'loren-harmony': {
    slug: 'loren-harmony',
    clientName: 'Loren Hunter',
    clientEmail: 'lorenhunter8@gmail.com',
    heading: 'Never Shut Up Again',
    subheading: 'Harmony teach pack — for your workshop',
    songTitle: 'Never Shut Up Again',
    musicalOrArtist: 'Heathers',
    songKey: 'D Major (2♯)',
    lineItems: [
      { label: 'Harmony track 1', detail: 'Top part, played up front', price: 10 },
      { label: 'Harmony track 2', detail: 'Second part, played up front', price: 10 },
      { label: 'Harmony track 3', detail: 'Third part, played up front', price: 10 },
      { label: 'Harmony track 4', detail: 'Fourth part, played up front', price: 10 },
      { label: 'Harmony track 5', detail: 'Fifth part, played up front', price: 10 },
      { label: 'Backing track', detail: 'No harmony parts — for singing along', price: 15 },
    ],
    included: [
      'Each harmony part on its own track, on electric piano over the backing',
      'So you can bash a section out and point to exactly where they are in the score',
      'Plus a clean backing with no parts, ready for the singalong',
      'Delivered before your workshop date below',
    ],
    sheetMusicUrl: LOREN_SHEET,
    sheetCaption: 'Never Shut Up Again — Heathers (score)',
    sheetPreviewUrl:
      'https://kyfofikkswxtwgtqutdu.supabase.co/storage/v1/object/public/sheet-music/quotes/loren-harmony-sheet-preview.png',
    notes: [
      'QUOTE: 5 harmony teach tracks x $10 + backing track $15 = $65 AUD.',
      'Each harmony part as its own track (that part played up front on electric piano over the backing, so it can be bashed out section by section) — no pianist at the workshop.',
      'Plus one clean backing track with no harmony parts, to sing along to once learnt.',
      'Song: Never Shut Up Again (Heathers). Sheet music attached to this order.',
    ].join('\n'),
    submitTrackType: 'full-song',
    submitServices: ['rush-order'],
  },
};

export const quoteTotal = (q: QuoteConfig) => q.lineItems.reduce((s, i) => s + i.price, 0);
