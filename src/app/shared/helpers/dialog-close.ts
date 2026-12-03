import {MatDialogRef, MatDialogState} from '@angular/material/dialog';

/**
 * A dialog component that implements this decides whether it may close: `canClose = () => !this.saving();`
 * or, to ask about unsaved changes first, return a Promise. Escape, the header's close button and
 * the save area's Cancel all go through requestClose(), so the rule lives in one place.
 */
export interface DialogCloseGuard {
  canClose(): boolean | Promise<boolean>;
}

/** Close `ref` unless its component's guard says no. Resolves true when it closed. */
export async function requestClose(ref: MatDialogRef<unknown, unknown>, result?: unknown): Promise<boolean> {
  if (ref.getState() !== MatDialogState.OPEN) return false;
  const guard = ref.componentInstance as Partial<DialogCloseGuard> | null;
  if (guard?.canClose && !(await guard.canClose())) return false;
  if (ref.getState() !== MatDialogState.OPEN) return false;
  ref.close(result);
  return true;
}
