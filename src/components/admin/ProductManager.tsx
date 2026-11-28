"use client";

import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Edit, Trash2, Store, Link, MinusCircle, UploadCloud, Search, ArrowUpDown, Tag, FileText, Key, FileAudio, PlusCircle, Copy, X, Eye, EyeOff } from 'lucide-react';
import ErrorDisplay from '@/components/ErrorDisplay';
import { invalidateShopProducts } from '@/lib/shop-queries';
import { cn, getErrorMessage } from "@/lib/utils";
import FileInput from '../FileInput';
import { TrackInfo } from '@/utils/helpers';
import { PRODUCT_WITH_FILES, withPrivateFiles } from '@/utils/productFiles';
import { formatKey } from '../../../shared/song-catalog.mjs';

interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  image_url?: string | null;
  track_urls?: TrackInfo[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  artist_name?: string;
  category?: string;
  vocal_ranges?: string[];
  sheet_music_url?: string | null;
  key_signature?: string | null;
  show_sheet_music_url?: boolean;
  show_key_signature?: boolean;
  cut_description?: string | null;
  official_score_url?: string | null;
  track_type?: string;
  master_download_link?: string | null;
  product_type?: string;
  credit_amount?: number;
}

interface ProductFormState {
  id?: string;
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

const ProductManager: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>({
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
  const [editSheetMusicFile, setEditSheetMusicFile] = useState<File | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // State variables for filters and sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOption, setSortOption] = useState('created_at_desc');
  // Live/draft visibility. Defaults to everything: a listing saved as a draft
  // (from the wizard, the board's "Add to shop" modal, or a manual toggle) must
  // be findable here, or "activate it in Admin → Shop" sends the owner nowhere.
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'live' | 'draft'>('all');

  // Helper to truncate URL for display
  const truncateUrl = (url: string | null, maxLength: number = 40) => {
    if (!url) return 'N/A';
    if (url.length <= maxLength) return url;
    const start = url.substring(0, maxLength / 2 - 2);
    const end = url.substring(url.length - maxLength / 2 + 2);
    return `${start}...${end}`;
  };

  // Fetch all products
  const { data: products, isLoading, isError, error: fetchError } = useQuery<Product[], Error>({
    queryKey: ['shopProducts', searchTerm, categoryFilter, sortOption],
    queryFn: async () => {
      // Both live and draft listings are fetched; the Live/Drafts control below
      // narrows them client-side so it can also show how many of each exist.
      let query = supabase
        .from('products')
        .select(PRODUCT_WITH_FILES);

      if (searchTerm) {
        query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,artist_name.ilike.%${searchTerm}%`);
      }

      if (categoryFilter !== 'all') {
        query = query.eq('category', categoryFilter);
      }

      query = query.gte('price', 0).lte('price', 100);

      switch (sortOption) {
        case 'price_asc':
          query = query.order('price', { ascending: true });
          break;
        case 'price_desc':
          query = query.order('price', { ascending: false });
          break;
        case 'title_asc':
          query = query.order('title', { ascending: true });
          break;
        case 'title_desc':
          query = query.order('title', { ascending: false });
          break;
        case 'artist_name_asc':
          query = query.order('artist_name', { ascending: true });
          break;
        case 'artist_name_desc':
          query = query.order('artist_name', { ascending: false });
          break;
        case 'created_at_desc':
        default:
          query = query.order('created_at', { ascending: false });
          break;
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return (data || []).map(withPrivateFiles) as unknown as Product[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Mutation for updating a product
  const updateProductMutation = useMutation({
    mutationFn: async (updatedProduct: ProductFormState) => {
      const { id, track_urls, ...fieldsToUpdate } = updatedProduct;
      
      const tracksToSave = track_urls
        .filter(track => track.selected)
        .map(({ selected, file, ...rest }) => rest);

      const { data, error } = await supabase
        .from('products')
        .update({
          ...fieldsToUpdate,
          key_signature: formatKey(fieldsToUpdate.key_signature),
          price: parseFloat(fieldsToUpdate.price),
          track_urls: tracksToSave,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({ title: "Product Updated", description: "Product details saved successfully." });
      invalidateShopProducts(queryClient);
      setEditDialogOpen(false);
    },
    onError: (err: unknown) => {
      toast({ title: "Error", description: `Failed to update product: ${getErrorMessage(err)}`, variant: "destructive" });
    }
  });

  // Mutation for deleting a product
  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Product Deleted", description: "Product has been permanently removed." });
      invalidateShopProducts(queryClient);
      setDeleteDialogOpen(false);
    },
    onError: (err: unknown) => {
      toast({ title: "Error", description: `Failed to delete product: ${getErrorMessage(err)}`, variant: "destructive" });
    }
  });

  // Mutation for toggling product active status
  const toggleProductStatusMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('products')
        .update({ is_active: is_active, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.is_active ? "Live in the shop" : "Moved to draft",
        description: variables.is_active
          ? "Shoppers can buy it now."
          : "Hidden from the shop until you put it live again.",
      });
      invalidateShopProducts(queryClient);
    },
    onError: (err: unknown) => {
      toast({ title: "Error", description: `Failed to update status: ${getErrorMessage(err)}`, variant: "destructive" });
    }
  });

  const openEditDialog = (product: Product) => {
    setCurrentProduct(product);
    setProductForm({
      id: product.id,
      title: product.title,
      description: product.description,
      price: product.price.toFixed(2),
      currency: product.currency,
      image_url: product.image_url || '',
      track_urls: product.track_urls?.map(track => ({ ...track, selected: true, file: null })) || [],
      is_active: product.is_active,
      artist_name: product.artist_name || '',
      category: product.category || '',
      vocal_ranges: product.vocal_ranges || [],
      sheet_music_url: product.sheet_music_url || '',
      key_signature: product.key_signature || '',
      show_sheet_music_url: product.show_sheet_music_url ?? true,
      show_key_signature: product.show_key_signature ?? true,
      cut_description: product.cut_description || '',
      official_score_url: product.official_score_url || '',
      track_type: product.track_type || 'polished',
      master_download_link: product.master_download_link || '',
      product_type: product.product_type || 'track',
      credit_amount: product.credit_amount || 0,
    });
    setImageFile(null);
    setEditSheetMusicFile(null);
    setFormErrors({});
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (product: Product) => {
    setCurrentProduct(product);
    setDeleteDialogOpen(true);
  };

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

  const handleVocalRangeChange = (range: string, checked: boolean | 'indeterminate') => {
    setProductForm(prev => {
      const newRanges = checked
        ? [...prev.vocal_ranges, range]
        : prev.vocal_ranges.filter(r => r !== range);
      setFormErrors(prevErrors => ({ ...prevErrors, vocal_ranges: '' }));
      return { ...prev, vocal_ranges: newRanges };
    });
  };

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
      setProductForm(prev => ({ ...prev, image_url: currentProduct?.image_url || '' }));
    }
    setFormErrors(prev => ({ ...prev, image_url: '' }));
  };

  const handleEditSheetMusicFileChange = (files: File[] | null) => {
    const file = files ? files[0] : null;
    setEditSheetMusicFile(file);
    if (file) {
      setProductForm(prev => ({ ...prev, sheet_music_url: URL.createObjectURL(file) }));
    } else {
      setProductForm(prev => ({ ...prev, sheet_music_url: currentProduct?.sheet_music_url || '' }));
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
          errors[`track_urls[${index}].url`] = `Track URL or file ${index + 1} is required.`;
        }
        if (!track.caption.trim()) {
          errors[`track_urls[${index}].caption`] = `Caption for track ${index + 1} is required.`;
        }
      });
    }

    if (productForm.product_type === 'credit_pack' && (isNaN(productForm.credit_amount) || productForm.credit_amount <= 0)) {
      errors.credit_amount = 'Credit amount must be greater than 0.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleUpdateProduct = async () => {
    if (!validateForm()) {
      toast({ title: "Validation Error", description: "Please correct the errors in the form.", variant: "destructive" });
      return;
    }
    if (!currentProduct) return;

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
    } else if (productForm.image_url === '' && currentProduct.image_url) {
      imageUrlToSave = null;
    }

    let sheetMusicUrlToSave = productForm.sheet_music_url;
    if (editSheetMusicFile) {
      try {
        sheetMusicUrlToSave = await uploadFileToStorage(editSheetMusicFile, 'sheet-music', 'shop-sheet-music');
      } catch (uploadError: unknown) {
        toast({
          title: "Sheet Music Upload Error",
          description: `Failed to upload sheet music: ${getErrorMessage(uploadError)}`,
          variant: "destructive",
        });
        return;
      }
    } else if (productForm.sheet_music_url === '' && currentProduct.sheet_music_url) {
      sheetMusicUrlToSave = null;
    } else if (productForm.sheet_music_url === currentProduct.sheet_music_url) {
      sheetMusicUrlToSave = currentProduct.sheet_music_url;
    } else {
      sheetMusicUrlToSave = productForm.sheet_music_url;
    }

    const tracksToMutate = productForm.track_urls.map(track => ({ ...track }));
    
    for (let i = 0; i < tracksToMutate.length; i++) {
      const track = tracksToMutate[i];
      
      if (track.selected && track.file) {
        console.log(`Uploading file for track ${i + 1}: ${track.file.name}`);
        try {
          const trackUrlToSave = await uploadFileToStorage(track.file, 'product-tracks', 'shop-tracks');
          
          tracksToMutate[i] = { 
            ...track, 
            url: trackUrlToSave, 
            file: null
          };
        } catch (uploadError: unknown) {
          toast({
            title: "Track Upload Error",
            description: `Failed to upload track ${track.caption || track.file.name}: ${getErrorMessage(uploadError)}`,
            variant: "destructive",
          });
          return;
        }
      } else if (track.selected && track.url && track.url.trim() !== '') {
        tracksToMutate[i] = { ...track, url: track.url.trim() };
      }
    }
    
    const finalPayload: ProductFormState = {
      ...productForm,
      image_url: imageUrlToSave,
      sheet_music_url: sheetMusicUrlToSave,
      track_urls: tracksToMutate,
    };

    updateProductMutation.mutate(finalPayload);
  };

  const handleDeleteProduct = () => {
    if (currentProduct?.id) {
      deleteProductMutation.mutate(currentProduct.id);
    }
  };

  const handleCopyToClipboard = (text: string, message: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: message,
    });
  };

  if (isError) {
    return (
      <div className="container mx-auto py-8">
        <ErrorDisplay error={fetchError} title="Failed to Load Shop Products" />
      </div>
    );
  }

  const filtersActive = !!searchTerm || categoryFilter !== 'all';
  const allProducts = products ?? [];
  const liveCount = allProducts.filter((p) => p.is_active).length;
  const draftCount = allProducts.length - liveCount;
  const visibleProducts = allProducts.filter((p) =>
    visibilityFilter === 'all' ? true : visibilityFilter === 'live' ? p.is_active : !p.is_active
  );
  const productCount = visibleProducts.length;

  const VISIBILITY: { id: 'all' | 'live' | 'draft'; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: allProducts.length },
    { id: 'live', label: 'Live', count: liveCount },
    { id: 'draft', label: 'Drafts', count: draftCount },
  ];

  return (
    <Card className="bg-white border-none shadow-sm rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold text-primary flex items-center gap-2">
          <Store className="h-5 w-5" />
          In the shop
        </CardTitle>
        <CardDescription>
          {productCount} product{productCount === 1 ? '' : 's'}
          {visibilityFilter === 'draft' ? ' waiting for review' : filtersActive ? ' matching your filters' : ''}.
          Edit a listing, put it live, or remove it from the shop.
        </CardDescription>
      </CardHeader>
      <CardContent>

        {/* Live vs draft is the first question about a catalogue, so it leads the
            controls and carries the counts. Drafts are exactly what the wizard and
            the board's "Add to shop" produce, so they must never be hidden. */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {VISIBILITY.map(({ id, label, count }) => {
            const isActive = visibilityFilter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setVisibilityFilter(id)}
                className={cn(
                  'flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-bold transition-colors',
                  isActive
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-200 bg-white text-primary hover:bg-gray-50'
                )}
              >
                {label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs tabular-nums',
                    isActive ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-500'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
          {draftCount > 0 && visibilityFilter !== 'draft' && (
            <button
              type="button"
              onClick={() => setVisibilityFilter('draft')}
              className="ml-1 text-xs font-semibold text-primary underline"
            >
              {draftCount} draft{draftCount === 1 ? '' : 's'} waiting for review
            </button>
          )}
        </div>

        <div className="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative w-full sm:flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search products by title, artist, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              />
          </div>
          <div className="relative w-full sm:w-[190px]">
            <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="pl-10">
                <SelectValue placeholder="Filter by Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="full-song">Full Song</SelectItem>
                <SelectItem value="audition-cut">Audition Cut</SelectItem>
                <SelectItem value="note-bash">Note Bash</SelectItem>
                <SelectItem value="general">General</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="relative w-full sm:w-[190px]">
            <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Select value={sortOption} onValueChange={setSortOption}>
              <SelectTrigger className="pl-10">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at_desc">Newest First</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="title_asc">Title: A-Z</SelectItem>
                <SelectItem value="title_desc">Title: Z-A</SelectItem>
                <SelectItem value="artist_name_asc">Artist: A-Z</SelectItem>
                <SelectItem value="artist_name_desc">Artist: Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {filtersActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSearchTerm(''); setCategoryFilter('all'); }}
              className="shrink-0 self-start sm:self-auto text-gray-500 hover:text-primary"
            >
              <X className="mr-1 h-4 w-4" /> Clear
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-3 text-lg text-gray-600">Loading products...</p>
          </div>
        ) : visibleProducts.length > 0 ? (
          <TooltipProvider>
            <div className="border rounded-xl overflow-x-auto">
              <Table>
                <TableHeader className="bg-secondary/20">
                  <TableRow><TableHead className="w-[200px]">Title</TableHead><TableHead className="w-[90px]">Status</TableHead><TableHead className="w-[150px]">Artist</TableHead><TableHead className="w-[100px]">Price</TableHead><TableHead className="w-[100px]">Category</TableHead><TableHead className="w-[120px]">Vocal Ranges</TableHead><TableHead className="w-[100px]">Key</TableHead><TableHead className="w-[100px]">PDF</TableHead><TableHead className="w-[100px]">Type</TableHead><TableHead>Tracks</TableHead><TableHead className="text-right w-[180px]">Actions</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {visibleProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.title}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={cn(
                            'text-xs',
                            product.is_active
                              ? 'bg-green-100 text-green-700 hover:bg-green-100'
                              : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                          )}
                        >
                          {product.is_active ? 'Live' : 'Draft'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-700">{product.artist_name || 'N/A'}</TableCell>
                      <TableCell>
                        <div className="whitespace-nowrap text-sm font-medium text-gray-900">
                          {product.currency} {product.price.toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell className="capitalize text-sm text-gray-700">{product.category?.replace('-', ' ') || 'N/A'}</TableCell>
                      <TableCell> 
                        {product.vocal_ranges && product.vocal_ranges.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {product.vocal_ranges.map((range, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {range}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-500 text-xs">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {product.key_signature && product.show_key_signature ? (
                          <Badge variant="outline" className="text-xs">
                            {product.key_signature}
                          </Badge>
                        ) : (
                          <span className="text-gray-500 text-xs">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {product.sheet_music_url && product.show_sheet_music_url ? (
                          <a href={product.sheet_music_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center text-sm">
                            <FileText className="h-3 w-3 mr-1" /> PDF
                          </a>
                        ) : (
                          <span className="text-gray-500 text-xs">N/A</span>
                        )}
                      </TableCell>
                      <TableCell className="capitalize text-sm text-gray-700">
                        {product.track_type?.replace('-', ' ') || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {product.master_download_link ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-2">
                                <a href={product.master_download_link} target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline flex items-center text-sm max-w-[150px] truncate font-semibold">
                                  <Link className="h-3 w-3 mr-1 flex-shrink-0" />
                                  Master Link
                                </a>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className="h-6 w-6 text-gray-400 hover:text-primary"
                                  onClick={() => handleCopyToClipboard(product.master_download_link!, "Master download link copied to clipboard")}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{product.master_download_link}</p>
                            </TooltipContent>
                          </Tooltip>
                        ) : product.track_urls && product.track_urls.length > 0 ? (
                          <div className="flex flex-col space-y-1">
                            {product.track_urls.map((track, index) => (
                              <Tooltip key={index}>
                                <TooltipTrigger asChild>
                                  <a href={track.url || '#'} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center text-sm max-w-[200px] truncate">
                                    <Link className="h-3 w-3 mr-1 flex-shrink-0" />
                                    {track.caption || truncateUrl(track.url)}
                                  </a>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{track.url}</p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-500 text-sm">N/A</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            title={product.is_active ? 'Move to draft' : 'Put live in the shop'}
                            onClick={() =>
                              toggleProductStatusMutation.mutate({
                                id: product.id,
                                is_active: !product.is_active,
                              })
                            }
                            disabled={toggleProductStatusMutation.isPending}
                          >
                            {product.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEditDialog(product)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => openDeleteDialog(product)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TooltipProvider>
        ) : (
          <div className="text-center py-12">
            <Store className="mx-auto h-16 w-16 text-gray-300" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">
              {visibilityFilter === 'draft'
                ? 'No drafts waiting'
                : filtersActive
                  ? 'No products match your filters'
                  : 'Nothing in the shop yet'}
            </h3>
            <p className="mt-1 text-gray-500">
              {visibilityFilter === 'draft'
                ? 'Every listing is live. Listings you save as a draft — from the wizard or the release board — will appear here for review.'
                : filtersActive
                  ? 'Try a different search or clear the filters.'
                  : 'Use the Create or Repurpose tabs above to add your first product.'}
            </p>
          </div>
        )}
      </CardContent>

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Edit className="mr-2 h-5 w-5" />
              Edit Product: {currentProduct?.title}
            </DialogTitle>
            <DialogDescription>
              Make changes to the product details, pricing, and associated tracks.
            </DialogDescription>
          </DialogHeader>
          {currentProduct && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-product_type">Product Type</Label>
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
                    <Label htmlFor="edit-credit_amount">Credit Amount</Label>
                    <Input
                      id="edit-credit_amount"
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
                <Label htmlFor="edit-title">Product Title</Label>
                <Input
                  id="edit-title"
                  name="title"
                  value={productForm.title}
                  onChange={handleFormChange}
                  className={cn("mt-1", formErrors.title && "border-red-500")}
                />
                {formErrors.title && <p className="text-red-500 text-xs mt-1">{formErrors.title}</p>}
              </div>
              {productForm.product_type === 'track' && (
                <div>
                  <Label htmlFor="edit-artist-name">Artist Name</Label>
                  <Input
                    id="edit-artist-name"
                    name="artist_name"
                    value={productForm.artist_name}
                    onChange={handleFormChange}
                    placeholder="e.g., Stephen Schwartz"
                    className={cn("mt-1", formErrors.artist_name && "border-red-500")}
                  />
                  {formErrors.artist_name && <p className="text-red-500 text-xs mt-1">{formErrors.artist_name}</p>}
                </div>
              )}
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  name="description"
                  value={productForm.description}
                  onChange={handleFormChange}
                  rows={4}
                  className={cn("mt-1", formErrors.description && "border-red-500")}
                />
                {formErrors.description && <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-price">Price</Label>
                  <Input
                    id="edit-price"
                    name="price"
                    type="number"
                    step="0.01"
                    value={productForm.price}
                    onChange={handleFormChange}
                    className={cn("mt-1", formErrors.price && "border-red-500")}
                  />
                  {formErrors.price && <p className="text-red-500 text-xs mt-1">{formErrors.price}</p>}
                </div>
                <div>
                  <Label htmlFor="edit-currency">Currency</Label>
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
                  <Label htmlFor="edit-category">Category</Label>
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
                <Label htmlFor="edit-track_type">{productForm.product_type === 'credit_pack' ? 'Credit Tier' : 'Track Type'}</Label>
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
                          id={`edit-vocal-range-${range}`}
                          checked={productForm.vocal_ranges.includes(range)}
                          onCheckedChange={(checked) => handleVocalRangeChange(range, checked)}
                        />
                        <Label htmlFor={`edit-vocal-range-${range}`}>{range}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {productForm.product_type === 'track' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <FileInput
                      id="edit-sheet_music_file_upload"
                      label="Sheet Music (PDF)"
                      icon={FileText}
                      accept=".pdf"
                      onChange={handleEditSheetMusicFileChange}
                      note="Upload a PDF for the sheet music. This will override any existing URL."
                      error={formErrors.sheet_music_url}
                    />
                    {productForm.sheet_music_url && !editSheetMusicFile && (
                      <div className="mt-2">
                        <Label className="text-xs text-gray-500">Existing URL:</Label>
                        <a href={productForm.sheet_music_url} target="_blank" rel="noopener noreferrer" className="block text-blue-600 hover:underline text-sm truncate mt-1">
                          {truncateUrl(productForm.sheet_music_url, 30)}
                        </a>
                      </div>
                    )}
                    {formErrors.sheet_music_url && <p className="text-red-500 text-xs mt-1">{formErrors.sheet_music_url}</p>}
                    <div className="flex items-center space-x-2 mt-2">
                      <Checkbox
                        id="edit-show_sheet_music_url"
                        name="show_sheet_music_url"
                        checked={productForm.show_sheet_music_url}
                        onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, show_sheet_music_url: checked as boolean }))}
                      />
                      <Label htmlFor="edit-show_sheet_music_url">Show PDF in Shop</Label>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-key_signature" className="flex items-center">
                      <Key className="mr-2 h-4 w-4" />
                      Key Signature
                    </Label>
                    <Input
                      id="edit-key_signature"
                      name="key_signature"
                      value={productForm.key_signature}
                      onChange={handleFormChange}
                      placeholder="e.g., C Major, A Minor"
                      className={cn("mt-1", formErrors.key_signature && "border-red-500")}
                    />
                    {formErrors.key_signature && <p className="text-red-500 text-xs mt-1">{formErrors.key_signature}</p>}
                    <div className="flex items-center space-x-2 mt-2">
                      <Checkbox
                        id="edit-show_key_signature"
                        name="show_key_signature"
                        checked={productForm.show_key_signature}
                        onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, show_key_signature: checked as boolean }))}
                      />
                      <Label htmlFor="edit-show_key_signature">Show Key in Shop</Label>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-cut_description">Cut Details</Label>
                    <Input
                      id="edit-cut_description"
                      name="cut_description"
                      value={productForm.cut_description}
                      onChange={handleFormChange}
                      placeholder="e.g., 32-bar cut, bars 45–76"
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Shown in the shop so singers know which cut this is.</p>
                  </div>
                  <div>
                    <Label htmlFor="edit-official_score_url">Official Score Link (optional)</Label>
                    <Input
                      id="edit-official_score_url"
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
                  <Label htmlFor="edit-master_download_link" className="flex items-center text-base font-medium">
                    <Link className="mr-2 h-5 w-5" />
                    Master Download Link (Optional Override)
                  </Label>
                  <Input
                    id="edit-master_download_link"
                    name="master_download_link"
                    value={productForm.master_download_link}
                    onChange={handleFormChange}
                    placeholder="https://dropbox.com/sh/..."
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">If provided, this link will be used instead of individual track downloads on the purchase confirmation page and delivery email.</p>
                </div>
              )}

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
                            id={`edit-track-selected-${index}`}
                            checked={track.selected}
                            onCheckedChange={(checked) => handleTrackChange(index, 'selected', checked as boolean)}
                          />
                          <Label htmlFor={`edit-track-selected-${index}`} className="font-semibold text-sm">
                            Track {index + 1}
                          </Label>
                        </div>
                        <Button type="button" variant="destructive" size="sm" onClick={() => removeTrackUrl(index)}>
                          <MinusCircle className="h-4 w-4" /> Remove
                        </Button>
                      </div>
                      
                      <div>
                        <Label htmlFor={`edit-track-url-${index}`} className="text-xs text-gray-500">URL (Optional, if uploading file)</Label>
                        <Input
                          id={`edit-track-url-${index}`}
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
                        <Label htmlFor={`edit-track-file-upload-${index}`} className="flex items-center text-sm mb-1">
                          <FileAudio className="mr-1" size={14} />
                          Upload Audio File (Optional)
                        </Label>
                        <div className="flex items-center gap-2">
                          <Input
                            id={`edit-track-file-upload-${index}`}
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
                        <Label htmlFor={`edit-track-caption-${index}`} className="text-xs text-gray-500">Caption</Label>
                        <Input
                          id={`edit-track-caption-${index}`}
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

              <div>
                <FileInput
                  id="edit-product-image-upload"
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
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-is-active"
                  name="is_active"
                  checked={productForm.is_active}
                  onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, is_active: checked as boolean }))}
                />
                <Label htmlFor="edit-is-active">Active in Shop</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateProduct}
              disabled={updateProductMutation.isPending}
              className="bg-primary hover:bg-primary/90"
            >
              {updateProductMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <Trash2 className="mr-2 h-5 w-5 text-red-600" />
              Confirm Deletion
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{currentProduct?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteProduct}
              disabled={deleteProductMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteProductMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default ProductManager;