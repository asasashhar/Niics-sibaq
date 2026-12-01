import { cn } from '@project/components/lib/utils';
import type { Position } from '../lib/types';

const STYLE: Record<Position, string> = {
  '1st': 'medal-gold',
  '2nd': 'medal-silver',
  '3rd': 'medal-bronze',
  'A Grade': 'medal-grade',
  'B Grade': 'medal-grade',
  'C Grade': 'medal-grade',
};
const ICON: Record<Position, string> = { '1st': '🥇', '2nd': '🥈', '3rd': '🥉', 'A Grade': '✦', 'B Grade': '✦', 'C Grade': '✦' };

export function PositionBadge({ position, className }: { position: Position; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', STYLE[position], className)}>
      <span aria-hidden>{ICON[position]}</span>
      {position}
    </span>
  );
}

export function ResultBadges({ position, grade, className }: { position: Position; grade: string | null; className?: string }) {
  const isPlace = !position.endsWith('Grade');
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      {isPlace && <PositionBadge position={position} />}
      {grade && <span className="inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold medal-grade">{grade} Grade</span>}
      {!isPlace && !grade && <PositionBadge position={position} />}
    </span>
  );
}

export function MedalCounts({ gold, silver, bronze, className }: { gold: number; silver: number; bronze: number; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 text-sm font-medium tabular-nums', className)}>
      <span title="1st positions">🥇 {gold}</span>
      <span title="2nd positions">🥈 {silver}</span>
      <span title="3rd positions">🥉 {bronze}</span>
    </div>
  );
}

export function StudentAvatar({ name, photoUrl, className }: { name: string; photoUrl: string | null; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
  if (photoUrl)
    return <img src={photoUrl} alt={name} className={cn('h-14 w-14 shrink-0 rounded-2xl object-cover', className)} />;
  return (
    <div className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-secondary to-accent font-display font-bold text-primary', className)}>
      {initials || '?'}
    </div>
  );
}

export function ChessBadge({ chessNo, className }: { chessNo: string; className?: string }) {
  return (
    <span className={cn('inline-flex rounded-md bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground tabular-nums', className)}>
      #{chessNo}
    </span>
  );
}
