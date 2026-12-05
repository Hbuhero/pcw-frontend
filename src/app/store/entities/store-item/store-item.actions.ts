import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Update } from '@ngrx/entity';

import {StoreItem, StoreItemDeleteInput, StoreItemEntity, StoreItemFiltering, StoreItemInput} from './store-item.model';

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
    // A write the server refused or that never arrived; the screen that dispatched it resets its busy state.
    'CreateUpdateStoreItem Failed': props<{ entity: string, message?: string }>(),
    'RemoveStoreItem Failed': props<{ entity: string, message?: string }>(),
    'GetStoreItems':  props<StoreItemFiltering>(),
    'GetStoreItemsMergeMap':  props<StoreItemFiltering>(),

  }
});
