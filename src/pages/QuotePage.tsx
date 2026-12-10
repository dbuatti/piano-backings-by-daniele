"use client";

// Customer-facing bespoke quote + order page (/quote/<slug>), driven by
// src/lib/quotes.ts. Submits through the normal create-backing-request +
// Stripe flow so the order gets its Dropbox folder, Order Summary.txt and
// Notion sync like any other order, with the sheet music attached.

import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Check, CreditCard, FileMusic, Loader2, Music } from 'lucide-react';
import { format } from 'date-fns';
import Header from "@/components/Header";
import Seo from "@/components/Seo";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/utils";
import { QUOTES, quoteDurationSeconds, quoteTotal } from "@/lib/quotes";

const QuotePage = () => {
  const { slug } = useParams();
  const quote = slug ? QUOTES[slug] : undefined;
  const { toast } = useToast();
  const [name, setName] = useState(quote?.clientName ?? '');
  const [email, setEmail] = useState(quote?.clientEmail ?? '');
  const [confirmEmail, setConfirmEmail] = useState(quote?.clientEmail ?? '');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState(quote?.notes ?? '');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState('');

  if (!quote) {
    return (
      <div className="min-h-screen bg-[#FDFCF7]">
        <Header />
        <div className="max-w-2xl mx-auto py-32 px-4 text-center">
          <h1 className="text-4xl font-black text-primary mb-4">Quote not found</h1>
          <p className="text-gray-600 font-medium mb-8">This link may have expired. Email Daniele and he'll re-send it.</p>
          <Button asChild className="bg-primary hover:bg-primary/90 rounded-2xl px-8 py-6 font-black">
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const total = quoteTotal(quote);
  const durationSecs = quoteDurationSeconds(quote);
  const minDate = format(new Date(Date.now() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || email !== confirmEmail) {
      toast({ title: 'Check your details', description: 'Please fill in your name and make sure the emails match.', variant: 'destructive' });
      return;
    }
    if (!dueDate) {
      toast({ title: 'Pick a due date', description: 'Daniele needs to know which day you need it by.', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      setStep('Setting up your order…');
      const formData = {
        name: name.trim(),
        email: email.trim(),
        confirmEmail: email.trim(),
        category: 'Teach Tracks',
        trackType: quote.submitTrackType,
        additionalServices: quote.submitServices,
        deliveryDate: dueDate,
        specialRequests: notes.trim(),
        songTitle: quote.songTitle,
        musicalOrArtist: quote.musicalOrArtist,
        songKey: quote.songKey,
        differentKey: 'No',
        keyForTrack: '',
        youtubeLink: quote.referenceUrl ?? '',
        voiceMemo: '',
        backingType: [quote.submitTrackType],
        sheetMusicUrls: quote.sheetMusicUrl ? [{ url: quote.sheetMusicUrl, caption: quote.sheetCaption ?? 'Sheet music' }] : [],
        voiceMemoUrls: [],
        useCredit: false,
      };
      const res = await fetch('https://kyfofikkswxtwgtqutdu.supabase.co/functions/v1/create-backing-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formData }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create request');
      if (!result.requestId) throw new Error('Order created without a payment step — Daniele will follow up by email.');

      setStep('Redirecting to secure payment…');
      const payRes = await fetch('https://kyfofikkswxtwgtqutdu.supabase.co/functions/v1/create-stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_ids: [result.requestId],
          amount: total,
          customer_email: email.trim(),
          description: `Custom quote: ${quote.songTitle} (${quote.musicalOrArtist}) — ${quote.subheading}`,
        }),
      });
      const payResult = await payRes.json();
      if (!payRes.ok) throw new Error(payResult.error || 'Failed to generate payment link');
      if (payResult.url) window.location.href = payResult.url;
    } catch (err: unknown) {
      toast({ title: 'Submission failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSubmitting(false);
      setStep('');
    }
  };

  const firstName = quote.clientName.split(' ')[0];

  return (
    <div className="min-h-screen bg-[#FDFCF7] pb-24 md:pb-0">
      <Seo title={`${quote.heading} — your quote`} description={quote.subheading} />
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-white">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-accent mb-4">A quote from Daniele · for {quote.clientName}</p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter leading-none mb-4">{quote.heading}</h1>
          <p className="text-lg md:text-xl font-medium text-white/80 max-w-xl">{quote.subheading}</p>
          <div className="flex flex-wrap gap-2 mt-8">
            {['1 · Review the quote', '2 · Your details', '3 · Pay & done'].map((s) => (
              <span key={s} className="text-xs font-black uppercase tracking-widest bg-white/10 border border-white/20 rounded-full px-4 py-2">{s}</span>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-5 gap-8 items-start">
        {/* Quote card */}
        <Card className="lg:col-span-3 rounded-[32px] shadow-xl border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <div className="p-8 md:p-10 pb-6">
              <div className="flex items-center gap-3 mb-1">
                <Music className="text-accent" />
                <h2 className="text-2xl font-black text-primary">Your quote</h2>
              </div>
              <p className="text-sm text-gray-500 font-medium mb-4">{quote.songTitle} — {quote.musicalOrArtist} · in {quote.songKey}</p>
              {(quote.tempoBpm || quote.bars || durationSecs) && (
                <div className="flex flex-wrap gap-2 mb-8">
                  {quote.bars && <span className="text-xs font-black bg-secondary/30 text-primary rounded-full px-3 py-1.5">{quote.bars} bars</span>}
                  {quote.tempoBpm && <span className="text-xs font-black bg-secondary/30 text-primary rounded-full px-3 py-1.5">{quote.tempoBpm} BPM</span>}
                  {durationSecs && <span className="text-xs font-black bg-secondary/30 text-primary rounded-full px-3 py-1.5">~{durationSecs} sec per track</span>}
                  {quote.referenceUrl && (
                    <a href={quote.referenceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-black bg-accent/15 text-primary rounded-full px-3 py-1.5 underline underline-offset-2">Reference listening</a>
                  )}
                </div>
              )}
              <div className="space-y-4">
                {quote.lineItems.map((item) => (
                  <div key={item.label} className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="font-black text-gray-800">{item.label}</p>
                      {item.detail && <p className="text-sm text-gray-400 font-medium">{item.detail}</p>}
                    </div>
                    <span className="font-black text-primary whitespace-nowrap">${item.price.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t-2 border-dashed border-gray-200 mt-8 pt-6 flex items-baseline justify-between">
                <span className="text-lg font-black text-primary uppercase tracking-widest">Total due</span>
                <span className="text-5xl font-black text-primary tracking-tighter">${total.toFixed(2)}<span className="text-base text-gray-400 ml-2">AUD</span></span>
              </div>
            </div>
            <div className="bg-secondary/20 px-8 md:px-10 py-8">
              <p className="text-xs font-black uppercase tracking-widest text-primary/60 mb-4">What's included</p>
              <ul className="space-y-3">
                {quote.included.map((line) => (
                  <li key={line} className="flex gap-3 font-medium text-gray-700">
                    <span className="h-6 w-6 shrink-0 rounded-full bg-green-600 text-white flex items-center justify-center"><Check size={14} strokeWidth={3} /></span>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            {(quote.sheetPreviewUrl || quote.sheetMusicUrl) && (
              <div className="px-8 md:px-10 py-8">
                <p className="text-xs font-black uppercase tracking-widest text-primary/60 mb-4">Your sheet music</p>
                {quote.sheetPreviewUrl && (
                  <a href={quote.sheetMusicUrl} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
                    <img src={quote.sheetPreviewUrl} alt={quote.sheetCaption ?? 'Sheet music preview'} className="w-full h-auto" />
                  </a>
                )}
                {quote.sheetMusicUrl && (
                  <a href={quote.sheetMusicUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-4 font-black text-primary underline underline-offset-4">
                    <FileMusic size={18} /> Open the full score (PDF)
                  </a>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirm form */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 lg:sticky lg:top-24">
          <Card className="rounded-[32px] shadow-xl border-none bg-white p-8 md:p-10">
            <CardContent className="p-0 space-y-6">
              <div>
                <h2 className="text-2xl font-black text-primary mb-1">Confirm your order, {firstName}</h2>
                <p className="text-sm text-gray-500 font-medium">Already filled in where I can — just the date and any tweaks from you.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name" className="font-black">Your name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="font-black">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmEmail" className="font-black">Confirm email</Label>
                <Input id="confirmEmail" type="email" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate" className="font-black">Date you need it by</Label>
                <Input id="dueDate" type="date" min={minDate} value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes" className="font-black">Notes for Daniele</Label>
                <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[130px] rounded-xl font-medium" />
                <p className="text-xs text-gray-400 font-bold">Add anything — part names, where the cut starts, tempo notes.</p>
              </div>
              <label className="flex items-start gap-3 font-bold text-gray-600 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="h-5 w-5 mt-0.5 rounded-md accent-[#F538BC]" />
                <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline text-primary">terms of service</a> and <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline text-primary">privacy policy</a>. *</span>
              </label>
              <Button type="submit" disabled={submitting || !consent} className="h-16 rounded-2xl bg-primary hover:bg-primary/90 text-lg font-black w-full shadow-xl">
                {submitting ? <Loader2 className="animate-spin" /> : (
                  <span className="flex items-center gap-3"><CreditCard /> Pay ${total.toFixed(2)} &amp; confirm</span>
                )}
              </Button>
              {submitting && step && <p className="text-center text-sm font-black text-primary" role="status">{step}</p>}
              <p className="text-center text-xs text-gray-400 font-medium">Secure payment via Stripe. Daniele starts as soon as it clears.</p>
            </CardContent>
          </Card>
        </form>
      </main>

      {/* Mobile total bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">Total due</span>
          <span className="text-2xl font-black text-primary leading-none">${total.toFixed(2)}</span>
        </div>
        <span className="text-xs font-bold text-gray-500 text-right">Fill the form<br />to pay</span>
      </div>
    </div>
  );
};

export default QuotePage;
