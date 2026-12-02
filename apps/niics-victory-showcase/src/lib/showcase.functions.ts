import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { loadShowcase } from './showcase.server';
import { changeCredentials, currentAdmin, login, logoutAdmin, requireAdmin } from './adminAuth.server';

const placeEnum = z.enum(['1st', '2nd', '3rd']);
const gradeEnum = z.enum(['A', 'B', 'C']);
const typeEnum = z.enum(['Single', 'Group']);
const id = z.string().min(1);

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;
const safeImageUrl = z
  .string()
  .trim()
  .max(4_500_000, 'Image is too large.')
  .refine(value => {
    if (SAFE_DATA_IMAGE_RE.test(value)) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Enter a valid http(s) image URL or upload a PNG/JPG/WebP image.');

export const getShowcase = publicFn({ method: 'GET', description: 'Loads all public showcase data' }).handler(async () =>
  loadShowcase(),
);

export const getAdminStatus = publicFn({ method: 'GET', description: 'Tells whether the visitor is logged in as admin' }).handler(
  async () => {
    const acc = await currentAdmin();
    return { isAdmin: !!acc, username: acc?.username ?? null };
  },
);

export const adminLogin = publicFn({ method: 'POST', description: 'Logs the admin in with username and password' })
  .validator(z.object({ username: z.string().min(1), password: z.string().min(1) }))
  .handler(async ({ data }) => login(data.username, data.password));

export const adminLogout = publicFn({ method: 'POST', description: 'Logs the admin out' }).handler(async () => logoutAdmin());

export const updateAdminCredentials = publicFn({ method: 'POST', description: 'Changes the admin username and password' })
  .validator(z.object({ currentPassword: z.string().min(1), username: z.string().trim().min(3), newPassword: z.string().min(6).optional() }))
  .handler(async ({ data }) => changeCredentials(data.currentPassword, data.username, data.newPassword));

// ---------- Categories ----------
export const saveCategory = publicFn({ method: 'POST', description: 'Creates or updates a category' })
  .validator(z.object({ id: z.string().optional(), name: z.string().trim().min(1), description: z.string() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    if (data.id) {
      await zite.categories.update({ id: data.id, record: { name: data.name, description: data.description } });
    } else {
      const { records } = await zite.categories.findAll({ limit: 2000 });
      const max = Math.max(0, ...records.map(r => Number(r.displayOrder ?? 0)));
      await zite.categories.create({ record: { name: data.name, description: data.description, displayOrder: max + 1 } });
    }
  });

export const deleteCategory = publicFn({ method: 'POST', description: 'Deletes a category' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { classes, programs } = await loadShowcase();
    await Promise.all([
      ...classes.filter(c => c.categoryId === data.id).map(c => zite.classes.update({ id: c.id, record: { category: [] } })),
      ...programs.filter(p => p.categoryId === data.id).map(p => zite.programs.update({ id: p.id, record: { category: [] } })),
    ]);
    await zite.categories.delete({ id: data.id });
  });

export const reorderCategories = publicFn({ method: 'POST', description: 'Saves the display order of categories' })
  .validator(z.object({ ids: z.array(id) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    await Promise.all(data.ids.map((cid, i) => zite.categories.update({ id: cid, record: { displayOrder: i + 1 } })));
  });

export const setCategoryClasses = publicFn({ method: 'POST', description: 'Assigns a set of classes to a category' })
  .validator(z.object({ categoryId: id, classIds: z.array(id) }))
  .handler(async ({ data }) => {
    await requireAdmin();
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
export const saveClass = publicFn({ method: 'POST', description: 'Creates or updates a class' })
  .validator(z.object({ id: z.string().optional(), name: z.string().trim().min(1), categoryId: z.string().nullable() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const record = { name: data.name, category: data.categoryId ? [data.categoryId] : [] };
    if (data.id) await zite.classes.update({ id: data.id, record });
    else await zite.classes.create({ record });
  });

export const deleteClass = publicFn({ method: 'POST', description: 'Deletes a class with no students' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin();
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
  photoUrl: safeImageUrl.nullable(),
});

export const saveStudent = publicFn({ method: 'POST', description: 'Creates or updates a student' })
  .validator(studentInput)
  .handler(async ({ data }) => {
    await requireAdmin();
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

export const deleteStudent = publicFn({ method: 'POST', description: 'Deletes a student and their achievements' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { achievements } = await loadShowcase();
    await Promise.all(achievements.filter(a => a.studentId === data.id).map(a => zite.achievements.delete({ id: a.id })));
    await zite.students.delete({ id: data.id });
  });

export const importStudents = publicFn({ method: 'POST', description: 'Bulk imports students from CSV rows' })
  .validator(z.object({ rows: z.array(z.object({ chessNo: z.string(), fullName: z.string(), className: z.string() })).max(1000) }))
  .handler(async ({ data }) => {
    await requireAdmin();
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
export const saveProgram = publicFn({ method: 'POST', description: 'Creates or updates a program' })
  .validator(z.object({ id: z.string().optional(), title: z.string().trim().min(1), categoryId: z.string().nullable(), programType: typeEnum }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const record = { title: data.title, category: data.categoryId ? [data.categoryId] : [], programType: data.programType };
    if (data.id) {
      await zite.programs.update({ id: data.id, record });
      return { id: data.id };
    }
    const created = await zite.programs.create({ record });
    return { id: created.id };
  });

export const deleteProgram = publicFn({ method: 'POST', description: 'Deletes a program and its results' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { achievements, students } = await loadShowcase();
    const removed = achievements.filter(a => a.programId === data.id);
    const remaining = achievements.filter(a => a.programId !== data.id);
    await Promise.all(removed.map(a => zite.achievements.delete({ id: a.id })));
    const studentById = new Map(students.map(s => [s.id, s]));
    const orphanTeamIds = new Set(
      removed
        .map(a => a.studentId)
        .filter((sid): sid is string => !!sid)
        .filter(sid => studentById.get(sid)?.chessNo.toUpperCase().startsWith('TEAM-'))
        .filter(sid => !remaining.some(a => a.studentId === sid)),
    );
    await Promise.all([...orphanTeamIds].map(sid => zite.students.delete({ id: sid })));
    await zite.programs.delete({ id: data.id });
  });

// ---------- Achievements ----------
export const saveAchievement = publicFn({ method: 'POST', description: 'Logs or updates a single program achievement' })
  .validator(z.object({ id: z.string().optional(), studentId: id, programId: id, place: placeEnum.nullable(), grade: gradeEnum.nullable(), points: z.number().int().min(0) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    if (!data.place && !data.grade) throw new ZiteError('BAD_REQUEST', 'Pick a position, a grade, or both.');
    const [student, program] = await Promise.all([
      zite.students.findOne({ id: data.studentId }),
      zite.programs.findOne({ id: data.programId }),
    ]);
    if (!student || !program) throw new ZiteError('NOT_FOUND', 'Student or program not found.');
    const record = {
      label: `#${student.chessNo} · ${program.title}`,
      student: [data.studentId],
      program: [data.programId],
      position: data.place ?? (`${data.grade} Grade` as const),
      grade: data.grade ?? undefined,
      points: data.points,
      memberIdsJson: null,
    };
    if (data.id) await zite.achievements.update({ id: data.id, record });
    else await zite.achievements.create({ record });
  });

export const saveGroupAchievement = publicFn({ method: 'POST', description: 'Logs or updates a group program achievement' })
  .validator(
    z.object({
      id: z.string().optional(),
      programId: id,
      teamName: z.string().trim().max(120).optional(),
      memberIds: z.array(id).max(30),
      extraMembers: z.string().trim().max(500).optional(),
      classId: z.string().nullable(),
      place: placeEnum.nullable(),
      grade: gradeEnum.nullable(),
      points: z.number().int().min(0),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    if (!data.place && !data.grade) throw new ZiteError('BAD_REQUEST', 'Pick a position, a grade, or both.');

    const uniqueMemberIds = [...new Set(data.memberIds)];
    const extraNames = (data.extraMembers ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    if (uniqueMemberIds.length === 0 && extraNames.length === 0 && !data.teamName?.trim()) {
      throw new ZiteError('BAD_REQUEST', 'Select at least one team member or enter a team name.');
    }

    const showcase = await loadShowcase();
    const program = showcase.programs.find(p => p.id === data.programId);
    if (!program) throw new ZiteError('NOT_FOUND', 'Program not found.');

    const studentById = new Map(showcase.students.map(s => [s.id, s]));
    const selectedStudents = uniqueMemberIds
      .map(sid => studentById.get(sid))
      .filter((s): s is NonNullable<typeof s> => !!s);

    const allMemberNames: string[] = [];
    const seenNames = new Set<string>();
    for (const name of [...selectedStudents.map(s => s.fullName), ...extraNames]) {
      const key = name.trim().toLowerCase();
      if (!key || seenNames.has(key)) continue;
      seenNames.add(key);
      allMemberNames.push(name.trim());
    }

    const baseName =
      data.teamName?.trim() ||
      (allMemberNames.length > 0 ? `${allMemberNames[0]} & Team` : `${program.title} Team`);
    const fullName = allMemberNames.length > 0 ? `${baseName} (${allMemberNames.join(', ')})` : baseName;

    const resolvedClassId =
      data.classId ||
      selectedStudents.find(s => s.classId)?.classId ||
      showcase.classes.find(c => c.categoryId && c.categoryId === program.categoryId)?.id ||
      null;

    const position = data.place ?? (`${data.grade} Grade` as const);
    const memberIdsJson = selectedStudents.length > 0 ? JSON.stringify(selectedStudents.map(s => s.id)) : null;

    let teamStudentId: string | null = null;
    let teamChessNo = '';

    if (data.id) {
      const existingAch = showcase.achievements.find(a => a.id === data.id);
      const existingStudent = existingAch?.studentId ? studentById.get(existingAch.studentId) : undefined;
      if (existingStudent && existingStudent.chessNo.toUpperCase().startsWith('TEAM-')) {
        await zite.students.update({
          id: existingStudent.id,
          record: {
            fullName,
            class: resolvedClassId ? [resolvedClassId] : [],
          },
        });
        teamStudentId = existingStudent.id;
        teamChessNo = existingStudent.chessNo;
      }
    }

    if (!teamStudentId) {
      const takenChess = new Set(showcase.students.map(s => s.chessNo.toUpperCase()));
      const codeMatch = program.title.match(/\(([A-Za-z0-9]+)\)\s*$/);
      const prefix = codeMatch ? codeMatch[1]!.toUpperCase() : 'GRP';
      let candidate = `TEAM-${prefix}`;
      let suffix = 2;
      while (takenChess.has(candidate.toUpperCase())) {
        candidate = `TEAM-${prefix}-${suffix++}`;
      }
      const createdTeam = await zite.students.create({
        record: {
          chessNo: candidate,
          fullName,
          class: resolvedClassId ? [resolvedClassId] : [],
          photoUrl: null,
        },
      });
      teamStudentId = createdTeam.id;
      teamChessNo = candidate;
    }

    const record = {
      label: `#${teamChessNo} · ${program.title}`,
      student: [teamStudentId],
      program: [program.id],
      position,
      grade: data.grade ?? undefined,
      points: data.points,
      memberIdsJson,
    };

    if (data.id) await zite.achievements.update({ id: data.id, record });
    else await zite.achievements.create({ record });
  });

export const deleteAchievement = publicFn({ method: 'POST', description: 'Deletes an achievement' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const existing = await zite.achievements.findOne({ id: data.id });
    const studentId = existing?.student?.[0] ?? null;
    await zite.achievements.delete({ id: data.id });
    if (studentId) {
      const student = await zite.students.findOne({ id: studentId });
      if (student?.chessNo?.toUpperCase().startsWith('TEAM-')) {
        const { records } = await zite.achievements.findAll({ limit: 2000 });
        const stillUsed = records.some(a => a.student?.[0] === studentId);
        if (!stillUsed) await zite.students.delete({ id: studentId });
      }
    }
  });

// ---------- Hero ----------
export const saveHero = publicFn({ method: 'POST', description: 'Publishes the homepage hero section' })
  .validator(
    z.object({
      badgeText: z.string(),
      headline: z.string().trim().min(1),
      subheadline: z.string(),
      ctaPrimaryText: z.string(),
      ctaSecondaryText: z.string(),
      images: z.array(z.object({ url: safeImageUrl, caption: z.string() })).max(12),
      trophyImageUrl: safeImageUrl.nullable().optional(),
      trophyCaption: z.string().max(160).optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { images, trophyImageUrl, trophyCaption, ...rest } = data;
    const record = {
      ...rest,
      heroImagesJson: JSON.stringify(images),
      trophyImageUrl: trophyImageUrl ?? null,
      trophyCaption: trophyCaption ?? '',
    };
    const existing = await zite.heroSettings.findOne({});
    if (existing) await zite.heroSettings.update({ id: existing.id, record });
    else await zite.heroSettings.create({ record });
  });
