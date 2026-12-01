import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

/** A mutation that refreshes all showcase data and toasts its outcome. */
export function useAdminMutation<V, R = unknown>(fn: (v: V) => Promise<R>, success: string | ((r: R) => string), onDone?: (r: R) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async r => {
      await qc.invalidateQueries({ queryKey: ['showcase'] });
      toast.success(typeof success === 'function' ? success(r) : success);
      onDone?.(r);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
