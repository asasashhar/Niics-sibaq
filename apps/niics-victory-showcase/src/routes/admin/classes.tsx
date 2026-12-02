import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { AdminHeader, ConfirmDelete, Panel, td, th } from '../../components/admin';
import { useShowcase } from '../../lib/showcase';
import { deleteClass, saveClass } from '../../lib/showcase.functions';
import { useAdminMutation } from '../../lib/useAdminMutation';
import type { ClassItem } from '../../lib/types';

export const Route = createFileRoute('/admin/classes')({ component: ClassesAdmin });

const NONE = '__none';

function ClassesAdmin() {
  const data = useShowcase();
  const [editing, setEditing] = useState<ClassItem | 'new' | null>(null);
  const del = useAdminMutation((id: string) => deleteClass({ data: { id } }), 'Class deleted');
  const cat = new Map(data.categories.map(c => [c.id, c.name]));
  return (
    <>
      <AdminHeader title="Classes" text="Create classes and see which category each belongs to." actions={<Button onClick={() => setEditing('new')}><Plus className="mr-1 h-4 w-4" /> Add Class</Button>} />
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50"><tr><th className={th}>Class</th><th className={th}>Category</th><th className={th}>Students</th><th className={th} /></tr></thead>
          <tbody>
            {data.classes.map(c => {
              const count = data.students.filter(s => s.classId === c.id).length;
              return (
                <tr key={c.id} className="border-t">
                  <td className={`${td} font-semibold`}>{c.name}</td>
                  <td className={td}>{c.categoryId && cat.get(c.categoryId) ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{cat.get(c.categoryId)}</span> : <span className="rounded-full border border-dashed px-2.5 py-0.5 text-xs text-muted-foreground">Unassigned</span>}</td>
                  <td className={`${td} tabular-nums`}>{count}</td>
                  <td className={`${td} text-right whitespace-nowrap`}>
                    <Button size="icon" variant="ghost" onClick={() => setEditing(c)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                    <ConfirmDelete title={`Delete ${c.name}?`} description={count ? `This class has ${count} students. Move or delete them first.` : 'This cannot be undone.'} onConfirm={() => del.mutate(c.id)} />
                  </td>
                </tr>
              );
            })}
            {data.classes.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No classes yet.</td></tr>}
          </tbody>
        </table>
      </Panel>
      {editing && <ClassDialog cls={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ClassDialog({ cls, onClose }: { cls: ClassItem | null; onClose: () => void }) {
  const data = useShowcase();
  const [name, setName] = useState(cls?.name ?? '');
  const [categoryId, setCategoryId] = useState(cls?.categoryId ?? NONE);
  const save = useAdminMutation(() => saveClass({ data: { id: cls?.id, name, categoryId: categoryId === NONE ? null : categoryId } }), cls ? 'Class updated' : 'Class created', onClose);
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{cls ? 'Edit class' : 'New class'}</DialogTitle></DialogHeader>
        <form className="min-w-0 space-y-4" onSubmit={e => { e.preventDefault(); if (name.trim()) save.mutate(undefined); }}>
          <div className="space-y-1.5"><Label>Class name</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Secondary 1" autoFocus /></div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Unassigned</SelectItem>
                {data.categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!name.trim() || save.isPending}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
