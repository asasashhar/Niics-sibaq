import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, User, Users, X } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { ConfirmDelete, Panel, td, th } from './admin';
import { ChessBadge, ResultBadges } from './Badges';
import { FilterSelect } from './FilterSelect';
import { ProgramDialog } from './ProgramLibrary';
import { buildIndex, useShowcase } from '../lib/showcase';
import { deleteAchievement, saveAchievement, saveGroupAchievement } from '../lib/showcase.functions';
import { useAdminMutation } from '../lib/useAdminMutation';
import {
  GRADE_POINTS,
  GRADES,
  PLACE_POINTS,
  PLACES,
  POSITIONS,
  PROGRAM_TYPES,
  type Achievement,
  type Grade,
  type ProgramType,
  type Student,
} from '../lib/types';

type Place = (typeof PLACES)[number];
const calcPoints = (pl: Place | null, g: Grade | null) => (pl ? PLACE_POINTS[pl] : 0) + (g ? GRADE_POINTS[g] : 0);
const isTeamStudent = (s: Student) => s.chessNo.toUpperCase().startsWith('TEAM-');

function parseInitialGroup(editing: Achievement | null, students: Student[]) {
  if (!editing) return { teamName: '', memberIds: [] as string[], extraMembers: '', classId: '' };
  const linked = students.find(s => s.id === editing.studentId);
  const individuals = students.filter(s => !isTeamStudent(s));
  const byName = new Map(individuals.map(s => [s.fullName.trim().toLowerCase(), s.id]));

  const fullName = linked?.fullName ?? '';
  const openIdx = fullName.indexOf('(');
  const closeIdx = fullName.lastIndexOf(')');
  const rawBase = openIdx > 0 ? fullName.slice(0, openIdx).trim() : fullName.trim();
  const rawMembers =
    openIdx > 0 && closeIdx > openIdx
      ? fullName
          .slice(openIdx + 1, closeIdx)
          .split(',')
          .map(m => m.trim())
          .filter(Boolean)
      : [];

  const matchedIds = [...editing.memberIds];
  const matchedSet = new Set(matchedIds);
  const extra: string[] = [];

  for (const name of rawMembers) {
    const foundId = byName.get(name.toLowerCase());
    if (foundId) {
      if (!matchedSet.has(foundId)) {
        matchedSet.add(foundId);
        matchedIds.push(foundId);
      }
    } else {
      extra.push(name);
    }
  }

  return {
    teamName: rawBase,
    memberIds: matchedIds,
    extraMembers: extra.join(', '),
    classId: linked?.classId ?? '',
  };
}

export function AchievementLogger({ initialStudent }: { initialStudent?: string }) {
  const [editing, setEditing] = useState<Achievement | null>(null);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
      <LogForm key={editing?.id ?? initialStudent ?? 'new'} editing={editing} initialStudent={initialStudent} onDone={() => setEditing(null)} />
      <AchievementTable onEdit={setEditing} />
    </div>
  );
}

