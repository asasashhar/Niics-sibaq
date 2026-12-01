import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import type { StudentStats } from '../lib/showcase';
import { ChessBadge, ResultBadges, StudentAvatar } from './Badges';

export function StudentCard({ s }: { s: StudentStats }) {
  const top = s.achievements[0];
  return (
    <Link
      to="/achievers/$chessNo"
      params={{ chessNo: s.student.chessNo }}
      className="group flex flex-col rounded-2xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
    >
      <div className="flex items-center gap-4">
        <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-16 w-16 rounded-full" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-foreground">{s.student.fullName}</h3>
          <p className="truncate text-sm text-muted-foreground">{s.className} · {s.categoryName}</p>
          <ChessBadge chessNo={s.student.chessNo} className="mt-1.5" />
        </div>
      </div>
      {top && (
        <p className="mt-4 text-xs text-muted-foreground">
          Best result: <ResultBadges position={top.position} grade={top.grade} className="ml-1 align-middle" />
        </p>
      )}
      <div className="mt-4 grid grid-cols-4 divide-x rounded-xl border text-center">
        <Stat label="1st" value={s.gold} />
        <Stat label="2nd" value={s.silver} />
        <Stat label="3rd" value={s.bronze} />
        <Stat label="Points" value={s.points} strong />
      </div>
      <span className="mt-4 flex items-center justify-end text-xs font-medium text-muted-foreground group-hover:text-primary">
        {s.achievements.length} result{s.achievements.length === 1 ? '' : 's'}
        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function Stat({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="py-2">
      <p className={`text-lg font-bold tabular-nums ${strong ? 'text-primary' : 'text-foreground'}`}>{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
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
