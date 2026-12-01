import { createFileRoute, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { useQueryClient, queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Award,
  BookOpen,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { adminLogin, adminLogout, getAdminStatus } from '../lib/showcase.functions';
import { showcaseQuery, useShowcase } from '../lib/showcase';

const statusQuery = queryOptions({ queryKey: ['adminStatus'], queryFn: () => getAdminStatus() });

export const Route = createFileRoute('/admin')({
  ssr: 'data-only',
  loader: ({ context }) => Promise.all([context.queryClient.query(statusQuery), context.queryClient.query(showcaseQuery)]),
  head: () => ({ meta: [{ title: 'Admin · NIICS' }] }),
  component: AdminLayout,
});

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, countKey: null },
  { to: '/admin/classes', label: 'Classes', icon: GraduationCap, countKey: 'classes' },
  { to: '/admin/categories', label: 'Categories', icon: Layers, countKey: 'categories' },
  { to: '/admin/students', label: 'Students', icon: Users, countKey: 'students' },
  { to: '/admin/achievements', label: 'Programs & Results', icon: Award, countKey: 'achievements' },
  { to: '/admin/hero', label: 'Hero & Trophy', icon: Sparkles, countKey: null },
  { to: '/admin/account', label: 'Login & Password', icon: KeyRound, countKey: null },
] as const;

function AdminLayout() {
  const { data: status } = useSuspenseQuery(statusQuery);
  const showcase = useShowcase();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!status.isAdmin) return <LoginPage />;

  const counts = {
    classes: showcase.classes.length,
    categories: showcase.categories.length,
    students: showcase.students.length,
    achievements: showcase.achievements.length,
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
      await qc.invalidateQueries({ queryKey: ['adminStatus'] });
      navigate({ to: '/' });
    } catch {
      toast.error('Failed to sign out');
    }
  };

  return (
    <div className="flex min-h-screen bg-[hsl(45_30%_97%)]">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-primary to-[hsl(161_62%_12%)] text-primary-foreground shadow-xl transition-transform md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-primary shadow">
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold leading-none">NIICS</p>
            <p className="mt-0.5 text-xs opacity-65">Command Panel</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map(n => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              activeOptions={{ exact: n.to === '/admin' }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium opacity-80 transition hover:bg-white/10 hover:opacity-100"
              activeProps={{ className: 'bg-white !text-primary !opacity-100 shadow' }}
            >
              <n.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{n.label}</span>
              {n.countKey && (
                <span className="rounded-full bg-black/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                  {counts[n.countKey]}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm opacity-75 hover:bg-white/10 hover:opacity-100">
            <ExternalLink className="h-4 w-4" /> View website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm opacity-75 hover:bg-white/10 hover:opacity-100"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 md:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-card/90 px-4 backdrop-blur md:hidden">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="Menu">
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display font-bold text-primary">NIICS Admin</span>
          </div>
          <Link to="/" className="text-xs font-semibold text-primary">
            Live site →
          </Link>
        </header>

        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b bg-card/85 px-8 backdrop-blur md:flex">
          <p className="text-sm text-muted-foreground">
            Signed in as <b className="text-foreground">{status.username}</b>
          </p>
          <div className="flex items-center gap-3">
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/achievements" search={{ tab: 'log' }}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Log Result
              </Link>
            </Button>
            <Link to="/" className="text-sm font-semibold text-primary hover:underline">
              View website →
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function LoginPage() {
  const qc = useQueryClient();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminLogin({ data: { username, password } });
      await qc.invalidateQueries({ queryKey: ['adminStatus'] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-accent to-background p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-6 shadow-lg sm:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow">
            <BookOpen className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-primary">Admin Login</h1>
          <p className="mt-1 text-sm text-muted-foreground">NIICS Victory Showcase</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="u">Username</Label>
          <Input
            id="u"
            autoComplete="username"
            placeholder="sibaqniics@gmail.com"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p">Password</Label>
          <Input
            id="p"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Log in
        </Button>
        <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-primary">
          Back to website
        </Link>
      </form>
    </div>
  );
}
