import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Copy, Download, Loader2, Share2, Trophy } from 'lucide-react';
import { VictoryCard } from '../../../components/VictoryCard';
import type { Program } from '../../../lib/types';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { ChessBadge, ResultBadges, StudentAvatar } from '../../../components/Badges';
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
                <ResultBadges position={a.position} grade={a.grade} />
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
      <ShareDialog s={s} open={shareOpen} onOpenChange={setShareOpen} programById={programById} />
    </>
  );
}

function ShareDialog({ s, open, onOpenChange, programById }: { s: StudentStats; open: boolean; onOpenChange: (o: boolean) => void; programById: Map<string, Program> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Profile link copied');
  };
  const share = async () => {
    if (navigator.share) await navigator.share({ title: `${s.student.fullName} · NIICS`, url: window.location.href }).catch(() => {});
    else copy();
  };
  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const { toPng } = await import('html-to-image');
      const url = await toPng(ref.current, { pixelRatio: 3, cacheBust: true });
      const a = document.createElement('a');
      a.href = url;
      a.download = `NIICS-${s.student.chessNo}-victory-card.png`;
      a.click();
    } catch {
      toast.error('Could not create the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95vh] overflow-y-auto bg-[hsl(45_30%_97%)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-left">
            <Trophy className="h-8 w-8 text-primary" />
            <span><span className="block font-display text-xl font-extrabold">Shareable Victory Card</span><span className="block text-sm font-normal text-muted-foreground">Celebrate your achievement</span></span>
          </DialogTitle>
        </DialogHeader>
        <VictoryCard ref={ref} s={s} programById={programById} />
        <Button className="w-full rounded-xl" size="lg" disabled={busy} onClick={download}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />} Download card
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="rounded-xl" onClick={copy}><Copy className="mr-2 h-4 w-4" /> Copy link</Button>
          <Button variant="outline" className="rounded-xl" onClick={share}><Share2 className="mr-2 h-4 w-4" /> Share</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
