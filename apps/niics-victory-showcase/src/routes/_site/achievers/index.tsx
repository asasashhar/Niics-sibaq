import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';
import { Search } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { FilterSelect } from '../../../components/FilterSelect';
import { EmptyState, PageHeader, StudentCard } from '../../../components/StudentCard';
import { buildIndex, rankStats, useShowcase } from '../../../lib/showcase';
import { POSITIONS } from '../../../lib/types';

const search = z.object({
  q: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  cls: z.string().optional().catch(undefined),
  position: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/_site/achievers/')({
  validateSearch: search,
  head: () => ({ meta: [{ title: 'All Achievers · NIICS' }] }),
  component: Achievers,
});

function Achievers() {
  const data = useShowcase();
  const { q = '', category, cls, position } = Route.useSearch();
  const navigate = useNavigate({ from: '/achievers/' });
  const { stats, programById } = useMemo(() => buildIndex(data), [data]);
  const set = (patch: Partial<z.infer<typeof search>>) => navigate({ search: prev => ({ ...prev, ...patch }), replace: true });

  const term = q.trim().toLowerCase();
  const list = stats
    .filter(s => s.achievements.length > 0)
    .filter(s => !category || s.categoryId === category)
    .filter(s => !cls || s.student.classId === cls)
    .filter(s => !position || s.achievements.some(a => a.position === position))
    .filter(s => !term || s.student.fullName.toLowerCase().includes(term) || s.student.chessNo.toLowerCase().includes(term) || s.achievements.some(a => programById.get(a.programId ?? '')?.title.toLowerCase().includes(term)))
    .sort(rankStats);
  const classes = data.classes.filter(c => !category || c.categoryId === category);
  const hasFilters = !!(q || category || cls || position);

  return (
    <>
      <PageHeader eyebrow="Directory" title="All Achievers" text="Every NIICS candidate who brought home a result. Search by name, chess number or program." />
      <div className="sticky top-[92px] z-30 border-b bg-background/90 backdrop-blur">
        <div className="container mx-auto flex flex-wrap gap-2 px-4 py-3">
          <div className="relative min-w-full sm:min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={e => set({ q: e.target.value || undefined })} placeholder="Name, chess no. or program" className="rounded-xl bg-card pl-9" />
          </div>
          <FilterSelect value={category} placeholder="All categories" onChange={v => set({ category: v, cls: undefined })} options={data.categories.map(c => ({ value: c.id, label: c.name }))} />
          <FilterSelect value={cls} placeholder="All classes" onChange={v => set({ cls: v })} options={classes.map(c => ({ value: c.id, label: c.name }))} />
          <FilterSelect value={position} placeholder="Any position" onChange={v => set({ position: v })} options={POSITIONS.map(p => ({ value: p, label: p }))} />
          {hasFilters && <Button variant="ghost" onClick={() => navigate({ search: {} })}>Reset</Button>}
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">
        <p className="mb-4 text-sm text-muted-foreground">{list.length} achiever{list.length === 1 ? '' : 's'}</p>
        {list.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map(s => <StudentCard key={s.student.id} s={s} />)}
          </div>
        ) : (
          <EmptyState title="No achievers match your filter" text="Try a different name or loosen the filters." action={<Button onClick={() => navigate({ search: {} })}>Reset Filters</Button>} />
        )}
      </div>
    </>
  );
}

