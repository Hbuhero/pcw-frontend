import {Injectable} from '@angular/core';
import {Actions, createEffect, ofType} from '@ngrx/effects';
import {Action, Store} from '@ngrx/store';
import {EMPTY, Observable} from 'rxjs';
import {catchError, map, mergeMap, switchMap} from 'rxjs/operators';
import _ from 'lodash';
import {StoreItemActions} from './store-item.actions';
import {StoreItem, StoreItemFiltering} from './store-item.model';
import {BaseResponse, firstResult} from '../../base.entity';
import {NotificationService} from '../../../services/notification.service';
import {GraphqlService} from '../../../services/graphql.service';
import {AppState} from '../../index';

/**
 * NCC's store effects. Screens dispatch `createUpdateStoreItem`, `removeStoreItem` or `getStoreItems`;
 * the operation runs through GraphqlService, the envelope is read here, and the rows go into the store.
 * A successful write calls `successMessage()`, which also closes the open dialogs (unless the action sets
 * `closeDialogs: false`, for a dialog stacked over another form); a failed one dispatches
 * `createUpdateStoreItemFailed` / `removeStoreItemFailed` so the dialog can stop its busy state
 * (see `resetOnSaveFailure`). Writes run with mergeMap: one slow request must not swallow the next save
 * (exhaustMap dropped every write while one was in flight, for every entity). Double submits are
 * prevented where they start: the save button is disabled while its dialog is saving.
 *
 * Two differences from NCC, both kept small: records are keyed by `uid` (PCW has no numeric `id`), so
 * rows get `id = uid`; and a failed request is caught and toasted, because an uncaught error would end
 * the effect and no later save or load would run until the page reloaded.
 */
@Injectable()
export class StoreItemEffects {

  create$ = createEffect(() => this.actions$.pipe(
      ofType(StoreItemActions.createUpdateStoreItem),
      mergeMap((action) => {
        return this.graphqlService
          .mutateObservable({
            mutation: _.cloneDeep(action?.mutation),
            variables: action?.isInput ? {input: action?.input} : {...action?.input}
          })
          .pipe(
            map(({data}: any) => {
              const result: BaseResponse<any> | undefined = firstResult(data);
              if (result?.status) {
                this.notificationService.successMessage(result?.message, undefined, undefined, action?.closeDialogs ?? true);
                if (result?.data || result?.dataList) {
                  this.store.dispatch(StoreItemActions.upsertStoreItem({
                    storeItem: withId(result?.data ?? result?.dataList),
                    entity: action?.entity
                  }));
                }
              } else {
                this.notificationService.errorMessage(result?.message);
                this.store.dispatch(StoreItemActions.createUpdateStoreItemFailed({entity: action?.entity, message: result?.message}));
              }
            }),
            catchError((error) => this.failed(error, (message) =>
              StoreItemActions.createUpdateStoreItemFailed({entity: action?.entity, message}))),
          );
      })
    ),
    {dispatch: false}
  );

  delete$ = createEffect(() => this.actions$.pipe(
      ofType(StoreItemActions.removeStoreItem),
      mergeMap((action) => {
        return this.graphqlService
          .mutateObservable({
            mutation: _.cloneDeep(action?.mutation),
            variables: action?.isInput ? {input: action?.input} : action?.input
          })
          .pipe(
            map(({data}: any) => {
              const result: BaseResponse<any> | undefined = firstResult(data);
              if (result?.status) {
                this.notificationService.successMessage(result?.message);
                this.store.dispatch(StoreItemActions.deleteStoreItem({
                  id: action?.id,
                  entity: action?.entity
                }));
              } else {
                this.notificationService.errorMessage(result?.message);
                this.store.dispatch(StoreItemActions.removeStoreItemFailed({entity: action?.entity, message: result?.message}));
              }
            }),
            catchError((error) => this.failed(error, (message) =>
              StoreItemActions.removeStoreItemFailed({entity: action?.entity, message}))),
          );
      })
    ),
    {dispatch: false}
  );

  get$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.getStoreItems),
    switchMap((action) => this.read(action)),
  ), {dispatch: false});

  getMergeMap$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.getStoreItemsMergeMap),
    mergeMap((action) => this.read(action)),
  ), {dispatch: false});

  constructor(private readonly actions$: Actions,
              private readonly graphqlService: GraphqlService,
              private readonly store: Store<AppState>,
              private readonly notificationService: NotificationService,
  ) {
  }

  private read(action: StoreItemFiltering): Observable<void> {
    return this.graphqlService.queryObservable({
      query: _.cloneDeep(action?.query),
      variables: action?.isNotFiltering
        ? {searchDto: action?.searchDto, ...action?.filtering}
        : {searchDto: action?.searchDto, filtering: action?.filtering},
    }).pipe(
      map(({data}: any) => {
        const rawResult: any = data ? Object.values(data)[0] : undefined;
        if (Array.isArray(rawResult)) {
          this.load(action, rawResult);
          return;
        }
        const result: BaseResponse<any> = rawResult as BaseResponse<any>;
        if (result?.status) {
          if (result?.content) {
            this.store.dispatch(StoreItemActions.setStoreItemPagination({
              page: result.page as any, entity: action?.entity
            }));
            this.load(action, Array.isArray(result?.content) ? result?.content : [result?.content]);
          } else {
            this.load(action, result?.dataList ?? [result?.data]);
          }
        } else if (result?.message) {
          this.notificationService.errorMessage(result?.message);
        }
      }),
      catchError((error) => this.failed(error)),
    );
  }

  private load(action: StoreItemFiltering, rows: any[]): void {
    const storeItems = rows.filter(Boolean).map(withId);
    this.store.dispatch(action?.useUpsert
      ? StoreItemActions.upsertStoreItem({storeItem: storeItems, entity: action?.entity})
      : StoreItemActions.loadStoreItems({storeItems, entity: action?.entity}));
  }

  /** Toast the error and, for a write, announce the failure; EMPTY keeps the effect alive for later actions. */
  private failed(error: unknown, failure?: (message: string) => Action): Observable<never> {
    const message = (error as Error)?.message || 'Something went wrong. Try again.';
    this.notificationService.errorMessage(message);
    if (failure) this.store.dispatch(failure(message));
    return EMPTY;
  }
}

/** The store keys rows by `id`; PCW's records carry `uid`. */
function withId(row: any): any {
  if (Array.isArray(row)) return row.map(withId);
  return row && typeof row === 'object' ? {...row, id: String(row.id ?? row.uid)} as StoreItem : row;
}
