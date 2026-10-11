import {Injectable} from '@angular/core';
import {Actions, createEffect, ofType} from '@ngrx/effects';
import {Apollo} from 'apollo-angular';
import {map, switchMap} from 'rxjs/operators';

import {Store} from '@ngrx/store';
import {NotificationService} from '../../../../services/notification.service';
import {
  getAllSystemUsers,
  upsertSystemUsers
} from "./system-user.actions";
import {SystemUser} from "./system-user.model";
import {AppState} from "../../../index";
import {Location} from '@angular/common';
import {setLoadingState} from "../../shared/loading-state/loading-state.actions";
import {PaginationService} from "../../../../services/pagination.service";
import {GET_SYSTEM_USERS} from "./system-user.graphql";

@Injectable()
export class SystemUserEffects {

  get = createEffect(() => this.actions$.pipe(
    ofType(getAllSystemUsers),
    switchMap((action) => {
      this.store.dispatch(setLoadingState({ loadingState : { id: 'systemUser', isLoading: true}}))
      return this.apollo.query({
        query: GET_SYSTEM_USERS
      }).pipe(
        map(({ data }: any) => {
          const result: any = Object.values(data)[0];
          if (result?.response?.status) {
            this.store.dispatch(upsertSystemUsers({ systemUsers: result?.data as SystemUser[] }));
          }else {
            this.notificationService.errorMessage(result?.response?.message);
          }
          this.store.dispatch(setLoadingState({ loadingState : { id: 'systemUser', isLoading: false}}))
        })
      );
    })
  ), { dispatch: false });

  constructor(
    private actions$: Actions,
    private apollo: Apollo,
    private store: Store<AppState>,
    private notificationService: NotificationService,
    private paginationService: PaginationService
  ) {
  }
}
