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
  /** Bars/beats/tempo drive the duration stat and the recording brief in the order notes. */
  bars?: number;
  beatsPerBar?: number;
  tempoBpm?: number;
  /** Reference listening (YouTube/Spotify) — stored on the order and in its Dropbox summary. */
  referenceUrl?: string;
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
      { label: 'Soprano 1 track', detail: 'Guide part plugged into Logic over the backing', price: 10 },
      { label: 'Soprano 2 track', detail: 'Guide part plugged into Logic over the backing', price: 10 },
      { label: 'Alto track', detail: 'Guide part plugged into Logic over the backing', price: 10 },
      { label: 'Tenor track', detail: 'Guide part plugged into Logic over the backing', price: 10 },
      { label: 'Bass track', detail: 'Guide part plugged into Logic over the backing', price: 10 },
      { label: 'Backing track', detail: 'No harmony parts — for singing along', price: 15 },
    ],
    included: [
      'The full backing track, with each part plugged into Logic on top one at a time',
      'So in the room you just play a track and bash that part out — no pianist needed',
      'Plus a clean backing with no parts, ready for the singalong once they can teach themselves',
      'Recorded this weekend, delivered before your workshop date below',
    ],
    sheetMusicUrl: LOREN_SHEET,
    sheetCaption: 'Never Shut Up Again — Heathers (score)',
    sheetPreviewUrl:
      'https://kyfofikkswxtwgtqutdu.supabase.co/storage/v1/object/public/sheet-music/quotes/loren-harmony-sheet-preview.png',
    bars: 19,
    beatsPerBar: 4,
    tempoBpm: 124,
    referenceUrl: 'https://youtu.be/6ZXrp6Be8BI',
    notes: [
      'QUOTE: 5 harmony teach tracks x $10 + backing track $15 = $65 AUD.',
      'Split into 5 parts: soprano 1, soprano 2, alto, tenor, bass. Each part plugged into Logic over the backing (guide part on top, backing softer) and exported as its own track — NOT voice-note style. Loren does the teaching breakdown herself; no pianist at the workshop.',
      'Plus one clean backing track with no harmony parts, to sing along to once learnt.',
      'Song: Never Shut Up Again (Heathers). Sheet music attached to this order.',
      'Tempo: 124 BPM (fast 80s disco, 4-on-the-floor). Length: 19 bars ≈ 37 seconds per track. Reference: https://youtu.be/6ZXrp6Be8BI (Spotify: https://open.spotify.com/track/3JCCvTgni9OxtLGzOxxHH2).',
    ].join('\n'),
    submitTrackType: 'full-song',
    submitServices: ['rush-order'],
  },
};

export const quoteTotal = (q: QuoteConfig) => q.lineItems.reduce((s, i) => s + i.price, 0);

/** Estimated duration in seconds from bars × beats/bar at a given BPM. */
export const quoteDurationSeconds = (q: QuoteConfig): number | null =>
  q.bars && q.beatsPerBar && q.tempoBpm ? Math.round(((q.bars * q.beatsPerBar) / q.tempoBpm) * 60) : null;
