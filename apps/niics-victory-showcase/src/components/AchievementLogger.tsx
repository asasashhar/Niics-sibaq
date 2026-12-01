import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { ConfirmDelete, Panel, td, th } from './admin';
import { ChessBadge, PositionBadge, ResultBadges } from './Badges';
import { FilterSelect } from './FilterSelect';
import { ProgramDialog } from './ProgramLibrary';
import { buildIndex, useShowcase } from '../lib/showcase';
import { deleteAchievement, saveAchievement } from '../lib/showcase.functions';
import { useAdminMutation } from '../lib/useAdminMutation';
import { GRADE_POINTS, GRADES, PLACE_POINTS, PLACES, POSITIONS, type Achievement, type Grade } from '../lib/types';

type Place = (typeof PLACES)[number];
const calcPoints = (pl: Place | null, g: Grade | null) => (pl ? PLACE_POINTS[pl] : 0) + (g ? GRADE_POINTS[g] : 0);

export function AchievementLogger({ initialStudent }: { initialStudent?: string }) {
  const [editing, setEditing] = useState<Achievement | null>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <LogForm key={editing?.id ?? initialStudent ?? 'new'} editing={editing} initialStudent={initialStudent} onDone={() => setEditing(null)} />
      <AchievementTable onEdit={setEditing} />
    </div>
  );
}

