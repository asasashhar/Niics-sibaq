import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { Search } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { FilterSelect } from '../../../components/FilterSelect';
import { EmptyState, PageHeader, StudentCard } from '../../../components/StudentCard';
import { ShareVictoryDialog } from '../../../components/VictoryCard';
import { buildIndex, rankStats, useShowcase, type StudentStats } from '../../../lib/showcase';
import { POSITIONS } from '../../../lib/types';

const search = z.object({
  q: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  cls: z.string().optional().catch(undefined),
  position: z.string().optional().catch(undefined),
  sort: z.enum(['points', 'gold', 'name']).optional().catch(undefined),
});

export const Route = createFileRoute('/_site/achievers/')({
  validateSearch: search,
  head: () => ({ meta: [{ title: 'All Achievers · NIICS' }] }),
  component: Achievers,
});

function Achievers() {
  const data = useShowcase();
  const { q = '', category, cls, position, sort = 'points' } = Route.useSearch();
  const navigate = useNavigate({ from: '/achievers/' });
  const { stats, programById } = useMemo(() => buildIndex(data), [data]);
  const [selectedCard, setSelectedCard] = useState<StudentStats | null>(null);

  const set = (patch: Partial<z.infer<typeof search>>) =>
    navigate({ search: prev => ({ ...prev, ...patch }), replace: true });

  const term = q.trim().toLowerCase();
  const list = useMemo(() => {
    const filtered = stats
      .filter(s => s.achievements.length > 0)
      .filter(s => !category || s.categoryId === category)
      .filter(s => !cls || s.student.classId === cls)
      .filter(s => !position || s.achievements.some(a => a.position === position))
      .filter(
        s =>
          !term ||
          s.student.fullName.toLowerCase().includes(term) ||
          s.student.chessNo.toLowerCase().includes(term) ||
          s.achievements.some(a => programById.get(a.programId ?? '')?.title.toLowerCase().includes(term)),
      );

    if (sort === 'gold') {
      return [...filtered].sort(
        (a, b) => b.gold - a.gold || b.points - a.points || a.student.fullName.localeCompare(b.student.fullName),
      );
    }
    if (sort === 'name') {
      return [...filtered].sort((a, b) => a.student.fullName.localeCompare(b.student.fullName));
    }
    return [...filtered].sort(rankStats);
  }, [stats, category, cls, position, term, programById, sort]);

  const classes = data.classes.filter(c => !category || c.categoryId === category);
  const hasFilters = !!(q || category || cls || position || sort !== 'points');

  const totalAwards = useMemo(() => list.reduce((sum, s) => sum + s.achievements.length, 0), [list]);
  const totalPoints = useMemo(() => list.reduce((sum, s) => sum + s.points, 0), [list]);

  return (
    <>
      <PageHeader
        eyebrow="Directory"
        title="All Achievers"
        text="Every NIICS candidate who brought home a result. Search by name, chess number, or program, and open any shareable Victory Card in one click."
      />

      {/* Sticky Filter & Category Bar */}
      <div className="sticky top-[76px] z-30 border-b border-[#E5DFD2] bg-background/95 backdrop-blur">
        <div className="container mx-auto space-y-2.5 px-4 py-3">
          {/* Quick interactive category segmented bar */}
          {data.categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              <button
                type="button"
                onClick={() => set({ category: undefined, cls: undefined })}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !category
                    ? 'bg-[#0A4633] text-white shadow-sm'
                    : 'bg-[#EFECE3] text-[#355147] hover:bg-[#E4E0D4] hover:text-[#0A4633]'
                }`}
              >
                All Categories
              </button>
              {data.categories.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set({ category: c.id, cls: undefined })}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    category === c.id
                      ? 'bg-[#0A4633] text-white shadow-sm'
                      : 'bg-[#EFECE3] text-[#355147] hover:bg-[#E4E0D4] hover:text-[#0A4633]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {/* Search & Secondary Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-full flex-1 sm:min-w-[240px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={e => set({ q: e.target.value || undefined })}
                placeholder="Search by name, chess no., or program…"
                className="rounded-xl border-[#DDD7C8] bg-[#FDFCF9] pl-9"
              />
            </div>
            <FilterSelect
              value={cls}
              placeholder="All classes"
              onChange={v => set({ cls: v })}
              options={classes.map(c => ({ value: c.id, label: c.name }))}
            />
            <FilterSelect
              value={position}
              placeholder="Any position"
              onChange={v => set({ position: v })}
              options={POSITIONS.map(p => ({ value: p, label: p }))}
            />
            <FilterSelect
              value={sort === 'points' ? undefined : sort}
              placeholder="Sort: Highest Points"
              onChange={v => set({ sort: (v as 'points' | 'gold' | 'name' | undefined) ?? undefined })}
              options={[
                { value: 'gold', label: 'Sort: Most 1st Places' },
                { value: 'name', label: 'Sort: Name (A–Z)' },
              ]}
            />
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => navigate({ search: {} })}>
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="container mx-auto px-4 py-8 pb-16">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E8E2D4] pb-3.5 text-xs text-[#546B62] tabular-nums">
          <p>
            <span className="font-semibold text-[#0A4633]">{list.length}</span>{' '}
            achiever{list.length === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-2 text-[#C5A254]">·</span>
            <span className="font-semibold text-[#0A4633]">{totalAwards}</span>{' '}
            result{totalAwards === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-2 text-[#C5A254]">·</span>
            <span className="font-semibold text-[#0A4633]">{totalPoints}</span> total points
          </p>
          <p className="text-[#6B8077]">Click Victory Card on any achiever to share or download</p>
        </div>

        {list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s, idx) => (
              <StudentCard
                key={s.student.id}
                s={s}
                rank={sort === 'name' ? undefined : idx + 1}
                programById={programById}
                onOpenVictoryCard={setSelectedCard}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No achievers match your filter"
            text="Try a different name, chess number, or loosen the filters."
            action={<Button onClick={() => navigate({ search: {} })}>Reset Filters</Button>}
          />
        )}
      </div>

      <ShareVictoryDialog
        s={selectedCard}
        open={!!selectedCard}
        onOpenChange={open => !open && setSelectedCard(null)}
        programById={programById}
      />
    </>
  );
}
