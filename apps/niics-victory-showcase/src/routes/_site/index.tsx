import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMemo, useRef } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, GraduationCap, LayoutGrid, Medal, Mic, Star, Users } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import { CategoryToppers } from '../../components/CategoryToppers';
import { HeroSection } from '../../components/HeroSection';
import { StudentAvatar } from '../../components/Badges';
import { buildIndex, rankStats, useShowcase, type StudentStats } from '../../lib/showcase';
import type { Position } from '../../lib/types';

export const Route = createFileRoute('/_site/')({
  head: () => ({ meta: [{ title: 'NIICS · 1st Position Overall — Victory Showcase' }] }),
  component: Home,
});

const CAT_STYLES = [
  { icon: Mic, cls: 'bg-emerald-100 text-emerald-800' },
  { icon: BookOpen, cls: 'bg-sky-100 text-sky-800' },
  { icon: GraduationCap, cls: 'bg-fuchsia-100 text-fuchsia-800' },
  { icon: Star, cls: 'bg-amber-100 text-amber-700' },
];

function Home() {
  const data = useShowcase();
  const navigate = useNavigate();
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const winners = stats.filter(s => s.achievements.length > 0);
  const metrics = [
    { label: 'Total Achievements', value: data.achievements.length, icon: Users },
    { label: '1st Positions', value: data.achievements.filter(a => a.position === '1st').length, icon: Medal },
    { label: 'Total Winning Candidates', value: winners.length, icon: Star },
    { label: 'Categories', value: data.categories.length, icon: LayoutGrid },
  ];

  return (
    <>
      <HeroSection hero={data.hero} onPrimary={() => navigate({ to: '/achievers' })} onSecondary={() => navigate({ to: '/leaderboard' })} />
      <section className="container relative z-10 mx-auto -mt-16 px-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {metrics.map(m => (
            <div key={m.label} className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border bg-card p-4 shadow-lg sm:flex-row sm:items-center sm:p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary sm:h-12 sm:w-12"><m.icon className="h-5 w-5 sm:h-6 sm:w-6" /></div>
              <div className="min-w-0">
                <p className="font-display text-2xl font-extrabold leading-none tabular-nums text-primary sm:text-3xl">{m.value}</p>
                <p className="mt-1 text-xs leading-snug text-muted-foreground sm:text-sm">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 pt-14">
        <SectionTitle title="Category Spotlight" sub="Explore our categories and discover the champions" action={<Link to="/categories" className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card px-4 py-2 text-sm font-semibold hover:border-primary">View All Categories <ArrowRight className="h-4 w-4" /></Link>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.categories.map((cat, i) => {
            const st = CAT_STYLES[i % CAT_STYLES.length]!;
            const inCat = stats.filter(s => s.categoryId === cat.id);
            const medals = inCat.reduce((n, s) => n + s.gold + s.silver + s.bronze, 0);
            const pts = inCat.reduce((n, s) => n + s.points, 0);
            return (
              <Link key={cat.id} to="/categories" hash={cat.id} className="group flex min-w-0 w-full items-center gap-4 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-full sm:h-16 sm:w-16', st.cls)}><st.icon className="h-6 w-6 sm:h-7 sm:w-7" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-bold">{cat.name}</h3>
                  <p className="truncate text-xs text-muted-foreground">{data.classes.filter(c => c.categoryId === cat.id).length} Classes • {medals} Medals • <b className="text-gold">{pts} pts</b></p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><ChevronRight className="h-4 w-4" /></span>
              </Link>
            );
          })}
          {data.categories.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed bg-card/60 p-8 text-center text-sm text-muted-foreground">
              Categories will appear here as soon as they are added in the Admin Panel.
            </div>
          )}
        </div>
      </section>

      <FeaturedAchievers top={[...winners].sort(rankStats).slice(0, 8)} />

      <section className="container mx-auto px-4 pb-20">
        <SectionTitle title="Category Toppers" sub="The highest scorers in every category" />
        <CategoryToppers />
      </section>
    </>
  );
}

const MEDAL: Record<Position, { label: string; cls: string }> = {
  '1st': { label: '1st', cls: 'bg-gradient-to-br from-amber-300 to-amber-600 text-amber-950' },
  '2nd': { label: '2nd', cls: 'bg-gradient-to-br from-slate-200 to-slate-500 text-slate-900' },
  '3rd': { label: '3rd', cls: 'bg-gradient-to-br from-orange-300 to-orange-700 text-white' },
  'A Grade': { label: 'A', cls: 'bg-gradient-to-br from-emerald-400 to-emerald-700 text-white' },
  'B Grade': { label: 'B', cls: 'bg-gradient-to-br from-emerald-300 to-emerald-600 text-white' },
  'C Grade': { label: 'C', cls: 'bg-gradient-to-br from-emerald-200 to-emerald-500 text-white' },
};

function FeaturedAchievers({ top }: { top: StudentStats[] }) {
  const data = useShowcase();
  const programs = new Map(data.programs.map(p => [p.id, p.title]));
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * 260, behavior: 'smooth' });
  return (
    <section className="container mx-auto px-4 py-14">
      <SectionTitle title="Featured Top Achievers" sub="Excellence in every category" action={<Link to="/achievers" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">View All Achievers <ArrowRight className="h-4 w-4" /></Link>} />
      <div className="relative">
        <button onClick={() => scroll(-1)} aria-label="Previous" className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-card shadow md:flex"><ChevronLeft className="h-5 w-5" /></button>
        <button onClick={() => scroll(1)} aria-label="Next" className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-card shadow md:flex"><ChevronRight className="h-5 w-5" /></button>
        <div ref={ref} className="flex max-w-full snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
          {top.map(s => {
            const best = s.achievements[0]!;
            const m = MEDAL[best.position];
            return (
              <Link key={s.student.id} to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className="w-[216px] shrink-0 snap-start overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:w-[220px]">
                <div className="relative mx-auto w-fit">
                  <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-28 w-28 rounded-full border-4 border-secondary text-2xl" />
                  <span className={cn('absolute -right-5 -top-1 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white font-display text-base font-extrabold shadow-md', m.cls)}>{m.label}</span>
                </div>
                <h3 className="mt-4 truncate text-lg font-bold">{s.student.fullName}</h3>
                <p className="truncate text-sm text-muted-foreground">{s.className} • {programs.get(best.programId ?? '') ?? ''}</p>
              </Link>
            );
          })}
          <Link to="/leaderboard" className="flex w-[268px] shrink-0 snap-start flex-col items-center justify-center rounded-2xl bg-primary p-6 text-center text-primary-foreground shadow-lg sm:w-[300px]">
            {data.hero.trophyImageUrl ? (
              <img src={data.hero.trophyImageUrl} alt={data.hero.trophyCaption || 'Winning Trophy'} className="h-20 w-20 object-contain drop-shadow-md" />
            ) : (
              <span className="text-4xl">🏆</span>
            )}
            <p className="mt-2 font-display text-3xl font-extrabold">NIICS</p>
            <p className="font-display text-lg">Excellence in Every Endeavour</p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold px-4 py-1.5 text-sm font-semibold text-gold">See Leaderboard <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function SectionTitle({ title, sub, action }: { title: string; sub: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-extrabold text-primary md:text-3xl">{title}</h2>
        <p className="text-sm text-muted-foreground">{sub}</p>
      </div>
      {action}
    </div>
  );
}
