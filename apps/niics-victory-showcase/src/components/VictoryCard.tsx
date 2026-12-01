import { forwardRef, useId, useRef, useState } from 'react';
import {
  BookOpen,
  Copy,
  Download,
  Feather,
  Loader2,
  Mic,
  Monitor,
  Music,
  Palette,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogTitle } from '@project/components/ui/dialog';
import type { StudentStats } from '../lib/showcase';
import type { Position, Program } from '../lib/types';

const PRESERVED_TOKENS = new Set([
  'URD',
  'ENG',
  'ARB',
  'HIN',
  'MAL',
  'NIICS',
  'GK',
  'IQ',
  'IT',
  'AI',
  'TV',
]);

const LOWER_WORDS = new Set(['of', 'in', 'on', 'the', 'and', 'for', 'to', 'al', 'e']);

/** Formats uppercase competition program titles into clean editorial title case while keeping language codes intact. */
export function formatProgramTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Program';
  // If already mixed-case (not shouting uppercase), preserve author casing
  const letters = trimmed.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 0 && letters !== letters.toUpperCase()) {
    return trimmed;
  }
  return trimmed
    .split(/\s+/)
    .map((word, idx) => {
      const clean = word.replace(/[^A-Za-z]/g, '');
      if (PRESERVED_TOKENS.has(clean.toUpperCase()) && clean.length >= 2) {
        return word.toUpperCase();
      }
      if (word.toUpperCase() === 'MR.') return 'Mr.';
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part, pIdx) => {
            const lower = part.toLowerCase();
            if (pIdx > 0 && LOWER_WORDS.has(lower)) return lower;
            return lower ? lower.charAt(0).toUpperCase() + lower.slice(1) : '';
          })
          .join('-');
      }
      const lower = word.toLowerCase();
      if (idx > 0 && LOWER_WORDS.has(lower)) return lower;
      return lower ? lower.charAt(0).toUpperCase() + lower.slice(1) : '';
    })
    .join(' ');
}

