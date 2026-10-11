import * as fromStreetReducer from './street.reducer';
import {createSelector} from '@ngrx/store';
import {AppState} from "../../../../index";

export const currentState = (state: AppState) => (state[fromStreetReducer.streetsFeatureKey]);

export const selectAllStreets = createSelector(currentState, fromStreetReducer.selectAll);

export const selectStreetsLoadingState = createSelector(currentState, fromStreetReducer.getLoading);
