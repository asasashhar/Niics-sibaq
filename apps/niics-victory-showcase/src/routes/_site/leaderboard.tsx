import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';
import { cn } from '@project/components/lib/utils';
import { ChessBadge, MedalCounts, StudentAvatar } from '../../components/Badges';
import { CategoryToppers } from '../../components/CategoryToppers';
import { PageHeader } from '../../components/StudentCard';
import { buildIndex, rankStats, useShowcase, type StudentStats } from '../../lib/showcase';

export const Route = createFileRoute('/_site/leaderboard')({
  validateSearch: z.object({ view: z.enum(['individual', 'category', 'class']).optional().catch(undefined) }),
  head: () => ({ meta: [{ title: 'Leaderboard · NIICS' }] }),
  component: Leaderboard,
});

function Leaderboard() {
  const data = useShowcase();
  const { view = 'individual' } = Route.useSearch();
  const navigate = useNavigate({ from: '/leaderboard' });
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const ranked = stats.filter(s => s.achievements.length > 0).sort(rankStats);
  return (
    <>
      <PageHeader eyebrow="Standings" title="Leaderboard" text="Who earned the most for NIICS — ranked by points, then 1st positions." />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex w-full max-w-full overflow-x-auto rounded-xl border bg-card p-1 sm:inline-flex sm:w-auto [scrollbar-width:none]">
          {(['individual', 'category', 'class'] as const).map(v => (
            <button key={v} onClick={() => navigate({ search: { view: v }, replace: true })} className={cn('whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors sm:px-4', view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {v === 'individual' ? 'Top Individuals' : v === 'category' ? 'Category Toppers' : 'Class Standings'}
            </button>
          ))}
        </div>
        {view === 'individual' ? <Individuals ranked={ranked} /> : view === 'category' ? <CategoryToppers /> : <ClassStandings stats={stats} />}
      </div>
    </>
  );
}

function Individuals({ ranked }: { ranked: StudentStats[] }) {
  const podium = ranked.slice(0, 3);
  const order = [1, 0, 2].filter(i => podium[i]);
  return (
    <>
      <div className="mb-10 grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
        {order.map(i => {
          const s = podium[i]!;
          return (
            <Link key={s.student.id} to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className={cn('flex min-w-0 w-full flex-col items-center overflow-hidden rounded-2xl border bg-card p-6 text-center transition-all hover:-translate-y-0.5', i === 0 && 'border-primary/40 bg-gradient-to-b from-secondary to-card glow-orange sm:pb-10')}>
              <span className="text-3xl">{['🥇', '🥈', '🥉'][i]}</span>
              <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="mt-3 h-20 w-20 rounded-full text-xl" />
              <h3 className="mt-3 w-full max-w-full truncate font-bold">{s.student.fullName}</h3>
              <p className="max-w-full truncate text-xs text-muted-foreground">{s.className}</p>
              <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-primary">{s.points} pts</p>
            </Link>
          );
        })}
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase text-muted-foreground">
            <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Candidate</th><th className="hidden px-4 py-3 md:table-cell">Class</th><th className="px-4 py-3">Medals</th><th className="px-4 py-3 text-right">Points</th></tr>
          </thead>
          <tbody>
            {ranked.map((s, i) => (
              <tr key={s.student.id} className="border-t hover:bg-accent/50">
                <td className="px-4 py-3 font-bold tabular-nums text-muted-foreground">{i + 1}</td>
                <td className="px-4 py-3"><Link to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className="flex min-w-0 items-center gap-2 font-medium hover:text-primary"><ChessBadge chessNo={s.student.chessNo} className="shrink-0" /><span className="max-w-[180px] truncate sm:max-w-[300px] md:max-w-none">{s.student.fullName}</span></Link></td>
                <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{s.className}</td>
                <td className="px-4 py-3"><MedalCounts gold={s.gold} silver={s.silver} bronze={s.bronze} /></td>
                <td className="px-4 py-3 text-right font-bold tabular-nums">{s.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ClassStandings({ stats }: { stats: StudentStats[] }) {
  const data = useShowcase();
  const rows = data.classes
    .map(c => {
      const ss = stats.filter(s => s.student.classId === c.id);
      const sum = (k: 'gold' | 'silver' | 'bronze' | 'points') => ss.reduce((n, s) => n + s[k], 0);
      return { c, gold: sum('gold'), silver: sum('silver'), bronze: sum('bronze'), points: sum('points'), winners: ss.filter(s => s.achievements.length).length };
    })
    .sort((a, b) => b.points - a.points || b.gold - a.gold);
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-xs uppercase text-muted-foreground">
          <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Winners</th><th className="px-4 py-3">Medals</th><th className="px-4 py-3 text-right">Points</th></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.c.id} className={cn('border-t hover:bg-accent/50', i === 0 && 'bg-accent/60')}>
              <td className="px-4 py-3 font-bold tabular-nums">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
              <td className="px-4 py-3"><Link to="/categories/$classId" params={{ classId: r.c.id }} className="font-semibold hover:text-primary">{r.c.name}</Link></td>
              <td className="px-4 py-3 tabular-nums">{r.winners}</td>
              <td className="px-4 py-3"><MedalCounts gold={r.gold} silver={r.silver} bronze={r.bronze} /></td>
              <td className="px-4 py-3 text-right font-bold tabular-nums">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
