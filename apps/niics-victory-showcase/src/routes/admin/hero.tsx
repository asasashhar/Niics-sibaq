import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { AdminHeader } from '../../components/admin';
import { HeroSection } from '../../components/HeroSection';
import { useShowcase } from '../../lib/showcase';
import { saveHero } from '../../lib/showcase.functions';
import { useAdminMutation } from '../../lib/useAdminMutation';
import type { HeroImage } from '../../lib/types';

export const Route = createFileRoute('/admin/hero')({ component: HeroAdmin });

function HeroAdmin() {
  const { hero } = useShowcase();
  const [form, setForm] = useState({ badgeText: hero.badgeText, headline: hero.headline, subheadline: hero.subheadline, ctaPrimaryText: hero.ctaPrimaryText, ctaSecondaryText: hero.ctaSecondaryText });
  const [images, setImages] = useState<HeroImage[]>(hero.images);
  const [newUrl, setNewUrl] = useState('');
  const { upload, isUploading } = useUpload();
  const publish = useAdminMutation(() => saveHero({ data: { ...form, images } }), 'Published to homepage');
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value })) });
  const move = (i: number, d: number) => setImages(list => { const n = [...list]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; return n; });
  const addUrl = () => {
    try { new URL(newUrl); } catch { return toast.error('Enter a valid image URL'); }
    setImages(l => [...l, { url: newUrl.trim(), caption: '' }]);
    setNewUrl('');
  };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { const { url } = await upload(f); setImages(l => [...l, { url, caption: '' }]); } catch { toast.error('Upload failed'); }
  };

  return (
    <>
      <AdminHeader title="Hero Section" text="Edit the homepage banner and preview it live." actions={<Button disabled={!form.headline.trim() || publish.isPending || isUploading} onClick={() => publish.mutate(undefined)}>{publish.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save & Publish to Homepage</Button>} />
      <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="space-y-1.5"><Label>Badge text</Label><Input {...field('badgeText')} /></div>
          <div className="space-y-1.5"><Label>Main headline</Label><Input {...field('headline')} />{!form.headline.trim() && <p className="text-xs text-destructive">Headline is required</p>}</div>
          <div className="space-y-1.5"><Label>Subheadline</Label><Textarea rows={3} {...field('subheadline')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Primary button</Label><Input {...field('ctaPrimaryText')} /></div>
            <div className="space-y-1.5"><Label>Secondary button</Label><Input {...field('ctaSecondaryText')} /></div>
          </div>
          <div className="space-y-2 border-t pt-4">
            <Label>Hero images ({images.length})</Label>
            {images.map((img, i) => (
              <div key={img.url + i} className="flex gap-2 rounded-xl border p-2">
                <img src={img.url} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Input value={img.caption} onChange={e => setImages(l => l.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} placeholder="Caption" className="h-8 text-xs" />
                  <div className="flex">
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === images.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="ml-auto h-7 w-7 hover:text-destructive" onClick={() => setImages(l => l.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </div>
            ))}
            <div className="flex gap-2"><Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="Paste image URL" /><Button variant="outline" size="icon" onClick={addUrl} disabled={!newUrl}><Plus className="h-4 w-4" /></Button></div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground hover:border-primary hover:text-primary">
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload image
              <input type="file" accept="image/*" className="hidden" onChange={onFile} disabled={isUploading} />
            </label>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Live preview</p>
          <div className="overflow-hidden rounded-2xl border bg-background">
            <div className="pointer-events-none origin-top-left" style={{ zoom: 0.62 }}>
              <HeroSection hero={{ ...form, images }} compact />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
