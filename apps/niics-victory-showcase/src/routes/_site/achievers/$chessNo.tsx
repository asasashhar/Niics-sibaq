import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { ArrowLeft, Share2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { ChessBadge, ResultBadges, StudentAvatar } from '../../../components/Badges';
import { StudentCard } from '../../../components/StudentCard';
import {
  formatProgramTitle,
  formatStudentName,
  ProgramTypeIcon,
  ShareVictoryDialog,
} from '../../../components/VictoryCard';
import { buildIndex, rankStats, showcaseQuery, useShowcase, type StudentStats } from '../../../lib/showcase';

export const Route = createFileRoute('/_site/achievers/$chessNo')({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.query(showcaseQuery);
    const s = data.students.find(x => x.chessNo === params.chessNo);
    if (!s) throw notFound();
    return { name: s.fullName };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Achiever'} · NIICS Achievers` }] }),
  notFoundComponent: () => (
    <div className="container mx-auto px-4 pb-24 pt-40 text-center">
      <h1 className="text-2xl font-bold">Candidate not found</h1>
      <Link to="/achievers" className="mt-3 inline-block text-primary">Back to achievers</Link>
    </div>
  ),
  component: Profile,
});

function Profile() {
  const { chessNo } = Route.useParams();
  const data = useShowcase();
  const { stats, programById } = useMemo(() => buildIndex(data), [data]);
  const s = stats.find(x => x.student.chessNo === chessNo);
  const [cardTarget, setCardTarget] = useState<StudentStats | null>(null);

  if (!s) return null;

  const displayName = formatStudentName(s.student.fullName);
  const classmates = stats
    .filter(x => x.student.classId && x.student.classId === s.student.classId && x.student.id !== s.student.id && x.achievements.length > 0)
    .sort(rankStats);

  const metrics = [
    ['Programs', s.achievements.length],
    ['1st Places', s.gold],
    ['2nd Places', s.silver],
    ['3rd Places', s.bronze],
    ['Total Points', s.points],
  ] as const;

  return (
    <>
      <section className="border-b border-[#E5DFD2] bg-gradient-to-br from-secondary/70 via-accent/70 to-background">
        <div className="container mx-auto px-4 pb-10 pt-32">
          <Link to="/achievers" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> All achievers
          </Link>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center">
            <StudentAvatar
              name={displayName}
              photoUrl={s.student.photoUrl}
              className="h-28 w-28 rounded-full border-4 border-[#FDFCF9] bg-gradient-to-b from-[#F4F8F5] to-[#E4EFE8] text-3xl shadow-lg ring-2 ring-[#D4A94E]/75"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <ChessBadge chessNo={s.student.chessNo} className="text-xs" />
                <span>{s.className}</span>
                <span aria-hidden="true" className="text-[#C5A254]">·</span>
                <span className="font-semibold text-accent-foreground">{s.categoryName}</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0A4633] md:text-4xl">{displayName}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2DCCD] pt-3.5 text-sm tabular-nums">
                {metrics.map(([label, value]) => (
                  <div key={label} className="flex items-baseline gap-1.5">
                    <span className="font-display text-lg font-extrabold text-[#0A4633]">{value}</span>
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </div>
                ))}
              </div>
            </div>
            <Button
              size="lg"
              className="shrink-0 rounded-full bg-[#0A4633] px-6 text-white shadow-md hover:bg-[#083828]"
              onClick={() => setCardTarget(s)}
            >
              <Share2 className="mr-2 h-4 w-4" /> Share Victory Card
            </Button>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10">
        <h2 className="mb-4 font-display text-xl font-bold text-[#0A4633]">Achievements</h2>
        <div className="overflow-hidden rounded-2xl border border-[#E5DFD2] bg-[#FDFCF9]">
          {s.achievements.length === 0 && <p className="p-6 text-sm text-muted-foreground">No results logged yet.</p>}
          {s.achievements.map(a => {
            const p = programById.get(a.programId ?? '');
            return (
              <div key={a.id} className="flex items-center gap-4 border-b border-[#ECE7DA] px-5 py-4 last:border-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E3F0E8] text-[#0A4633]">
                  <ProgramTypeIcon title={p?.title} type={p?.programType} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-[#0A4633]">
                    {p ? formatProgramTitle(p.title) : 'Program removed'}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {p?.programType ?? 'Event'} · {a.points} pts
                  </p>
                </div>
                <ResultBadges position={a.position} grade={a.grade} />
              </div>
            );
          })}
        </div>
      </section>

      {classmates.length > 0 && (
        <section className="container mx-auto px-4 pb-16">
          <h2 className="mb-4 font-display text-xl font-bold text-[#0A4633]">More achievers from {s.className}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {classmates.map(c => (
              <StudentCard
                key={c.student.id}
                s={c}
                programById={programById}
                onOpenVictoryCard={setCardTarget}
              />
            ))}
          </div>
        </section>
      )}

      <ShareVictoryDialog
        s={cardTarget}
        open={!!cardTarget}
        onOpenChange={open => !open && setCardTarget(null)}
        programById={programById}
      />
    </>
  );
}
