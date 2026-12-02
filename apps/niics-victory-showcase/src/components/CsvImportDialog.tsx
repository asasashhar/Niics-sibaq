import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { importStudents } from '../lib/showcase.functions';
import { useAdminMutation } from '../lib/useAdminMutation';

function parse(text: string) {
  return text
    .split(/\r?\n/)
    .map(l => l.split(',').map(c => c.trim().replace(/^"|"$/g, '')))
    .filter(c => c.length >= 2 && c[0] && c[1])
    .filter(c => !/^chess/i.test(c[0]!))
    .map(c => ({ chessNo: c[0]!, fullName: c[1]!, className: c[2] ?? '' }));
}

export function CsvImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [text, setText] = useState('');
  const rows = parse(text);
  const run = useAdminMutation(
    () => importStudents({ data: { rows } }),
    r => `Imported ${r.added} student(s)${r.skipped.length ? ` · skipped/flagged: ${r.skipped.join(', ')}` : ''}`,
    () => { setText(''); onOpenChange(false); },
  );
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setText(await f.text());
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk CSV Import</DialogTitle>
          <DialogDescription>One student per line: <code>chess_no, full_name, class_name</code>. Duplicate chess numbers are skipped.</DialogDescription>
        </DialogHeader>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={onFile}
          className="w-full max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary"
        />
        <Textarea rows={8} value={text} onChange={e => setText(e.target.value)} placeholder={'chess_no, full_name, class_name\n701, Muhammed Ziyad, Secondary 1'} className="w-full font-mono text-xs" />
        <p className="text-xs text-muted-foreground">{rows.length} row(s) ready</p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!rows.length || run.isPending} onClick={() => run.mutate(undefined)}>Import {rows.length || ''}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
