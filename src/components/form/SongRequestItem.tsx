"use client";

import React, { memo, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, Music, Youtube, Mic, FileText, MessageSquare } from 'lucide-react';
import FileInput from "@/components/FileInput";
import { KEY_VALUES } from "@/utils/musicalKeys";
import { cn } from "@/lib/utils";

export interface SongData {
  id: string;
  songTitle: string;
  musicalOrArtist: string;
  songKey: string;
  differentKey: string;
  keyForTrack: string;
  youtubeLink: string;
  voiceMemoLink: string;
  sheetMusicFiles: File[];
  voiceMemoFiles: File[];
  specialRequests: string;
}

interface SongRequestItemProps {
  index: number;
  data: SongData;
  onChange: <K extends keyof SongData>(id: string, field: K, value: SongData[K]) => void;
  onRemove: (id: string) => void;
  isOnlySong: boolean;
  errors?: Record<string, string>;
}

const keyOptions = KEY_VALUES;

const SongRequestItem: React.FC<SongRequestItemProps> = ({
  index,
  data,
  onChange,
  onRemove,
  isOnlySong,
  errors
}) => {
  
  const handleSongKeyChange = useCallback((v: string) => {
    onChange(data.id, 'songKey', v);
  }, [data.id, onChange]);

  const handleDifferentKeyChange = useCallback((v: string) => {
    onChange(data.id, 'differentKey', v);
  }, [data.id, onChange]);

  const handleKeyForTrackChange = useCallback((v: string) => {
    onChange(data.id, 'keyForTrack', v);
  }, [data.id, onChange]);

  const handleSheetMusicChange = useCallback((files: File[] | null) => {
    onChange(data.id, 'sheetMusicFiles', files || []);
  }, [data.id, onChange]);

  const handleVoiceMemoChange = useCallback((files: File[] | null) => {
    onChange(data.id, 'voiceMemoFiles', files || []);
  }, [data.id, onChange]);

  const fieldId = (field: string) => `song-${data.id}-${field}`;
  const errorId = (field: keyof SongData) => (errors?.[field] ? fieldId(`${field}-error`) : undefined);

  return (
    <div
      data-song-id={data.id}
      className={cn(
        "p-5 md:p-6 rounded-3xl border-2 mb-6 relative group animate-in fade-in zoom-in-95 duration-300",
        isOnlySong ? "bg-white border-gray-100" : "bg-gray-50/50 border-secondary/30 shadow-sm"
      )}
    >
      {!isOnlySong && (
        <div className="absolute -top-3 -left-3 bg-primary text-white w-8 h-8 rounded-full flex items-center justify-center font-black text-sm shadow-lg z-10">
          {index + 1}
        </div>
      )}

      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-2">
          <Music className="text-accent" size={20} />
          <h3 className="text-lg font-black text-primary tracking-tight">
            {data.songTitle || `Song ${index + 1}`}
          </h3>
        </div>
        {!isOnlySong && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRemove(data.id)}
            aria-label={`Remove ${data.songTitle || 'this song'} from request`}
            className="text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
          >
            <Trash2 size={18} />
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="space-y-2">
          <Label htmlFor={fieldId('songTitle')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">Song Title *</Label>
          <Input
            id={fieldId('songTitle')}
            value={data.songTitle}
            aria-describedby={errorId('songTitle')}
            onChange={(e) => onChange(data.id, 'songTitle', e.target.value)}
            placeholder="e.g. Defying Gravity"
            required
            aria-required="true"
            aria-invalid={!!errors?.songTitle}
            className={cn("h-11 rounded-xl border-gray-200", errors?.songTitle && "border-red-300 bg-red-50")}
          />
          {errors?.songTitle && <p id={errorId('songTitle')} className="text-red-600 text-xs font-bold">{errors.songTitle}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor={fieldId('musicalOrArtist')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">Musical or Artist *</Label>
          <Input
            id={fieldId('musicalOrArtist')}
            value={data.musicalOrArtist}
            aria-describedby={errorId('musicalOrArtist')}
            onChange={(e) => onChange(data.id, 'musicalOrArtist', e.target.value)}
            placeholder="e.g. Wicked"
            required
            aria-required="true"
            aria-invalid={!!errors?.musicalOrArtist}
            className={cn("h-11 rounded-xl border-gray-200", errors?.musicalOrArtist && "border-red-300 bg-red-50")}
          />
          {errors?.musicalOrArtist && <p id={errorId('musicalOrArtist')} className="text-red-600 text-xs font-bold">{errors.musicalOrArtist}</p>}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="space-y-2">
          <Label htmlFor={fieldId('songKey')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">Sheet Music Key *</Label>
          <Select value={data.songKey || undefined} onValueChange={handleSongKeyChange}>
            <SelectTrigger id={fieldId('songKey')} aria-describedby={errorId('songKey')} className={cn("h-11 rounded-xl border-gray-200", errors?.songKey && "border-red-300 bg-red-50")} aria-invalid={!!errors?.songKey}>
              <SelectValue placeholder="Select key" />
            </SelectTrigger>
            <SelectContent>
              {keyOptions.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors?.songKey && <p id={errorId('songKey')} className="text-red-600 text-xs font-bold">{errors.songKey}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor={fieldId('differentKey')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">Transposition</Label>
          <Select value={data.differentKey || "No"} onValueChange={handleDifferentKeyChange}>
            <SelectTrigger id={fieldId('differentKey')} className="h-11 rounded-xl border-gray-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="No">Keep original key</SelectItem>
              <SelectItem value="Yes">I need a different key</SelectItem>
              <SelectItem value="Maybe">I'm not sure yet</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {data.differentKey === 'Yes' && (
        <div className="mb-8 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="p-4 bg-secondary/10 rounded-2xl border border-secondary/20">
            <Label htmlFor={fieldId('keyForTrack')} className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 block">Requested Key</Label>
            <Select value={data.keyForTrack || undefined} onValueChange={handleKeyForTrackChange}>
              <SelectTrigger id={fieldId('keyForTrack')} aria-describedby={errorId('keyForTrack')} className={cn("h-11 rounded-xl border-gray-200 bg-white", errors?.keyForTrack && "border-red-300 bg-red-50")} aria-invalid={!!errors?.keyForTrack}>
                <SelectValue placeholder="Select target key" />
              </SelectTrigger>
              <SelectContent>
                {keyOptions.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors?.keyForTrack && <p id={errorId('keyForTrack')} className="text-red-600 text-xs font-bold mt-1">{errors.keyForTrack}</p>}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <FileInput
          id={`sheet-music-${data.id}`}
          label="Sheet Music (PDF)"
          icon={FileText}
          accept=".pdf"
          multiple
          value={data.sheetMusicFiles}
          onChange={handleSheetMusicChange}
          error={errors?.sheetMusicFiles}
          note="Upload the score for this specific song."
        />

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor={fieldId('youtubeLink')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">YouTube Reference</Label>
            <div className="relative">
              <Input
                id={fieldId('youtubeLink')}
            value={data.youtubeLink}
            aria-describedby={errorId('youtubeLink')}
                onChange={(e) => onChange(data.id, 'youtubeLink', e.target.value)}
                placeholder="https://youtube.com/..."
                aria-invalid={!!errors?.youtubeLink}
                className={cn("pl-10 h-11 rounded-xl border-gray-200", errors?.youtubeLink && "border-red-300 bg-red-50")}
              />
              <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} aria-hidden="true" />
            </div>
            {errors?.youtubeLink && <p id={errorId('youtubeLink')} className="text-red-600 text-xs font-bold">{errors.youtubeLink}</p>}
            <p className="text-[10px] text-accent font-bold uppercase tracking-wider">
              Please link to the original recording with vocals — not a karaoke or backing track.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor={fieldId('voiceMemoLink')} className="text-[10px] font-black uppercase tracking-widest text-gray-500">Voice Memo Link</Label>
            <div className="relative">
              <Input
                id={fieldId('voiceMemoLink')}
            value={data.voiceMemoLink}
                onChange={(e) => onChange(data.id, 'voiceMemoLink', e.target.value)}
                placeholder="Dropbox, Drive, etc."
                className="pl-10 h-11 rounded-xl border-gray-200"
              />
              <Mic className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            </div>
          </div>
        </div>

        {/* Song-specific instructions */}
        <div className="space-y-2 pt-2">
          <Label htmlFor={fieldId('specialRequests')} className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1.5">
            <MessageSquare size={12} className="text-accent" /> 
            Specific Instructions for this Song
          </Label>
          <Textarea
            id={fieldId('specialRequests')}
            value={data.specialRequests}
            onChange={(e) => onChange(data.id, 'specialRequests', e.target.value)}
            placeholder="e.g. 'End on a long rumble of the tonic chord like the YouTube link', 'Skip the dance break', 'Follow the tempo of the voice memo'..."
            className="min-h-[80px] rounded-xl border-gray-200 text-sm"
          />
        </div>
      </div>
    </div>
  );
};

export default memo(SongRequestItem);