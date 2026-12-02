import { zite } from 'zitejs/db';
import type { Grade, Hero, HeroImage, Position, ProgramType, Showcase } from './types';

const one = (v: string | string[] | null | undefined) => (Array.isArray(v) ? v[0] ?? null : v ?? null);

export const DEFAULT_HERO: Hero = {
  id: null,
  badgeText: '1st Position Overall · Darul Huda Intercollegiate Program',
  headline: 'NIICS Clinches 1st Position Overall',
  subheadline: 'Celebrating every NIICS student who carried our campus to the top.',
  ctaPrimaryText: 'Meet the Achievers',
  ctaSecondaryText: 'View Leaderboard',
  images: [],
  trophyImageUrl: null,
  trophyCaption: 'Overall Championship Trophy · 1st Position',
};

function parseImages(json?: string): HeroImage[] {
  try {
    const v = JSON.parse(json || '[]');
    return Array.isArray(v) ? v.filter(i => i && typeof i.url === 'string').map(i => ({ url: i.url, caption: String(i.caption ?? '') })) : [];
  } catch {
    return [];
  }
}

function parseMemberIds(json?: string | null): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
  } catch {
    return [];
  }
}

function normalizeProgramType(raw?: string | null): ProgramType {
  return raw === 'Group' ? 'Group' : 'Single';
}

export async function loadShowcase(): Promise<Showcase> {
  const [cats, classes, students, programs, achievements, hero] = await Promise.all([
    zite.categories.findAll({ limit: 2000 }),
    zite.classes.findAll({ limit: 2000 }),
    zite.students.findAll({ limit: 2000 }),
    zite.programs.findAll({ limit: 2000 }),
    zite.achievements.findAll({ limit: 2000 }),
    zite.heroSettings.findOne({}),
  ]);
  return {
    categories: cats.records
      .map(c => ({ id: c.id, name: c.name ?? '', description: c.description ?? '', displayOrder: Number(c.displayOrder ?? 0) }))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)),
    classes: classes.records
      .map(c => ({ id: c.id, name: c.name ?? '', categoryId: one(c.category) }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    students: students.records.map(s => ({
      id: s.id,
      chessNo: s.chessNo ?? '',
      fullName: s.fullName ?? '',
      classId: one(s.class),
      photoUrl: s.photoUrl || null,
    })),
    programs: programs.records
      .map(p => ({ id: p.id, title: p.title ?? '', categoryId: one(p.category), programType: normalizeProgramType(p.programType) }))
      .sort((a, b) => a.title.localeCompare(b.title)),
    achievements: achievements.records.map(a => ({
      id: a.id,
      studentId: one(a.student),
      programId: one(a.program),
      position: (a.position ?? 'A Grade') as Position,
      grade: ((a as { grade?: string }).grade || (a.position?.endsWith(' Grade') ? a.position[0] : null)) as Grade | null,
      points: Number(a.points ?? 0),
      memberIds: parseMemberIds(a.memberIdsJson),
      createdAt: String((a as { createdAt?: string }).createdAt ?? ''),
    })),
    hero: hero
      ? {
          id: hero.id,
          badgeText: hero.badgeText ?? '',
          headline: hero.headline ?? '',
          subheadline: hero.subheadline ?? '',
          ctaPrimaryText: hero.ctaPrimaryText ?? '',
          ctaSecondaryText: hero.ctaSecondaryText ?? '',
          images: parseImages(hero.heroImagesJson),
          trophyImageUrl: hero.trophyImageUrl || null,
          trophyCaption: hero.trophyCaption ?? '',
        }
      : DEFAULT_HERO,
  };
}

