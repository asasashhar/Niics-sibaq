import { createFileRoute, Link } from '@tanstack/react-router';
import { Award, GraduationCap, Layers, Plus, Sparkles, Users } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { AdminHeader, Panel } from '../../components/admin';
import { PositionBadge, ResultBadges } from '../../components/Badges';
import { useShowcase } from '../../lib/showcase';

export const Route = createFileRoute('/admin/')({ component: Dashboard });

function Dashboard() {
  const data = useShowcase();
  const kpis = [
    { label: 'Classes', value: data.classes.length, icon: GraduationCap },
    { label: 'Categories', value: data.categories.length, icon: Layers },
    { label: 'Students', value: data.students.length, icon: Users },
    { label: 'Achievements Logged', value: data.achievements.length, icon: Award },
  ];
  const students = new Map(data.students.map(s => [s.id, s]));
  const programs = new Map(data.programs.map(p => [p.id, p]));
  const recent = [...data.achievements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  return (
    <>
      <AdminHeader title="Dashboard" text="Everything you change here appears on the public website instantly." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(k => (
          <div key={k.label} className="rounded-2xl border bg-card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"><k.icon className="h-5 w-5" /></div>
            <p className="mt-4 font-display text-3xl font-extrabold tabular-nums">{k.value}</p>
            <p className="text-sm text-muted-foreground">{k.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild><Link to="/admin/students" search={{ new: true }}><Plus className="mr-1 h-4 w-4" /> Add Student</Link></Button>
        <Button asChild variant="outline"><Link to="/admin/achievements" search={{ tab: 'log' }}><Award className="mr-1 h-4 w-4" /> Log Achievement</Link></Button>
        <Button asChild variant="outline"><Link to="/admin/hero"><Sparkles className="mr-1 h-4 w-4" /> Edit Hero</Link></Button>
      </div>
      <h2 className="mb-3 mt-10 text-lg font-bold">Recently logged</h2>
      <Panel>
        {recent.length === 0 && <p className="p-6 text-sm text-muted-foreground">No achievements yet.</p>}
        {recent.map(a => (
          <div key={a.id} className="flex items-center gap-3 border-b px-5 py-3 last:border-0">
            <span className="font-mono text-xs text-muted-foreground">#{students.get(a.studentId ?? '')?.chessNo}</span>
            <span className="flex-1 truncate text-sm font-medium">{students.get(a.studentId ?? '')?.fullName} · {programs.get(a.programId ?? '')?.title}</span>
            <ResultBadges position={a.position} grade={a.grade} />
          </div>
        ))}
      </Panel>
    </>
  );
}
