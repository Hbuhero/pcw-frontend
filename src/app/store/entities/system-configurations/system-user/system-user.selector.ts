import * as fromSystemUserTypeReducer from './system-user.reducer';
import {createSelector} from '@ngrx/store';
import {AppState} from "../../../index";

export const currentState = (state: AppState) => (state[fromSystemUserTypeReducer.systemUsersFeatureKey]);

export const selectAllSystemUsers = createSelector(currentState, fromSystemUserTypeReducer.selectAll);

export const selectModSystemUsers = createSelector(selectAllSystemUsers, (systemUsers) => {
  return systemUsers.map(d => {
    return {
      ...d,
      name: `${d.firstName} ${d.lastName}`,
      value: d.uuid
    }
  })
})

