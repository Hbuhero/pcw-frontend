import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Update } from '@ngrx/entity';
import {Actions, ofType} from '@ngrx/effects';
import {Observable} from 'rxjs';
import {filter, take} from 'rxjs/operators';

import {StoreItem, StoreItemDeleteInput, StoreItemEntity, StoreItemFiltering, StoreItemInput, StoreItemOperation} from './store-item.model';

export interface Pagination {
  number: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  currentPageNumber: number;
  nextPageNumber: number;
  previousPageNumber: number;
  numberOfPages: number;
  totalElements: number;
}

export const StoreItemActions = createActionGroup({
  source: 'StoreItem/API',
  events: {
    'Load StoreItems': props<{ storeItems: StoreItem[], entity: string }>(),
    'Add StoreItem': props<{ storeItem: StoreItem }>(),
    'Upsert StoreItem': props<{ storeItem?: StoreItem | StoreItem[], entity: string }>(),
    'Add StoreItems': props<{ storeItems: StoreItem[] }>(),
    'Upsert StoreItems': props<{ storeItems: StoreItem[] }>(),
    'Update StoreItem': props<{ storeItem: Update<StoreItem> }>(),
    'Update StoreItems': props<{ storeItems: Update<StoreItem>[] }>(),
    'Delete StoreItem': props<{ id: string, entity: string }>(),
    'Delete StoreItems': props<{ ids: string[] }>(),
    'Clear StoreItems': emptyProps(),

    'Set StoreItem Pagination': props<{ page: Pagination, entity: StoreItemEntity }>(),
    'Set StoreItem Summary': props<{ summary: any, entity: StoreItemEntity }>(),
    // Effects actions
    'CreateUpdateStoreItem': props<StoreItemInput>(),
    'removeStoreItem': props<StoreItemDeleteInput>(),
    'GetStoreItems':  props<StoreItemFiltering>(),
    'GetStoreItemsMergeMap':  props<StoreItemFiltering>(),

    // Outcomes of the effects actions, echoing the request's `ref`
    'StoreItem Saved': props<{ entity: StoreItemEntity, storeItem: StoreItem | null, message: string, ref?: string }>(),
    'StoreItem Removed': props<{ entity: StoreItemEntity, id: string, message: string, ref?: string }>(),
    'StoreItems Loaded': props<{ entity: StoreItemEntity, count: number, ref?: string }>(),
    'StoreItem Request Failed': props<{ entity: StoreItemEntity, operation: StoreItemOperation, message: string, code: number | null, ref?: string }>(),
  }
});

const outcomes = [
  StoreItemActions.storeItemSaved, StoreItemActions.storeItemRemoved,
  StoreItemActions.storeItemsLoaded, StoreItemActions.storeItemRequestFailed,
] as const;

export type StoreItemOutcome = ReturnType<(typeof outcomes)[number]>;

/**
 * The one outcome of the request dispatched with `ref`. Subscribe before dispatching.
 *
 *   const ref = newRequestRef();
 *   settled(this.actions$, ref).subscribe(outcome => isFailure(outcome) ? … : …);
 *   this.store.dispatch(StoreItemActions.createUpdateStoreItem({ref, …}));
 */
export function settled(actions$: Actions, ref: string): Observable<StoreItemOutcome> {
  return actions$.pipe(ofType(...outcomes), filter(action => action.ref === ref), take(1));
}

export function isFailure(outcome: StoreItemOutcome): outcome is ReturnType<typeof StoreItemActions.storeItemRequestFailed> {
  return outcome.type === StoreItemActions.storeItemRequestFailed.type;
}
