import { createFileRoute, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';
import { BookOpen, Menu, Search, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@project/components/ui/dialog';
import { Input } from '@project/components/ui/input';
import { buildIndex, showcaseQuery, useShowcase } from '../lib/showcase';
import { ChessBadge } from '../components/Badges';

export const Route = createFileRoute('/_site')({
  loader: ({ context }) => context.queryClient.query(showcaseQuery),
  component: SiteLayout,
});

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/achievers', label: 'Achievers' },
  { to: '/categories', label: 'Categories' },
  { to: '/programs', label: 'Programs' },
  { to: '/leaderboard', label: 'Leaderboard' },
] as const;

function SiteLayout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 -mb-[88px] px-3 pt-3">
        <div className="container mx-auto flex h-[68px] items-center gap-2 sm:h-[76px] sm:gap-4 rounded-2xl border border-white/60 bg-card/90 px-3 sm:px-4 shadow-lg backdrop-blur-md md:px-6">
          <Logo />
          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {NAV.map(n => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === '/' }} className="rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary" activeProps={{ className: '!bg-primary !text-primary-foreground shadow' }}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setSearchOpen(true)} className="flex items-center gap-2 rounded-full border bg-background px-4 py-2.5 text-sm text-muted-foreground hover:border-primary/40 xl:w-60">
              <Search className="h-4 w-4" /><span className="hidden xl:inline">Search students, programs…</span>
            </button>
            <button className="rounded-lg p-2 lg:hidden" onClick={() => setMenuOpen(o => !o)} aria-label="Menu">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="container mx-auto mt-2 rounded-2xl border bg-card p-2 shadow-lg lg:hidden">
            {NAV.map(n => (
              <Link key={n.to} to={n.to} onClick={() => setMenuOpen(false)} activeOptions={{ exact: n.to === '/' }} className="block rounded-lg px-3 py-2.5 text-sm font-medium" activeProps={{ className: 'text-primary bg-accent' }}>
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-primary text-primary-foreground">
        <div className="container mx-auto flex flex-col items-center justify-between gap-3 px-4 py-8 text-sm opacity-80 md:flex-row">
          <p className="text-center md:text-left">© {new Date().getFullYear()} National Institute for Islamic and Contemporary Studies (NIICS)</p>
        </div>
      </footer>
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useShowcase();
  const { stats, programById } = useMemo(() => buildIndex(data), [data]);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const term = q.trim().toLowerCase();
  const results = term
    ? stats.filter(s => s.student.fullName.toLowerCase().includes(term) || s.student.chessNo.toLowerCase().includes(term) || s.achievements.some(a => programById.get(a.programId ?? '')?.title.toLowerCase().includes(term))).slice(0, 8)
    : [];
  const go = (chessNo: string) => {
    onOpenChange(false);
    setQ('');
    navigate({ to: '/achievers/$chessNo', params: { chessNo } });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">Search achievers</DialogTitle>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Name, chess no. or program…" className="border-0 shadow-none focus-visible:ring-0" />
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {!term && <p className="p-4 text-center text-sm text-muted-foreground">Start typing to find a candidate.</p>}
          {term && results.length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">No matches for “{q}”.</p>}
          {results.map(s => (
            <button key={s.student.id} onClick={() => go(s.student.chessNo)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent">
              <ChessBadge chessNo={s.student.chessNo} />
              <span className="flex-1 truncate font-medium">{s.student.fullName}</span>
              <span className="text-xs text-muted-foreground">{s.className}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Logo() {
  const navigate = useNavigate();
  const clicks = useRef<number[]>([]);
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const now = Date.now();
    clicks.current = [...clicks.current.filter(t => now - t < 2500), now];
    if (clicks.current.length >= 5) {
      clicks.current = [];
      navigate({ to: '/admin' });
    } else if (clicks.current.length === 1) {
      setTimeout(() => {
        if (clicks.current.length === 1) navigate({ to: '/' });
      }, 400);
    }
  };
  return (
    <a href="/" onClick={onClick} className="flex shrink-0 select-none items-center gap-2 sm:gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-primary text-primary sm:h-11 sm:w-11"><BookOpen className="h-5 w-5" /></span>
      <span className="leading-none">
        <span className="block font-display text-xl font-extrabold text-primary sm:text-2xl">NIICS</span>
        <span className="hidden text-[10px] font-medium tracking-wide text-muted-foreground min-[380px]:block">Learn • Compete • Excel</span>
      </span>
    </a>
  );
}
