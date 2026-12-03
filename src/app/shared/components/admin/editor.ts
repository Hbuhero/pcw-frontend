import {signal, WritableSignal} from '@angular/core';
import {errorMessage} from '../../../services/api.service';

/**
 * The state behind a create/edit dialog: whether it is open, which record it edits, the form values,
 * and the submit cycle (validate → save → close, or show the backend's message).
 *
 * `form` is a plain object bound with `[(ngModel)]="editor.form.field"`; it is replaced on every
 * `start`, so a cancelled edit never leaks into the next one.
 */
export interface Editor<F extends object> {
  readonly open: WritableSignal<boolean>;
  readonly saving: WritableSignal<boolean>;
  readonly tried: WritableSignal<boolean>;
  readonly error: WritableSignal<string | null>;
  /** The uid being edited; null when creating. */
  readonly uid: WritableSignal<string | null>;
  form: F;
  start(uid?: string | null, values?: Partial<F>): void;
  close(): void;
  /** Runs `save` when `valid`; closes on success and returns true, otherwise keeps the dialog open with the error. */
  submit(valid: boolean, save: (form: F) => Promise<unknown>): Promise<boolean>;
}

export function editor<F extends object>(blank: () => F): Editor<F> {
  const state: Editor<F> = {
    open: signal(false), saving: signal(false), tried: signal(false), error: signal<string | null>(null), uid: signal<string | null>(null),
    form: blank(),
    start(uid = null, values = {}) {
      state.form = {...blank(), ...values}; state.uid.set(uid); state.tried.set(false); state.error.set(null); state.open.set(true);
    },
    close() { state.open.set(false); },
    async submit(valid, save) {
      state.tried.set(true); state.error.set(null);
      if (!valid || state.saving()) return false;
      state.saving.set(true);
      try { await save(state.form); state.open.set(false); return true; }
      catch (e) { state.error.set(errorMessage(e)); return false; }
      finally { state.saving.set(false); }
    },
  };
  return state;
}
