import { z } from 'zod';
import { publicFn, signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { adminStatus, loadShowcase, requireAdmin } from './showcase.server';

const posEnum = z.enum(['1st', '2nd', '3rd', 'A Grade', 'B Grade']);
const typeEnum = z.enum(['Stage', 'Off-Stage', 'Group']);
const id = z.string().min(1);

export const getShowcase = publicFn({ method: 'GET', description: 'Loads all public showcase data' }).handler(async () =>
  loadShowcase(),
);

export const getAdminStatus = publicFn({ method: 'GET', description: 'Tells whether the signed-in user is an admin' }).handler(
  async ({ context }) => {
    if (!context.user) return { isAdmin: false, hasAdmins: true, email: null as string | null };
    return { ...(await adminStatus(context.user.email)), email: context.user.email };
  },
);

export const claimAdmin = signedInFn({ method: 'POST', description: 'Makes the first signed-in user the portal admin' }).handler(
  async ({ context }) => {
    const { hasAdmins } = await adminStatus(context.user.email);
    if (hasAdmins) throw new ZiteError('FORBIDDEN', 'An admin already exists. Ask them to add your email.');
    await zite.adminEmails.create({ record: { email: context.user.email } });
  },
);

// ---------- Categories ----------
export const saveCategory = signedInFn({ method: 'POST', description: 'Creates or updates a category' })
  .validator(z.object({ id: z.string().optional(), name: z.string().trim().min(1), description: z.string() }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    if (data.id) {
      await zite.categories.update({ id: data.id, record: { name: data.name, description: data.description } });
    } else {
      const { records } = await zite.categories.findAll({ limit: 2000 });
      const max = Math.max(0, ...records.map(r => Number(r.displayOrder ?? 0)));
      await zite.categories.create({ record: { name: data.name, description: data.description, displayOrder: max + 1 } });
    }
  });

export const deleteCategory = signedInFn({ method: 'POST', description: 'Deletes a category' })
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    await zite.categories.delete({ id: data.id });
  });

export const reorderCategories = signedInFn({ method: 'POST', description: 'Saves the display order of categories' })
  .validator(z.object({ ids: z.array(id) }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    await Promise.all(data.ids.map((cid, i) => zite.categories.update({ id: cid, record: { displayOrder: i + 1 } })));
  });

export const setCategoryClasses = signedInFn({ method: 'POST', description: 'Assigns a set of classes to a category' })
  .validator(z.object({ categoryId: id, classIds: z.array(id) }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { classes } = await loadShowcase();
    const wanted = new Set(data.classIds);
    const changes = classes.filter(c =>
      wanted.has(c.id) ? c.categoryId !== data.categoryId : c.categoryId === data.categoryId,
    );
    await Promise.all(
      changes.map(c =>
        zite.classes.update({ id: c.id, record: { category: wanted.has(c.id) ? [data.categoryId] : [] } }),
      ),
    );
  });

// ---------- Classes ----------
export const saveClass = signedInFn({ method: 'POST', description: 'Creates or updates a class' })
  .validator(z.object({ id: z.string().optional(), name: z.string().trim().min(1), categoryId: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const record = { name: data.name, category: data.categoryId ? [data.categoryId] : [] };
    if (data.id) await zite.classes.update({ id: data.id, record });
    else await zite.classes.create({ record });
  });

export const deleteClass = signedInFn({ method: 'POST', description: 'Deletes a class with no students' })
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { students } = await loadShowcase();
    if (students.some(s => s.classId === data.id))
      throw new ZiteError('CONFLICT', 'Move or delete the students in this class first.');
    await zite.classes.delete({ id: data.id });
  });

// ---------- Students ----------
const studentInput = z.object({
  id: z.string().optional(),
  chessNo: z.string().trim().min(1),
  fullName: z.string().trim().min(1),
  classId: z.string().nullable(),
  photoUrl: z.string().nullable(),
});

export const saveStudent = signedInFn({ method: 'POST', description: 'Creates or updates a student' })
  .validator(studentInput)
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const dup = await zite.students.findOne({ filters: { chessNo: data.chessNo } });
    if (dup && dup.id !== data.id) throw new ZiteError('CONFLICT', `Chess No. ${data.chessNo} is already used by ${dup.fullName}.`);
    const record = {
      chessNo: data.chessNo,
      fullName: data.fullName,
      class: data.classId ? [data.classId] : [],
      photoUrl: data.photoUrl || null,
    };
    if (data.id) await zite.students.update({ id: data.id, record });
    else await zite.students.create({ record });
  });

