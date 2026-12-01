import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';
import { Search } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { ChessBadge, PositionBadge, ResultBadges } from '../../components/Badges';
import { FilterSelect } from '../../components/FilterSelect';
import { EmptyState, PageHeader } from '../../components/StudentCard';
import { buildIndex, POSITION_RANK, useShowcase } from '../../lib/showcase';
import { PROGRAM_TYPES } from '../../lib/types';

const search = z.object({
  q: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  type: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/_site/programs')({
  validateSearch: search,
  head: () => ({ meta: [{ title: 'Programs & Results · NIICS' }] }),
  component: Programs,
});

function Programs() {
  const data = useShowcase();
  const { q = '', category, type } = Route.useSearch();
  const navigate = useNavigate({ from: '/programs' });
  const { statsById, catById } = useMemo(() => buildIndex(data), [data]);
  const set = (p: Partial<z.infer<typeof search>>) => navigate({ search: prev => ({ ...prev, ...p }), replace: true });
  const term = q.trim().toLowerCase();
  const programs = data.programs
    .filter(p => !category || p.categoryId === category)
    .filter(p => !type || p.programType === type)
    .filter(p => !term || p.title.toLowerCase().includes(term))
    .map(p => ({ p, results: data.achievements.filter(a => a.programId === p.id).sort((a, b) => POSITION_RANK[a.position] - POSITION_RANK[b.position]) }));

  return (
    <>
      <PageHeader eyebrow="Results board" title="Programs & Results" text="Every program NIICS competed in, with our winners ranked by position." />
      <div className="sticky top-[92px] z-30 border-b bg-background/90 backdrop-blur">
        <div className="container mx-auto flex flex-wrap gap-2 px-4 py-3">
          <div className="relative min-w-full sm:min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={e => set({ q: e.target.value || undefined })} placeholder="Search programs" className="rounded-xl bg-card pl-9" />
          </div>
          <FilterSelect value={category} placeholder="All categories" onChange={v => set({ category: v })} options={data.categories.map(c => ({ value: c.id, label: c.name }))} />
          <FilterSelect value={type} placeholder="All types" onChange={v => set({ type: v })} options={PROGRAM_TYPES.map(t => ({ value: t, label: t }))} />
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">
        {programs.length === 0 ? (
          <EmptyState title="No programs match" text="Try another search or filter." action={<Button onClick={() => navigate({ search: {} })}>Reset Filters</Button>} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {programs.map(({ p, results }) => (
              <div key={p.id} className="rounded-2xl border bg-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold">{p.title}</h3>
                  <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{p.programType}</span>
                </div>
                <p className="text-xs text-muted-foreground">{catById.get(p.categoryId ?? '')?.name ?? 'General'}</p>
                <div className="mt-4 space-y-2">
                  {results.length === 0 && <p className="text-sm text-muted-foreground">No NIICS results logged.</p>}
                  {results.map(a => {
                    const s = statsById.get(a.studentId ?? '');
                    if (!s) return null;
                    return (
                      <Link key={a.id} to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className="flex items-center gap-3 rounded-xl border px-3 py-2 hover:border-primary/40 hover:bg-accent">
                        <ResultBadges position={a.position} grade={a.grade} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{s.student.fullName}</p>
                          <p className="truncate text-xs text-muted-foreground">{s.className}</p>
                        </div>
                        <ChessBadge chessNo={s.student.chessNo} />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
