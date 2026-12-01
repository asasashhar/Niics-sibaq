import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/start';
import type { Hero, HeroImage, Position, ProgramType, Showcase } from './types';

const one = (v: string | string[] | null | undefined) => (Array.isArray(v) ? v[0] ?? null : v ?? null);

export const DEFAULT_HERO: Hero = {
  id: null,
  badgeText: '🏆 1st Position Overall',
  headline: 'Champions of the Darul Huda Intercollegiate Program',
  subheadline: 'Celebrating every NIICS student who carried our campus to the top.',
  ctaPrimaryText: 'Meet the Achievers',
  ctaSecondaryText: 'View Leaderboard',
  images: [],
};

function parseImages(json?: string): HeroImage[] {
  try {
    const v = JSON.parse(json || '[]');
    return Array.isArray(v) ? v.filter(i => i && typeof i.url === 'string').map(i => ({ url: i.url, caption: String(i.caption ?? '') })) : [];
  } catch {
    return [];
  }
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
      .map(p => ({ id: p.id, title: p.title ?? '', categoryId: one(p.category), programType: (p.programType ?? 'Stage') as ProgramType }))
      .sort((a, b) => a.title.localeCompare(b.title)),
    achievements: achievements.records.map(a => ({
      id: a.id,
      studentId: one(a.student),
      programId: one(a.program),
      position: (a.position ?? 'A Grade') as Position,
      points: Number(a.points ?? 0),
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
        }
      : DEFAULT_HERO,
  };
}

export async function adminStatus(email: string | undefined) {
  const { records } = await zite.adminEmails.findAll({ limit: 500 });
  const list = records.map(r => (r.email ?? '').toLowerCase()).filter(Boolean);
  return { isAdmin: !!email && list.includes(email.toLowerCase()), hasAdmins: list.length > 0 };
}

export async function requireAdmin(email: string) {
  const { isAdmin } = await adminStatus(email);
  if (!isAdmin) throw new ZiteError('FORBIDDEN', 'You are not an admin of this portal.');
}
