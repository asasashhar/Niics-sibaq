import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { Award, Pencil, Plus, Search, Upload } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { AdminHeader, ConfirmDelete, Panel, td, th } from '../../components/admin';
import { ChessBadge, StudentAvatar } from '../../components/Badges';
import { FilterSelect } from '../../components/FilterSelect';
import { StudentDialog } from '../../components/StudentDialog';
import { CsvImportDialog } from '../../components/CsvImportDialog';
import { buildIndex, useShowcase } from '../../lib/showcase';
import { deleteStudent } from '../../lib/showcase.functions';
import { useAdminMutation } from '../../lib/useAdminMutation';
import type { Student } from '../../lib/types';

export const Route = createFileRoute('/admin/students')({
  validateSearch: z.object({ new: z.boolean().optional().catch(undefined) }),
  component: StudentsAdmin,
});

function StudentsAdmin() {
  const data = useShowcase();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: '/admin/students' });
  const [q, setQ] = useState('');
  const [cls, setCls] = useState<string | undefined>();
  const [editing, setEditing] = useState<Student | 'new' | null>(search.new ? 'new' : null);
  const [importing, setImporting] = useState(false);
  const { stats } = useMemo(() => buildIndex(data), [data]);
  const del = useAdminMutation((id: string) => deleteStudent({ data: { id } }), 'Student deleted');
  const term = q.trim().toLowerCase();
  const rows = stats
    .filter(s => !cls || s.student.classId === cls)
    .filter(s => !term || s.student.fullName.toLowerCase().includes(term) || s.student.chessNo.toLowerCase().includes(term))
    .sort((a, b) => a.student.chessNo.localeCompare(b.student.chessNo, undefined, { numeric: true }));
  const close = () => { setEditing(null); if (search.new) navigate({ search: {}, replace: true }); };

  return (
    <>
      <AdminHeader title="Students" text={`${data.students.length} candidates registered.`} actions={<>
        <Button variant="outline" onClick={() => setImporting(true)}><Upload className="mr-1 h-4 w-4" /> Bulk CSV Import</Button>
        <Button onClick={() => setEditing('new')}><Plus className="mr-1 h-4 w-4" /> Add Student</Button>
      </>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-full sm:min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or chess no." className="bg-card pl-9" />
        </div>
        <FilterSelect value={cls} placeholder="All classes" onChange={setCls} options={data.classes.map(c => ({ value: c.id, label: c.name }))} />
      </div>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50"><tr><th className={th}>Student</th><th className={th}>Class</th><th className={th}>Category</th><th className={th}>Results</th><th className={th} /></tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.student.id} className="border-t">
                <td className={td}><div className="flex items-center gap-3"><StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-9 w-9 rounded-xl text-xs" /><div><ChessBadge chessNo={s.student.chessNo} /><p className="font-semibold">{s.student.fullName}</p></div></div></td>
                <td className={td}>{s.className}</td>
                <td className={td}><span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">{s.categoryName}</span></td>
                <td className={`${td} tabular-nums`}>{s.achievements.length}</td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <Button size="sm" variant="outline" asChild><Link to="/admin/achievements" search={{ tab: 'log', student: s.student.id }}><Award className="mr-1 h-3.5 w-3.5" /> Add Achievement</Link></Button>
                  <Button size="icon" variant="ghost" onClick={() => setEditing(s.student)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <ConfirmDelete title={`Delete ${s.student.fullName}?`} description={`This also removes their ${s.achievements.length} achievement(s).`} onConfirm={() => del.mutate(s.student.id)} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No students match.</td></tr>}
          </tbody>
        </table>
      </Panel>
      {editing && <StudentDialog student={editing === 'new' ? null : editing} onClose={close} />}
      <CsvImportDialog open={importing} onOpenChange={setImporting} />
    </>
  );
}