export function formatStudentName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Candidate';
  const letters = trimmed.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 0 && letters !== letters.toUpperCase()) {
    return trimmed;
  }
  return trimmed
    .split(/\s+/)
    .map(word => {
      if (word === '&' || word === '-') return word;
      if (/^[A-Z]{1,2}\.?$/.test(word)) return word;
      const lower = word.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function getResultBadgeText(position: Position, grade: string | null): string {
  if (position === '1st' || position === '2nd' || position === '3rd') {
    return position;
  }
  if (grade) return `${grade} Grade`;
  return position;
}

/** Rich metallic gold trophy SVG matching the reference card header & ribbon. */
export function GoldTrophySvg({ className = 'h-9 w-9' }: { className?: string }) {
  const uid = useId();
  const cupId = `${uid}-cup`;
  const baseId = `${uid}-base`;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={cupId} x1="12" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE79C" />
          <stop offset="38%" stopColor="#DEB149" />
          <stop offset="75%" stopColor="#B88326" />
          <stop offset="100%" stopColor="#F0CF77" />
        </linearGradient>
        <linearGradient id={baseId} x1="14" y1="34" x2="34" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6BC5A" />
          <stop offset="55%" stopColor="#B47F22" />
          <stop offset="100%" stopColor="#8C5E14" />
        </linearGradient>
      </defs>
      {/* Left handle */}
      <path
        d="M14 11H8.5C7.7 11 7 11.7 7 12.5V15.5C7 20.5 10.6 24.4 15.2 25"
        stroke={`url(#${cupId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Right handle */}
      <path
        d="M34 11H39.5C40.3 11 41 11.7 41 12.5V15.5C41 20.5 37.4 24.4 32.8 25"
        stroke={`url(#${cupId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Cup body */}
      <path
        d="M13 8.5C13 7.7 13.7 7 14.5 7H33.5C34.3 7 35 7.7 35 8.5V18C35 24.4 30.1 29.5 24 29.5C17.9 29.5 13 24.4 13 18V8.5Z"
        fill={`url(#${cupId})`}
      />
      {/* Specular shine */}
      <path d="M17.5 11V18C17.5 21.4 19.6 24.2 22.3 25.4" stroke="#FFF6D1" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      {/* Rim */}
      <rect x="12" y="6.5" width="24" height="3.2" rx="1.6" fill="#F8E195" />
      {/* Stem */}
      <path d="M21 29H27L28 36H20L21 29Z" fill={`url(#${baseId})`} />
      {/* Base tiers */}
      <rect x="16" y="35.5" width="16" height="3.5" rx="1.5" fill={`url(#${cupId})`} />
      <rect x="13" y="39" width="22" height="4" rx="1.8" fill={`url(#${baseId})`} />
    </svg>
  );
}

/** Metallic medal with ribbon SVG for achievement result pills and cards. */
export function MedalSvg({ position, className = 'h-6 w-6' }: { position: Position; className?: string }) {
  const uid = useId();
  const discId = `${uid}-disc`;
  const palette =
    position === '1st'
      ? { top: '#FCE694', mid: '#DFAF43', dark: '#A6731A', ring: '#FFF5C4', label: '1', ribbonA: '#E27A3F', ribbonB: '#C74B2C' }
      : position === '2nd'
        ? { top: '#F8FAFC', mid: '#CBD5E1', dark: '#64748B', ring: '#FFFFFF', label: '2', ribbonA: '#5484A8', ribbonB: '#355D7C' }
        : position === '3rd'
          ? { top: '#FED7AA', mid: '#D98245', dark: '#8A4416', ring: '#FFEDD5', label: '3', ribbonA: '#B8663B', ribbonB: '#8C4321' }
          : { top: '#A7F3D0', mid: '#1E8A63', dark: '#0A4633', ring: '#ECFDF5', label: '★', ribbonA: '#D4A94E', ribbonB: '#A67B25' };

  return (
    <svg viewBox="0 0 32 36" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={discId} x1="6" y1="12" x2="26" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="52%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
      </defs>
      {/* V-ribbon */}
      <path d="M8 2H14.5L17.5 14H12L8 2Z" fill={palette.ribbonA} />
      <path d="M24 2H17.5L14.5 14H20L24 2Z" fill={palette.ribbonB} />
      {/* Medal clasp */}
      <rect x="13" y="12" width="6" height="2.8" rx="1" fill={palette.mid} />
      {/* Outer coin */}
      <circle cx="16" cy="23.5" r="9.5" fill={`url(#${discId})`} stroke={palette.dark} strokeWidth="0.9" />
      {/* Inner rim */}
      <circle cx="16" cy="23.5" r="7.2" stroke={palette.ring} strokeWidth="1" opacity="0.85" />
      {/* Rank numeral or star */}
      <text
        x="16"
        y="27"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="800"
        fontFamily="Georgia, serif"
        fill={position === '1st' || position === '2nd' || position === '3rd' ? '#5C3A08' : '#FFFFFF'}
      >
        {palette.label}
      </text>
    </svg>
  );
}

/** Symmetrical golden laurel wreath + bottom center star framing the avatar. */
function LaurelWreathSvg({ faded = false, className }: { faded?: boolean; className?: string }) {
  const uid = useId();
  const stemId = `${uid}-stem`;
  const leafAId = `${uid}-leaf-a`;
  const leafBId = `${uid}-leaf-b`;
  const starId = `${uid}-star`;

  const leafPairs = [
    { x: 35, y: 120, r: -72, s: 0.92 },
    { x: 25, y: 103, r: -60, s: 0.98 },
    { x: 18, y: 84, r: -44, s: 1.0 },
    { x: 16, y: 64, r: -26, s: 0.98 },
    { x: 19, y: 45, r: -10, s: 0.94 },
    { x: 27, y: 28, r: 8, s: 0.86 },
    { x: 39, y: 15, r: 28, s: 0.76 },
  ];

  const renderBranch = (mirror: boolean) => (
    <g transform={mirror ? 'translate(220, 0) scale(-1, 1)' : undefined}>
      {/* Curved stem */}
      <path
        d="M 88 136 C 46 128, 18 96, 17 58 C 17 34, 28 18, 44 9"
        stroke={faded ? '#0A4633' : `url(#${stemId})`}
        strokeWidth={faded ? '1.8' : '2.2'}
        strokeLinecap="round"
        fill="none"
      />
      {/* Paired outer & inner laurel leaves */}
      {leafPairs.map((p, i) => (
        <g key={i} transform={`translate(${p.x}, ${p.y}) rotate(${p.r}) scale(${p.s})`}>
          {/* Outer leaf */}
          <path
            d="M 0 0 C -8 -6, -11 -16, -2 -22 C 3 -15, 4 -6, 0 0 Z"
            fill={faded ? '#0A4633' : `url(#${leafAId})`}
          />
          {/* Inner leaf */}
          <path
            d="M 1 2 C 9 -3, 14 -12, 8 -20 C 1 -15, -1 -6, 1 2 Z"
            fill={faded ? '#0A4633' : `url(#${leafBId})`}
          />
        </g>
      ))}
      {/* Lower tail leaves near bottom star */}
      <g transform="translate(56, 132) rotate(-84) scale(0.9)">
        <path d="M 0 0 C -7 -5, -10 -15, -1 -20 C 4 -13, 4 -5, 0 0 Z" fill={faded ? '#0A4633' : `url(#${leafAId})`} />
        <path d="M 1 2 C 8 -2, 13 -11, 7 -18 C 1 -14, -1 -5, 1 2 Z" fill={faded ? '#0A4633' : `url(#${leafBId})`} />
      </g>
      <g transform="translate(76, 138) rotate(-96) scale(0.8)">
        <path d="M 0 0 C -6 -5, -9 -14, -1 -19 C 3 -12, 3 -5, 0 0 Z" fill={faded ? '#0A4633' : `url(#${leafBId})`} />
      </g>
    </g>
  );

  return (
    <svg viewBox="0 0 220 156" fill="none" className={className} aria-hidden="true">
      {!faded && (
        <defs>
          <linearGradient id={stemId} x1="15" y1="10" x2="110" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5DE93" />
            <stop offset="50%" stopColor="#D19E3D" />
            <stop offset="100%" stopColor="#9E6E1D" />
          </linearGradient>
          <linearGradient id={leafAId} x1="-10" y1="-22" x2="4" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FAF0BE" />
            <stop offset="48%" stopColor="#D7A748" />
            <stop offset="100%" stopColor="#A67521" />
          </linearGradient>
          <linearGradient id={leafBId} x1="0" y1="-20" x2="12" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0D17B" />
            <stop offset="60%" stopColor="#C59133" />
            <stop offset="100%" stopColor="#8F6014" />
          </linearGradient>
          <linearGradient id={starId} x1="100" y1="126" x2="120" y2="152" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBE89E" />
            <stop offset="55%" stopColor="#D3A03E" />
            <stop offset="100%" stopColor="#9A6918" />
          </linearGradient>
        </defs>
      )}
      {renderBranch(false)}
      {renderBranch(true)}
      {!faded && (
        <path
          d="M110 128L113.1 134.8L120.5 135.6L114.9 140.6L116.5 148L110 144.2L103.5 148L105.1 140.6L99.5 135.6L106.9 134.8L110 128Z"
          fill={`url(#${starId})`}
          stroke="#9B6B19"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** Bottom flowing emerald & brushed gold corner waves matching the reference card. */
function BottomCornerWavesSvg() {
  const uid = useId();
  const goldLId = `${uid}-gold-l`;
  const goldRId = `${uid}-gold-r`;
  const emeraldId = `${uid}-emerald`;
  return (
    <svg
      viewBox="0 0 440 72"
      fill="none"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldLId} x1="0" y1="22" x2="155" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DFB454" />
          <stop offset="50%" stopColor="#F4DC94" />
          <stop offset="100%" stopColor="#B88426" />
        </linearGradient>
        <linearGradient id={goldRId} x1="440" y1="22" x2="285" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DFB454" />
          <stop offset="50%" stopColor="#F4DC94" />
          <stop offset="100%" stopColor="#B88426" />
        </linearGradient>
        <linearGradient id={emeraldId} x1="0" y1="30" x2="0" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#125B42" />
          <stop offset="100%" stopColor="#073425" />
        </linearGradient>
      </defs>
      {/* Subtle soft sage mist behind right corner */}
      <path d="M 330 72 C 370 52, 412 24, 440 4 L 440 72 Z" fill="#DDEBE3" opacity="0.55" />
      {/* Left gold ribbon */}
      <path d="M 0 22 C 36 28, 72 56, 134 72 L 0 72 Z" fill={`url(#${goldLId})`} />
      {/* Left deep emerald curve */}
      <path d="M 0 32 C 38 38, 74 62, 126 72 L 0 72 Z" fill={`url(#${emeraldId})`} />
      {/* Left inner emerald highlight line */}
      <path d="M 0 46 C 34 52, 62 64, 98 72 L 0 72 Z" fill="#0B4734" opacity="0.7" />

      {/* Right gold ribbon */}
      <path d="M 440 28 C 402 32, 366 56, 304 72 L 440 72 Z" fill={`url(#${goldRId})`} />
      {/* Right deep emerald curve */}
      <path d="M 440 38 C 404 42, 368 62, 316 72 L 440 72 Z" fill={`url(#${emeraldId})`} />
    </svg>
  );
}

/** Chooses a domain-authentic icon based on program title and program type. */
export function ProgramTypeIcon({
  title,
  type,
  className = 'h-4 w-4',
}: {
  title?: string;
  type?: Program['programType'];
  className?: string;
}) {
  const t = (title ?? '').toLowerCase();
  if (/(qawwali|gazal|ghazal|song|music|burda|madh|nasheed|singing|mappilappattu|sada-e-iqbal|ṣada)/.test(t)) {
    return <Music className={className} />;
  }
  if (/(poem|essay|story|writing|abstract|letter|caption|dictionary|tazmeen|tahleel|paragraph)/.test(t)) {
    return <Feather className={className} />;
  }
  if (/(speech|talk|khutbah|khuṭbah|lecturing|interview|narration|taqreer|debate|lengua|translator|arabi|english)/.test(t)) {
    return <Mic className={className} />;
  }
  if (/(drawing|art|caricature|design|poster|pixel|painting|calligraphy)/.test(t)) {
    return <Palette className={className} />;
  }
  if (/(video|digital|typing|tabloid|web|tech)/.test(t)) {
    return <Monitor className={className} />;
  }
  if (/(quiz|quest|quran|qurʾān|fiqh|faqīh|memory|aptitude|vocabulary|spelling|shikaku)/.test(t)) {
    return <BookOpen className={className} />;
  }
  if (type === 'Group') return <Users className={className} />;
  if (type === 'Off-Stage') return <Feather className={className} />;
  return <Mic className={className} />;
}

export type VictoryCardProps = {
  s: StudentStats;
  programById: Map<string, Program>;
  bannerText?: string;
  onClose?: () => void;
  onCopy?: () => void;
  onShare?: () => void;
  onDownload?: () => void;
  downloading?: boolean;
};

export const VictoryCard = forwardRef<HTMLDivElement, VictoryCardProps>(function VictoryCard(
  {
    s,
    programById,
    bannerText = '1st Position Overall',
    onClose,
    onCopy,
    onShare,
    onDownload,
    downloading = false,
  },
  ref,
) {
  const displayName = formatStudentName(s.student.fullName);
  const initials = displayName
    .split(/\s+/)
    .filter(w => w && w !== '&' && w !== '-')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('');

  const topAchievements = s.achievements.slice(0, 4);
  const remainingCount = Math.max(0, s.achievements.length - topAchievements.length);

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[28px] border border-[#E6E0D3] bg-gradient-to-b from-[#FCFAF5] via-[#F9F6EE] to-[#F3F0E7] text-[#0A4633] shadow-[0_24px_64px_-20px_rgba(10,70,51,0.28)]"
    >
      {/* Subtle diagonal satin light sheen & corner mist */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 88% 12%, rgba(255,255,255,0.85) 0%, transparent 45%), radial-gradient(circle at 12% 72%, rgba(214,232,221,0.35) 0%, transparent 52%), radial-gradient(circle at 92% 78%, rgba(214,232,221,0.45) 0%, transparent 48%)',
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 px-6 pb-4 pt-6 sm:px-9">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <GoldTrophySvg className="h-11 w-11 shrink-0 drop-shadow-[0_3px_6px_rgba(166,115,26,0.28)]" />
            <div className="leading-tight">
              <p className="font-display text-[22px] tracking-tight text-[#0A4633] sm:text-[24px]">
                <span className="font-bold">Shareable</span>{' '}
                <span className="font-normal">Victory Card</span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#4A6158] sm:text-[13px]">
                Celebrate your achievement
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              data-export-hide="true"
              aria-label="Close victory card"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D7DDD8] bg-white/85 text-[#0A4633] transition-colors hover:bg-[#E8F2EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A4633]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {/* Golden hairline divider */}
        <div className="mt-4 h-px w-full bg-gradient-to-r from-[#D4A94E]/15 via-[#D4A94E]/65 to-[#D4A94E]/15" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-9 pt-1 sm:px-9">
        {/* Centerpiece Laurel Wreath & Monogram */}
        <div className="relative mx-auto flex h-[164px] w-full max-w-[350px] items-center justify-center">
          {/* Soft ghost background sprigs flanking the wreath */}
          <LaurelWreathSvg
            faded
            className="pointer-events-none absolute inset-x-0 top-3 mx-auto h-[144px] w-[335px] opacity-[0.06]"
          />
          {/* Primary Metallic Golden Laurel Wreath */}
          <LaurelWreathSvg className="pointer-events-none absolute inset-0 mx-auto h-[164px] w-[232px] drop-shadow-[0_2px_4px_rgba(166,115,26,0.22)]" />

          {/* Central Circular Monogram or Student Photo */}
          <div className="relative -mt-4 flex h-[112px] w-[112px] items-center justify-center rounded-full bg-gradient-to-b from-[#F5F8F5] to-[#EAEFE9] p-[3px] shadow-[0_8px_22px_-8px_rgba(10,70,51,0.22)] ring-[2.5px] ring-[#D6AC52]">
            {s.student.photoUrl ? (
              <img
                src={s.student.photoUrl}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                alt={displayName}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full border border-[#FBF9F2] bg-gradient-to-b from-[#F6F9F6] to-[#EBF2EC] font-display text-[38px] font-bold tracking-tight text-[#0A4633]">
                {initials || '?'}
              </span>
            )}
          </div>
        </div>

        {/* Chess No + Student Name */}
        <p className="mt-1 text-center text-sm font-bold tracking-wider tabular-nums text-[#154D3A] sm:text-base">
          #{s.student.chessNo}
        </p>
        <h3 className="mt-0.5 text-center font-display text-[28px] font-extrabold leading-tight text-balance text-[#09422F] sm:text-[34px]">
          {displayName}
        </h3>

        {/* Class & Category Capsule flanked by delicate gold hairlines */}
        <div className="mt-3 flex items-center justify-center gap-3">
          <div className="flex flex-1 items-center justify-end">
            <span className="h-px w-full max-w-[108px] bg-gradient-to-r from-transparent to-[#D4A94E]/75" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D4A94E]" />
          </div>
          <span className="inline-flex max-w-[78%] items-center justify-center truncate rounded-full border border-[#C3DBCD] bg-[#E1EFE7] px-5 py-1.5 font-display text-[13px] font-semibold text-[#0C4633] sm:text-[14px]">
            {s.className} · {s.categoryName}
          </span>
          <div className="flex flex-1 items-center justify-start">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D4A94E]" />
            <span className="h-px w-full max-w-[108px] bg-gradient-to-l from-transparent to-[#D4A94E]/75" />
          </div>
        </div>

        {/* Ornate Pointed Deep Emerald & Gold Overall Banner */}
        <div className="relative mx-auto mt-4 flex h-[52px] w-full max-w-[420px] items-center justify-center">
          <svg
            viewBox="0 0 340 48"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_6px_14px_rgba(8,58,41,0.24)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="niics-ribbon-fill" x1="170" y1="2" x2="170" y2="46" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0E553E" />
                <stop offset="50%" stopColor="#0A4532" />
                <stop offset="100%" stopColor="#063324" />
              </linearGradient>
              <linearGradient id="niics-ribbon-stroke" x1="8" y1="24" x2="332" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E6C36B" />
                <stop offset="50%" stopColor="#C99634" />
                <stop offset="100%" stopColor="#E6C36B" />
              </linearGradient>
            </defs>
            <path
              d="M 6 24 C 24 21, 30 6, 54 5 L 286 5 C 310 6, 316 21, 334 24 C 316 27, 310 42, 286 43 L 54 43 C 30 42, 24 27, 6 24 Z"
              fill="url(#niics-ribbon-fill)"
              stroke="url(#niics-ribbon-stroke)"
              strokeWidth="1.6"
            />
          </svg>
          <div className="relative z-10 flex items-center gap-2.5 px-8 text-white">
            <GoldTrophySvg className="h-6 w-6 shrink-0" />
            <span className="whitespace-nowrap font-display text-[18px] font-bold tracking-wide text-[#FDFBF4] sm:text-[19px]">
              {bannerText}
            </span>
          </div>
        </div>

        {/* Achievement Cards List */}
        <div className="mt-5 space-y-3">
          {topAchievements.map(a => {
            const p = programById.get(a.programId ?? '');
            const programLabel = formatProgramTitle(p?.title ?? 'Program');
            return (
              <div
                key={a.id}
                className="flex items-center gap-3.5 rounded-2xl border border-[#ECE8DE] bg-white/95 px-4 py-3 shadow-[0_6px_20px_-8px_rgba(10,70,51,0.14)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E3F0E8] text-[#0A4633]">
                  <ProgramTypeIcon title={p?.title} type={p?.programType} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 truncate font-display text-[16px] font-semibold text-[#0B4633]">
                  {programLabel}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#CCE0D4] bg-[#E3F0E8] px-3.5 py-1.5 text-[13px] font-bold tabular-nums text-[#0B4633]">
                  <MedalSvg position={a.position} className="h-5 w-5 shrink-0" />
                  <span className="whitespace-nowrap">{getResultBadgeText(a.position, a.grade)}</span>
                </span>
              </div>
            );
          })}
          {remainingCount > 0 && (
            <p className="pt-0.5 text-center text-xs font-medium text-[#466358]">
              +{remainingCount} more achievement{remainingCount === 1 ? '' : 's'} · {s.points} pts total
            </p>
          )}
        </div>

        {/* Gold Diamond Divider & Institution Caption */}
        <div className="mt-5 flex items-center justify-center gap-3 px-4">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4A94E]/60 to-[#D4A94E]" />
          <span className="h-2.5 w-2.5 rotate-45 bg-gradient-to-br from-[#ECCE7C] to-[#BC882B]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D4A94E]/60 to-[#D4A94E]" />
        </div>
        <p className="mt-2.5 text-center text-xs font-medium tracking-[0.14em] text-[#174C3A]">
          Darul Huda Intercollegiate Program
        </p>

        {/* Interactive Actions (hidden from exported PNG via data-export-hide) */}
        {(onCopy || onShare || onDownload) && (
          <div data-export-hide="true" className="relative z-20 mx-auto mt-5 max-w-[440px] space-y-2.5 px-2">
            <div className="grid grid-cols-2 gap-3.5">
              {onCopy && (
                <button
                  type="button"
                  onClick={onCopy}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#14553F] bg-white/90 px-5 text-sm font-semibold text-[#0A4633] transition-colors hover:bg-[#E7F2EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A4633]"
                >
                  <Copy className="h-4 w-4 shrink-0" />
                  Copy Link
                </button>
              )}
              {onShare && (
                <button
                  type="button"
                  onClick={onShare}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0A4633] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_-4px_rgba(10,70,51,0.4)] transition-colors hover:bg-[#073627] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A4633] focus-visible:ring-offset-2"
                >
                  <Share2 className="h-4 w-4 shrink-0" />
                  Share
                </button>
              )}
            </div>
            {onDownload && (
              <div className="flex justify-center pt-0.5">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={onDownload}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#0E4A36] transition-colors hover:bg-[#0A4633]/10 disabled:opacity-60"
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  {downloading ? 'Preparing PNG…' : 'Download Victory Card PNG'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Emerald & Brushed Gold Corner Waves */}
      <BottomCornerWavesSvg />
    </div>
  );
});

/** Reusable Shareable Victory Card Modal for both Achiever profiles and the Achievers directory. */
export function ShareVictoryDialog({
  s,
  open,
  onOpenChange,
  programById,
}: {
  s: StudentStats | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  programById: Map<string, Program>;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  if (!s) return null;

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/achievers/${encodeURIComponent(s.student.chessNo)}`;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      toast.success('Victory card link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const share = async () => {
    const url = getShareUrl();
    if (navigator.share) {
      await navigator
        .share({
          title: `${formatStudentName(s.student.fullName)} · NIICS Victory Card`,
          text: `Celebrating ${formatStudentName(s.student.fullName)} (#${s.student.chessNo}) — NIICS 1st Position Overall`,
          url,
        })
        .catch(() => {});
    } else {
      await copy();
    }
  };

  const download = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        filter: node => !(node instanceof HTMLElement && node.dataset?.exportHide === 'true'),
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `NIICS-${s.student.chessNo}-victory-card.png`;
      a.click();
      toast.success('Victory Card PNG downloaded');
    } catch {
      toast.error('Could not create the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95vh] w-[95vw] max-w-[580px] overflow-y-auto border-0 bg-transparent p-2 shadow-none sm:max-w-[580px] [&>button]:hidden">
        <DialogTitle className="sr-only">Shareable Victory Card for {s.student.fullName}</DialogTitle>
        <VictoryCard
          ref={cardRef}
          s={s}
          programById={programById}
          onClose={() => onOpenChange(false)}
          onCopy={copy}
          onShare={share}
          onDownload={download}
          downloading={busy}
        />
      </DialogContent>
    </Dialog>
  );
}
