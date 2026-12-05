import {inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Actions, ofType} from '@ngrx/effects';
import {Subscription} from 'rxjs';
import {filter} from 'rxjs/operators';
import {StoreItemActions} from './store-item.actions';

/**
 * Call from a field initializer or constructor (an injection context). Runs `reset` when a
 * `createUpdateStoreItem` or `removeStoreItem` for `entity` fails, so a dialog that shows "Saving…"
 * doesn't spin forever: success closes the dialog, failure now hands control back to the user.
 * The subscription ends with the dialog.
 *
 *   saveLoading = false;
 *   private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
 *
 * Matching is by entity: at most one dialog per entity is saving at a time (a dialog closes on success).
 */
export function resetOnSaveFailure(entity: string, reset: (message?: string) => void): Subscription {
  return inject(Actions).pipe(
    ofType(StoreItemActions.createUpdateStoreItemFailed, StoreItemActions.removeStoreItemFailed),
    filter((action) => action.entity === entity),
    takeUntilDestroyed(),
  ).subscribe((action) => reset(action.message));
}
