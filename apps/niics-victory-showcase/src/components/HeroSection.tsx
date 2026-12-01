import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, PlayCircle, Sparkles, Trophy } from 'lucide-react';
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

export function HeroSection({
  hero,
  onPrimary,
  onSecondary,
  compact,
}: {
  hero: Omit<Hero, 'id'>;
  onPrimary?: () => void;
  onSecondary?: () => void;
  compact?: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const count = hero.images.length;
  const activeIdx = count > 0 ? idx % count : 0;

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [count]);

  const img = count > 0 ? hero.images[activeIdx] : undefined;
  const hasTrophy = Boolean(hero.trophyImageUrl);

  return (
    <section
      className={cn(
        'relative overflow-hidden bg-background',
        compact ? 'min-h-[440px]' : 'min-h-[580px] md:min-h-[640px]',
      )}
    >
      {/* Background / Slideshow Stage */}
      <div className="absolute inset-y-0 right-0 w-full lg:w-[62%]">
        <AnimatePresence mode="wait">
          {img ? (
            <motion.img
              key={img.url + activeIdx}
              src={img.url}
              alt={img.caption || 'NIICS Victory Showcase'}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-secondary/90 via-accent to-background">
              {!hasTrophy && <Trophy className="h-32 w-32 text-gold/70" />}
            </div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-transparent lg:via-background/35" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-background via-background/60 to-transparent" />
      </div>

      {/* Foreground Content + Trophy Showcase */}
      <div
        className={cn(
          'container relative mx-auto px-4',
          compact ? 'pb-20 pt-10' : 'pb-28 pt-28 md:pt-36',
        )}
      >
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className={cn(hasTrophy ? 'lg:col-span-7' : 'lg:col-span-8', 'max-w-2xl')}>
            {hero.badgeText && (
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/80 bg-card/90 px-4 py-1.5 text-sm font-semibold text-foreground shadow-sm backdrop-blur">
                <Trophy className="h-4 w-4 shrink-0 text-gold" /> {hero.badgeText}
              </span>
            )}
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.06] text-primary sm:text-5xl lg:text-6xl">
              <Headline text={hero.headline} />
            </h1>
            <p className="mt-5 max-w-xl text-base text-foreground/80 sm:text-lg">{hero.subheadline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {hero.ctaPrimaryText && (
                <button
                  type="button"
                  onClick={onPrimary}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
                >
                  {hero.ctaPrimaryText} <ArrowRight className="h-4 w-4" />
                </button>
              )}
              {hero.ctaSecondaryText && (
                <button
                  type="button"
                  onClick={onSecondary}
                  className="inline-flex items-center gap-2 rounded-full border border-primary bg-card/90 px-6 py-3 font-semibold text-primary backdrop-blur transition hover:bg-card"
                >
                  <PlayCircle className="h-4 w-4" /> {hero.ctaSecondaryText}
                </button>
              )}
            </div>
          </div>

          {hasTrophy && (
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative w-full max-w-[300px] sm:max-w-[330px]"
              >
                <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-amber-300/35 via-gold/20 to-primary/20 blur-xl" />
                <div className="relative overflow-hidden rounded-3xl border border-gold/50 bg-card/90 p-4 shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2 pb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                      <Sparkles className="h-3.5 w-3.5" /> Winning Trophy
                    </span>
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      1st Overall
                    </span>
                  </div>
                  <div className="relative flex aspect-[4/4] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-secondary/70 via-background to-accent/60 p-3">
                    <img
                      src={hero.trophyImageUrl!}
                      alt={hero.trophyCaption || 'NIICS Winning Trophy'}
                      className="max-h-full max-w-full object-contain drop-shadow-xl"
                    />
                  </div>
                  {hero.trophyCaption && (
                    <p className="mt-3 text-center text-sm font-semibold text-primary">
                      {hero.trophyCaption}
                    </p>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      {/* Slideshow Controls & Active Slide Caption */}
      {(count > 1 || img?.caption) && (
        <div
          className={cn(
            'absolute right-4 z-10 flex items-center gap-2 sm:right-6',
            compact ? 'bottom-4' : 'bottom-20 sm:bottom-24',
          )}
        >
          {img?.caption && (
            <span className="hidden max-w-xs truncate rounded-full border border-white/40 bg-primary/80 px-3.5 py-1 text-xs font-medium text-primary-foreground backdrop-blur md:inline-block">
              {img.caption}
            </span>
          )}
          {count > 1 && (
            <div className="flex items-center gap-1.5 rounded-full border border-white/40 bg-primary/75 px-2.5 py-1.5 backdrop-blur">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setIdx(i => (i - 1 + count) % count)}
                className="rounded-full p-0.5 text-white/85 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-1.5 px-1">
                {hero.images.map((_, i) => (
                  <button
                    type="button"
                    key={i}
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIdx(i)}
                    className={cn(
                      'h-2 rounded-full bg-white/60 transition-all',
                      i === activeIdx ? 'w-5 bg-white' : 'w-2 hover:bg-white/85',
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setIdx(i => (i + 1) % count)}
                className="rounded-full p-0.5 text-white/85 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
