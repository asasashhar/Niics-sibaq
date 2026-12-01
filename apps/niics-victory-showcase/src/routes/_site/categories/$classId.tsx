import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ChessBadge, ResultBadges } from '../../../components/Badges';
import { EmptyState, StudentCard } from '../../../components/StudentCard';
import { formatProgramTitle, ShareVictoryDialog } from '../../../components/VictoryCard';
import { buildIndex, rankStats, showcaseQuery, useShowcase, type StudentStats } from '../../../lib/showcase';

export const Route = createFileRoute('/_site/categories/$classId')({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.query(showcaseQuery);
    const cls = data.classes.find(c => c.id === params.classId);
    if (!cls) throw notFound();
    return { name: cls.name };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Class'} · NIICS` }] }),
  notFoundComponent: () => <div className="container mx-auto px-4 pb-24 pt-40 text-center text-lg font-bold">Class not found</div>,
  component: ClassView,
});

function ClassView() {
  const { classId } = Route.useParams();
  const data = useShowcase();
  const { stats, classById, catById, programById } = useMemo(() => buildIndex(data), [data]);
  const [selectedCard, setSelectedCard] = useState<StudentStats | null>(null);

  const cls = classById.get(classId);
  if (!cls) return null;
  const cat = cls.categoryId ? catById.get(cls.categoryId) : undefined;
  const winners = stats.filter(s => s.student.classId === classId && s.achievements.length > 0).sort(rankStats);
  const rows = winners.flatMap(s => s.achievements.map(a => ({ a, s })));

  return (
    <>
      <div className="border-b bg-gradient-to-b from-accent to-background">
        <div className="container mx-auto px-4 pb-10 pt-32">
          <Link to="/categories" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Categories
          </Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-primary">{cat?.name ?? 'Unassigned'}</p>
          <h1 className="mt-1 text-3xl font-extrabold md:text-4xl">{cls.name}</h1>
          <p className="mt-2 text-muted-foreground tabular-nums">{winners.length} winners · {rows.length} results</p>
        </div>
      </div>
      <div className="container mx-auto space-y-10 px-4 py-10">
        {winners.length === 0 ? (
          <EmptyState title="No winners yet" text="Results for this class will appear here once they're logged." />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {winners.map((s, idx) => (
                <StudentCard
                  key={s.student.id}
                  s={s}
                  rank={idx + 1}
                  programById={programById}
                  onOpenVictoryCard={setSelectedCard}
                />
              ))}
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E5DFD2] bg-[#FDFCF9]">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase text-muted-foreground">
                  <tr><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Program</th><th className="px-4 py-3">Position</th></tr>
                </thead>
                <tbody>
                  {rows.map(({ a, s }) => (
                    <tr key={a.id} className="border-t border-[#ECE7DA]">
                      <td className="px-4 py-3">
                        <Link to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className="flex items-center gap-2 font-medium hover:text-primary">
                          <ChessBadge chessNo={s.student.chessNo} />
                          {s.student.fullName}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{formatProgramTitle(programById.get(a.programId ?? '')?.title ?? '')}</td>
                      <td className="px-4 py-3"><ResultBadges position={a.position} grade={a.grade} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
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
