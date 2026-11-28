"use client";

import React, { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Link, PlusCircle, UploadCloud, FileText, Key, MinusCircle, FileAudio } from 'lucide-react';
import ErrorDisplay from '@/components/ErrorDisplay';
import { cn, getErrorMessage } from "@/lib/utils";
import FileInput from '../FileInput';
import { TrackInfo } from '@/utils/helpers';
import { formatKey } from '../../../shared/song-catalog.mjs';

interface ProductForm {
  title: string;
  description: string;
  price: string;
  currency: string;
  image_url: string;
  track_urls: TrackInfo[];
  is_active: boolean;
  artist_name: string;
  category: string;
  vocal_ranges: string[];
  sheet_music_url: string;
  key_signature: string;
  show_sheet_music_url: boolean;
  show_key_signature: boolean;
  cut_description: string;
  official_score_url: string;
  track_type: string;
  master_download_link: string;
  product_type: string;
  credit_amount: number;
}

interface CreateNewProductProps {
  /** Called after a product is saved, so the shell can return to the list. */
  onCreated?: () => void;
}

// Shorten long storage URLs for display without losing both ends.
const truncateUrl = (url: string | null, maxLength: number = 40) => {
  if (!url) return 'N/A';
  if (url.length <= maxLength) return url;
  const start = url.substring(0, maxLength / 2 - 2);
  const end = url.substring(url.length - maxLength / 2 + 2);
  return `${start}...${end}`;
};

