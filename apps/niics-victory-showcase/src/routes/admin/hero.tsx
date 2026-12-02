import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Images,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { cn } from '@project/components/lib/utils';
import { AdminHeader } from '../../components/admin';
import { HeroSection } from '../../components/HeroSection';
import { useShowcase } from '../../lib/showcase';
import { saveHero } from '../../lib/showcase.functions';
import { useAdminMutation } from '../../lib/useAdminMutation';
import type { HeroImage } from '../../lib/types';

export const Route = createFileRoute('/admin/hero')({ component: HeroAdmin });

const MAX_HERO_IMAGES = 12;

function isValidHttpUrl(value: string) {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function HeroAdmin() {
  const { hero } = useShowcase();
  const [form, setForm] = useState({
    badgeText: hero.badgeText,
    headline: hero.headline,
    subheadline: hero.subheadline,
    ctaPrimaryText: hero.ctaPrimaryText,
    ctaSecondaryText: hero.ctaSecondaryText,
  });
  const [images, setImages] = useState<HeroImage[]>(hero.images);
  const [newUrl, setNewUrl] = useState('');
  const [trophyImageUrl, setTrophyImageUrl] = useState<string | null>(hero.trophyImageUrl);
  const [trophyCaption, setTrophyCaption] = useState(hero.trophyCaption || 'Overall Championship Trophy · 1st Position');
  const [trophyUrlInput, setTrophyUrlInput] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [draggingTrophy, setDraggingTrophy] = useState(false);
  const [draggingSlides, setDraggingSlides] = useState(false);

  const { upload, isUploading } = useUpload();

  const isDirty = useMemo(() => {
    return (
      form.badgeText !== hero.badgeText ||
      form.headline !== hero.headline ||
      form.subheadline !== hero.subheadline ||
      form.ctaPrimaryText !== hero.ctaPrimaryText ||
      form.ctaSecondaryText !== hero.ctaSecondaryText ||
      trophyImageUrl !== hero.trophyImageUrl ||
      trophyCaption !== hero.trophyCaption ||
      JSON.stringify(images) !== JSON.stringify(hero.images)
    );
  }, [form, hero, images, trophyCaption, trophyImageUrl]);

  const publish = useAdminMutation(
    () =>
      saveHero({
        data: {
          ...form,
          images,
          trophyImageUrl,
          trophyCaption: trophyCaption.trim(),
        },
      }),
    'Hero section & winning trophy published to homepage',
  );

  const resetChanges = () => {
    setForm({
      badgeText: hero.badgeText,
      headline: hero.headline,
      subheadline: hero.subheadline,
      ctaPrimaryText: hero.ctaPrimaryText,
      ctaSecondaryText: hero.ctaSecondaryText,
    });
    setImages(hero.images);
    setTrophyImageUrl(hero.trophyImageUrl);
    setTrophyCaption(hero.trophyCaption);
    toast.info('Reverted unsaved edits');
  };

  const field = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value })),
  });

  const moveSlide = (i: number, d: number) =>
    setImages(list => {
      const next = [...list];
      [next[i], next[i + d]] = [next[i + d]!, next[i]!];
      return next;
    });

  const makeCover = (i: number) =>
    setImages(list => {
      if (i <= 0) return list;
      const item = list[i]!;
      return [item, ...list.filter((_, idx) => idx !== i)];
    });

  const addSlideUrl = () => {
    if (images.length >= MAX_HERO_IMAGES) {
      return toast.error(`You can add up to ${MAX_HERO_IMAGES} hero images.`);
    }
    if (!isValidHttpUrl(newUrl)) {
      return toast.error('Enter a valid https:// or http:// image URL.');
    }
    setImages(list => [...list, { url: newUrl.trim(), caption: '' }]);
    setNewUrl('');
  };

  const handleSlideFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_HERO_IMAGES - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum of ${MAX_HERO_IMAGES} hero images reached.`);
      return;
    }
    const chosen = Array.from(files).slice(0, remaining);
    const added: HeroImage[] = [];
    for (const file of chosen) {
      try {
        const { url } = await upload(file);
        added.push({ url, caption: '' });
      } catch (err) {
        toast.error((err as Error).message || `Failed to upload ${file.name}`);
      }
    }
    if (added.length > 0) {
      setImages(list => [...list, ...added]);
      toast.success(`Added ${added.length} hero image${added.length > 1 ? 's' : ''}`);
    }
  };

  const handleTrophyFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { url } = await upload(file);
      setTrophyImageUrl(url);
      toast.success('Winning trophy image ready — click Save & Publish to go live');
    } catch (err) {
      toast.error((err as Error).message || 'Trophy upload failed');
    }
  };

  const applyTrophyUrl = () => {
    if (!isValidHttpUrl(trophyUrlInput)) {
      return toast.error('Enter a valid https:// or http:// image URL for the trophy.');
    }
    setTrophyImageUrl(trophyUrlInput.trim());
    setTrophyUrlInput('');
  };

  return (
    <>
      <AdminHeader
        title="Hero Section & Winning Trophy"
        text="Manage the homepage hero slideshow images, winning trophy showcase, and banner copy with live preview."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isDirty && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Unsaved changes
              </span>
            )}
            {isDirty && (
              <Button type="button" variant="outline" onClick={resetChanges} disabled={publish.isPending}>
                <RotateCcw className="mr-1.5 h-4 w-4" /> Reset
              </Button>
            )}
            <Button
              disabled={!form.headline.trim() || publish.isPending || isUploading}
              onClick={() => publish.mutate(undefined)}
            >
              {publish.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save & Publish to Homepage
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[440px_1fr]">
        {/* Left Editor Stack */}
        <div className="min-w-0 space-y-6">
          {/* 1. Winning Trophy Showcase Card */}
          <section className="min-w-0 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-primary">Winning Trophy</h2>
                  <p className="text-xs text-muted-foreground">
                    Featured in a gold-framed showcase on the homepage hero.
                  </p>
                </div>
              </div>
              {trophyImageUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => setTrophyImageUrl(null)}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                </Button>
              )}
            </div>

            <div
              onDragOver={e => {
                e.preventDefault();
                setDraggingTrophy(true);
              }}
              onDragLeave={() => setDraggingTrophy(false)}
              onDrop={e => {
                e.preventDefault();
                setDraggingTrophy(false);
                void handleTrophyFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition',
                draggingTrophy ? 'border-gold bg-amber-50/60' : 'border-border bg-muted/30',
              )}
            >
              {trophyImageUrl ? (
                <div className="flex w-full flex-col items-center gap-3">
                  <div className="flex h-44 w-full items-center justify-center rounded-xl bg-gradient-to-b from-secondary/70 to-accent/60 p-3">
                    <img
                      src={trophyImageUrl}
                      alt={trophyCaption || 'Winning Trophy Preview'}
                      className="max-h-full max-w-full object-contain drop-shadow-md"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3.5 py-2 text-xs font-semibold text-primary shadow-sm hover:border-primary">
                    {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Replace trophy image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={e => {
                        void handleTrophyFile(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      disabled={isUploading}
                    />
                  </label>
                </div>
              ) : (
                <label className="flex w-full cursor-pointer flex-col items-center gap-2 py-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100/80 text-amber-700">
                    {isUploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Trophy className="h-6 w-6" />}
                  </span>
                  <span className="text-sm font-semibold text-primary">Upload Winning Trophy Photo</span>
                  <span className="text-xs text-muted-foreground">
                    Drag & drop or click to upload (transparent PNG, WebP, or JPG)
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={e => {
                      void handleTrophyFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    disabled={isUploading}
                  />
                </label>
              )}
            </div>

            <div className="mt-3 flex min-w-0 gap-2">
              <Input
                value={trophyUrlInput}
                onChange={e => setTrophyUrlInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), applyTrophyUrl())}
                placeholder="…or paste trophy image URL (https://…)"
                className="min-w-0 flex-1"
              />
              <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={applyTrophyUrl} disabled={!trophyUrlInput.trim()}>
                Apply
              </Button>
            </div>

            <div className="mt-3 space-y-1.5">
              <Label>Trophy caption</Label>
              <Input
                value={trophyCaption}
                onChange={e => setTrophyCaption(e.target.value)}
                placeholder="e.g. Overall Championship Trophy · 1st Position"
              />
            </div>
          </section>

          {/* 2. Hero Slideshow Images Card */}
          <section className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary">
                  <Images className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-primary">Hero Slideshow Images</h2>
                  <p className="text-xs text-muted-foreground">
                    {images.length} / {MAX_HERO_IMAGES} images · auto-rotates every 5 seconds
                  </p>
                </div>
              </div>
            </div>

            <div
              onDragOver={e => {
                e.preventDefault();
                setDraggingSlides(true);
              }}
              onDragLeave={() => setDraggingSlides(false)}
              onDrop={e => {
                e.preventDefault();
                setDraggingSlides(false);
                void handleSlideFiles(e.dataTransfer.files);
              }}
              className={cn(
                'mb-3 rounded-xl border-2 border-dashed p-4 text-center transition',
                draggingSlides ? 'border-primary bg-accent/60' : 'border-border bg-muted/20',
              )}
            >
              <label className="flex cursor-pointer flex-col items-center gap-1.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-primary">
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  Upload hero banner image(s)
                </span>
                <span className="text-xs text-muted-foreground">
                  Drag & drop or select one or multiple photos at once
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="hidden"
                  onChange={e => {
                    void handleSlideFiles(e.target.files);
                    e.target.value = '';
                  }}
                  disabled={isUploading || images.length >= MAX_HERO_IMAGES}
                />
              </label>
            </div>

            <div className="mb-4 flex min-w-0 gap-2">
              <Input
                value={newUrl}
                onChange={e => setNewUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSlideUrl())}
                placeholder="…or paste hero image URL (https://…)"
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                onClick={addSlideUrl}
                disabled={!newUrl.trim() || images.length >= MAX_HERO_IMAGES}
                aria-label="Add image URL"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2.5">
              {images.map((img, i) => (
                <div key={img.url.slice(0, 48) + i} className="flex gap-3 rounded-xl border bg-background/50 p-2.5">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    <img src={img.url} alt={img.caption || `Slide ${i + 1}`} className="h-full w-full object-cover" />
                    <span className="absolute left-1 top-1 rounded bg-primary/85 px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                      #{i + 1}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                    <Input
                      value={img.caption}
                      onChange={e =>
                        setImages(list => list.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))
                      }
                      placeholder="Optional caption for this slide"
                      className="h-8 bg-card text-xs"
                    />
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={i === 0}
                        onClick={() => moveSlide(i, -1)}
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={i === images.length - 1}
                        onClick={() => moveSlide(i, 1)}
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      {i > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-primary"
                          onClick={() => makeCover(i)}
                        >
                          <Star className="mr-1 h-3 w-3" /> Set first
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="ml-auto h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setImages(list => list.filter((_, j) => j !== i))}
                        title="Remove slide"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {images.length === 0 && (
                <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                  No hero slideshow photos yet. Upload celebration photos or campus moments above.
                </p>
              )}
            </div>
          </section>

          {/* 3. Banner Copy & Call-To-Action Buttons */}
          <section className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-primary">Headline & Buttons</h2>
                <p className="text-xs text-muted-foreground">
                  Phrases like “1st Position” automatically highlight in gold.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Badge text</Label>
                <Input {...field('badgeText')} placeholder="1st Position Overall · Darul Huda" />
              </div>
              <div className="space-y-1.5">
                <Label>Main headline</Label>
                <Input {...field('headline')} placeholder="NIICS Clinches 1st Position Overall" />
                {!form.headline.trim() && <p className="text-xs text-destructive">Headline is required</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Subheadline</Label>
                <Textarea rows={3} {...field('subheadline')} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label>Primary button</Label>
                  <Input {...field('ctaPrimaryText')} />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label>Secondary button</Label>
                  <Input {...field('ctaSecondaryText')} />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sticky Live Preview */}
        <div className="min-w-0 xl:sticky xl:top-20 xl:self-start">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Live Homepage Preview</p>
              <p className="text-xs text-muted-foreground">
                Showing {images.length} hero image{images.length === 1 ? '' : 's'}
                {trophyImageUrl ? ' + Winning Trophy' : ''}
              </p>
            </div>
            <div className="inline-flex rounded-xl border bg-card p-1">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                  previewDevice === 'desktop'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                  previewDevice === 'mobile'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border bg-muted/40 p-3 shadow-sm">
            <div
              className={cn(
                'mx-auto overflow-hidden rounded-xl border bg-background shadow-md transition-all',
                previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full',
              )}
            >
              <HeroSection
                hero={{
                  ...form,
                  images,
                  trophyImageUrl,
                  trophyCaption,
                }}
                compact
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
