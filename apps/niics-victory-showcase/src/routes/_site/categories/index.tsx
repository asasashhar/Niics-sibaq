import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { MedalCounts } from '../../../components/Badges';
import { PageHeader } from '../../../components/StudentCard';
import { buildIndex, useShowcase, type StudentStats } from '../../../lib/showcase';
import type { ClassItem } from '../../../lib/types';

export const Route = createFileRoute('/_site/categories/')({
  head: () => ({ meta: [{ title: 'Categories & Classes · NIICS' }] }),
  component: Categories,
});

function Categories() {
  const data = useShowcase();
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const unassigned = data.classes.filter(c => !c.categoryId);
  const groups = [
    ...data.categories.map(c => ({ id: c.id, name: c.name, description: c.description, classes: data.classes.filter(k => k.categoryId === c.id) })),
    ...(unassigned.length ? [{ id: 'unassigned', name: 'Other Classes', description: 'Not yet assigned to a category', classes: unassigned }] : []),
  ];
  return (
    <>
      <PageHeader eyebrow="Explorer" title="Categories & Classes" text="Browse each competition category and the classes that compete in it." />
      <div className="container mx-auto px-4 py-6">
        <div className="mb-8 flex flex-wrap gap-2">
          {groups.map(g => <a key={g.id} href={`#${g.id}`} className="rounded-full border bg-card px-4 py-1.5 text-sm font-medium hover:border-primary hover:text-primary">{g.name}</a>)}
        </div>
        <div className="space-y-12 pb-10">
          {groups.map(g => (
            <section key={g.id} id={g.id} className="scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-extrabold">{g.name}</h2>
                <span className="rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground tabular-nums">
                  {stats.filter(s => g.classes.some(c => c.id === s.student.classId)).reduce((n, s) => n + s.points, 0)} points
                </span>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">{g.description}</p>
              {g.classes.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">No classes assigned yet.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.classes.map(c => <ClassCard key={c.id} cls={c} stats={stats.filter(s => s.student.classId === c.id)} />)}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

function ClassCard({ cls, stats }: { cls: ClassItem; stats: StudentStats[] }) {
  const winners = stats.filter(s => s.achievements.length > 0);
  const sum = (k: 'gold' | 'silver' | 'bronze') => stats.reduce((n, s) => n + s[k], 0);
  return (
    <Link to="/categories/$classId" params={{ classId: cls.id }} className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:glow-orange">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">{cls.name}</h3>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{winners.length} winner{winners.length === 1 ? '' : 's'} · <b className="text-primary">{stats.reduce((n, s) => n + s.points, 0)} pts</b></p>
      <MedalCounts className="mt-4 border-t pt-3" gold={sum('gold')} silver={sum('silver')} bronze={sum('bronze')} />
    </Link>
  );
}
