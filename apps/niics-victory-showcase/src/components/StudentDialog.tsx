import { useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { StudentAvatar } from './Badges';
import { useShowcase } from '../lib/showcase';
import { saveStudent } from '../lib/showcase.functions';
import { useAdminMutation } from '../lib/useAdminMutation';
import type { Student } from '../lib/types';

export function StudentDialog({ student, onClose }: { student: Student | null; onClose: () => void }) {
  const data = useShowcase();
  const [chessNo, setChessNo] = useState(student?.chessNo ?? '');
  const [fullName, setFullName] = useState(student?.fullName ?? '');
  const [classId, setClassId] = useState(student?.classId ?? '');
  const [photoUrl, setPhotoUrl] = useState(student?.photoUrl ?? '');
  const { upload, isUploading } = useUpload();
  const dup = data.students.find(s => s.chessNo.toLowerCase() === chessNo.trim().toLowerCase() && s.id !== student?.id);
  const cls = data.classes.find(c => c.id === classId);
  const catName = data.categories.find(c => c.id === cls?.categoryId)?.name;
  const save = useAdminMutation(
    () => saveStudent({ data: { id: student?.id, chessNo, fullName, classId: classId || null, photoUrl: photoUrl.trim() || null } }),
    student ? 'Student updated' : 'Student added',
    onClose,
  );
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setPhotoUrl((await upload(f)).url); } catch { toast.error('Upload failed'); }
  };
  const valid = chessNo.trim() && fullName.trim() && !dup;

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{student ? 'Edit student' : 'Add student'}</DialogTitle></DialogHeader>
        <form className="min-w-0 space-y-4" onSubmit={e => { e.preventDefault(); if (valid) save.mutate(undefined); }}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <StudentAvatar name={fullName || '?'} photoUrl={photoUrl || null} className="h-16 w-16 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <label className="inline-flex w-fit max-w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:border-primary">
                {isUploading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <ImagePlus className="h-4 w-4 shrink-0" />}
                <span>Upload photo</span>
                <input type="file" accept="image/*" className="hidden" onChange={onFile} disabled={isUploading} />
              </label>
              <div className="flex min-w-0 gap-1">
                <Input value={photoUrl} onChange={e => setPhotoUrl(e.target.value)} placeholder="…or paste image URL" className="h-8 min-w-0 flex-1 text-xs" />
                {photoUrl && <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => setPhotoUrl('')}><X className="h-4 w-4" /></Button>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0 space-y-1.5"><Label>Chess No.</Label><Input value={chessNo} onChange={e => setChessNo(e.target.value)} placeholder="402" /></div>
            <div className="min-w-0 space-y-1.5 sm:col-span-2"><Label>Full name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} /></div>
          </div>
          {dup && <p className="text-xs text-destructive">Chess No. {chessNo} is already used by {dup.fullName}.</p>}
          <div className="min-w-0 space-y-1.5">
            <Label>Class</Label>
            <Select value={classId || undefined} onValueChange={setClassId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select a class" /></SelectTrigger>
              <SelectContent>{data.classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            {cls && <p className="text-xs text-muted-foreground">Category: <b className="text-primary">{catName ?? 'Unassigned'}</b></p>}
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!valid || save.isPending || isUploading}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
