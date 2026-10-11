import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Apollo } from 'apollo-angular';
import { Store } from '@ngrx/store';
import { exhaustMap, map, mergeMap } from 'rxjs/operators';
import { StoreItemActions } from './store-item.actions';
import { BaseResponse } from '../../base.entity';
import { NotificationService } from '../../../services/notification.service';
import { PaginationService } from '../../../services/pagination.service';
import { switchMap } from 'rxjs';
import { AppState } from '../../index';
import _ from 'lodash';

@Injectable()
export class StoreItemEffects {
  create$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(StoreItemActions.createUpdateStoreItem),
        exhaustMap((action) => {
          return this.apollo
            .mutate({
              mutation: _.cloneDeep(action?.mutation),
              variables: action?.isInput
                ? { input: action?.input }
                : { ...action?.input },
            })
            .pipe(
              map(({ data }: any) => {
                const result: BaseResponse<any> = Object.values(data)[0];
                if (result?.response?.status) {
                  let closeModal = action?.closeAllModal;
                  if (closeModal == undefined) {
                    closeModal = true;
                  }
                  this.notificationService.successMessage(
                    result?.response?.message,
                    null,
                    null,
                    closeModal,
                  );
                  this.store.dispatch(
                    StoreItemActions.upsertStoreItem({
                      storeItem: result?.data,
                      entity: action?.entity,
                    }),
                  );

                  if (action?.follower) {
                    action.follower(result.data?.uuid);
                  }

                  if (action?.removeObject) {
                    action?.removeObject?.ids?.forEach((id) => {
                      this.store.dispatch(
                        StoreItemActions.deleteStoreItem({
                          id: id,
                          entity: action?.removeObject?.entity,
                        }),
                      );
                    });
                  }
                } else {
                  this.notificationService.errorMessage(
                    result?.response?.message,
                  );
                }
              }),
            );
        }),
      ),
    { dispatch: false },
  );

  delete$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(StoreItemActions.removeStoreItem),
        exhaustMap((action) => {
          return this.apollo
            .mutate({
              mutation: _.cloneDeep(action?.mutation),
              variables: action?.input,
            })
            .pipe(
              map(({ data }: any) => {
                const result: BaseResponse<any> = Object.values(data)[0];
                if (result?.response?.status) {
                  let closeModal = action?.closeAllModal;
                  if (closeModal == undefined) {
                    closeModal = true;
                  }
                  this.notificationService.successMessage(
                    result?.response?.message,
                    null,
                    null,
                    closeModal,
                  );
                  this.store.dispatch(
                    StoreItemActions.deleteStoreItem({
                      id: action?.id,
                      entity: action?.entity,
                    }),
                  );
                } else {
                  this.notificationService.errorMessage(
                    result?.response?.message,
                  );
                }
              }),
            );
        }),
      ),
    { dispatch: false },
  );

  get$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(StoreItemActions.getStoreItems),
        switchMap((action) => {
          return this.apollo
            .query({
              query: _.cloneDeep(action?.query),
              variables: action?.isNotFiltering
                ? action?.filtering
                : { filtering: action?.filtering },
              fetchPolicy: 'network-only',
            })
            .pipe(
              map(({ data }: any) => {
                const result: any = Object.values(data)[0];
                if (result?.response?.status) {
                  if (result?.page) {
                    this.store.dispatch(
                      StoreItemActions.setStoreItemPagination({
                        page: result?.page,
                        entity: action?.entity,
                      }),
                    );
                  }
                  if (result?.summary) {
                    this.store.dispatch(
                      StoreItemActions.setStoreItemSummary({
                        summary: result?.summary,
                        entity: action?.entity,
                      }),
                    );
                  }
                  this.store.dispatch(
                    StoreItemActions.loadStoreItems({
                      storeItems: result?.data,
                      entity: action?.entity,
                    }),
                  );
                } else {
                  this.notificationService.errorMessage(
                    result?.response?.message,
                  );
                }
              }),
            );
        }),
      ),
    { dispatch: false },
  );

  getMergeMap$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(StoreItemActions.getStoreItemsMergeMap),
        mergeMap((action) => {
          return this.apollo
            .query({
              query: _.cloneDeep(action?.query),
              variables: action?.isNotFiltering
                ? action?.filtering
                : { filtering: action?.filtering },
              fetchPolicy: 'network-only',
            })
            .pipe(
              map(({ data }: any) => {
                const result: any = Object.values(data)[0];
                if (result?.response?.status) {
                  if (result?.page) {
                    this.store.dispatch(
                      StoreItemActions.setStoreItemPagination({
                        page: result?.page,
                        entity: action?.entity,
                      }),
                    );
                  }
                  if (result?.summary) {
                    this.store.dispatch(
                      StoreItemActions.setStoreItemSummary({
                        summary: result?.summary,
                        entity: action?.entity,
                      }),
                    );
                  }
                  if (action?.useUpsert) {
                    this.store.dispatch(
                      StoreItemActions.upsertStoreItem({
                        storeItem: result?.data,
                        entity: action?.entity,
                      }),
                    );
                  } else {
                    this.store.dispatch(
                      StoreItemActions.loadStoreItems({
                        storeItems: result?.data,
                        entity: action?.entity,
                      }),
                    );
                  }
                } else {
                  this.store.dispatch(
                    StoreItemActions.loadStoreItems({
                      storeItems: [],
                      entity: action?.entity,
                    }),
                  );

                  this.notificationService.errorMessage(
                    result?.response?.message,
                  );
                }
              }),
            );
        }),
      ),
    { dispatch: false },
  );

  constructor(
    private actions$: Actions,
    private apollo: Apollo,
    private store: Store<AppState>,
    private notificationService: NotificationService,
    private paginationService: PaginationService,
  ) {}
}
