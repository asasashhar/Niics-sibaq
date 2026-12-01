export type Position = '1st' | '2nd' | '3rd' | 'A Grade' | 'B Grade' | 'C Grade';
export type Grade = 'A' | 'B' | 'C';
export const GRADES: Grade[] = ['A', 'B', 'C'];
export const PLACES = ['1st', '2nd', '3rd'] as const;
export const PLACE_POINTS: Record<string, number> = { '1st': 10, '2nd': 7, '3rd': 5 };
export const GRADE_POINTS: Record<Grade, number> = { A: 5, B: 3, C: 1 };
export type ProgramType = 'Stage' | 'Off-Stage' | 'Group';

export const POSITIONS: Position[] = ['1st', '2nd', '3rd', 'A Grade', 'B Grade', 'C Grade'];
export const PROGRAM_TYPES: ProgramType[] = ['Stage', 'Off-Stage', 'Group'];
export const DEFAULT_POINTS: Record<Position, number> = { '1st': 10, '2nd': 7, '3rd': 5, 'A Grade': 3, 'B Grade': 1, 'C Grade': 0 };

export type Category = { id: string; name: string; description: string; displayOrder: number };
export type ClassItem = { id: string; name: string; categoryId: string | null };
export type Student = { id: string; chessNo: string; fullName: string; classId: string | null; photoUrl: string | null };
export type Program = { id: string; title: string; categoryId: string | null; programType: ProgramType };
export type Achievement = {
  id: string;
  studentId: string | null;
  programId: string | null;
  position: Position;
  grade: Grade | null;
  points: number;
  createdAt: string;
};
export type HeroImage = { url: string; caption: string };
export type Hero = {
  id: string | null;
  badgeText: string;
  headline: string;
  subheadline: string;
  ctaPrimaryText: string;
  ctaSecondaryText: string;
  images: HeroImage[];
  trophyImageUrl: string | null;
  trophyCaption: string;
};

export type Showcase = {
  categories: Category[];
  classes: ClassItem[];
  students: Student[];
  programs: Program[];
  achievements: Achievement[];
  hero: Hero;
};