export const deleteStudent = signedInFn({ method: 'POST', description: 'Deletes a student and their achievements' })
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { achievements } = await loadShowcase();
    await Promise.all(achievements.filter(a => a.studentId === data.id).map(a => zite.achievements.delete({ id: a.id })));
    await zite.students.delete({ id: data.id });
  });

export const importStudents = signedInFn({ method: 'POST', description: 'Bulk imports students from CSV rows' })
  .validator(z.object({ rows: z.array(z.object({ chessNo: z.string(), fullName: z.string(), className: z.string() })).max(1000) }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { students, classes } = await loadShowcase();
    const taken = new Set(students.map(s => s.chessNo.toLowerCase()));
    const classByName = new Map(classes.map(c => [c.name.toLowerCase(), c.id]));
    const skipped: string[] = [];
    const records: { chessNo: string; fullName: string; class: string[] }[] = [];
    for (const r of data.rows) {
      const chess = r.chessNo.trim();
      const name = r.fullName.trim();
      if (!chess || !name) continue;
      if (taken.has(chess.toLowerCase())) {
        skipped.push(`#${chess} (duplicate)`);
        continue;
      }
      const classId = classByName.get(r.className.trim().toLowerCase());
      if (r.className.trim() && !classId) skipped.push(`#${chess} (unknown class "${r.className.trim()}")`);
      taken.add(chess.toLowerCase());
      records.push({ chessNo: chess, fullName: name, class: classId ? [classId] : [] });
    }
    for (let i = 0; i < records.length; i += 100) await zite.students.bulkCreate({ records: records.slice(i, i + 100) });
    return { added: records.length, skipped };
  });

// ---------- Programs ----------
export const saveProgram = signedInFn({ method: 'POST', description: 'Creates or updates a program' })
  .validator(z.object({ id: z.string().optional(), title: z.string().trim().min(1), categoryId: z.string().nullable(), programType: typeEnum }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const record = { title: data.title, category: data.categoryId ? [data.categoryId] : [], programType: data.programType };
    if (data.id) {
      await zite.programs.update({ id: data.id, record });
      return { id: data.id };
    }
    const created = await zite.programs.create({ record });
    return { id: created.id };
  });

export const deleteProgram = signedInFn({ method: 'POST', description: 'Deletes a program and its results' })
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { achievements } = await loadShowcase();
    await Promise.all(achievements.filter(a => a.programId === data.id).map(a => zite.achievements.delete({ id: a.id })));
    await zite.programs.delete({ id: data.id });
  });

// ---------- Achievements ----------
export const saveAchievement = signedInFn({ method: 'POST', description: 'Logs or updates an achievement' })
  .validator(z.object({ id: z.string().optional(), studentId: id, programId: id, position: posEnum, points: z.number().int().min(0) }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const [student, program] = await Promise.all([
      zite.students.findOne({ id: data.studentId }),
      zite.programs.findOne({ id: data.programId }),
    ]);
    if (!student || !program) throw new ZiteError('NOT_FOUND', 'Student or program not found.');
    const record = {
      label: `#${student.chessNo} · ${program.title}`,
      student: [data.studentId],
      program: [data.programId],
      position: data.position,
      points: data.points,
    };
    if (data.id) await zite.achievements.update({ id: data.id, record });
    else await zite.achievements.create({ record });
  });

export const deleteAchievement = signedInFn({ method: 'POST', description: 'Deletes an achievement' })
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    await zite.achievements.delete({ id: data.id });
  });

// ---------- Hero ----------
export const saveHero = signedInFn({ method: 'POST', description: 'Publishes the homepage hero section' })
  .validator(
    z.object({
      badgeText: z.string(),
      headline: z.string().trim().min(1),
      subheadline: z.string(),
      ctaPrimaryText: z.string(),
      ctaSecondaryText: z.string(),
      images: z.array(z.object({ url: z.string().url(), caption: z.string() })).max(10),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.user.email);
    const { images, ...rest } = data;
    const record = { ...rest, heroImagesJson: JSON.stringify(images) };
    const existing = await zite.heroSettings.findOne({});
    if (existing) await zite.heroSettings.update({ id: existing.id, record });
    else await zite.heroSettings.create({ record });
  });
