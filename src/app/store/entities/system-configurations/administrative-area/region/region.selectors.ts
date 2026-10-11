import * as fromRegionReducer from './region.reducer';
import {createSelector} from '@ngrx/store';
import {AppState} from "../../../../index";

export const currentState = (state: AppState) => (state[fromRegionReducer.regionsFeatureKey]);

export const selectAllRegions = createSelector(currentState, fromRegionReducer.selectAll);

export const selectLRegionsLoadingState = createSelector(currentState, fromRegionReducer.getLoading);
