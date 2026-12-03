import {Action, ActionReducer, ActionReducerMap, MetaReducer} from '@ngrx/store';
import * as fromStoreItem from './entities/store-item/store-item.reducer';
import {sessionEnded} from './session.actions';

export interface AppState {
  [fromStoreItem.storeItemsFeatureKey]: fromStoreItem.State;
}

export const reducers: ActionReducerMap<AppState> = {
  [fromStoreItem.storeItemsFeatureKey]: fromStoreItem.reducer,
};

/** Wipe every slice when the session ends, so the next person on this browser sees nothing of the last. */
export function clearOnSessionEnd(reducer: ActionReducer<AppState>): ActionReducer<AppState> {
  return (state: AppState | undefined, action: Action): AppState =>
    reducer(action.type === sessionEnded.type ? undefined : state, action);
}

// Always on: this was dev-only before, which left a signed-out user's data in memory in production.
export const metaReducers: MetaReducer<AppState>[] = [clearOnSessionEnd];

export const appState = (state: AppState) => state;
