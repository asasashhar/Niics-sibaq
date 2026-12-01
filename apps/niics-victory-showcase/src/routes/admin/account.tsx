import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useMutation, queryOptions, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { getAdminStatus, updateAdminCredentials } from '../../lib/showcase.functions';

const statusQuery = queryOptions({ queryKey: ['adminStatus'], queryFn: () => getAdminStatus() });

export const Route = createFileRoute('/admin/account')({ component: Account });

function Account() {
  const { data } = useSuspenseQuery(statusQuery);
  const qc = useQueryClient();
  const [username, setUsername] = useState(data.username ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const save = useMutation({
    mutationFn: () => updateAdminCredentials({ data: { currentPassword: current, username, newPassword: next || undefined } }),
    onSuccess: () => {
      toast.success('Login details updated');
      setCurrent(''); setNext(''); setConfirm('');
      return qc.invalidateQueries({ queryKey: ['adminStatus'] });
    },
    onError: e => toast.error(e.message),
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next && next.length < 6) return toast.error('New password must be at least 6 characters.');
    if (next !== confirm) return toast.error('New passwords do not match.');
    save.mutate();
  };
  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-extrabold">Login & Password</h1>
      <p className="mt-1 text-sm text-muted-foreground">Change the username and password used to open this admin panel.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
        <Field id="un" label="Username" value={username} onChange={setUsername} />
        <Field id="np" label="New password (leave blank to keep)" type="password" value={next} onChange={setNext} />
        <Field id="cp2" label="Confirm new password" type="password" value={confirm} onChange={setConfirm} />
        <Field id="cp" label="Current password (required)" type="password" value={current} onChange={setCurrent} />
        <Button type="submit" disabled={save.isPending || !current}>{save.isPending ? 'Saving…' : 'Save changes'}</Button>
      </form>
    </div>
  );
}

function Field({ id, label, value, onChange, type = 'text' }: { id: string; label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
