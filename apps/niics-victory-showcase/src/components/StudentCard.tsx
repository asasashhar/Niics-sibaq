import { Link } from '@tanstack/react-router';
import { Award, ChevronRight, Crown } from 'lucide-react';
import type { StudentStats } from '../lib/showcase';
import type { Program } from '../lib/types';
import { StudentAvatar } from './Badges';
import { formatProgramTitle, formatStudentName, MedalSvg } from './VictoryCard';

type StudentCardProps = {
  s: StudentStats;
  rank?: number;
  programById?: Map<string, Program>;
  onOpenVictoryCard?: (s: StudentStats) => void;
};

export function StudentCard({ s, rank, programById, onOpenVictoryCard }: StudentCardProps) {
  const displayName = formatStudentName(s.student.fullName);
  const topPrograms = s.achievements.slice(0, 2);
  const extraCount = Math.max(0, s.achievements.length - topPrograms.length);
  const isTopThree = typeof rank === 'number' && rank <= 3;

  return (
    <article className="group relative flex min-w-0 w-full flex-col overflow-hidden rounded-2xl border border-[#E5DFD2] bg-[#FDFCF9] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0A4633]/35 hover:shadow-[0_18px_38px_-18px_rgba(10,70,51,0.22)]">
      {/* Subtle gold/emerald hairline accent at top */}
      <div
        aria-hidden="true"
        className={`h-[3px] w-full transition-opacity duration-200 ${
          isTopThree
            ? 'bg-gradient-to-r from-[#0A4633] via-[#D4A94E] to-[#0A4633] opacity-100'
            : 'bg-gradient-to-r from-[#0A4633]/70 via-[#D4A94E]/80 to-[#0A4633]/70 opacity-0 group-hover:opacity-100'
        }`}
      />

      {/* Primary Clickable Profile Area */}
      <Link
        to="/achievers/$chessNo"
        params={{ chessNo: s.student.chessNo }}
        className="flex flex-1 flex-col p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A4633]"
      >
        {/* Top Row: Avatar + Identity + Points / Rank */}
        <div className="flex items-start gap-3.5">
          <div className="relative shrink-0">
            <StudentAvatar
              name={displayName}
              photoUrl={s.student.photoUrl}
              className="h-16 w-16 rounded-full border-2 border-[#FDFCF9] bg-gradient-to-b from-[#F4F8F5] to-[#E4EFE8] text-lg ring-2 ring-[#D4A94E]/65"
            />
            {isTopThree && (
              <span
                title={`Rank #${rank}`}
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#FDFCF9] bg-[#0A4633] text-[#F4D57E] shadow-sm"
              >
                <Crown className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            {/* Unboxed editorial metadata line */}
            <div className="flex items-center justify-between gap-2 text-xs text-[#546B62]">
              <span className="truncate font-mono font-semibold tabular-nums text-[#0E523C]">
                #{s.student.chessNo}
                {typeof rank === 'number' && (
                  <span className="ml-2 font-sans font-medium text-[#6B7E76]">· Rank {rank}</span>
                )}
              </span>
              <span className="shrink-0 font-display text-base font-extrabold leading-none tabular-nums text-[#0A4633]">
                {s.points} <span className="font-sans text-[11px] font-medium text-[#5A7168]">pts</span>
              </span>
            </div>

            <h3 className="mt-1 truncate font-display text-[19px] font-bold leading-snug text-[#093E2D] transition-colors group-hover:text-[#116348]">
              {displayName}
            </h3>

            <p className="mt-0.5 truncate text-xs text-[#566C63]">
              <span>{s.className}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#C5A254]">·</span>
              <span className="font-medium text-[#1D5441]">{s.categoryName}</span>
            </p>
          </div>
        </div>

        {/* Winning Programs Preview */}
        <div className="mt-4 flex-1 space-y-2 border-t border-[#ECE7DA] pt-3.5">
          {topPrograms.map(a => {
            const p = programById?.get(a.programId ?? '');
            const title = p ? formatProgramTitle(p.title) : 'Competition Event';
            const place = a.position.endsWith('Grade')
              ? a.position
              : a.grade
                ? `${a.position} · ${a.grade}`
                : a.position;
            return (
              <div key={a.id} className="flex items-center justify-between gap-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <MedalSvg position={a.position} className="h-4 w-4 shrink-0" />
                  <span className="truncate font-medium text-[#134635]">{title}</span>
                </div>
                <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-[#0A4633]">
                  {place}
                </span>
              </div>
            );
          })}
          {extraCount > 0 && (
            <p className="pl-6 text-[11px] font-medium text-[#657C73]">
              +{extraCount} more result{extraCount === 1 ? '' : 's'}
            </p>
          )}
        </div>

        {/* Compact Medal & Result Tally */}
        <div className="mt-4 flex items-center justify-between border-t border-[#ECE7DA] pt-3 text-xs tabular-nums">
          <div className="flex items-center gap-3 text-[#5A7067]">
            <MedalStat label="1st" count={s.gold} accent="text-[#9A6918]" />
            <span aria-hidden="true" className="text-[#DDD6C6]">/</span>
            <MedalStat label="2nd" count={s.silver} accent="text-[#475569]" />
            <span aria-hidden="true" className="text-[#DDD6C6]">/</span>
            <MedalStat label="3rd" count={s.bronze} accent="text-[#9A4A1C]" />
          </div>
          <span className="text-[11px] font-medium text-[#637A71]">
            {s.achievements.length} {s.achievements.length === 1 ? 'award' : 'awards'}
          </span>
        </div>
      </Link>

      {/* Action Bar */}
      <div className="flex items-center justify-between border-t border-[#ECE7DA] bg-[#F7F4EC]/75 px-5 py-2.5">
        {onOpenVictoryCard ? (
          <button
            type="button"
            onClick={() => onOpenVictoryCard(s)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#0A4633] transition-colors hover:text-[#9A6918] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A4633]"
          >
            <Award className="h-3.5 w-3.5 text-[#C69334]" />
            Victory Card
          </button>
        ) : (
          <span className="text-[11px] font-medium text-[#667D74]">NIICS Achiever</span>
        )}
        <Link
          to="/achievers/$chessNo"
          params={{ chessNo: s.student.chessNo }}
          className="inline-flex items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-[#4E665D] transition-colors hover:text-[#0A4633]"
        >
          View Profile
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

function MedalStat({ label, count, accent }: { label: string; count: number; accent: string }) {
  return (
    <span className={count > 0 ? `font-semibold ${accent}` : 'text-[#97A6A0]'}>
      {count} <span className="font-normal opacity-80">{label}</span>
    </span>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#D8D2C2] bg-[#FDFCF9] px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3F0E8] text-2xl">🔍</div>
      <h3 className="font-display text-lg font-bold text-[#0A4633]">{title}</h3>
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
