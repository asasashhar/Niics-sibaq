import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { cn } from '@project/components/lib/utils';
import { AdminHeader, ConfirmDelete } from '../../components/admin';
import { useShowcase } from '../../lib/showcase';
import { deleteCategory, reorderCategories, saveCategory, setCategoryClasses } from '../../lib/showcase.functions';
import { useAdminMutation } from '../../lib/useAdminMutation';
import type { Category } from '../../lib/types';

export const Route = createFileRoute('/admin/categories')({ component: CategoriesAdmin });

function CategoriesAdmin() {
  const data = useShowcase();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const del = useAdminMutation((id: string) => deleteCategory({ data: { id } }), 'Category deleted');
  const reorder = useAdminMutation((ids: string[]) => reorderCategories({ data: { ids } }), 'Order saved');
  const move = (i: number, d: number) => {
    const ids = data.categories.map(c => c.id);
    [ids[i], ids[i + d]] = [ids[i + d]!, ids[i]!];
    reorder.mutate(ids);
  };
  return (
    <>
      <AdminHeader title="Categories" text="Create, reorder and assign classes to each competition category." actions={<Button onClick={() => setEditing('new')}><Plus className="mr-1 h-4 w-4" /> Add Category</Button>} />
      <div className="space-y-4">
        {data.categories.map((c, i) => (
          <div key={c.id} className="rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex flex-col">
                <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === data.categories.length - 1 || reorder.isPending} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold">{c.name}</h3>
                <p className="text-sm text-muted-foreground">{c.description || 'No description'}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setEditing(c)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
              <ConfirmDelete title={`Delete ${c.name}?`} description="Its classes and programs will become unassigned." onConfirm={() => del.mutate(c.id)} />
            </div>
            <ClassAssigner category={c} />
          </div>
        ))}
        {data.categories.length === 0 && <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">No categories yet.</p>}
      </div>
      {editing && <CategoryDialog cat={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ClassAssigner({ category }: { category: Category }) {
  const data = useShowcase();
  const assigned = data.classes.filter(c => c.categoryId === category.id).map(c => c.id);
  const save = useAdminMutation((ids: string[]) => setCategoryClasses({ data: { categoryId: category.id, classIds: ids } }), 'Class assignment updated');
  const current = save.isPending && save.variables ? save.variables : assigned;
  const toggle = (id: string) => save.mutate(current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  const catName = new Map(data.categories.map(c => [c.id, c.name]));
  return (
    <div className="mt-4 border-t pt-4">
      <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Assigned classes — click to toggle</p>
      <div className="flex flex-wrap gap-2">
        {data.classes.map(k => {
          const on = current.includes(k.id);
          const elsewhere = !on && k.categoryId && k.categoryId !== category.id;
          return (
            <button key={k.id} disabled={save.isPending} onClick={() => toggle(k.id)} title={elsewhere ? `Currently in ${catName.get(k.categoryId!)}` : undefined}
              className={cn('inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:border-primary/50', elsewhere && 'text-muted-foreground')}>
              {on && <Check className="h-3.5 w-3.5" />}{k.name}{elsewhere && <span className="text-xs opacity-70">· {catName.get(k.categoryId!)}</span>}
            </button>
          );
        })}
        {data.classes.length === 0 && <span className="text-sm text-muted-foreground">Create classes first.</span>}
      </div>
    </div>
  );
}

function CategoryDialog({ cat, onClose }: { cat: Category | null; onClose: () => void }) {
  const [name, setName] = useState(cat?.name ?? '');
  const [description, setDescription] = useState(cat?.description ?? '');
  const save = useAdminMutation(() => saveCategory({ data: { id: cat?.id, name, description } }), cat ? 'Category updated' : 'Category created', onClose);
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{cat ? 'Edit category' : 'New category'}</DialogTitle></DialogHeader>
        <form className="min-w-0 space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(undefined); }}>
          <div className="space-y-1.5"><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Junior" autoFocus /></div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!name.trim() || save.isPending}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
