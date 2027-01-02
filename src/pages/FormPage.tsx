"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  CheckCircle,
  Loader2,
  Plus,
  Ticket,
  CreditCard,
  Music,
  ChevronRight,
  ArrowLeft,
  UploadCloud,
  Bug,
  Trash2,
  Sparkles,
  XCircle,
  MessageSquare,
  Tag,
  Plane,
  MessageCircle
} from 'lucide-react';
import { addBusinessDays, format, parseISO } from 'date-fns';
import Header from "@/components/Header";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { cn, getErrorMessage } from "@/lib/utils";
import { useAppSettings } from '@/hooks/useAppSettings';
import { useAdmin } from '@/hooks/useAdmin';
import Seo from "@/components/Seo";
import seoPages from "@/lib/seo-pages.json";
import AuthOverlay from "@/components/AuthOverlay";
import SongRequestItem, { SongData } from '@/components/form/SongRequestItem';
import ContactDetailsForm from '@/components/form/ContactDetailsForm';
import TierSelection from '@/components/form/TierSelection';
import AdditionalServices from '@/components/form/AdditionalServices';
import { ADDITIONAL_SERVICE_COSTS, calculateRequestCost, TIER_PRICES } from '@/utils/pricing';
import { trackConversion } from '@/lib/analytics';
import { CONTACT_EMAIL, SITE_URL, WHATSAPP_URL } from '@/lib/site';
import type { User } from '@supabase/supabase-js';
import WaitlistSignup from '@/components/WaitlistSignup';

const createNewSong = (initialData: Partial<SongData> = {}): SongData => ({
  id: Math.random().toString(36).substring(7),
  songTitle: '',
  musicalOrArtist: '',
  songKey: '',
  differentKey: 'No',
  keyForTrack: '',
  youtubeLink: '',
  voiceMemoLink: '',
  sheetMusicFiles: [],
  voiceMemoFiles: [],
  specialRequests: '',
  ...initialData
});

const FormPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useAdmin();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState<string>('');
  const [isSubmittedSuccessfully, setIsSubmittedSuccessfully] = useState(false);
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userCredits, setUserCredits] = useState<{ credit_type: string; balance: number }[]>([]);
  const [useCredit, setUseCredit] = useState(false);
  const [testMode, setTestMode] = useState(false);

  const { isHolidayModeActive, holidayReturnDate, isServiceClosed, closureReason } = useAppSettings();
  const holidayReturn = isHolidayModeActive ? holidayReturnDate : null;
  // While away, the earliest due date is the return date plus the usual 3 business days.
  const minDeliveryDate = format(holidayReturn ? addBusinessDays(holidayReturn, 3) : new Date(), 'yyyy-MM-dd');
  // Song pages link here as /form-page?tier=full-song&song=...&show=... to prefill the order.
  const [searchParams] = useSearchParams();
  const prefillTier = searchParams.get('tier');
  const initialTier = prefillTier && prefillTier in TIER_PRICES ? prefillTier : 'audition-ready';
  const [songs, setSongs] = useState<SongData[]>(() => [
    createNewSong({ songTitle: searchParams.get('song') || '', musicalOrArtist: searchParams.get('show') || '' }),
  ]);

  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState<number>(0);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);

  // Quoted-order links (e.g. sent by Daniele after a chat) prefill the rest:
  // /form-page?tier=audition-ready&name=...&email=...&services=rush-order,complex-songs&notes=...
  const prefillServices = (searchParams.get('services') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s in ADDITIONAL_SERVICE_COSTS);
  const prefillEmail = searchParams.get('email') || '';
  const [globalData, setGlobalData] = useState({
    email: prefillEmail,
    confirmEmail: prefillEmail,
    name: searchParams.get('name') || '',
    category: 'Audition Tracks',
    trackType: initialTier,
    deliveryDate: '',
    additionalServices: prefillServices,
    specialRequests: searchParams.get('notes') || '',
  });

  const [consentChecked, setConsentChecked] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [songErrors, setSongErrors] = useState<Record<string, Record<string, string>>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [focusSongId, setFocusSongId] = useState<string | null>(null);
  const DRAFT_KEY = 'pb-form-draft-v1';

  // Focus newly added song card
  useEffect(() => {
    if (!focusSongId) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-song-id="${focusSongId}"] input`) as HTMLInputElement | null;
      if (el) el.focus();
      setFocusSongId(null);
    }, 50);
    return () => clearTimeout(t);
  }, [focusSongId, songs]);

  // Autosave draft
  useEffect(() => {
    if (pendingDraft) return;
    const t = setTimeout(() => {
      const hasContent = globalData.name || globalData.email || songs.some(s => s.songTitle || s.musicalOrArtist || s.youtubeLink);
      if (!hasContent) return;
      const draft = {
        savedAt: Date.now(),
        globalData: { ...globalData },
        songs: songs.map(s => ({ ...s, sheetMusicFiles: [], voiceMemoFiles: [] })),
        consentChecked,
        useCredit,
        promoCode,
      };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { void 0; }
    }, 1500);
    return () => clearTimeout(t);
  }, [globalData, songs, consentChecked, useCredit, promoCode, pendingDraft]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.savedAt && Date.now() - parsed.savedAt < 7 * 24 * 60 * 60 * 1000) {
          setPendingDraft(parsed);
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    } catch { void 0; }
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        
        // Try to get name from metadata first
        let detectedName = session.user.user_metadata?.full_name || 
                          session.user.user_metadata?.name || 
                          '';
        
        // If metadata is empty, try fetching from profiles table
        if (!detectedName) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('first_name, last_name')
            .eq('id', session.user.id)
            .single();
          
          if (profile) {
            detectedName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');
          }
        }

        setGlobalData(prev => ({
          ...prev,
          email: session.user.email || '',
          confirmEmail: session.user.email || '',
          name: detectedName
        }));
        
        const { data: credits } = await supabase.from('user_credits').select('*').eq('user_id', session.user.id);
        setUserCredits(credits || []);
      } else {
        timer = setTimeout(() => setShowAuthOverlay(true), 1500);
      }
    };
    checkUser();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const currentTierCredits = useMemo(() => {
    return userCredits.find(c => c.credit_type === globalData.trackType)?.balance || 0;
  }, [userCredits, globalData.trackType]);

  const priceBreakdown = useMemo(() => {
    const mockRequest = {
      track_type: globalData.trackType,
      additional_services: globalData.additionalServices
    };
    const perSong = calculateRequestCost(mockRequest);
    const creditsApplied = useCredit ? Math.min(currentTierCredits, songs.length) : 0;
    const cashSongs = songs.length - creditsApplied;
    // A credit covers the track; add-ons are still charged (matches create-backing-request).
    const addOnsPerSong = perSong.serviceCosts.reduce((sum, s) => sum + s.cost, 0);
    return {
      total: cashSongs * perSong.totalCost + creditsApplied * addOnsPerSong,
      perSong: perSong.totalCost,
      creditsApplied,
      cashSongs,
      addOnsPerSong,
    };
  }, [globalData.trackType, globalData.additionalServices, songs.length, useCredit, currentTierCredits]);

  const handleGlobalInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setGlobalData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleTrackTypeChange = useCallback((v: string) => {
    setGlobalData(prev => ({ ...prev, trackType: v }));
  }, []);

  const handleServiceToggle = useCallback((serviceId: string) => {
    setGlobalData(prev => {
      const services = prev.additionalServices.includes(serviceId)
        ? prev.additionalServices.filter(id => id !== serviceId)
        : [...prev.additionalServices, serviceId];
      return { ...prev, additionalServices: services };
    });
  }, []);

  const handleSongChange = useCallback(<K extends keyof SongData>(id: string, field: K, value: SongData[K]) => {
    setSongs(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  }, []);

  const handleRemoveSong = useCallback((id: string) => {
    setSongs(prev => prev.filter(s => s.id !== id));
  }, []);

  const handleAddSong = useCallback(() => {
    const newSong = createNewSong();
    setSongs(prev => [...prev, newSong]);
    setFocusSongId(newSong.id);
  }, []);

  const handleDebugPrefill = useCallback((type: 'single' | 'multiple') => {
    const testEmail = user?.email || 'pianobackingsbydaniele@gmail.com';
    const testName = user?.user_metadata?.full_name || 'Admin Debugger';
    
    setGlobalData({
      email: testEmail,
      confirmEmail: testEmail,
      name: testName,
      category: 'Audition Tracks',
      trackType: 'audition-ready',
      deliveryDate: [format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), minDeliveryDate].sort()[1],
      additionalServices: ['rush-order'],
      specialRequests: `DEBUG: Testing ${type} song submission flow.`,
    });

    if (type === 'single') {
      setSongs([
        createNewSong({
          songTitle: 'Defying Gravity',
          musicalOrArtist: 'Wicked',
          songKey: 'C Major (0)',
          differentKey: 'No',
          youtubeLink: 'https://www.youtube.com/watch?v=MslDnWvH0p8',
          specialRequests: 'DEBUG: Song-specific note here.'
        })
      ]);
    } else {
      setSongs([
        createNewSong({
          songTitle: 'I\'ll Know',
          musicalOrArtist: 'Guys and Dolls',
          songKey: 'C Major (0)',
          differentKey: 'Yes',
          keyForTrack: 'D Major (2♯)',
          youtubeLink: 'https://www.youtube.com/watch?v=RbvVTG9pxCc',
          specialRequests: 'DEBUG: Note for song 1.'
        }),
        createNewSong({
          songTitle: 'On My Own',
          musicalOrArtist: 'Les Misérables',
          songKey: 'F Major (1♭)',
          differentKey: 'No',
          youtubeLink: 'https://www.youtube.com/watch?v=Vj920_S6-7E',
          specialRequests: 'DEBUG: Note for song 2.'
        })
      ]);
    }
    setConsentChecked(true);
    toast({ title: "Form Prefilled", description: `Loaded ${type} song test data.` });
  }, [user, toast, minDeliveryDate]);

  const handleResumeDraft = useCallback(() => {
    if (!pendingDraft) return;
    setGlobalData(pendingDraft.globalData);
    setSongs(pendingDraft.songs.map((s: any) => ({ ...s, sheetMusicFiles: [], voiceMemoFiles: [], id: s.id || Math.random().toString(36).substring(7) }))); // eslint-disable-line @typescript-eslint/no-explicit-any
    setConsentChecked(!!pendingDraft.consentChecked);
    setUseCredit(!!pendingDraft.useCredit);
    setPromoCode(pendingDraft.promoCode || '');
    setPendingDraft(null);
    toast({ title: "Draft restored", description: "Your previous form data has been restored. Uploaded files are not saved in drafts." });
  }, [pendingDraft, toast]);

  const handleDiscardDraft = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { void 0; }
    setPendingDraft(null);
  }, []);

  const handleClearForm = useCallback(() => {
    setGlobalData({
      email: user?.email || '',
      confirmEmail: user?.email || '',
      name: user?.user_metadata?.full_name || '',
      category: 'Audition Tracks',
      trackType: 'audition-ready',
      deliveryDate: '',
      additionalServices: [],
      specialRequests: '',
    });
    setSongs([createNewSong()]);
    setConsentChecked(false);
    setUseCredit(false);
    setPromoCode('');
    setPromoDiscount(0);
    try { localStorage.removeItem(DRAFT_KEY); } catch { void 0; }
    toast({ title: "Form Cleared" });
  }, [user, toast]);

  const handleValidatePromo = async () => {
    if (!promoCode.trim()) {
      setPromoDiscount(0);
      return;
    }

    setIsValidatingPromo(true);
    const amount = priceBreakdown.total;

    try {
      const { data: result, error } = await supabase.rpc('validate_promo_code', {
        p_code: promoCode,
        p_amount: amount,
      });

      if (error) throw error;

      if (result.valid) {
        setPromoDiscount(result.discountAmount);
        toast({ title: "Promo Applied!", description: `You save $${result.discountAmount.toFixed(2)}!` });
      } else {
        setPromoDiscount(0);
        toast({ title: "Invalid Code", description: result.error, variant: "destructive" });
      }
    } catch (err: unknown) {
      setPromoDiscount(0);
      toast({ title: "Validation Error", description: getErrorMessage(err), variant: "destructive" });
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const validateForm = useCallback(() => {
    const errors: Record<string, string> = {};
    if (!globalData.name.trim()) errors.name = 'Full name is required.';
    if (!globalData.email.trim()) errors.email = 'Email is required.';
    else if (!isValidEmail(globalData.email)) errors.email = 'Enter a valid email address.';
    if (!user) {
      if (!globalData.confirmEmail.trim()) errors.confirmEmail = 'Please confirm your email.';
      else if (globalData.email !== globalData.confirmEmail) errors.confirmEmail = 'Emails do not match.';
    }
    if (globalData.deliveryDate && globalData.deliveryDate < minDeliveryDate) {
      errors.deliveryDate = `Earliest due date is ${format(parseISO(minDeliveryDate), 'EEEE d MMMM')}.`;
    }

    const sErrors: Record<string, Record<string, string>> = {};
    songs.forEach((song) => {
      const se: Record<string, string> = {};
      if (!song.songTitle.trim()) se.songTitle = 'Song title is required.';
      if (!song.musicalOrArtist.trim()) se.musicalOrArtist = 'Musical or artist is required.';
      if (!song.songKey) se.songKey = 'Select a key.';
      if (song.differentKey === 'Yes' && !song.keyForTrack) se.keyForTrack = 'Select the requested key.';
      if (song.youtubeLink.trim()) {
        try { new URL(song.youtubeLink.trim()); } catch { se.youtubeLink = 'Enter a valid URL.'; }
      }
      if (Object.keys(se).length > 0) sErrors[song.id] = se;
    });

    return { errors, songErrors: sErrors, ok: Object.keys(errors).length === 0 && Object.keys(sErrors).length === 0 };
  }, [globalData, songs, user, minDeliveryDate]);

  useEffect(() => {
    if (!showErrors) return;
    const { errors, songErrors } = validateForm();
    setFormErrors(errors);
    setSongErrors(songErrors);
  }, [showErrors, globalData, songs, user, minDeliveryDate, validateForm]);

  // Move focus to the first invalid field so keyboard/screen-reader users
  // aren't left at the submit button after a failed validation.
  useEffect(() => {
    if (!showErrors) return;
    const globalKeys = Object.keys(formErrors);
    if (globalKeys.length > 0) {
      const el = document.getElementById(globalKeys[0]);
      if (el) { el.focus(); return; }
    }
    const firstSongId = Object.keys(songErrors)[0];
    if (firstSongId) {
      const card = document.querySelector(`[data-song-id="${firstSongId}"]`) as HTMLElement | null;
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const firstInput = card.querySelector('input, select, textarea') as HTMLElement | null;
        if (firstInput) firstInput.focus();
      }
    }
  }, [showErrors, formErrors, songErrors]);

  // Reset promo discount if cart total changes after a code was applied
  useEffect(() => {
    if (promoDiscount > 0) {
      setPromoDiscount(0);
      toast({ title: "Cart changed", description: "Please re-apply your promo code." });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceBreakdown.total]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isServiceClosed) return;

    const { errors, songErrors, ok } = validateForm();
    setFormErrors(errors);
    setSongErrors(songErrors);
    setShowErrors(true);
    if (!ok) {
      toast({ title: "Please fix the highlighted fields", description: "Some required information is missing or invalid.", variant: "destructive" });
      return;
    }

    if (globalData.deliveryDate && globalData.deliveryDate < minDeliveryDate) {
      toast({
        title: "Due date too early",
        description: `The earliest due date I can offer is ${format(parseISO(minDeliveryDate), 'EEEE d MMMM')}.`,
        variant: "destructive",
      });
      return;
    }

    if (globalData.email !== globalData.confirmEmail) {
      toast({ title: "Email Mismatch", description: "Please ensure your email addresses match.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    setSubmissionStep('Preparing your request...');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const authHeader = session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {};
      const createdRequestIds: string[] = [];
      const creditsApplied = useCredit ? Math.min(currentTierCredits, songs.length) : 0;

      for (let i = 0; i < songs.length; i++) {
        const song = songs[i];
        const songLabel = songs.length > 1 ? ` (Song ${i + 1})` : '';
        
        setSubmissionStep(`Uploading materials${songLabel}...`);
        
        const sheetMusicUploadPromises = song.sheetMusicFiles.map(async (file) => {
          const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
          const { data: uploadData, error: uploadError } = await supabase.storage.from('sheet-music').upload(fileName, file);
          if (uploadError) throw uploadError;
          const { data: { publicUrl } } = supabase.storage.from('sheet-music').getPublicUrl(uploadData!.path);
          return { url: publicUrl, caption: file.name };
        });

        const voiceMemoUploadPromises = song.voiceMemoFiles.map(async (file) => {
          const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
          const { data: uploadData, error: uploadError } = await supabase.storage.from('voice-memos').upload(fileName, file);
          if (uploadError) throw uploadError;
          const { data: { publicUrl } } = supabase.storage.from('voice-memos').getPublicUrl(uploadData!.path);
          return { url: publicUrl, caption: file.name };
        });

        const [sheetMusicUrls, voiceMemoUrls] = await Promise.all([
          Promise.all(sheetMusicUploadPromises),
          Promise.all(voiceMemoUploadPromises)
        ]);
        
        setSubmissionStep(`Saving request details${songLabel}...`);
        
        const { sheetMusicFiles, voiceMemoFiles, voiceMemoLink, specialRequests: songSpecificNotes, ...songDataToSubmit } = song;
        
        const combinedNotes = [
          songSpecificNotes.trim(),
          globalData.specialRequests.trim()
        ].filter(Boolean).join('\n\n--- GENERAL ORDER NOTES ---\n');

        // The server redeems the credit (if the balance allows) and decides what's paid.
        const wantsCredit = useCredit && (i < creditsApplied);

        const submissionData = {
          formData: {
            ...globalData,
            ...songDataToSubmit,
            voiceMemo: voiceMemoLink,
            sheetMusicUrls,
            voiceMemoUrls,
            backingType: [globalData.trackType],
            specialRequests: combinedNotes,
            useCredit: wantsCredit,
          }
        };
        
        const response = await fetch(`https://kyfofikkswxtwgtqutdu.supabase.co/functions/v1/create-backing-request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader
          },
          body: JSON.stringify(submissionData),
        });
        
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Failed to create request");
        if (result.requestId && result.requiresPayment !== false) {
          createdRequestIds.push(result.requestId);
        }
      }

      if (!testMode) {
        trackConversion('order_submitted', {
          tier: globalData.trackType,
          songs: songs.length,
          total: priceBreakdown.total,
          paid_now: createdRequestIds.length > 0,
        });
      }

      if (createdRequestIds.length > 0) {
        setSubmissionStep('Redirecting to secure payment...');
        const checkoutBody: Record<string, unknown> = {
          request_ids: createdRequestIds,
          amount: priceBreakdown.total,
          customer_email: globalData.email,
          description: `Custom Backing Tracks: ${songs.map(s => s.songTitle).join(', ')}`
        };
        if (promoDiscount > 0 && promoCode.trim()) {
          checkoutBody.promo_code = promoCode.trim();
        }
        if (testMode) {
          checkoutBody.test_mode = true;
        }
        const stripeResponse = await fetch(`https://kyfofikkswxtwgtqutdu.supabase.co/functions/v1/create-stripe-checkout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader
          },
          body: JSON.stringify(checkoutBody),
        });
        
        const stripeResult = await stripeResponse.json();
        if (!stripeResponse.ok) throw new Error(stripeResult.error || "Failed to generate payment link");
        if (stripeResult.url) window.location.href = stripeResult.url;
      } else {
        try { localStorage.removeItem(DRAFT_KEY); } catch { void 0; }
        setIsSubmittedSuccessfully(true);
      }
    } catch (error: unknown) {
      console.error("Submission error:", error);
      toast({
        title: "Submission Failed",
        description: getErrorMessage(error),
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
      setSubmissionStep('');
    }
  };

  if (isServiceClosed) {
    return (
      <div className="min-h-screen bg-[#FDFCF7]">
        <Seo 
          title={seoPages['/form-page'].title} 
          description={seoPages['/form-page'].description}
          alternateLanguages={[
            { hrefLang: 'en-AU', href: `${SITE_URL}/form-page` },
            { hrefLang: 'en-US', href: `${SITE_URL}/form-page` },
            { hrefLang: 'en-GB', href: `${SITE_URL}/form-page` },
            { hrefLang: 'x-default', href: `${SITE_URL}/form-page` },
          ]}
        />
        <Header />
        <div className="max-w-3xl mx-auto py-32 px-4 text-center">
          <div className="h-20 w-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8 text-red-500">
            <XCircle size={40} />
          </div>
          <h1 className="text-4xl font-black text-primary mb-6 tracking-tighter">Custom orders are closed for now</h1>
          <p className="text-xl text-gray-600 font-medium leading-relaxed">
            I'm not taking new custom recordings at the moment. The recorded tracks in the shop are still available to buy.
          </p>
          {closureReason && (
            <p className="mt-6 text-lg text-gray-600 font-medium leading-relaxed">{closureReason}</p>
          )}
          <p className="mt-6 text-lg text-gray-600 font-medium">
            Questions, or need something urgently?{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-black text-primary underline underline-offset-4">Email me at {CONTACT_EMAIL}</a>.
          </p>
          <div className="mt-10 flex justify-center">
            <WaitlistSignup />
          </div>
          <Button asChild className="mt-10 bg-primary hover:bg-primary/90 rounded-2xl px-12 py-8 text-xl font-black shadow-xl">
            <Link to="/shop">Browse the Shop Instead</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCF7]">
      <Seo 
        title={seoPages['/form-page'].title} 
        description={seoPages['/form-page'].description}
        alternateLanguages={[
          { hrefLang: 'en-AU', href: `${SITE_URL}/form-page` },
          { hrefLang: 'en-US', href: `${SITE_URL}/form-page` },
          { hrefLang: 'en-GB', href: `${SITE_URL}/form-page` },
          { hrefLang: 'x-default', href: `${SITE_URL}/form-page` },
        ]}
      />
      <Header />
      
      <AuthOverlay isOpen={showAuthOverlay} onClose={() => setShowAuthOverlay(false)} redirectPath={location.pathname} />

      <div className="max-w-4xl mx-auto pt-28 pb-36 px-4 sm:px-6 md:pt-36 md:pb-24">
        <header className="text-center mb-16">
          <Link to="/" className="inline-flex items-center text-sm font-black text-primary/40 hover:text-primary mb-8 transition-colors uppercase tracking-widest">
            <ArrowLeft size={14} className="mr-2" /> Back to Home
          </Link>
          <h1 className="text-5xl md:text-7xl font-black text-primary mb-4 tracking-tighter">
            Custom Backing <span className="text-accent">Request</span>
          </h1>
          <p className="text-xl text-gray-500 font-medium">Professional accompaniment tailored to your voice.</p>
        </header>

        {isAdmin && (
          <Card className="mb-12 border-2 border-orange-200 bg-orange-50/30 rounded-[32px] overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-orange-700 font-black uppercase tracking-widest text-xs">
                  <Bug size={16} /> Admin Debug Tools
                </div>
                <Button variant="ghost" size="sm" onClick={handleClearForm} className="text-orange-600 hover:bg-orange-100">
                  <Trash2 size={14} className="mr-2" /> Clear Form
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Button 
                  onClick={() => handleDebugPrefill('single')}
                  variant="outline" 
                  className="h-12 border-orange-200 bg-white text-orange-700 hover:bg-orange-50 font-bold rounded-xl"
                >
                  <Sparkles size={16} className="mr-2" /> Prefill Single Song
                </Button>
                <Button 
                  onClick={() => handleDebugPrefill('multiple')}
                  variant="outline" 
                  className="h-12 border-orange-200 bg-white text-orange-700 hover:bg-orange-50 font-bold rounded-xl"
                >
                  <Plus size={16} className="mr-2" /> Prefill Multiple Songs
                </Button>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Switch checked={testMode} onCheckedChange={setTestMode} aria-label="Toggle test mode" />
                <span className="text-sm font-bold text-orange-700">
                  {testMode ? 'Test Mode — will charge $0.50' : 'Test Mode OFF — real charges apply'}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {pendingDraft && (
          <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border-2 border-accent/30 bg-accent/5 p-6">
            <div>
              <p className="font-black text-lg text-primary">You have an unfinished request</p>
              <p className="text-sm text-gray-600 font-medium">Saved {new Date(pendingDraft.savedAt).toLocaleString()}. Restore it or start fresh.</p>
            </div>
            <div className="flex gap-3">
              <Button type="button" onClick={handleResumeDraft} className="bg-primary hover:bg-primary/90 rounded-xl font-black">Resume Draft</Button>
              <Button type="button" variant="outline" onClick={handleDiscardDraft} className="rounded-xl font-black">Discard</Button>
            </div>
          </div>
        )}

        {isSubmittedSuccessfully ? (
          <Card className="border-none shadow-2xl rounded-[48px] overflow-hidden bg-white p-16 text-center">
            <div className="h-24 w-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8 text-green-500">
              <CheckCircle size={48} />
            </div>
            <h2 className="text-4xl font-black text-primary mb-4 tracking-tighter">Submission Successful!</h2>
            <p className="text-xl text-gray-600 mb-6 font-medium">
              {holidayReturn
                ? `I'm away until ${format(holidayReturn, 'EEEE d MMMM')}, and I'll start recording your track from then.`
                : 'Daniele will review your materials and start recording soon.'}
            </p>
            <p className="text-sm text-gray-500 font-medium mb-8">
              Need it sooner than planned?{' '}
              <a
                href={`${WHATSAPP_URL}?text=${encodeURIComponent("Hi Daniele, I just submitted a request and need it urgently.")}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackConversion('whatsapp_urgent_click', { location: 'form-success' })}
                className="font-black text-green-600 underline underline-offset-4 hover:text-green-700"
              >
                Message Daniele on WhatsApp
              </a>
              .
            </p>
            <Button onClick={() => navigate('/user-dashboard')} className="rounded-2xl bg-primary px-12 py-7 text-lg font-black shadow-xl">
              View My Requests <ChevronRight className="ml-2" />
            </Button>
          </Card>
        ) : (
          <form id="backing-request-form" onSubmit={handleSubmit} className="space-y-12">
            <div aria-live="assertive" className="sr-only">
              {showErrors && (Object.keys(formErrors).length + Object.keys(songErrors).length) > 0
                ? `Please fix ${Object.keys(formErrors).length + Object.keys(songErrors).length} highlighted field${(Object.keys(formErrors).length + Object.keys(songErrors).length) === 1 ? '' : 's'} before submitting.`
                : ''}
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-3xl border-2 border-green-200 bg-green-50 p-6">
              <div className="h-12 w-12 shrink-0 rounded-2xl bg-green-600 flex items-center justify-center text-white">
                <MessageCircle size={24} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-black text-lg text-primary">Need your track within the next 24 hours?</p>
                <p className="text-gray-600 font-medium">
                  The form's rush option covers ~24 hours (+$15). If you need it sooner than that — or it's a same-day emergency — message Daniele directly on WhatsApp and we'll work out what's possible.
                </p>
              </div>
              <a
                href={`${WHATSAPP_URL}?text=${encodeURIComponent("Hi Daniele, I need a backing track within the next 24 hours. Could we work out a rush?")}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackConversion('whatsapp_urgent_click', { location: 'form-banner' })}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-black shadow-lg transition-all shrink-0"
              >
                <MessageCircle size={18} aria-hidden="true" /> Message on WhatsApp
              </a>
            </div>

            {isHolidayModeActive && (
              <div className="flex items-start gap-4 rounded-3xl border-2 border-accent/30 bg-accent/5 p-6">
                <Plane className="h-6 w-6 flex-shrink-0 text-accent mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-black text-lg text-primary">
                    {holidayReturn ? `I'm away until ${format(holidayReturn, 'EEEE d MMMM')}` : "I'm away for a little while"}
                  </p>
                  <p className="text-gray-600 font-medium">
                    You can still book now. I'll start work on requests {holidayReturn ? 'from then' : "as soon as I'm back"}
                    {holidayReturn ? `, so the earliest due date is ${format(parseISO(minDeliveryDate), 'EEEE d MMMM')}` : ''}.
                  </p>
                </div>
              </div>
            )}

            <ContactDetailsForm 
              name={globalData.name}
              email={globalData.email}
              confirmEmail={globalData.confirmEmail}
              onChange={handleGlobalInputChange}
              isUserLoggedIn={!!user}
              errors={showErrors ? formErrors : undefined}
            />

            <div className="space-y-6">
              <div className="flex items-center justify-between px-4">
                <h2 className="text-2xl font-black text-primary tracking-tight flex items-center gap-3">
                  <Music className="text-accent" /> Your Songs
                </h2>
                <Badge variant="secondary" className="bg-secondary/20 text-primary font-black">
                  {songs.length} {songs.length === 1 ? 'Song' : 'Songs'}
                </Badge>
              </div>
              
              <div className="space-y-6">
                {songs.map((song, index) => (
                  <SongRequestItem 
                    key={song.id} 
                    index={index} 
                    data={song} 
                    onChange={handleSongChange} 
                    onRemove={handleRemoveSong} 
                    isOnlySong={songs.length === 1} 
                    errors={showErrors ? songErrors[song.id] : undefined}
                  />
                ))}
                <Button 
                  type="button" 
                  onClick={handleAddSong} 
                  className="w-full h-20 rounded-3xl border-2 border-dashed border-primary/20 bg-white text-primary font-black text-lg hover:bg-primary/5 hover:border-primary/40 transition-all"
                >
                  <Plus className="mr-2" /> Add Another Song
                </Button>
              </div>
            </div>

            <Card className="rounded-[32px] md:rounded-[40px] p-6 sm:p-10 md:p-16 space-y-12 md:space-y-16 shadow-xl border-none bg-white">
              <TierSelection 
                value={globalData.trackType}
                onValueChange={handleTrackTypeChange}
              />

              {currentTierCredits > 0 && (
                <div className="bg-secondary/10 p-8 rounded-3xl border-2 border-primary flex items-center justify-between shadow-inner">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-primary rounded-2xl flex items-center justify-center text-white">
                      <Ticket />
                    </div>
                    <div>
                      <p className="font-black text-xl text-primary">You have {currentTierCredits} Season Pack credits!</p>
                      <p className="text-sm text-gray-600 font-medium">Apply a credit to this request?</p>
                    </div>
                  </div>
                  <Switch checked={useCredit} onCheckedChange={setUseCredit} aria-label="Apply season pack credit" />
                </div>
              )}

              <AdditionalServices 
                selectedServices={globalData.additionalServices}
                onToggleService={handleServiceToggle}
              />

              <div className="grid md:grid-cols-2 gap-10">
                <div className="space-y-3">
                  <Label htmlFor="deliveryDate" className="text-sm font-black uppercase tracking-widest text-gray-400">Requested Due Date</Label>
                  <Input 
                    id="deliveryDate"
                    type="date" 
                    name="deliveryDate" 
                    value={globalData.deliveryDate} 
                    onChange={handleGlobalInputChange} 
                    min={minDeliveryDate} 
                    className="h-14 rounded-2xl border-gray-200 font-bold"
                  />
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                    {holidayReturn
                      ? `Work starts ${format(holidayReturn, 'd MMMM')}. The earliest due date is ${format(parseISO(minDeliveryDate), 'd MMMM')}.`
                      : globalData.additionalServices.includes('asap')
                      ? 'You selected ASAP — I\'ll prioritise this as much as possible.'
                      : 'Standard delivery is 3-5 business days. Select "As soon as humanly possible" above for free priority scheduling.'}
                  </p>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="specialRequests" className="text-sm font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                    <MessageSquare size={14} /> General Order Notes
                  </Label>
                  <Textarea 
                    id="specialRequests"
                    name="specialRequests"
                    value={globalData.specialRequests} 
                    onChange={handleGlobalInputChange} 
                    placeholder="Any general notes for the entire order? (e.g. 'Please use my Season Pack credits', specific tempo or cut preferences)"
                    className="min-h-[120px] rounded-2xl border-gray-200 font-medium"
                  />
                </div>
              </div>
            </Card>

            <div className="bg-primary text-white rounded-[32px] md:rounded-[40px] px-5 py-10 md:p-12 text-center shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 glow-accent rounded-full" />
              <p className="text-xs font-black text-accent uppercase tracking-[0.2em] mb-4 relative z-10">Total Amount Due</p>
              <div className="flex items-baseline justify-center gap-2 relative z-10">
                {promoDiscount > 0 && (
                  <span className="text-3xl md:text-4xl text-white/50 line-through font-black">${priceBreakdown.total.toFixed(2)}</span>
                )}
                <span className="text-6xl md:text-8xl font-black tracking-tighter">
                  ${Math.max(0, priceBreakdown.total - promoDiscount).toFixed(2)}
                </span>
                <span className="text-lg font-bold opacity-40 uppercase tracking-widest">AUD</span>
              </div>
              {promoDiscount > 0 && (
                <p className="text-green-400 font-black text-lg mt-2 relative z-10">
                  Promo discount: -${promoDiscount.toFixed(2)}
                </p>
              )}
              {useCredit && priceBreakdown.creditsApplied > 0 && (
                <div className="mt-4 relative z-10 space-y-1">
                  <p className="text-green-400 font-black text-lg">
                    Applied {priceBreakdown.creditsApplied} Season Pack {priceBreakdown.creditsApplied === 1 ? 'Credit' : 'Credits'}!
                  </p>
                  {priceBreakdown.cashSongs > 0 && (
                    <p className="text-white/70 text-sm font-bold uppercase tracking-widest">
                      ({priceBreakdown.cashSongs} remaining {priceBreakdown.cashSongs === 1 ? 'song' : 'songs'} to be paid at ${priceBreakdown.perSong.toFixed(2)} each)
                    </p>
                  )}
                  {priceBreakdown.addOnsPerSong > 0 && (
                    <p className="text-white/70 text-sm font-bold uppercase tracking-widest">
                      (Credits cover the track; add-ons are ${priceBreakdown.addOnsPerSong.toFixed(2)} per song)
                    </p>
                  )}
                </div>
              )}
              {!useCredit && songs.length > 1 && (
                <p className="text-white/50 text-sm mt-6 font-bold uppercase tracking-widest relative z-10">
                  ({songs.length} songs @ ${priceBreakdown.perSong.toFixed(2)} each)
                </p>
              )}

              <div className="mt-8 relative z-10 flex items-center justify-center gap-2">
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    value={promoCode}
                    onChange={(e) => { setPromoCode(e.target.value.toUpperCase()); setPromoDiscount(0); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleValidatePromo(); } }}
                    placeholder="Promo code"
                    aria-label="Promo code"
                    className="pl-9 h-12 w-44 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/40 font-mono text-sm font-bold uppercase"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleValidatePromo}
                  disabled={!promoCode.trim() || isValidatingPromo}
                  className="h-12 rounded-xl border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white font-bold"
                >
                  {isValidatingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-8">
              <div className="flex items-center gap-4 bg-white px-8 py-4 rounded-full shadow-sm border border-gray-100">
                <Checkbox 
                  id="consent" 
                  checked={consentChecked} 
                  onCheckedChange={(v) => setConsentChecked(v as boolean)} 
                  className="h-5 w-5 rounded-md border-2"
                />
                <Label htmlFor="consent" className="text-sm font-bold text-gray-600 cursor-pointer">
                  I agree to the{' '}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline text-primary">terms of service</a>
                  {' '}and{' '}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline text-primary">privacy policy</a>. *
                </Label>
              </div>
              
              <div className="w-full flex flex-col items-center gap-4">
                <Button 
                  type="submit" 
                  disabled={isSubmitting || !consentChecked} 
                  className="h-24 rounded-[32px] bg-primary hover:bg-primary/90 px-20 text-2xl font-black w-full md:w-auto shadow-2xl hover:shadow-primary/30 transition-all active:scale-95"
                >
                  {isSubmitting ? <Loader2 className="animate-spin h-8 w-8" /> : (
                    <span className="flex items-center gap-4">
                      {useCredit ? "Submit Request" : <><CreditCard size={28} /> Pay & Submit</>}
                    </span>
                  )}
                </Button>
                
                {isSubmitting && (
                  <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-2" role="status" aria-live="polite">
                    <p className="text-primary font-black text-lg flex items-center gap-2">
                      <UploadCloud className="animate-bounce" /> {submissionStep}
                    </p>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">
                      Please keep this window open
                    </p>
                  </div>
                )}
              </div>
            </div>
          </form>
        )}
      </div>

      {!isSubmittedSuccessfully && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Total Due</span>
            <span className="text-2xl font-black text-primary leading-none">${Math.max(0, priceBreakdown.total - promoDiscount).toFixed(2)}</span>
          </div>
          <button
            type="submit"
            form="backing-request-form"
            disabled={isSubmitting || !consentChecked}
            className="h-12 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black shadow-xl disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting…' : (useCredit ? 'Submit' : 'Pay & Submit')}
          </button>
        </div>
      )}
    </div>
  );
};

const Switch = ({ checked, onCheckedChange, 'aria-label': ariaLabel }: { checked: boolean, onCheckedChange: (v: boolean) => void, 'aria-label'?: string }) => (
  <button 
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onCheckedChange(!checked)}
    className={cn(
      "w-16 h-8 rounded-full transition-all duration-300 relative shadow-inner focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 outline-none", 
      checked ? "bg-accent" : "bg-gray-200"
    )}
  >
    <div className={cn(
      "absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-300 shadow-md", 
      checked ? "left-9" : "left-1"
    )} />
  </button>
);

export default FormPage;