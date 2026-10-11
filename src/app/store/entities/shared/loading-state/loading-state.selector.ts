import * as fromLoadingStateTypeReducer from './loading-state.reducer';
import {createSelector} from '@ngrx/store';
import {AppState} from "../../../index";

export const currentState = (state: AppState) => (state[fromLoadingStateTypeReducer.loadingStatesFeatureKey]);

export const selectAllLoadingStates = createSelector(currentState, fromLoadingStateTypeReducer.selectAll);

export const selectLoading = (id: string) => createSelector(selectAllLoadingStates, (loadingStates) => {
  return !!loadingStates.find(l => l.id === id)?.isLoading
})
