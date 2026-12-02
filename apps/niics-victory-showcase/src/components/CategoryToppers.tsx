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

/** Splits long team labels like "Name & Team (Member 1, Member 2)" so cards stay compact on mobile. */
function shortDisplayName(fullName: string): string {
  const idx = fullName.indexOf('(');
  if (idx > 0) return fullName.slice(0, idx).trim();
  const dashIdx = fullName.indexOf(' - Members:');
  if (dashIdx > 0) return fullName.slice(0, dashIdx).trim();
  return fullName;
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {rows.map(({ c, top }) => (
        <div
          key={c.id}
          className="flex min-w-0 w-full flex-col overflow-hidden rounded-2xl border border-[#E5DFD2] bg-[#FDFCF9] p-4 shadow-sm sm:p-5"
        >
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h3 className="min-w-0 flex-1 truncate font-display text-lg font-bold text-[#0A4633]">{c.name}</h3>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-[#0A4633]">
              {points.get(c.id) ?? 0} pts
            </span>
          </div>

          {top.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No results yet.</p>}

          {top[0] && (
            <Link
              to="/achievers/$chessNo"
              params={{ chessNo: top[0].student.chessNo }}
              className="mt-3.5 flex min-w-0 w-full flex-col items-center rounded-xl border border-[#ECE7DA] bg-gradient-to-b from-[#F5EFE0] to-[#FDFCF9] p-3.5 text-center transition hover:border-[#D4A94E]/70 hover:shadow-sm"
            >
              <Crown className="h-4 w-4 text-[#C69334]" />
              <StudentAvatar
                name={top[0].student.fullName}
                photoUrl={top[0].student.photoUrl}
                className="mt-2 h-14 w-14 rounded-full border-2 border-[#FDFCF9] ring-2 ring-[#D4A94E]/60 sm:h-16 sm:w-16"
              />
              <p
                title={top[0].student.fullName}
                className="mt-2 w-full max-w-full truncate font-display text-base font-bold text-[#0A4633]"
              >
                {shortDisplayName(top[0].student.fullName)}
              </p>
              <p className="max-w-full truncate text-xs text-muted-foreground">{top[0].className}</p>
              <p className="mt-1 font-display text-lg font-extrabold tabular-nums text-primary">{top[0].points} pts</p>
              <MedalCounts className="mt-1 text-xs" gold={top[0].gold} silver={top[0].silver} bronze={top[0].bronze} />
            </Link>
          )}

          {top.length > 1 && (
            <div className="mt-2.5 space-y-1">
              {top.slice(1).map((s, i) => (
                <Link
                  key={s.student.id}
                  to="/achievers/$chessNo"
                  params={{ chessNo: s.student.chessNo }}
                  title={s.student.fullName}
                  className="flex min-w-0 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-accent"
                >
                  <span className="w-4 shrink-0 text-center font-bold tabular-nums text-muted-foreground">
                    {i + 2}
                  </span>
                  <ChessBadge chessNo={s.student.chessNo} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {shortDisplayName(s.student.fullName)}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#0A4633]">{s.points}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
