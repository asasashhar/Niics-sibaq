import { createFileRoute, Link, Outlet, redirect } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Award, BookOpen, ExternalLink, GraduationCap, Layers, LayoutDashboard, LogOut, Menu, Sparkles, Trophy, Users } from 'lucide-react';
import { loginHref } from 'zitejs/start';
import { logout } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { claimAdmin, getAdminStatus } from '../lib/showcase.functions';
import { showcaseQuery } from '../lib/showcase';
import { useAdminMutation } from '../lib/useAdminMutation';

const statusQuery = queryOptions({ queryKey: ['adminStatus'], queryFn: () => getAdminStatus() });

export const Route = createFileRoute('/admin')({
  ssr: 'data-only',
  beforeLoad: ({ context, location }) => {
    if (!context.user) throw redirect({ href: loginHref(location.href), reloadDocument: true });
    return { user: context.user };
  },
  loader: ({ context }) => Promise.all([context.queryClient.query(statusQuery), context.queryClient.query(showcaseQuery)]),
  head: () => ({ meta: [{ title: 'Admin · NIICS' }] }),
  component: AdminLayout,
});

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/classes', label: 'Classes', icon: GraduationCap },
  { to: '/admin/categories', label: 'Categories', icon: Layers },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/achievements', label: 'Programs & Results', icon: Award },
  { to: '/admin/hero', label: 'Hero Section', icon: Sparkles },
] as const;

function AdminLayout() {
  const { data: status } = useSuspenseQuery(statusQuery);
  const [open, setOpen] = useState(false);
  if (!status.isAdmin) return <Gate hasAdmins={status.hasAdmins} email={status.email} />;
  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-foreground text-background transition-transform md:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex h-16 items-center gap-2 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary"><Trophy className="h-5 w-5" /></span>
          <div><p className="font-display font-extrabold leading-none">NIICS</p><p className="text-xs opacity-60">Command Panel</p></div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map(n => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} activeOptions={{ exact: n.to === '/admin' }} className="flex items-center gap-3 rounded-lg border-l-4 border-transparent px-3 py-2.5 text-sm font-medium opacity-70 transition hover:bg-background/10 hover:opacity-100" activeProps={{ className: '!border-primary bg-background/10 !opacity-100 text-primary' }}>
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-background/10 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm opacity-70 hover:opacity-100"><ExternalLink className="h-4 w-4" /> View website</Link>
          <button onClick={() => logout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm opacity-70 hover:opacity-100"><LogOut className="h-4 w-4" /> Sign out</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <div className="flex-1 md:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b bg-background px-4 md:hidden">
          <button onClick={() => setOpen(true)} aria-label="Menu"><Menu className="h-5 w-5" /></button>
          <span className="ml-3 font-display font-bold">NIICS Admin</span>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

function Gate({ hasAdmins, email }: { hasAdmins: boolean; email: string | null }) {
  const claim = useAdminMutation(() => claimAdmin(), 'You are now the portal admin');
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-accent to-background p-4">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-lg">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><BookOpen className="h-7 w-7" /></span>
        <h1 className="mt-5 text-2xl font-extrabold">NIICS Admin Portal</h1>
        {hasAdmins ? (
          <p className="mt-2 text-sm text-muted-foreground">{email} doesn't have admin access. Ask an existing admin to add your email to the Admin Emails list.</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">No admin has been set up yet. Claim admin access for <b>{email}</b> to start managing the showcase.</p>
            <Button className="mt-6 w-full" disabled={claim.isPending} onClick={() => claim.mutate(undefined, { onSuccess: () => window.location.reload() })}>Claim admin access</Button>
          </>
        )}
        <div className="mt-4 flex justify-center gap-4 text-sm">
          <Link to="/" className="text-primary">Back to website</Link>
          <button onClick={() => logout()} className="text-muted-foreground">Sign out</button>
        </div>
      </div>
    </div>
  );
}
