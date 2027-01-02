"use client";

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Seo from "@/components/Seo";
import seoPages from "@/lib/seo-pages.json";
import HeroStats from "@/components/HeroStats";
import KeyFactsStrip from "@/components/home/KeyFactsStrip";
import Credits from "@/components/home/Credits";
import AudioSamples from "@/components/home/AudioSamples";
import Testimonials from "@/components/home/Testimonials";
import OrdersClosedBanner from "@/components/home/OrdersClosedBanner";
import { trackConversion } from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CONTACT_EMAIL, SOCIAL, SITE_URL } from "@/lib/site";
import { 
  Youtube, 
  Instagram, 
  Facebook, 
  Mail, 
  Info, 
  Music, 
  CreditCard, 
  ChevronRight, 
  Star,
  CheckCircle2,
  ArrowDown,
  Sparkles,
  Headphones,
  Mic,
  Package,
  ShoppingCart,
  ClipboardList,
  Download
} from 'lucide-react';
import { Tiktok } from '@/components/icons/Tiktok';

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-100px" },
  transition: { duration: 0.8, ease: "easeOut" }
} as const;

const Index = () => {
  return (
    <div className="min-h-screen bg-[#FDFCF7] selection:bg-secondary selection:text-primary">
      <Seo 
        title={seoPages['/'].title} 
        description={seoPages['/'].description}
        alternateLanguages={[
          { hrefLang: 'en-AU', href: `${SITE_URL}/` },
          { hrefLang: 'en-US', href: `${SITE_URL}/` },
          { hrefLang: 'en-GB', href: `${SITE_URL}/` },
          { hrefLang: 'x-default', href: `${SITE_URL}/` },
        ]}
      />
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-28 md:pt-32 pb-16 md:pb-40 px-4 overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-secondary/20 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-1/4 -right-20 w-96 h-96 glow-accent rounded-full pointer-events-none" />
        <div className="absolute bottom-1/4 -left-20 w-96 h-96 glow-gold rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="text-center"
          >
            <OrdersClosedBanner />

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/5 text-primary text-sm font-black mb-10 border border-primary/10 shadow-sm"
            >
              <Star className="w-4 h-4 fill-accent text-accent" />
              <span className="tracking-wide uppercase text-[10px]">Trusted by MT performers worldwide · Made in Melbourne</span>
            </motion.div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black text-primary mb-8 md:mb-10 tracking-tighter leading-[0.85]">
              Professional Piano <br />
              <span className="text-accent relative inline-block">
                Backing Tracks
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 0.8, duration: 1.2, ease: "circOut" }}
                  className="absolute -bottom-2 left-0 h-3 bg-[#F1E14F]/40 -z-10 rounded-full"
                />
              </span>
            </h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
              className="text-xl md:text-2xl text-gray-600 mb-8 max-w-2xl mx-auto font-medium leading-relaxed"
            >
              High-quality, expressive accompaniment tailored for Musicals, Auditions & Performances,
              recorded in your key by Melbourne pianist Daniele Buatti.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-2.5 rounded-full bg-white/95 border border-primary/10 shadow-sm text-sm font-bold text-primary mb-8"
            >
              <span className="font-black text-accent">From $15</span>
              <span className="text-gray-300">•</span>
              <span>Note Bash $15</span>
              <span className="text-gray-300">•</span>
              <span>Audition Ready $30</span>
              <span className="text-gray-300">•</span>
              <span>Full Song $50</span>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-6"
            >
              <Button asChild className="bg-primary hover:bg-primary/90 text-white px-12 py-8 text-xl font-black rounded-2xl shadow-2xl hover:shadow-primary/30 hover:-translate-y-1 active:translate-y-0 transition-all group">
                <Link to="/form-page" onClick={() => trackConversion('buy_click', { where: 'home_hero', what: 'order_custom' })}>
                  Order Custom Track
                  <ChevronRight className="ml-2 w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-2 border-primary text-primary hover:bg-primary/5 px-12 py-8 text-xl rounded-2xl font-black transition-all">
                <Link to="/shop">
                  Browse the Shop
                </Link>
              </Button>
            </motion.div>

            <Credits className="mt-12" />
            <HeroStats />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="hidden md:block absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce pointer-events-none"
        >
          <ArrowDown className="text-primary" size={32} />
        </motion.div>
      </section>

      <KeyFactsStrip />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24 md:space-y-48 pt-20 md:pt-32 pb-24 md:pb-48">
        
        {/* How it Works Section */}
        <motion.section {...fadeInUp} className="relative">
          <div className="text-center mb-12 md:mb-24">
            <h2 className="text-4xl md:text-6xl font-black text-primary mb-6 tracking-tighter">How it Works</h2>
            <p className="text-xl text-gray-600 font-medium">Getting your professional track is simple.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16">
            <div className="flex flex-col items-center text-center group">
              <div className="w-24 h-24 bg-secondary/20 rounded-[36px] flex items-center justify-center text-primary mb-6 md:mb-10 shadow-inner group-hover:scale-110 transition-transform duration-500">
                <ClipboardList size={40} />
              </div>
              <h3 className="text-2xl font-black text-primary mb-4">1. Submit Request</h3>
              <p className="text-gray-600 font-medium leading-relaxed">Fill out the form with your song details, sheet music, and any specific notes.</p>
            </div>
            <div className="flex flex-col items-center text-center group">
              <div className="w-24 h-24 bg-accent/10 rounded-[36px] flex items-center justify-center text-accent mb-6 md:mb-10 shadow-inner group-hover:scale-110 transition-transform duration-500">
                <Music size={40} />
              </div>
              <h3 className="text-2xl font-black text-primary mb-4">2. Daniele Records</h3>
              <p className="text-gray-600 font-medium leading-relaxed">I'll record your track with professional equipment and expressive musicality.</p>
            </div>
            <div className="flex flex-col items-center text-center group">
              <div className="w-24 h-24 bg-[#F1E14F]/20 rounded-[36px] flex items-center justify-center text-primary mb-6 md:mb-10 shadow-inner group-hover:scale-110 transition-transform duration-500">
                <Download size={40} />
              </div>
              <h3 className="text-2xl font-black text-primary mb-4">3. Download & Sing</h3>
              <p className="text-gray-600 font-medium leading-relaxed">Receive your high-quality MP3 via your personal dashboard and email.</p>
            </div>
          </div>
        </motion.section>

        {/* One short clip per tier */}
        <motion.div {...fadeInUp}>
          <AudioSamples />
        </motion.div>

        {/* Pricing Tiers */}
        <motion.section {...fadeInUp} id="pricing">
          <div className="text-center mb-12 md:mb-24">
            <h2 className="text-4xl md:text-6xl font-black text-primary mb-6 tracking-tighter">Simple Pricing</h2>
            <p className="text-xl text-gray-600 font-medium">Choose the tier that fits your needs.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <Card className="shadow-xl border-none bg-white rounded-[48px] overflow-hidden hover:shadow-2xl transition-all duration-500">
              <div className="h-3 bg-gray-100" />
              <CardHeader className="text-center pt-14">
                <div className="w-20 h-20 bg-gray-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-gray-400">
                  <Mic size={36} />
                </div>
                <CardTitle className="text-3xl font-black text-primary">Note Bash</CardTitle>
                <CardDescription className="font-black text-accent text-xl mt-2">$15</CardDescription>
              </CardHeader>
              <CardContent className="text-center text-gray-600 pb-14 px-10">
                <p className="mb-10 font-medium leading-relaxed">A simple, one-pass recording with the melody "bashed out". Functional and easy.</p>
                <ul className="space-y-5 font-bold text-sm">
                  <li className="flex items-center justify-center gap-3 text-gray-500"><CheckCircle2 className="w-5 h-5" /> Melody Focused</li>
                  <li className="flex items-center justify-center gap-3 text-gray-500"><CheckCircle2 className="w-5 h-5" /> Quick Reference</li>
                  <li className="flex items-center justify-center gap-3 text-gray-500"><CheckCircle2 className="w-5 h-5" /> Not for Performance</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="shadow-2xl border-none bg-white rounded-[48px] overflow-hidden md:scale-105 z-10 border-2 border-secondary ring-[12px] ring-secondary/10">
              <div className="h-3 bg-secondary" />
              <CardHeader className="text-center pt-14">
                <div className="w-20 h-20 bg-secondary/20 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-primary">
                  <Headphones size={36} />
                </div>
                <CardTitle className="text-3xl font-black text-primary">Audition Ready</CardTitle>
                <CardDescription className="font-black text-accent text-xl mt-2">$30</CardDescription>
              </CardHeader>
              <CardContent className="text-center text-gray-600 pb-14 px-10">
                <p className="mb-10 font-medium leading-relaxed">A detailed, comprehensive recording of your 16 or 32 bar cut. Expressive and note-perfect.</p>
                <ul className="space-y-5 font-bold text-sm">
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5 text-secondary" /> Performance Quality</li>
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5 text-secondary" /> Expressive Playing</li>
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5 text-secondary" /> Perfect for Self-Tapes</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-none bg-white rounded-[48px] overflow-hidden hover:shadow-2xl transition-all duration-500">
              <div className="h-3 bg-primary" />
              <CardHeader className="text-center pt-14">
                <div className="w-20 h-20 bg-primary/10 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-primary">
                  <Sparkles size={36} />
                </div>
                <CardTitle className="text-3xl font-black text-primary">Full Song</CardTitle>
                <CardDescription className="font-black text-accent text-xl mt-2">$50</CardDescription>
              </CardHeader>
              <CardContent className="text-center text-gray-600 pb-14 px-10">
                <p className="mb-10 font-medium leading-relaxed">A concert-level, comprehensive performance of the complete piece. Fully voiced.</p>
                <ul className="space-y-5 font-bold text-sm">
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5" /> Complete Piece</li>
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5" /> Dynamic Shaping</li>
                  <li className="flex items-center justify-center gap-3 text-primary"><CheckCircle2 className="w-5 h-5" /> Performance Ready</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Season Pack Callout */}
          <motion.div {...fadeInUp} className="mt-16 md:mt-24 max-w-5xl mx-auto">
            <div className="bg-primary text-white rounded-[40px] md:rounded-[60px] p-8 md:p-20 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 glow-accent rounded-full -mr-48 -mt-48" />
              <div className="relative z-10 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
                <div>
                  <div className="h-20 w-20 bg-accent rounded-3xl flex items-center justify-center mb-8 shadow-lg">
                    <Package size={40} />
                  </div>
                  <h3 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">Season Pack — $75</h3>
                  <p className="text-xl text-white/80 font-medium leading-relaxed mb-10">
                    Get 3 Audition Ready tracks and save $15. Perfect for showcase prep or busy audition seasons.
                  </p>
                  <Button asChild className="bg-white text-primary hover:bg-gray-100 font-black rounded-2xl px-8 sm:px-12 py-7 text-lg sm:text-xl shadow-xl transition-transform active:scale-95">
                    <Link to="/shop" onClick={() => trackConversion('buy_click', { where: 'home_season_pack', what: 'season_pack' })}>
                      <ShoppingCart className="mr-3" /> Buy Pack in Shop
                    </Link>
                  </Button>
                </div>
                <div className="bg-white/10 rounded-[32px] md:rounded-[40px] p-6 sm:p-10 border border-white/10">
                  <h4 className="text-sm font-black mb-8 uppercase tracking-[0.2em] text-accent">How to Redeem</h4>
                  <ul className="space-y-8">
                    <li className="flex items-start gap-5">
                      <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-lg font-black flex-shrink-0">1</div>
                      <p className="text-white/90 font-medium text-lg">Purchase the Season Pack from the <Link to="/shop" className="text-accent hover:underline">Shop</Link>.</p>
                    </li>
                    <li className="flex items-start gap-5">
                      <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-lg font-black flex-shrink-0">2</div>
                      <p className="text-white/90 font-medium text-lg">Credits are automatically added to your account.</p>
                    </li>
                    <li className="flex items-start gap-5">
                      <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-lg font-black flex-shrink-0">3</div>
                      <p className="text-white/90 font-medium text-lg">Redeem them on the <Link to="/form-page" className="text-accent hover:underline">Request Form</Link> by toggling "Use Credit".</p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Live playthrough cross-sell (danielebuatti.com) */}
          <motion.div {...fadeInUp} className="mt-10 max-w-5xl mx-auto">
            <a
              href="https://www.danielebuatti.com/audition-cut-playthrough"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-[40px] border-2 border-primary/10 bg-white p-8 md:p-10 hover:border-accent/50 transition-colors"
            >
              <div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-accent">Live, online · 15 min · $30</p>
                <h3 className="mt-2 text-3xl font-black text-primary tracking-tight">Audition Cut Playthrough</h3>
                <p className="mt-3 text-lg text-primary/70 font-medium max-w-2xl">
                  Run your cut with me playing live, the way it'll go in the room. Quick notes, then we run it again.
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center justify-center rounded-2xl bg-primary px-8 py-4 text-lg font-black text-white group-hover:bg-accent transition-colors">
                Book a playthrough
              </span>
            </a>
          </motion.div>
        </motion.section>

        {/* Named client quotes */}
        <motion.div {...fadeInUp}>
          <Testimonials />
        </motion.div>

        {/* About Section */}
        <motion.section {...fadeInUp} id="about" className="relative">
          <div className="absolute -top-24 -right-24 w-96 h-96 glow-gold rounded-full pointer-events-none" />
          <Card className="shadow-2xl bg-white/95 border border-white/50 rounded-[40px] md:rounded-[64px] overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-8 md:p-12 lg:p-24 flex flex-col justify-center">
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-16 h-16 shrink-0 rounded-3xl bg-primary flex items-center justify-center text-white shadow-lg">
                    <Info size={32} />
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black text-primary tracking-tighter">About Daniele</h2>
                </div>
                <div className="space-y-6 md:space-y-10 text-lg md:text-xl text-gray-700 font-medium leading-relaxed">
                  <p>
                    Since 2020, I've been creating high-quality piano backing tracks for performers preparing for auditions and shows. What started as a passion project has evolved into a professional offering for the arts community.
                  </p>
                  <p>
                    My credits include Wicked, The Bodyguard and Into the Woods (VCA), and I've spent more than 12 years
                    as a music director.
                  </p>
                  <Credits className="!justify-start" />
                  <p className="text-base">
                    <Link to="/about" className="font-black text-primary underline underline-offset-4 hover:text-accent">
                      Read the FAQ
                    </Link>{' '}
                    for turnaround, file formats, edits and complex-score pricing.
                  </p>
                </div>
              </div>
              <div className="bg-primary p-8 md:p-12 lg:p-24 flex flex-col justify-center text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 glow-accent rounded-full" />
                <h3 className="text-3xl font-black mb-8 md:mb-12 flex items-center gap-4 relative z-10">
                  <CreditCard className="text-[#F1E14F] w-10 h-10" />
                  Optional Add-ons
                </h3>
                <div className="space-y-6 relative z-10">
                  <div className="flex items-center justify-between gap-4 p-5 md:p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors">
                    <span className="text-lg font-bold">Rush Order (24h)</span>
                    <span className="text-[#F1E14F] font-black text-xl">+$15</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-5 md:p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors">
                    <span className="text-lg font-bold">Complex Score (Sondheim, JRB, Guettel)</span>
                    <span className="text-[#F1E14F] font-black text-xl">+$10</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-5 md:p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors">
                    <span className="text-lg font-bold">Exclusive Ownership</span>
                    <span className="text-[#F1E14F] font-black text-xl">+$40</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-5 md:p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors">
                    <span className="text-lg font-bold">Custom Sheet Music (clean engraved cut)</span>
                    <span className="text-[#F1E14F] font-black text-xl">+$50</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </motion.section>

        {/* Connect Section */}
        <motion.section {...fadeInUp} id="connect">
          <div className="bg-primary rounded-[40px] md:rounded-[64px] px-5 py-14 md:p-16 lg:p-24 text-center text-white relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 opacity-5 pointer-events-none">
              <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle,white_1px,transparent_1px)] bg-[size:60px_60px]" />
            </div>
            <h2 className="text-4xl sm:text-5xl md:text-7xl font-black mb-10 md:mb-16 relative z-10 tracking-tighter">Connect & Share</h2>
            <div className="flex flex-wrap justify-center gap-4 md:gap-6 relative z-10">
              {[
                { icon: Youtube, label: "YouTube", color: "text-red-500", href: SOCIAL.youtube },
                { icon: Instagram, label: "Instagram", color: "text-pink-400", href: SOCIAL.instagram },
                { icon: Facebook, label: "Facebook", color: "text-blue-400", href: SOCIAL.facebook },
                { icon: Tiktok, label: "TikTok", color: "text-white", href: SOCIAL.tiktok },
                { icon: Mail, label: "Email", color: "text-gray-300", href: `mailto:${CONTACT_EMAIL}` }
              ].map((social) => (
                <a 
                  key={social.label}
                  href={social.href} 
                  {...(social.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className="flex flex-col items-center w-[calc(50%-0.5rem)] sm:w-40 px-3 py-8 bg-white/10 hover:bg-white/15 rounded-[32px] transition-all duration-500 border border-white/10 group hover:-translate-y-2"
                >
                  <social.icon className={cn("h-10 w-10 md:h-12 md:w-12 mb-5 transition-transform group-hover:scale-110", social.color)} />
                  <span className="font-black text-xs md:text-sm tracking-[0.12em] uppercase">{social.label}</span>
                </a>
              ))}
            </div>
          </div>
        </motion.section>

      </div>
    </div>
  );
};

export default Index;