function LogForm({ editing, initialStudent, onDone }: { editing: Achievement | null; initialStudent?: string; onDone: () => void }) {
  const data = useShowcase();
  const editingProgram = editing ? data.programs.find(p => p.id === editing.programId) : undefined;
  const initialMode: ProgramType = editingProgram?.programType === 'Group' ? 'Group' : 'Single';

  const [mode, setMode] = useState<ProgramType>(initialMode);
  const [find, setFind] = useState('');
  const [studentId, setStudentId] = useState(
    initialMode === 'Single' ? (editing?.studentId ?? initialStudent ?? '') : '',
  );

  const initialGroup = useMemo(
    () => (initialMode === 'Group' ? parseInitialGroup(editing, data.students) : { teamName: '', memberIds: [], extraMembers: '', classId: '' }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [memberIds, setMemberIds] = useState<string[]>(initialGroup.memberIds);
  const [teamName, setTeamName] = useState(initialGroup.teamName);
  const [extraMembers, setExtraMembers] = useState(initialGroup.extraMembers);
  const [classId, setClassId] = useState(initialGroup.classId);

  const [programId, setProgramId] = useState(editing?.programId ?? '');
  const initPlace = editing ? ((PLACES as readonly string[]).includes(editing.position) ? (editing.position as Place) : null) : '1st';
  const [place, setPlace] = useState<Place | null>(initPlace);
  const [grade, setGrade] = useState<Grade | null>(editing?.grade ?? 'A');
  const [points, setPoints] = useState(String(editing?.points ?? calcPoints('1st', 'A')));
  const pick = (pl: Place | null, g: Grade | null) => {
    setPlace(pl);
    setGrade(g);
    setPoints(String(calcPoints(pl, g)));
  };
  const [quickAdd, setQuickAdd] = useState(false);

  const individualStudents = useMemo(() => data.students.filter(s => !isTeamStudent(s)), [data.students]);
  const studentById = useMemo(() => new Map(data.students.map(s => [s.id, s])), [data.students]);
  const programsForMode = useMemo(() => data.programs.filter(p => p.programType === mode), [data.programs, mode]);

  const term = find.trim().toLowerCase();
  const matches = individualStudents
    .filter(s => !term || s.fullName.toLowerCase().includes(term) || s.chessNo.toLowerCase().includes(term))
    .slice(0, 6);

  const selectedSingle = studentById.get(studentId);
  const selectedMembers = memberIds.map(id => studentById.get(id)).filter((s): s is Student => !!s);

  const switchMode = (next: ProgramType) => {
    if (editing || next === mode) return;
    setMode(next);
    setProgramId('');
    setFind('');
  };

  const toggleMember = (s: Student) => {
    setMemberIds(prev => {
      if (prev.includes(s.id)) return prev.filter(id => id !== s.id);
      if (!classId && s.classId) setClassId(s.classId);
      return [...prev, s.id];
    });
  };

  const handleGroupProgramChange = (nextProgramId: string) => {
    setProgramId(nextProgramId);
    if (!classId) {
      const prog = data.programs.find(p => p.id === nextProgramId);
      if (prog?.categoryId) {
        const matchClass = data.classes.find(c => c.categoryId === prog.categoryId);
        if (matchClass) setClassId(matchClass.id);
      }
    }
  };

  const saveSingle = useAdminMutation(
    () => saveAchievement({ data: { id: editing?.id, studentId, programId, place, grade, points: Math.max(0, parseInt(points) || 0) } }),
    editing ? 'Achievement updated' : 'Achievement logged',
    () => {
      if (editing) onDone();
      else setProgramId('');
    },
  );

  const saveGroup = useAdminMutation(
    () =>
      saveGroupAchievement({
        data: {
          id: editing?.id,
          programId,
          teamName: teamName.trim() || undefined,
          memberIds,
          extraMembers: extraMembers.trim() || undefined,
          classId: classId || null,
          place,
          grade,
          points: Math.max(0, parseInt(points) || 0),
        },
      }),
    editing ? 'Group result updated' : 'Group result logged',
    () => {
      if (editing) {
        onDone();
      } else {
        setProgramId('');
        setMemberIds([]);
        setTeamName('');
        setExtraMembers('');
        setClassId('');
        setFind('');
      }
    },
  );

  const hasGroupParticipants = memberIds.length > 0 || extraMembers.trim().length > 0 || teamName.trim().length > 0;
  const canSubmit =
    mode === 'Single'
      ? !!studentId && !!programId && !!(place || grade) && !saveSingle.isPending
      : hasGroupParticipants && !!programId && !!(place || grade) && !saveGroup.isPending;

  const autoTeamPlaceholder = selectedMembers[0]
    ? `${selectedMembers[0].fullName} & Team`
    : 'e.g. NIICS Debate Team';

  return (
    <div className="h-fit min-w-0 w-full overflow-hidden rounded-2xl border bg-card p-4 sm:p-5 lg:sticky lg:top-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">
          {editing ? (mode === 'Group' ? 'Edit group result' : 'Edit achievement') : 'Log an achievement'}
        </h3>
        {editing && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
            {mode === 'Group' ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
            {mode}
          </span>
        )}
      </div>

      {/* Single vs Group mode switcher */}
      {!editing && (
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border bg-muted/40 p-1">
          {(['Single', 'Group'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => switchMode(t)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
                mode === t
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t === 'Group' ? <Users className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              {t} Program
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 min-w-0 space-y-4">
        {mode === 'Single' ? (
          <>
            <div className="min-w-0 space-y-1.5">
              <Label>1. Student</Label>
              {selectedSingle ? (
                <div className="flex min-w-0 items-center gap-2 rounded-lg border bg-accent px-3 py-2">
                  <ChessBadge chessNo={selectedSingle.chessNo} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{selectedSingle.fullName}</span>
                  <button type="button" className="shrink-0 text-xs font-medium text-primary" onClick={() => setStudentId('')}>Change</button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={find} onChange={e => setFind(e.target.value)} placeholder="Chess no. or name" className="pl-9" />
                  </div>
                  <div className="space-y-1">
                    {matches.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStudentId(s.id)}
                        className="flex min-w-0 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-accent"
                      >
                        <ChessBadge chessNo={s.chessNo} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">{s.fullName}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label>2. Single Program</Label>
                <button type="button" className="flex shrink-0 items-center text-xs font-medium text-primary" onClick={() => setQuickAdd(true)}>
                  <Plus className="h-3 w-3" /> New single program
                </button>
              </div>
              <Select value={programId || undefined} onValueChange={setProgramId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select a single program" /></SelectTrigger>
                <SelectContent>
                  {programsForMode.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                  {programsForMode.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">No single programs yet — click "+ New single program".</div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label>1. Group Program</Label>
                <button type="button" className="flex shrink-0 items-center text-xs font-medium text-primary" onClick={() => setQuickAdd(true)}>
                  <Plus className="h-3 w-3" /> New group program
                </button>
              </div>
              <Select value={programId || undefined} onValueChange={handleGroupProgramChange}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select a group program" /></SelectTrigger>
                <SelectContent>
                  {programsForMode.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                  {programsForMode.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">No group programs yet — click "+ New group program".</div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>2. Team Members</Label>
                <span className="text-xs text-muted-foreground tabular-nums">{selectedMembers.length} selected</span>
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 rounded-xl border bg-accent/40 p-2">
                  {selectedMembers.map((m, idx) => (
                    <span
                      key={m.id}
                      className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-background px-2.5 py-1 text-xs font-medium"
                    >
                      <span className="shrink-0 font-mono text-[10px] font-bold text-primary">#{m.chessNo}</span>
                      <span className="truncate">{m.fullName}</span>
                      {idx === 0 && <span className="shrink-0 text-[10px] font-semibold text-amber-700">Lead</span>}
                      <button
                        type="button"
                        onClick={() => toggleMember(m)}
                        aria-label={`Remove ${m.fullName}`}
                        className="ml-0.5 shrink-0 rounded-full p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={find} onChange={e => setFind(e.target.value)} placeholder="Search students to add to team" className="pl-9" />
              </div>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border bg-background/60 p-1">
                {matches.map(s => {
                  const picked = memberIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleMember(s)}
                      className={cn(
                        'flex min-w-0 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition',
                        picked ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-accent',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                          picked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
                        )}
                      >
                        {picked && <Check className="h-3 w-3" />}
                      </span>
                      <ChessBadge chessNo={s.chessNo} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{s.fullName}</span>
                    </button>
                  );
                })}
                {matches.length === 0 && (
                  <p className="px-2 py-3 text-center text-xs text-muted-foreground">No matching students found.</p>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <Label className="text-xs text-muted-foreground">Additional unlisted members (optional, comma-separated)</Label>
                <Input
                  value={extraMembers}
                  onChange={e => setExtraMembers(e.target.value)}
                  placeholder="e.g. Ayan Khan, Fahad Ahmad"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <Label>Team name (optional)</Label>
                <Input
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  placeholder={autoTeamPlaceholder}
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label>Class</Label>
                <Select value={classId || undefined} onValueChange={setClassId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Auto from members" /></SelectTrigger>
                  <SelectContent>
                    {data.classes.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <Label>3. Position</Label>
          <div className="flex flex-wrap gap-1.5">
            {PLACES.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => pick(p, grade)}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm font-medium',
                  place === p ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50',
                )}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() => pick(null, grade ?? 'A')}
              className={cn(
                'rounded-full border px-3 py-1 text-sm font-medium',
                place === null ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50',
              )}
            >
              No position
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>4. Grade</Label>
          <div className="flex flex-wrap gap-1.5">
            {GRADES.map(g => (
              <button
                key={g}
                type="button"
                onClick={() => pick(place, g)}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm font-medium',
                  grade === g ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50',
                )}
              >
                {g} Grade
              </button>
            ))}
            <button
              type="button"
              disabled={!place}
              onClick={() => pick(place, null)}
              className={cn(
                'rounded-full border px-3 py-1 text-sm font-medium',
                grade === null ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50',
                !place && 'opacity-40',
              )}
            >
              No grade
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Points</Label>
          <Input type="number" min={0} value={points} onChange={e => setPoints(e.target.value)} />
        </div>

        <div className="flex gap-2">
          {editing && <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>}
          <Button
            type="button"
            className="flex-1"
            disabled={!canSubmit}
            onClick={() => (mode === 'Single' ? saveSingle.mutate(undefined) : saveGroup.mutate(undefined))}
          >
            {editing
              ? 'Save changes'
              : mode === 'Group'
                ? 'Save group result'
                : 'Save achievement'}
          </Button>
        </div>
      </div>

      {quickAdd && (
        <ProgramDialog
          program={null}
          defaultType={mode}
          onClose={() => setQuickAdd(false)}
          onCreated={id => (mode === 'Group' ? handleGroupProgramChange(id) : setProgramId(id))}
        />
      )}
    </div>
  );
}

function AchievementTable({ onEdit }: { onEdit: (a: Achievement) => void }) {
  const data = useShowcase();
  const { statsById, programById } = useMemo(() => buildIndex(data), [data]);
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<string | undefined>();
  const [type, setType] = useState<string | undefined>();
  const del = useAdminMutation((id: string) => deleteAchievement({ data: { id } }), 'Achievement deleted');
  const term = q.trim().toLowerCase();
  const rows = data.achievements
    .map(a => ({ a, s: statsById.get(a.studentId ?? ''), p: programById.get(a.programId ?? '') }))
    .filter(r => !pos || r.a.position === pos)
    .filter(r => !type || r.p?.programType === type)
    .filter(r => !term || [r.s?.student.fullName, r.s?.student.chessNo, r.p?.title].some(v => v?.toLowerCase().includes(term)))
    .sort((x, y) => y.a.createdAt.localeCompare(x.a.createdAt));

  return (
    <div className="min-w-0 w-full">
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-full flex-1 sm:min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search student, team, or program" className="bg-card pl-9" />
        </div>
        <FilterSelect value={type} placeholder="All types" onChange={setType} options={PROGRAM_TYPES.map(t => ({ value: t, label: t }))} />
        <FilterSelect value={pos} placeholder="Any position" onChange={setPos} options={POSITIONS.map(p => ({ value: p, label: p }))} />
      </div>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className={th}>Participant / Team</th>
              <th className={th}>Program</th>
              <th className={th}>Result</th>
              <th className={th}>Pts</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ a, s, p }) => {
              const isGroup = p?.programType === 'Group';
              return (
                <tr key={a.id} className="border-t">
                  <td className={td}>
                    <div className="flex min-w-0 items-center gap-2">
                      <ChessBadge chessNo={s?.student.chessNo ?? '?'} className="shrink-0" />
                      <span className="max-w-[220px] truncate font-medium sm:max-w-[280px]" title={s?.student.fullName}>
                        {s?.student.fullName ?? 'Unknown'}
                      </span>
                    </div>
                  </td>
                  <td className={td}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{p?.title ?? '—'}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          isGroup ? 'bg-amber-100 text-amber-900' : 'bg-accent text-accent-foreground',
                        )}
                      >
                        {isGroup ? <Users className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                        {p?.programType ?? 'Single'}
                      </span>
                    </div>
                  </td>
                  <td className={td}><ResultBadges position={a.position} grade={a.grade} /></td>
                  <td className={`${td} tabular-nums`}>{a.points}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <Button size="icon" variant="ghost" onClick={() => onEdit(a)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                    <ConfirmDelete title="Delete this achievement?" description="It will disappear from the public site." onConfirm={() => del.mutate(a.id)} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No achievements match.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
