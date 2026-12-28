"use client";

import React, { useEffect, useRef, useState } from 'react';
import { 
  Facebook, 
  Mail, 
  MessageCircle, 
  X, 
  Copy, 
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ShareButtonProps {
  url: string;
  title: string;
  description?: string;
}

const shareUrl = (platform: string, url: string, title?: string, desc?: string): string => {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title || '');
  const encodedDesc = encodeURIComponent(desc || '');

  switch (platform) {
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    case 'x':
      return `https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
    case 'email':
      return `mailto:?subject=${encodedTitle}&body=${encodedDesc ? `${encodedDesc}%0A%0A` : ''}${encodedUrl}`;
    case 'sms':
      return `sms:?body=${encodedTitle}%20${encodedUrl}`;
    default:
      return url;
  }
};

export const ShareButton: React.FC<ShareButtonProps> = ({ url, title, description }) => {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(input);
    }
    setCopied(true);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  const shares = [
    { platform: 'facebook', Icon: Facebook, label: 'Facebook', color: 'text-blue-600' },
    { platform: 'x', Icon: X, label: 'X / Twitter', color: 'text-black' },
    { platform: 'email', Icon: Mail, label: 'Email', color: 'text-gray-600' },
    { platform: 'sms', Icon: MessageCircle, label: 'Text message', color: 'text-green-600' },
    { platform: 'copy', Icon: Copy, label: 'Copy link', color: 'text-gray-600' },
  ];

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">Share this track</span>
      <div className="flex items-center gap-2">
        {shares.map((share) => {
          if (share.platform === 'copy') {
            return (
              <button
                key={share.platform}
                type="button"
                onClick={copyLink}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition-all active:scale-95",
                  copied
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-primary/15 bg-white hover:border-accent/40 hover:bg-accent/5",
                  !copied && share.color
                )}
                aria-label={copied ? 'Link copied' : `Copy link to ${title}`}
                title={copied ? 'Link copied' : 'Copy link'}
              >
                {copied ? <Check size={16} /> : <share.Icon size={16} />}
              </button>
            );
          }
          return (
            <a
              key={share.platform}
              href={shareUrl(share.platform, url, title, description)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-white shadow-sm transition-all hover:border-accent/40 hover:bg-accent/5 active:scale-95",
                share.color
              )}
              aria-label={`Share on ${share.label}`}
              title={`Share on ${share.label}`}
            >
              <share.Icon size={16} />
            </a>
          );
        })}
      </div>
      <span className="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>
    </div>
  );
};

export default ShareButton;
