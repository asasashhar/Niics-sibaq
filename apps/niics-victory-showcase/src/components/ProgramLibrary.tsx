import { useState } from 'react';
import { Pencil, Plus, Search, User, Users } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { ConfirmDelete, Panel, td, th } from './admin';
import { FilterSelect } from './FilterSelect';
import { useShowcase } from '../lib/showcase';
import { deleteProgram, saveProgram } from '../lib/showcase.functions';
import { useAdminMutation } from '../lib/useAdminMutation';
import { PROGRAM_TYPES, type Program, type ProgramType } from '../lib/types';

export function ProgramLibrary() {
  const data = useShowcase();
  const [q, setQ] = useState('');
  const [type, setType] = useState<string | undefined>();
  const [editing, setEditing] = useState<Program | 'new' | null>(null);
  const del = useAdminMutation((id: string) => deleteProgram({ data: { id } }), 'Program deleted');
  const cat = new Map(data.categories.map(c => [c.id, c.name]));
  const rows = data.programs.filter(p => (!type || p.programType === type) && p.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-full flex-1 sm:min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search programs" className="bg-card pl-9" />
        </div>
        <FilterSelect value={type} placeholder="All types" onChange={setType} options={PROGRAM_TYPES.map(t => ({ value: t, label: t }))} />
        <Button onClick={() => setEditing('new')}><Plus className="mr-1 h-4 w-4" /> Add Program</Button>
      </div>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50"><tr><th className={th}>Program</th><th className={th}>Category</th><th className={th}>Type</th><th className={th}>Results</th><th className={th} /></tr></thead>
          <tbody>
            {rows.map(p => {
              const n = data.achievements.filter(a => a.programId === p.id).length;
              const isGroup = p.programType === 'Group';
              return (
                <tr key={p.id} className="border-t">
                  <td className={`${td} font-semibold`}>{p.title}</td>
                  <td className={td}>{cat.get(p.categoryId ?? '') ?? '—'}</td>
                  <td className={td}>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        isGroup
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-accent text-accent-foreground',
                      )}
                    >
                      {isGroup ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                      {p.programType}
                    </span>
                  </td>
                  <td className={`${td} tabular-nums`}>{n}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <Button size="icon" variant="ghost" onClick={() => setEditing(p)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                    <ConfirmDelete title={`Delete ${p.title}?`} description={`This also removes its ${n} logged result(s).`} onConfirm={() => del.mutate(p.id)} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No programs found.</td></tr>}
          </tbody>
        </table>
      </Panel>
      {editing && <ProgramDialog program={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

export function ProgramDialog({
  program,
  defaultType = 'Single',
  onClose,
  onCreated,
}: {
  program: Program | null;
  defaultType?: ProgramType;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const data = useShowcase();
  const [title, setTitle] = useState(program?.title ?? '');
  const [categoryId, setCategoryId] = useState(program?.categoryId ?? '');
  const [programType, setProgramType] = useState<ProgramType>(program?.programType ?? defaultType);
  const save = useAdminMutation(
    () => saveProgram({ data: { id: program?.id, title, categoryId: categoryId || null, programType } }),
    program ? 'Program updated' : 'Program created',
    r => { onCreated?.(r.id); onClose(); },
  );
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{program ? 'Edit program' : 'New program'}</DialogTitle></DialogHeader>
        <form className="min-w-0 space-y-4" onSubmit={e => { e.preventDefault(); e.stopPropagation(); save.mutate(undefined); }}>
          <div className="min-w-0 space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={programType === 'Group' ? 'e.g. Group Song URD or BP Debate' : 'e.g. Arabic Elocution'}
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label>Program type</Label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border bg-muted/40 p-1">
                {PROGRAM_TYPES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setProgramType(t)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition',
                      programType === t
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t === 'Group' ? <Users className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId || undefined} onValueChange={setCategoryId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{data.categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={!title.trim() || save.isPending}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