function LogForm({ editing, initialStudent, onDone }: { editing: Achievement | null; initialStudent?: string; onDone: () => void }) {
  const data = useShowcase();
  const [find, setFind] = useState('');
  const [studentId, setStudentId] = useState(editing?.studentId ?? initialStudent ?? '');
  const [programId, setProgramId] = useState(editing?.programId ?? '');
  const initPlace = editing ? ((PLACES as readonly string[]).includes(editing.position) ? (editing.position as Place) : null) : '1st';
  const [place, setPlace] = useState<Place | null>(initPlace);
  const [grade, setGrade] = useState<Grade | null>(editing?.grade ?? 'A');
  const [points, setPoints] = useState(String(editing?.points ?? calcPoints('1st', 'A')));
  const pick = (pl: Place | null, g: Grade | null) => { setPlace(pl); setGrade(g); setPoints(String(calcPoints(pl, g))); };
  const [quickAdd, setQuickAdd] = useState(false);
  const term = find.trim().toLowerCase();
  const matches = data.students.filter(s => !term || s.fullName.toLowerCase().includes(term) || s.chessNo.toLowerCase().includes(term)).slice(0, 6);
  const selected = data.students.find(s => s.id === studentId);
  const save = useAdminMutation(
    () => saveAchievement({ data: { id: editing?.id, studentId, programId, place, grade, points: Math.max(0, parseInt(points) || 0) } }),
    editing ? 'Achievement updated' : 'Achievement logged',
    () => { if (editing) onDone(); else { setProgramId(''); } },
  );
  return (
    <div className="h-fit rounded-2xl border bg-card p-5 lg:sticky lg:top-6">
      <h3 className="font-bold">{editing ? 'Edit achievement' : 'Log an achievement'}</h3>
      <div className="mt-4 space-y-4">
        <div className="space-y-1.5">
          <Label>1. Student</Label>
          {selected ? (
            <div className="flex items-center gap-2 rounded-lg border bg-accent px-3 py-2"><ChessBadge chessNo={selected.chessNo} /><span className="flex-1 truncate text-sm font-medium">{selected.fullName}</span><button className="text-xs text-primary" onClick={() => setStudentId('')}>Change</button></div>
          ) : (
            <>
              <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={find} onChange={e => setFind(e.target.value)} placeholder="Chess no. or name" className="pl-9" /></div>
              <div className="space-y-1">
                {matches.map(s => <button key={s.id} onClick={() => setStudentId(s.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-accent"><ChessBadge chessNo={s.chessNo} />{s.fullName}</button>)}
              </div>
            </>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between"><Label>2. Program</Label><button className="flex items-center text-xs font-medium text-primary" onClick={() => setQuickAdd(true)}><Plus className="h-3 w-3" /> New program</button></div>
          <Select value={programId || undefined} onValueChange={setProgramId}><SelectTrigger><SelectValue placeholder="Select a program" /></SelectTrigger>
            <SelectContent>{data.programs.map(p => <SelectItem key={p.id} value={p.id}>{p.title} · {p.programType}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="space-y-1.5">
          <Label>3. Position</Label>
          <div className="flex flex-wrap gap-1.5">
            {PLACES.map(p => <button key={p} onClick={() => pick(p, grade)} className={cn('rounded-full border px-3 py-1 text-sm font-medium', place === p ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50')}>{p}</button>)}
            <button onClick={() => pick(null, grade ?? 'A')} className={cn('rounded-full border px-3 py-1 text-sm font-medium', place === null ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50')}>No position</button>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>4. Grade</Label>
          <div className="flex flex-wrap gap-1.5">
            {GRADES.map(g => <button key={g} onClick={() => pick(place, g)} className={cn('rounded-full border px-3 py-1 text-sm font-medium', grade === g ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50')}>{g} Grade</button>)}
            <button disabled={!place} onClick={() => pick(place, null)} className={cn('rounded-full border px-3 py-1 text-sm font-medium', grade === null ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50', !place && 'opacity-40')}>No grade</button>
          </div>
        </div>
        <div className="space-y-1.5"><Label>Points</Label><Input type="number" min={0} value={points} onChange={e => setPoints(e.target.value)} /></div>
        <div className="flex gap-2">
          {editing && <Button variant="outline" onClick={onDone}>Cancel</Button>}
          <Button className="flex-1" disabled={!studentId || !programId || (!place && !grade) || save.isPending} onClick={() => save.mutate(undefined)}>{editing ? 'Save changes' : 'Save achievement'}</Button>
        </div>
      </div>
      {quickAdd && <ProgramDialog program={null} onClose={() => setQuickAdd(false)} onCreated={setProgramId} />}
    </div>
  );
}

function AchievementTable({ onEdit }: { onEdit: (a: Achievement) => void }) {
  const data = useShowcase();
  const { statsById, programById } = useMemo(() => buildIndex(data), [data]);
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<string | undefined>();
  const del = useAdminMutation((id: string) => deleteAchievement({ data: { id } }), 'Achievement deleted');
  const term = q.trim().toLowerCase();
  const rows = data.achievements
    .map(a => ({ a, s: statsById.get(a.studentId ?? ''), p: programById.get(a.programId ?? '') }))
    .filter(r => !pos || r.a.position === pos)
    .filter(r => !term || [r.s?.student.fullName, r.s?.student.chessNo, r.p?.title].some(v => v?.toLowerCase().includes(term)))
    .sort((x, y) => y.a.createdAt.localeCompare(x.a.createdAt));
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-full sm:min-w-[200px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search student or program" className="bg-card pl-9" /></div>
        <FilterSelect value={pos} placeholder="Any position" onChange={setPos} options={POSITIONS.map(p => ({ value: p, label: p }))} />
      </div>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50"><tr><th className={th}>Student</th><th className={th}>Program</th><th className={th}>Result</th><th className={th}>Pts</th><th className={th} /></tr></thead>
          <tbody>
            {rows.map(({ a, s, p }) => (
              <tr key={a.id} className="border-t">
                <td className={td}><div className="flex items-center gap-2"><ChessBadge chessNo={s?.student.chessNo ?? '?'} /><span className="font-medium">{s?.student.fullName ?? 'Unknown'}</span></div></td>
                <td className={td}>{p?.title ?? '—'}</td>
                <td className={td}><ResultBadges position={a.position} grade={a.grade} /></td>
                <td className={`${td} tabular-nums`}>{a.points}</td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <Button size="icon" variant="ghost" onClick={() => onEdit(a)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <ConfirmDelete title="Delete this achievement?" description="It will disappear from the public site." onConfirm={() => del.mutate(a.id)} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No achievements match.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
