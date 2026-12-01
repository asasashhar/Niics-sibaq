import { forwardRef } from 'react';
import { Crown, Mic, PenTool, Star, Trophy, Users, Wheat } from 'lucide-react';
import type { StudentStats } from '../lib/showcase';
import type { Program } from '../lib/types';

const resultLabel = (position: string, grade: string | null) =>
  position.endsWith('Grade') ? position : grade ? `${position} · ${grade}` : position;

function Mosque({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 70" className={className} fill="currentColor" aria-hidden>
      <rect x="40" y="25" width="6" height="45" /><path d="M43 12 l4 13 h-8z" />
      <rect x="254" y="25" width="6" height="45" /><path d="M257 12 l4 13 h-8z" />
      <rect x="92" y="35" width="5" height="35" /><rect x="203" y="35" width="5" height="35" />
      <path d="M150 8 c-30 8 -40 30 -40 42 h80 c0 -12 -10 -34 -40 -42z" />
      <rect x="105" y="48" width="90" height="22" />
      <path d="M115 50 c-10 2 -15 10 -15 14 h30 c0 -4 -5 -12 -15 -14z" />
      <path d="M185 50 c-10 2 -15 10 -15 14 h30 c0 -4 -5 -12 -15 -14z" />
      <rect x="148" y="0" width="4" height="9" />
    </svg>
  );
}

function ProgramIcon({ type }: { type?: Program['programType'] }) {
  const I = type === 'Group' ? Users : type === 'Off-Stage' ? PenTool : Mic;
  return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-primary"><I className="h-4 w-4" /></span>;
}

type Props = { s: StudentStats; programById: Map<string, Program> };

export const VictoryCard = forwardRef<HTMLDivElement, Props>(function VictoryCard({ s, programById }, ref) {
  const initials = s.student.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
  return (
    <div ref={ref} className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-primary via-primary/85 to-[hsl(45_40%_95%)] text-white shadow-2xl">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border-[6px] border-gold/70" />
      <div className="relative px-6 pb-0 pt-6">
        <div className="flex items-center gap-2 text-sm font-semibold"><Trophy className="h-5 w-5 text-gold" /> NIICS · 1st Position Overall</div>
        <div className="mt-1 h-px w-32 bg-gradient-to-r from-gold to-transparent" />

        <div className="relative mx-auto mt-5 flex h-36 w-44 items-center justify-center">
          <Wheat className="absolute left-0 top-4 h-28 w-16 -rotate-[25deg] text-gold" strokeWidth={1.5} />
          <Wheat className="absolute right-0 top-4 h-28 w-16 rotate-[25deg] scale-x-[-1] text-gold" strokeWidth={1.5} />
          {s.student.photoUrl ? (
            <img src={s.student.photoUrl} crossOrigin="anonymous" alt="" className="h-28 w-28 rounded-full border-4 border-[hsl(45_60%_90%)] object-cover shadow-[0_0_30px_hsl(45_80%_60%/0.6)]" />
          ) : (
            <span className="flex h-28 w-28 items-center justify-center rounded-full bg-[hsl(45_50%_94%)] font-display text-4xl font-extrabold text-primary shadow-[0_0_30px_hsl(45_80%_60%/0.6)]">{initials || '?'}</span>
          )}
          <Star className="absolute bottom-0 h-5 w-5 fill-gold text-gold" />
        </div>

        <div className="mt-2 flex items-center justify-center gap-3 text-sm tracking-widest opacity-90">
          <span className="h-px w-12 bg-white/50" />#{s.student.chessNo}<span className="h-px w-12 bg-white/50" />
        </div>
        <h3 className="mt-1 text-center font-display text-3xl font-extrabold leading-tight">{s.student.fullName}</h3>
        <p className="mt-1 text-center text-sm tracking-[0.15em] opacity-90">{s.className} • {s.categoryName}</p>

        <div className="mt-5 space-y-2">
          {s.achievements.slice(0, 4).map(a => {
            const p = programById.get(a.programId ?? '');
            const isFirst = a.position === '1st';
            return (
              <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-white/40 bg-white/45 px-3 py-2 text-foreground backdrop-blur">
                <ProgramIcon type={p?.programType} />
                <span className="flex-1 truncate text-sm font-semibold">{p?.title ?? 'Program'}</span>
                <span className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                  {isFirst && <Crown className="h-3.5 w-3.5 fill-gold text-gold" />}{resultLabel(a.position, a.grade)}
                </span>
              </div>
            );
          })}
          {s.achievements.length > 4 && <p className="text-center text-xs text-primary">+{s.achievements.length - 4} more results</p>}
        </div>

        <div className="mt-5 flex items-center gap-3 text-primary">
          <span className="h-px flex-1 bg-primary/40" /><Star className="h-4 w-4" /><span className="h-px flex-1 bg-primary/40" />
        </div>
        <p className="mt-2 text-center text-xs tracking-[0.2em] text-primary">Darul Huda Intercollegiate Program</p>
      </div>
      <div className="relative mt-3 h-20">
        <Mosque className="absolute inset-x-0 bottom-3 mx-auto h-14 w-64 text-primary/70" />
        <div className="absolute inset-x-0 bottom-0 h-5 rounded-t-[50%] border-t-2 border-gold bg-primary" />
      </div>
    </div>
  );
});
