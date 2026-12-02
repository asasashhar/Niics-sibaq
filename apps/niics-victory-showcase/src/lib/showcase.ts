import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getAdminStatus, getShowcase } from './showcase.functions';
import type { Achievement, Position, Showcase, Student } from './types';

function isTransientFetchError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === 'TypeError' &&
    (msg.includes('failed to fetch') || msg.includes('load failed') || msg.includes('networkerror'))
  );
}

async function withFetchRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (typeof window === 'undefined' || !isTransientFetchError(err) || i === attempts - 1) {
        throw err;
      }
      await new Promise(resolve => setTimeout(resolve, 600 * (i + 1)));
    }
  }
  throw lastError;
}

export const showcaseQuery = queryOptions({
  queryKey: ['showcase'],
  queryFn: () => withFetchRetry(() => getShowcase()),
  retry: (count, err) => isTransientFetchError(err) && count < 2,
});

export const adminStatusQuery = queryOptions({
  queryKey: ['adminStatus'],
  queryFn: () => withFetchRetry(() => getAdminStatus()),
  retry: (count, err) => isTransientFetchError(err) && count < 2,
});

export const POSITION_RANK: Record<Position, number> = { '1st': 0, '2nd': 1, '3rd': 2, 'A Grade': 3, 'B Grade': 4, 'C Grade': 5 };

export type StudentStats = {
  student: Student;
  className: string;
  categoryName: string;
  categoryId: string | null;
  achievements: Achievement[];
  gold: number;
  silver: number;
  bronze: number;
  grades: number;
  points: number;
};

export function buildIndex(data: Showcase) {
  const classById = new Map(data.classes.map(c => [c.id, c]));
  const catById = new Map(data.categories.map(c => [c.id, c]));
  const programById = new Map(data.programs.map(p => [p.id, p]));
  const studentById = new Map(data.students.map(s => [s.id, s]));
  const byStudent = new Map<string, Achievement[]>();
  for (const a of data.achievements) {
    if (!a.studentId) continue;
    byStudent.set(a.studentId, [...(byStudent.get(a.studentId) ?? []), a]);
  }
  const stats: StudentStats[] = data.students.map(student => {
    const cls = student.classId ? classById.get(student.classId) : undefined;
    const cat = cls?.categoryId ? catById.get(cls.categoryId) : undefined;
    const achievements = (byStudent.get(student.id) ?? []).sort((a, b) => POSITION_RANK[a.position] - POSITION_RANK[b.position]);
    return {
      student,
      className: cls?.name ?? 'No class',
      categoryName: cat?.name ?? 'Unassigned',
      categoryId: cat?.id ?? null,
      achievements,
      gold: achievements.filter(a => a.position === '1st').length,
      silver: achievements.filter(a => a.position === '2nd').length,
      bronze: achievements.filter(a => a.position === '3rd').length,
      grades: achievements.filter(a => a.grade).length,
      points: achievements.reduce((s, a) => s + a.points, 0),
    };
  });
  const statsById = new Map(stats.map(s => [s.student.id, s]));
  return { classById, catById, programById, studentById, stats, statsById };
}

export const rankStats = (a: StudentStats, b: StudentStats) =>
  b.points - a.points || b.gold - a.gold || b.silver - a.silver || a.student.fullName.localeCompare(b.student.fullName);

export function useShowcase() {
  const { data } = useSuspenseQuery(showcaseQuery);
  return data;
}