const CreateNewProduct: React.FC<CreateNewProductProps> = ({ onCreated }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [productForm, setProductForm] = useState<ProductForm>({
    title: '',
    description: '',
    price: '',
    currency: 'AUD',
    image_url: '',
    track_urls: [],
    is_active: true,
    artist_name: '',
    category: '',
    vocal_ranges: [],
    sheet_music_url: '',
    key_signature: '',
    show_sheet_music_url: true,
    show_key_signature: true,
    cut_description: '',
    official_score_url: '',
    track_type: 'polished',
    master_download_link: '',
    product_type: 'track',
    credit_amount: 0,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sheetMusicFile, setSheetMusicFile] = useState<File | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setProductForm(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setProductForm(prev => ({ ...prev, [name]: value }));
    }
    setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setProductForm(prev => {
      const updated = { ...prev, [name]: value };
      
      // Auto-suggest price based on tier if price is empty or matches a known tier price
      const currentPrice = prev.price;
      const isPriceDefaultOrEmpty = currentPrice === '' || ['3.99', '4.99', '6.99', '12.99', '14.99', '29.99', '75.00'].includes(currentPrice);
      
      if (isPriceDefaultOrEmpty && updated.product_type === 'track') {
        if (updated.track_type === 'quick' || updated.category === 'note-bash') {
          updated.price = '3.99';
        } else if (updated.track_type === 'one-take') {
          updated.price = '4.99';
        } else if (updated.category === 'full-song') {
          updated.price = '12.99';
        } else if (updated.category === 'audition-cut') {
          updated.price = '6.99';
        }
      } else if (isPriceDefaultOrEmpty && updated.product_type === 'credit_pack') {
        updated.price = '75.00';
      }
      
      return updated;
    });
    setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleVocalRangeChange = useCallback((range: string, checked: boolean | 'indeterminate') => {
    setProductForm(prev => {
      const newRanges = checked
        ? [...prev.vocal_ranges, range]
        : prev.vocal_ranges.filter(r => r !== range);
      setFormErrors(prevErrors => ({ ...prevErrors, vocal_ranges: '' }));
      return { ...prev, vocal_ranges: newRanges };
    });
  }, [setProductForm, setFormErrors]);

  const handleTrackChange = (index: number, field: keyof TrackInfo | 'selected' | 'file', value: string | boolean | File | null) => {
    setProductForm(prev => {
      const newTrackUrls = [...prev.track_urls];
      const currentTrack = { ...newTrackUrls[index] };

      if (field === 'file') {
        currentTrack.file = value as File | null;
        if (value) {
          currentTrack.url = null;
        }
      } else if (field === 'url') {
        currentTrack.url = value as string | null;
        if (value) {
          currentTrack.file = null;
        }
      } else {
        Object.assign(currentTrack, { [field]: value }); 
      }
      newTrackUrls[index] = currentTrack;
      return { ...prev, track_urls: newTrackUrls };
    });
  };

  const addTrackUrl = () => {
    setProductForm(prev => ({
      ...prev,
      track_urls: [...prev.track_urls, { url: null, caption: '', selected: true, file: null }]
    }));
  };

  const removeTrackUrl = (index: number) => {
    setProductForm(prev => ({
      ...prev,
      track_urls: prev.track_urls.filter((_, i) => i !== index)
    }));
  };

  const handleImageFileChange = (files: File[] | null) => {
    const file = files ? files[0] : null;
    setImageFile(file);
    if (file) {
      setProductForm(prev => ({ ...prev, image_url: URL.createObjectURL(file) }));
    } else {
      setProductForm(prev => ({ ...prev, image_url: '' }));
    }
    setFormErrors(prev => ({ ...prev, image_url: '' }));
  };

  const handleSheetMusicFileChange = (files: File[] | null) => {
    const file = files ? files[0] : null;
    setSheetMusicFile(file);
    if (file) {
      setProductForm(prev => ({ ...prev, sheet_music_url: URL.createObjectURL(file) }));
    } else {
      setProductForm(prev => ({ ...prev, sheet_music_url: '' }));
    }
    setFormErrors(prev => ({ ...prev, sheet_music_url: '' }));
  };

  const uploadFileToStorage = async (file: File, bucketName: string, folderName: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${folderName}/${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;
    
    const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(fileName);
    return publicUrl;
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!productForm.title.trim()) errors.title = 'Title is required.';
    if (!productForm.description.trim()) errors.description = 'Description is required.';
    if (!productForm.price.trim() || isNaN(parseFloat(productForm.price))) errors.price = 'Valid price is required.';
    if (!productForm.currency.trim()) errors.currency = 'Currency is required.';
    if (!productForm.artist_name.trim() && productForm.product_type === 'track') errors.artist_name = 'Artist Name is required.';
    if (!productForm.category.trim() && productForm.product_type === 'track') errors.category = 'Category is required.';
    if (!productForm.track_type.trim()) errors.track_type = 'Track Type/Tier is required.';
    
    if (productForm.product_type === 'track') {
      productForm.track_urls.filter(track => track.selected).forEach((track, index) => {
        if (!track.url && !track.file) {
          errors[`track_urls[${index}].url`] = `Track URL or file ${index + 1} is required.`
        }
        if (!track.caption.trim()) {
          errors[`track_urls[${index}].caption`] = `Caption for track ${index + 1} is required.`
        }
      });
    }

    if (productForm.product_type === 'credit_pack' && (isNaN(productForm.credit_amount) || productForm.credit_amount <= 0)) {
      errors.credit_amount = 'Credit amount must be greater than 0.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const createProductMutation = useMutation({
    mutationFn: async (newProduct: Omit<ProductForm, 'price'> & { price: number }) => {
      const { track_urls, ...fieldsToCreate } = newProduct;

      const tracksToSave = track_urls
        .filter(track => track.selected)
        .map(({ selected, file, ...rest }) => rest);

      const { data, error } = await supabase
        .from('products')
        .insert([{
          ...fieldsToCreate,
          key_signature: formatKey(fieldsToCreate.key_signature),
          track_urls: tracksToSave,
        }])
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Product Added",
        description: `${productForm.title} has been added to the shop!`,
      });
      setProductForm({
        title: '', description: '', price: '', currency: 'AUD', image_url: '', track_urls: [], is_active: true,
        artist_name: '', category: '', vocal_ranges: [], sheet_music_url: '', key_signature: '', show_key_signature: true, show_sheet_music_url: true, cut_description: '', official_score_url: '',
        track_type: 'polished', master_download_link: '', product_type: 'track', credit_amount: 0,
      });
      setImageFile(null);
      setSheetMusicFile(null);
      queryClient.invalidateQueries({ queryKey: ['shopProducts'] });
      queryClient.invalidateQueries({ queryKey: ['shopProductsForRepurpose'] });
      onCreated?.();
    },
    onError: (err: unknown) => {
      toast({
        title: "Error",
        description: `Failed to add product: ${getErrorMessage(err)}`,
        variant: "destructive",
      });
    }
  });

  const handleCreateProduct = async () => {
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please correct the errors in the form.",
        variant: "destructive",
      });
      return;
    }

    let imageUrlToSave = productForm.image_url;
    if (imageFile) {
      try {
        imageUrlToSave = await uploadFileToStorage(imageFile, 'product-images', 'product-images');
      } catch (uploadError: unknown) {
        toast({
          title: "Image Upload Error",
          description: `Failed to upload image: ${getErrorMessage(uploadError)}`, 
          variant: "destructive",
        });
        return;
      }
    }

    let sheetMusicUrlToSave = productForm.sheet_music_url;
    if (sheetMusicFile) {
      try {
        sheetMusicUrlToSave = await uploadFileToStorage(sheetMusicFile, 'sheet-music', 'shop-sheet-music');
      } catch (uploadError: unknown) {
        toast({
          title : "Sheet Music Upload Error",
          description: `Failed to upload sheet music: ${getErrorMessage(uploadError)}`,
          variant: "destructive",
        });
        return;
      }
    } else if (productForm.sheet_music_url === '' && sheetMusicFile === null) {
      sheetMusicUrlToSave = null;
    }

    const processedTrackUrls: TrackInfo[] = [];
    for (const track of productForm.track_urls) {
      if (track.selected) {
        let trackUrlToSave = track.url;
        if (track.file) {
          try {
            trackUrlToSave = await uploadFileToStorage(track.file, 'product-tracks', 'shop-tracks');
          } catch (uploadError: unknown) {
            toast({
              title: "Track Upload Error",
              description: `Failed to upload track ${track.caption || track.file.name}: ${getErrorMessage(uploadError)}`,
              variant: "destructive",
            });
            return;
          }
        }
        processedTrackUrls.push({ url: trackUrlToSave, caption: track.caption, selected: track.selected });
      }
    }

    const newProduct = {
      ...productForm,
      price: parseFloat(productForm.price),
      image_url: imageUrlToSave,
      sheet_music_url: sheetMusicUrlToSave,
      track_urls: processedTrackUrls,
    }; 
    createProductMutation.mutate(newProduct);
  };

  return (
    <Card className="bg-white border-none shadow-sm rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold text-primary flex items-center gap-2">
          <PlusCircle className="h-5 w-5" />
          Create product
        </CardTitle>
        <CardDescription>
          Add a single track or credit pack to the shop by hand. Prices default from the tier you pick.
        </CardDescription>
      </CardHeader>
      <CardContent>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="product_type">Product Type</Label>
              <Select onValueChange={(value) => handleSelectChange('product_type', value)} value={productForm.product_type}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="track">Individual Track</SelectItem>
                  <SelectItem value="credit_pack">Credit Pack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {productForm.product_type === 'credit_pack' && (
              <div>
                <Label htmlFor="credit_amount">Credit Amount</Label>
                <Input
                  id="credit_amount"
                  name="credit_amount"
                  type="number"
                  value={productForm.credit_amount}
                  onChange={(e) => setProductForm(prev => ({ ...prev, credit_amount: parseInt(e.target.value) || 0 }))}
                  placeholder="e.g., 3"
                  className={cn("mt-1", formErrors.credit_amount && "border-red-500")}
                />
                {formErrors.credit_amount && <p className="text-red-500 text-xs mt-1">{formErrors.credit_amount}</p>}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="title">Product Title</Label>
            <Input
              id="title"
              name="title"
              value={productForm.title}
              onChange={handleFormChange}
              placeholder="e.g., Defying Gravity - Piano Backing Track"
              className={cn("mt-1", formErrors.title && "border-red-500")}
            />
            {formErrors.title && <p className="text-red-500 text-xs mt-1">{formErrors.title}</p>}
          </div>
          {productForm.product_type === 'track' && (
            <>
              <div>
                <Label htmlFor="artist_name">Artist Name</Label>
                <Input
                  id="artist_name"
                  name="artist_name"
                  value={productForm.artist_name}
                  onChange={handleFormChange}
                  placeholder="e.g., Stephen Schwartz"
                  className={cn("mt-1", formErrors.artist_name && "border-red-500")}
                />
                {formErrors.artist_name && <p className="text-red-500 text-xs mt-1">{formErrors.artist_name}</p>}
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={productForm.description}
                  onChange={handleFormChange}
                  placeholder="A detailed description of the product..."
                  rows={4}
                  className={cn("mt-1", formErrors.description && "border-red-500")}
                />
                {formErrors.description && <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>}
              </div>
            </>
          )}
          {productForm.product_type === 'credit_pack' && (
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={productForm.description}
                onChange={handleFormChange}
                placeholder="e.g., 3 Audition Ready Credits with 6-month rolling expiry."
                rows={4}
                className={cn("mt-1", formErrors.description && "border-red-500")}
              />
              {formErrors.description && <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                name="price"
                type="number"
                step="0.01"
                value={productForm.price}
                onChange={handleFormChange}
                placeholder="e.g., 25.00"
                className={cn("mt-1", formErrors.price && "border-red-500")}
              />
              {formErrors.price && <p className="text-red-500 text-xs mt-1">{formErrors.price}</p>}
            </div>
            <div>
              <Label htmlFor="currency">Currency</Label>
              <Select onValueChange={(value) => handleSelectChange('currency', value)} value={productForm.currency}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUD">AUD</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {productForm.product_type === 'track' && (
            <div>
              <Label htmlFor="category">Category</Label>
              <Select onValueChange={(value) => handleSelectChange('category', value)} value={productForm.category}>
                <SelectTrigger className={cn("mt-1", formErrors.category && "border-red-500")}>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full-song">Full Song</SelectItem>
                  <SelectItem value="audition-cut">Audition Cut</SelectItem>
                  <SelectItem value="note-bash">Note Bash</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.category && <p className="text-red-500 text-xs mt-1">{formErrors.category}</p>}
            </div>
          )}

          <div>
            <Label htmlFor="track_type">{productForm.product_type === 'credit_pack' ? 'Credit Tier' : 'Track Type'}</Label>
            <Select onValueChange={(value) => handleSelectChange('track_type', value)} value={productForm.track_type}>
              <SelectTrigger className={cn("mt-1", formErrors.track_type && "border-red-500")}>
                <SelectValue placeholder={productForm.product_type === 'credit_pack' ? "Select tier" : "Select track type"} />
              </SelectTrigger>
              <SelectContent>
                {productForm.product_type === 'credit_pack' ? (
                  <>
                    <SelectItem value="note-bash">Note Bash</SelectItem>
                    <SelectItem value="audition-ready">Audition Ready</SelectItem>
                    <SelectItem value="full-song">Full Song</SelectItem>
                  </>
                ) : (
                  <>
                    <SelectItem value="quick">Quick Reference</SelectItem>
                    <SelectItem value="one-take">One-Take Recording</SelectItem>
                    <SelectItem value="polished">Polished Backing</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
            {formErrors.track_type && <p className="text-red-500 text-xs mt-1">{formErrors.track_type}</p>}
          </div>

          {productForm.product_type === 'track' && (
            <div className="space-y-2">
              <Label className="text-base font-medium">Vocal Ranges</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['Soprano', 'Alto', 'Tenor', 'Bass'].map(range => (
                  <div key={range} className="flex items-center space-x-2">
                    <Checkbox
                      id={`vocal-range-${range}`}
                      checked={productForm.vocal_ranges.includes(range)}
                      onCheckedChange={(checked) => handleVocalRangeChange(range, checked)}
                    />
                    <Label htmlFor={`vocal-range-${range}`}>{range}</Label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {productForm.product_type === 'track' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <FileInput
                  id="sheet_music_file_upload"
                  label="Sheet Music (PDF)"
                  icon={FileText}
                  accept=".pdf"
                  onChange={handleSheetMusicFileChange}
                  note="Upload a PDF for the sheet music. This will be available for preview."
                  error={formErrors.sheet_music_url}
                />
                {productForm.sheet_music_url && (
                  <div className="mt-2">
                    <Label className="text-xs text-gray-500">Preview:</Label>
                    <a href={productForm.sheet_music_url} target="_blank" rel="noopener noreferrer" className="block text-blue-600 hover:underline text-sm truncate mt-1">
                      {truncateUrl(productForm.sheet_music_url, 30)}
                    </a>
                  </div>
                )}
                {formErrors.sheet_music_url && <p className="text-red-500 text-xs mt-1">{formErrors.sheet_music_url}</p>}
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="show_sheet_music_url"
                    name="show_sheet_music_url"
                    checked={productForm.show_sheet_music_url}
                    onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, show_sheet_music_url: checked as boolean }))}
                  />
                  <Label htmlFor="show_sheet_music_url">Show PDF in Shop</Label>
                </div>
              </div>
              <div>
                <Label htmlFor="key_signature" className="flex items-center">
                  <Key className="mr-2 h-4 w-4" />
                  Key Signature
                </Label>
                <Input
                  id="key_signature"
                  name="key_signature"
                  value={productForm.key_signature}
                  onChange={handleFormChange}
                  placeholder="e.g., C Major, A Minor"
                  className={cn("mt-1", formErrors.key_signature && "border-red-500")}
                />
                {formErrors.key_signature && <p className="text-red-500 text-xs mt-1">{formErrors.key_signature}</p>}
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="show_key_signature"
                    name="show_key_signature"
                    checked={productForm.show_key_signature}
                    onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, show_key_signature: checked as boolean }))}
                  />
                  <Label htmlFor="show_key_signature">Show Key in Shop</Label>
                </div>
              </div>
              <div>
                <Label htmlFor="cut_description">Cut Details</Label>
                <Input
                  id="cut_description"
                  name="cut_description"
                  value={productForm.cut_description}
                  onChange={handleFormChange}
                  placeholder="e.g., 32-bar cut, bars 45–76"
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">Shown in the shop so singers know which cut this is.</p>
              </div>
              <div>
                <Label htmlFor="official_score_url">Official Score Link (optional)</Label>
                <Input
                  id="official_score_url"
                  name="official_score_url"
                  type="url"
                  value={productForm.official_score_url}
                  onChange={handleFormChange}
                  placeholder="e.g., Musicnotes or publisher page"
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">Where singers can buy the published sheet music.</p>
              </div>
            </div>
          )}
          
          {productForm.product_type === 'track' && (
            <div className="border-t pt-4">
              <Label htmlFor="master_download_link" className="flex items-center text-base font-medium">
                <Link className="mr-2 h-5 w-5" />
                Master Download Link (Optional Override)
              </Label>
              <Input
                id="master_download_link"
                name="master_download_link"
                value={productForm.master_download_link}
                onChange={handleFormChange}
                placeholder="https://dropbox.com/sh/..."
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">If provided, this link will be used instead of individual track downloads on the purchase confirmation page and delivery email.</p>
            </div>
          )}

          {productForm.product_type === 'track' && (
            <div className="col-span-2 space-y-3 border p-3 rounded-md bg-gray-50">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Product Tracks ({productForm.track_urls.filter(t => t.selected).length} selected)</Label>
                <Button type="button" variant="outline" size="sm" onClick={addTrackUrl}>
                  <PlusCircle className="h-4 w-4 mr-2" /> Add Track
                </Button>
              </div>
              {productForm.track_urls.length === 0 && (
                <p className="text-sm text-gray-500">No tracks added yet. Click "Add Track" to start.</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {productForm.track_urls.map((track, index) => (
                  <Card key={index} className={cn("p-3 flex flex-col gap-2 bg-white shadow-sm", !track.selected && "opacity-50")}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`track-selected-${index}`}
                          checked={track.selected}
                          onCheckedChange={(checked) => handleTrackChange(index, 'selected', checked as boolean)}
                        />
                        <Label htmlFor={`track-selected-${index}`} className="font-semibold text-sm">
                          Track {index + 1}
                        </Label>
                      </div>
                      <Button type="button" variant="destructive" size="sm" onClick={() => removeTrackUrl(index)}>
                        <MinusCircle className="h-4 w-4" /> Remove
                      </Button>
                    </div>
                        
                        <div>
                          <Label htmlFor={`track-url-${index}`} className="text-xs text-gray-500">URL (Optional, if uploading file)</Label>
                          <Input
                            id={`track-url-${index}`}
                            name={`track_urls[${index}].url`}
                            value={track.url || ''}
                            onChange={(e) => handleTrackChange(index, 'url', e.target.value)}
                            placeholder="https://example.com/track.mp3"
                            className={cn("mt-1", formErrors[`track_urls[${index}].url`] && "border-red-500")}
                            disabled={!!track.file}
                          />
                          {formErrors[`track_urls[${index}].url`] && <p className="text-red-500 text-xs mt-1">{formErrors[`track_urls[${index}].url`]}</p>}
                        </div>
                        
                        <div className="space-y-1">
                          <Label htmlFor={`track-file-upload-${index}`} className="flex items-center text-sm mb-1">
                                <FileAudio className="mr-1" size={14} />
                                Upload Audio File (Optional)
                              </Label>
                          <div className="flex items-center gap-2">
                            <Input
                              id={`track-file-upload-${index}`}
                              type="file"
                              accept="audio/*"
                              onChange={(e) => handleTrackChange(index, 'file', e.target.files ? e.target.files[0] : null)}
                              className="flex-1"
                              disabled={!!track.url}
                            />
                          </div>
                          {track.file && (
                            <p className="text-xs text-gray-500 mt-1">Selected: {track.file.name}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Upload an audio file (e.g., MP3) for this track. This will override any URL above.</p>
                        </div>

                        <div>
                          <Label htmlFor={`track-caption-${index}`} className="text-xs text-gray-500">Caption</Label>
                          <Input
                            id={`track-caption-${index}`}
                            name={`track_urls[${index}].caption`}
                            value={track.caption}
                            onChange={(e) => handleTrackChange(index, 'caption', e.target.value)}
                            placeholder="Track Caption (e.g., Main Mix, Instrumental)"
                            className={cn("mt-1", formErrors[`track_urls[${index}].caption`] && "border-red-500")}
                          />
                          {formErrors[`track_urls[${index}].caption`] && <p className="text-red-500 text-xs mt-1">{formErrors[`track_urls[${index}].caption`]}</p>}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
          )}

          {productForm.product_type === 'track' && (
            <div>
              <FileInput
                id="product-image-upload"
                label="Product Image (optional)"
                icon={UploadCloud}
                accept="image/*"
                onChange={handleImageFileChange}
                note="Upload a cover image for your product. If left empty, a text-based image will be generated."
                error={formErrors.image_url}
              />
              {productForm.image_url && (
                <div className="mt-2">
                  <Label className="text-xs text-gray-500">Image Preview:</Label>
                  <img loading="lazy" decoding="async" src={productForm.image_url} alt="Product Preview" className="mt-1 h-24 w-auto object-cover rounded-md border" />
                </div>
              )}
              {formErrors.image_url && <p className="text-red-500 text-xs mt-1">{formErrors.image_url}</p>}
            </div>
          )}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_active"
                  name="is_active"
                  checked={productForm.is_active}
                  onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, is_active: checked as boolean }))}
                />
                <Label htmlFor="is_active">Active in Shop</Label>
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <Button
                onClick={handleCreateProduct}
                disabled={createProductMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                {createProductMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding…
                  </>
                ) : (
                  <>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add to shop
                  </>
                )}
              </Button>
            </div>
          </CardContent>
    </Card>
  );
};

export default CreateNewProduct;