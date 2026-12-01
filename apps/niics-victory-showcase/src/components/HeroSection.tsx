import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, PlayCircle, Trophy } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import type { Hero } from '../lib/types';

/** Splits the headline so "1st Position" (or similar) renders in gold. */
function Headline({ text }: { text: string }) {
  const m = text.match(/(\d+(st|nd|rd|th) Position)/i);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <span className="text-gold">{m[1]}</span>
      {text.slice(m.index + m[1]!.length)}
    </>
  );
}

export function HeroSection({ hero, onPrimary, onSecondary, compact }: { hero: Omit<Hero, 'id'>; onPrimary?: () => void; onSecondary?: () => void; compact?: boolean }) {
  const [idx, setIdx] = useState(0);
  const count = hero.images.length;
  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [count]);
  const img = hero.images[idx % Math.max(count, 1)];

  return (
    <section className={cn('relative overflow-hidden bg-background', compact ? 'min-h-[420px]' : 'min-h-[560px] md:min-h-[600px]')}>
      <div className="absolute inset-y-0 right-0 w-full lg:w-[62%]">
        <AnimatePresence mode="wait">
          {img ? (
            <motion.img key={img.url + idx} src={img.url} alt={img.caption} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-secondary to-accent"><Trophy className="h-32 w-32 text-gold" /></div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent lg:via-background/20" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </div>
      <div className={cn('container relative mx-auto px-4', compact ? 'pb-20 pt-10' : 'pb-28 pt-32 md:pt-36')}>
        <div className="max-w-2xl">
          {hero.badgeText && (
            <span className="inline-flex items-center gap-2 rounded-full border border-gold bg-card/80 px-4 py-1.5 text-sm font-semibold text-foreground backdrop-blur">
              <Trophy className="h-4 w-4 text-gold" /> {hero.badgeText}
            </span>
          )}
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] text-primary sm:text-5xl lg:text-6xl"><Headline text={hero.headline} /></h1>
          <p className="mt-5 max-w-lg text-lg text-foreground/80">{hero.subheadline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {hero.ctaPrimaryText && (
              <button onClick={onPrimary} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90">
                {hero.ctaPrimaryText} <ArrowRight className="h-4 w-4" />
              </button>
            )}
            {hero.ctaSecondaryText && (
              <button onClick={onSecondary} className="inline-flex items-center gap-2 rounded-full border border-primary bg-card/80 px-6 py-3 font-semibold text-primary backdrop-blur transition hover:bg-card">
                <PlayCircle className="h-4 w-4" /> {hero.ctaSecondaryText}
              </button>
            )}
          </div>
        </div>
      </div>
      {count > 1 && (
        <div className="absolute bottom-24 right-6 flex gap-1.5">
          {hero.images.map((_, i) => (
            <button key={i} aria-label={`Slide ${i + 1}`} onClick={() => setIdx(i)} className={cn('h-2 rounded-full bg-white/70 transition-all', i === idx ? 'w-6 bg-white' : 'w-2')} />
          ))}
        </div>
      )}
    </section>
  );
}
