import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Share2, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { ChessBadge, PositionBadge, StudentAvatar } from '../../../components/Badges';
import { StudentCard } from '../../../components/StudentCard';
import { buildIndex, showcaseQuery, useShowcase, type StudentStats } from '../../../lib/showcase';

export const Route = createFileRoute('/_site/achievers/$chessNo')({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.query(showcaseQuery);
    const s = data.students.find(x => x.chessNo === params.chessNo);
    if (!s) throw notFound();
    return { name: s.fullName };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Achiever'} · NIICS Achievers` }] }),
  notFoundComponent: () => (
    <div className="container mx-auto px-4 pb-24 pt-40 text-center">
      <h1 className="text-2xl font-bold">Candidate not found</h1>
      <Link to="/achievers" className="mt-3 inline-block text-primary">Back to achievers</Link>
    </div>
  ),
  component: Profile,
});

function Profile() {
  const { chessNo } = Route.useParams();
  const data = useShowcase();
  const { stats, programById } = useMemo(() => buildIndex(data), [data]);
  const s = stats.find(x => x.student.chessNo === chessNo);
  const [shareOpen, setShareOpen] = useState(false);
  if (!s) return null;
  const classmates = stats.filter(x => x.student.classId && x.student.classId === s.student.classId && x.student.id !== s.student.id && x.achievements.length > 0);
  const chips = [
    ['Programs', s.achievements.length],
    ['🥇 1st', s.gold],
    ['🥈 2nd', s.silver],
    ['🥉 3rd', s.bronze],
    ['Points', s.points],
  ] as const;

  return (
    <>
      <section className="border-b bg-gradient-to-br from-secondary via-accent to-background">
        <div className="container mx-auto px-4 pb-10 pt-32">
          <Link to="/achievers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> All achievers</Link>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center">
            <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-28 w-28 rounded-3xl border-4 border-card text-3xl shadow-lg" />
            <div className="flex-1">
              <ChessBadge chessNo={s.student.chessNo} className="text-sm" />
              <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">{s.student.fullName}</h1>
              <p className="mt-1 text-muted-foreground">{s.className} · <span className="font-semibold text-accent-foreground">{s.categoryName}</span></p>
              <div className="mt-4 flex flex-wrap gap-2">
                {chips.map(([l, v]) => (
                  <span key={l} className="rounded-xl border bg-card px-3 py-1.5 text-sm"><span className="text-muted-foreground">{l}</span> <b className="tabular-nums">{v}</b></span>
                ))}
              </div>
            </div>
            <Button size="lg" className="rounded-xl" onClick={() => setShareOpen(true)}><Share2 className="mr-2 h-4 w-4" /> Victory Card</Button>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10">
        <h2 className="mb-4 text-xl font-bold">Achievements</h2>
        <div className="overflow-hidden rounded-2xl border bg-card">
          {s.achievements.length === 0 && <p className="p-6 text-sm text-muted-foreground">No results logged yet.</p>}
          {s.achievements.map(a => {
            const p = programById.get(a.programId ?? '');
            return (
              <div key={a.id} className="flex items-center gap-4 border-b px-5 py-4 last:border-0">
                <div className="flex-1">
                  <p className="font-semibold">{p?.title ?? 'Program removed'}</p>
                  <p className="text-xs text-muted-foreground">{p?.programType} · {a.points} pts</p>
                </div>
                <PositionBadge position={a.position} />
              </div>
            );
          })}
        </div>
      </section>

      {classmates.length > 0 && (
        <section className="container mx-auto px-4 pb-16">
          <h2 className="mb-4 text-xl font-bold">More achievers from {s.className}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {classmates.map(c => <StudentCard key={c.student.id} s={c} />)}
          </div>
        </section>
      )}
      <ShareDialog s={s} open={shareOpen} onOpenChange={setShareOpen} programTitle={id => programById.get(id ?? '')?.title ?? ''} />
    </>
  );
}

function ShareDialog({ s, open, onOpenChange, programTitle }: { s: StudentStats; open: boolean; onOpenChange: (o: boolean) => void; programTitle: (id: string | null) => string }) {
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Profile link copied');
  };
  const share = async () => {
    if (navigator.share) await navigator.share({ title: `${s.student.fullName} · NIICS`, url: window.location.href }).catch(() => {});
    else copy();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Shareable Victory Card</DialogTitle></DialogHeader>
        <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-[hsl(17_88%_40%)] p-6 text-primary-foreground">
          <div className="flex items-center gap-2 text-sm font-bold"><Trophy className="h-4 w-4" /> NIICS · 1st Position Overall</div>
          <div className="mt-6 flex flex-col items-center text-center">
            <StudentAvatar name={s.student.fullName} photoUrl={s.student.photoUrl} className="h-24 w-24 rounded-full border-4 border-white/80 text-2xl" />
            <p className="mt-3 font-mono text-sm opacity-90">#{s.student.chessNo}</p>
            <h3 className="font-display text-2xl font-extrabold">{s.student.fullName}</h3>
            <p className="text-sm opacity-90">{s.className} · {s.categoryName}</p>
          </div>
          <div className="mt-5 space-y-1.5">
            {s.achievements.slice(0, 4).map(a => (
              <div key={a.id} className="flex justify-between rounded-lg bg-white/15 px-3 py-1.5 text-sm">
                <span className="truncate">{programTitle(a.programId)}</span><b>{a.position}</b>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs opacity-80">Darul Huda Intercollegiate Program</p>
        </div>
        <p className="text-center text-xs text-muted-foreground">Take a screenshot to share on WhatsApp or Instagram.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={copy}><Copy className="mr-2 h-4 w-4" /> Copy link</Button>
          <Button onClick={share}><Share2 className="mr-2 h-4 w-4" /> Share</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
