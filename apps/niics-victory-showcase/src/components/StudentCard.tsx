import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import type { StudentStats } from '../lib/showcase';
import { ChessBadge, MedalCounts, StudentAvatar } from './Badges';

export function StudentCard({ s }: { s: StudentStats }) {
  return (
    <Link
      to="/achievers/$chessNo"
      params={{ chessNo: s.student.chessNo }}
      className="group flex flex-col rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:glow-orange"
    >
      <div className="flex items-start gap-4">
        <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} />
        <div className="min-w-0 flex-1">
          <ChessBadge chessNo={s.student.chessNo} />
          <h3 className="mt-1.5 truncate text-base font-bold text-foreground">{s.student.fullName}</h3>
          <p className="truncate text-sm text-muted-foreground">{s.className}</p>
        </div>
      </div>
      <div className="mt-3">
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{s.categoryName}</span>
      </div>
      <div className="mt-4 flex items-center justify-between border-t pt-3">
        <MedalCounts gold={s.gold} silver={s.silver} bronze={s.bronze} />
        <span className="flex items-center text-xs text-muted-foreground group-hover:text-primary">
          {s.achievements.length} program{s.achievements.length === 1 ? '' : 's'}
          <ChevronRight className="h-3.5 w-3.5" />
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
      <div className="container mx-auto px-4 pb-10 pt-32 md:pb-14 md:pt-36">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-extrabold text-primary md:text-5xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
