import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import type { StudentStats } from '../lib/showcase';
import { ChessBadge, PositionBadge, StudentAvatar } from './Badges';

export function StudentCard({ s }: { s: StudentStats }) {
  const top = s.achievements[0];
  const tier = s.gold ? 'from-gold/25' : s.silver ? 'from-slate-300/40' : s.bronze ? 'from-orange-300/30' : 'from-accent';
  return (
    <Link
      to="/achievers/$chessNo"
      params={{ chessNo: s.student.chessNo }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-xl"
    >
      <div className={`relative h-20 bg-gradient-to-br ${tier} via-accent/60 to-card`}>
        <ChessBadge chessNo={s.student.chessNo} className="absolute left-4 top-4 shadow" />
        <span className="absolute right-4 top-4 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow tabular-nums">
          {s.points} pts
        </span>
      </div>
      <div className="-mt-10 flex flex-col items-center px-5 pb-5 text-center">
        <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-20 w-20 rounded-full border-4 border-card text-xl shadow-md ring-2 ring-gold/40" />
        <h3 className="mt-3 line-clamp-2 text-base font-bold leading-tight text-foreground sm:text-lg">{s.student.fullName}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{s.className}</p>
        <span className="mt-2 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{s.categoryName}</span>
        {top && (
          <div className="mt-3 flex items-center gap-1.5">
            <PositionBadge position={top.position} />
          </div>
        )}
        <div className="mt-4 grid w-full grid-cols-3 gap-2 rounded-2xl bg-muted/60 p-2 text-sm font-semibold tabular-nums">
          <span title="1st positions">🥇 {s.gold}</span>
          <span title="2nd positions">🥈 {s.silver}</span>
          <span title="3rd positions">🥉 {s.bronze}</span>
        </div>
        <span className="mt-3 flex items-center text-xs font-medium text-muted-foreground group-hover:text-primary">
          View {s.achievements.length} result{s.achievements.length === 1 ? '' : 's'}
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-2xl">🔍</div>
      <h3 className="font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="border-b bg-gradient-to-b from-accent to-background">
      <div className="container mx-auto px-4 pb-10 pt-28 sm:pt-32 md:pb-14 md:pt-36">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">{eyebrow}</p>
        <h1 className="mt-2 text-2xl font-extrabold text-primary sm:text-3xl md:text-5xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
