import { Link } from '@tanstack/react-router';
import { useMemo } from 'react';
import { Crown } from 'lucide-react';
import { ChessBadge, MedalCounts, StudentAvatar } from './Badges';
import { buildIndex, rankStats, useShowcase } from '../lib/showcase';

/** Total points per category id (from students' class → category). */
export function useCategoryPoints() {
  const data = useShowcase();
  return useMemo(() => {
    const { stats } = buildIndex(data);
    const m = new Map<string, number>();
    for (const s of stats) if (s.categoryId) m.set(s.categoryId, (m.get(s.categoryId) ?? 0) + s.points);
    return m;
  }, [data]);
}

export function CategoryToppers() {
  const data = useShowcase();
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const points = useCategoryPoints();
  const rows = data.categories.map(c => ({
    c,
    top: stats.filter(s => s.categoryId === c.id && s.achievements.length > 0).sort(rankStats).slice(0, 3),
  }));
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {rows.map(({ c, top }) => (
        <div key={c.id} className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">{c.name}</h3>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{points.get(c.id) ?? 0} pts</span>
          </div>
          {top.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No results yet.</p>}
          {top[0] && (
            <Link to="/achievers/$chessNo" params={{ chessNo: top[0].student.chessNo }} className="mt-4 flex flex-col items-center rounded-xl bg-gradient-to-b from-secondary to-card p-4 text-center hover:glow-orange">
              <Crown className="h-5 w-5 text-primary" />
              <StudentAvatar name={top[0].student.fullName} photoUrl={top[0].student.photoUrl} className="mt-2 h-16 w-16 rounded-full" />
              <p className="mt-2 font-bold">{top[0].student.fullName}</p>
              <p className="text-xs text-muted-foreground">{top[0].className}</p>
              <p className="mt-1 font-display text-lg font-extrabold text-primary">{top[0].points} pts</p>
              <MedalCounts className="mt-1 text-xs" gold={top[0].gold} silver={top[0].silver} bronze={top[0].bronze} />
            </Link>
          )}
          {top.slice(1).map((s, i) => (
            <Link key={s.student.id} to="/achievers/$chessNo" params={{ chessNo: s.student.chessNo }} className="mt-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-accent">
              <span className="w-4 font-bold text-muted-foreground">{i + 2}</span>
              <ChessBadge chessNo={s.student.chessNo} />
              <span className="flex-1 truncate">{s.student.fullName}</span>
              <span className="font-semibold tabular-nums">{s.points}</span>
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
