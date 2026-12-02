import { useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@project/components/ui/alert-dialog';

import { cn } from '@project/components/lib/utils';

export function AdminHeader({ title, text, actions }: { title: string; text: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold text-primary md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ConfirmDelete({ title, description, onConfirm, disabled }: { title: string; description: string; onConfirm: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="icon" variant="ghost" disabled={disabled} onClick={() => setOpen(true)} aria-label="Delete" className="text-muted-foreground hover:text-destructive">
        <Trash2 className="h-4 w-4" />
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirm}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cn('min-w-0 w-full overflow-hidden rounded-2xl border bg-card shadow-sm', className)}>{children}</div>;
}

export const th = 'px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground';
export const td = 'px-4 py-3';
