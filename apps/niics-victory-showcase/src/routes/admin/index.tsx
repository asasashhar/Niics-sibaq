import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  GraduationCap,
  Images,
  Layers,
  Medal,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { AdminHeader, Panel } from '../../components/admin';
import { ResultBadges } from '../../components/Badges';
import { buildIndex, useShowcase } from '../../lib/showcase';

export const Route = createFileRoute('/admin/')({ component: Dashboard });

function Dashboard() {
  const data = useShowcase();
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const totalPoints = useMemo(() => data.achievements.reduce((sum, a) => sum + a.points, 0), [data.achievements]);
  const firstPlaces = useMemo(
    () => data.achievements.filter(a => a.position === '1st').length,
    [data.achievements],
  );

  const kpis = [
    { label: 'Classes', value: data.classes.length, icon: GraduationCap, to: '/admin/classes' as const },
    { label: 'Categories', value: data.categories.length, icon: Layers, to: '/admin/categories' as const },
    { label: 'Students', value: data.students.length, icon: Users, to: '/admin/students' as const },
    { label: 'Programs', value: data.programs.length, icon: BookOpen, to: '/admin/achievements' as const },
    { label: 'Achievements', value: data.achievements.length, icon: Award, to: '/admin/achievements' as const },
    { label: 'Total Points', value: totalPoints, icon: Medal, to: '/admin/achievements' as const },
  ];

  const students = new Map(data.students.map(s => [s.id, s]));
  const programs = new Map(data.programs.map(p => [p.id, p]));
  const recent = [...data.achievements]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);

  const categorySummary = data.categories.map(cat => {
    const inCat = stats.filter(s => s.categoryId === cat.id);
    const pts = inCat.reduce((sum, s) => sum + s.points, 0);
    const medals = inCat.reduce((sum, s) => sum + s.gold + s.silver + s.bronze, 0);
    return { cat, pts, medals, studentsCount: inCat.length };
  });

  return (
    <>
      <AdminHeader
        title="Dashboard"
        text={`${firstPlaces} first-place wins · Everything you update here saves directly to Turso and goes live immediately.`}
        actions={
          <>
            <Button asChild size="sm">
              <Link to="/admin/students" search={{ new: true }}>
                <Plus className="mr-1 h-4 w-4" /> Add Student
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/achievements" search={{ tab: 'log' }}>
                <Award className="mr-1 h-4 w-4" /> Log Result
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/hero">
                <Trophy className="mr-1 h-4 w-4 text-gold" /> Hero & Trophy
              </Link>
            </Button>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map(k => (
          <Link
            key={k.label}
            to={k.to}
            className="group rounded-2xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
              <k.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-primary">{k.value}</p>
            <p className="text-xs font-medium text-muted-foreground">{k.label}</p>
          </Link>
        ))}
      </div>

      {/* Main Two-Column Overview */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Achievements */}
        <div className="min-w-0 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-primary">Recently Logged Results</h2>
            <Link
              to="/admin/achievements"
              search={{ tab: 'log' }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <Panel>
            {recent.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-foreground">No achievements logged yet.</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Start by adding classes, categories, and students, then log competition results.
                </p>
                <Button asChild size="sm" className="mt-4">
                  <Link to="/admin/achievements" search={{ tab: 'log' }}>
                    <Award className="mr-1.5 h-4 w-4" /> Log First Achievement
                  </Link>
                </Button>
              </div>
            ) : (
              recent.map(a => (
                <div key={a.id} className="flex flex-wrap items-center gap-2 border-b px-4 py-3.5 last:border-0 sm:flex-nowrap sm:gap-3 sm:px-5">
                  <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                    #{students.get(a.studentId ?? '')?.chessNo ?? '—'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{students.get(a.studentId ?? '')?.fullName ?? 'Unknown'}</p>
                    <p className="truncate text-xs text-muted-foreground">{programs.get(a.programId ?? '')?.title ?? '—'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ResultBadges position={a.position} grade={a.grade} />
                    <span className="w-12 text-right text-xs font-bold tabular-nums text-primary">{a.points} pts</span>
                  </div>
                </div>
              ))
            )}
          </Panel>
        </div>

        {/* Hero Snapshot + Category Standings */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          {/* Hero & Trophy Snapshot */}
          <Panel className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                  <Sparkles className="h-3.5 w-3.5" /> Homepage Hero & Trophy
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-primary line-clamp-2">
                  {data.hero.headline || 'Untitled Hero'}
                </h3>
              </div>
              {data.hero.trophyImageUrl ? (
                <img
                  src={data.hero.trophyImageUrl}
                  alt="Winning Trophy"
                  className="h-16 w-16 shrink-0 rounded-xl border border-gold/40 bg-secondary/50 object-contain p-1"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-gold/50 bg-secondary/40 text-gold">
                  <Trophy className="h-6 w-6" />
                </span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground">
                <Images className="h-3.5 w-3.5" /> {data.hero.images.length} hero image{data.hero.images.length === 1 ? '' : 's'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-medium text-secondary-foreground">
                <Trophy className="h-3.5 w-3.5" /> {data.hero.trophyImageUrl ? 'Trophy photo live' : 'No trophy photo yet'}
              </span>
            </div>
            <Button asChild variant="outline" size="sm" className="mt-4 w-full">
              <Link to="/admin/hero">Customize Hero & Winning Trophy</Link>
            </Button>
          </Panel>

          {/* Category Standings */}
          <Panel className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-primary">Category Standings</h3>
              <Link to="/admin/categories" className="text-xs font-semibold text-primary hover:underline">
                Edit
              </Link>
            </div>
            {categorySummary.length === 0 ? (
              <p className="text-xs text-muted-foreground">No categories configured yet.</p>
            ) : (
              <div className="space-y-2.5">
                {categorySummary.map(({ cat, pts, medals, studentsCount }) => (
                  <div key={cat.id} className="flex items-center justify-between rounded-xl bg-muted/40 px-3.5 py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-foreground">{cat.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {studentsCount} students · {medals} medals
                      </p>
                    </div>
                    <span className="font-display text-base font-extrabold tabular-nums text-gold">{pts} pts</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
