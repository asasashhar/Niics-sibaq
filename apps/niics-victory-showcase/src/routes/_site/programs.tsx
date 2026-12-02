import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';
import { Search, User, Users } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { ChessBadge, ResultBadges } from '../../components/Badges';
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

function splitTeamLabel(fullName: string): { title: string; members: string | null } {
  const openIdx = fullName.indexOf('(');
  const closeIdx = fullName.lastIndexOf(')');
  if (openIdx > 0 && closeIdx > openIdx) {
    return {
      title: fullName.slice(0, openIdx).trim(),
      members: fullName.slice(openIdx + 1, closeIdx).trim() || null,
    };
  }
  return { title: fullName, members: null };
}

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
      <PageHeader eyebrow="Results board" title="Programs & Results" text="Every single and group program NIICS competed in, with our winners ranked by position." />
      <div className="sticky top-[92px] z-30 border-b bg-background/90 backdrop-blur">
        <div className="container mx-auto flex flex-wrap gap-2 px-4 py-3">
          <div className="relative min-w-full flex-1 sm:min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={e => set({ q: e.target.value || undefined })} placeholder="Search programs" className="rounded-xl bg-card pl-9" />
          </div>
          <FilterSelect value={category} placeholder="All categories" onChange={v => set({ category: v })} options={data.categories.map(c => ({ value: c.id, label: c.name }))} />
          <FilterSelect value={type} placeholder="All types" onChange={v => set({ type: v })} options={PROGRAM_TYPES.map(t => ({ value: t, label: `${t} Programs` }))} />
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">
        {programs.length === 0 ? (
          <EmptyState title="No programs match" text="Try another search or filter." action={<Button onClick={() => navigate({ search: {} })}>Reset Filters</Button>} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {programs.map(({ p, results }) => {
              const isGroup = p.programType === 'Group';
              return (
                <div key={p.id} className="min-w-0 w-full overflow-hidden rounded-2xl border bg-card p-5">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug">{p.title}</h3>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        isGroup ? 'bg-amber-100 text-amber-900' : 'bg-accent text-accent-foreground',
                      )}
                    >
                      {isGroup ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                      {p.programType}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{catById.get(p.categoryId ?? '')?.name ?? 'General'}</p>
                  <div className="mt-4 space-y-2">
                    {results.length === 0 && <p className="text-sm text-muted-foreground">No NIICS results logged.</p>}
                    {results.map(a => {
                      const s = statsById.get(a.studentId ?? '');
                      if (!s) return null;
                      const parsed = splitTeamLabel(s.student.fullName);
                      return (
                        <Link
                          key={a.id}
                          to="/achievers/$chessNo"
                          params={{ chessNo: s.student.chessNo }}
                          className="flex min-w-0 items-start gap-3 rounded-xl border px-3 py-2.5 transition hover:border-primary/40 hover:bg-accent"
                        >
                          <div className="shrink-0 pt-0.5">
                            <ResultBadges position={a.position} grade={a.grade} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{parsed.title}</p>
                            {parsed.members ? (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{parsed.members}</p>
                            ) : (
                              <p className="truncate text-xs text-muted-foreground">{s.className}</p>
                            )}
                          </div>
                          <ChessBadge chessNo={s.student.chessNo} className="shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
