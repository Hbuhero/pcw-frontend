import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';
import {Actions, createEffect, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Apollo} from 'apollo-angular';
import {DocumentNode} from 'graphql';
import {from, Observable, of} from 'rxjs';
import {catchError, concatMap, groupBy, map, mergeMap, switchMap} from 'rxjs/operators';
import {Envelope, EnvelopeResponse, failure, followSessionRestriction, readEnvelope} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {Pagination, StoreItemActions} from './store-item.actions';
import {StoreItem, StoreItemEntity, StoreItemFiltering, StoreItemOperation} from './store-item.model';

type Row = Record<string, unknown>;

/**
 * The store's GraphQL side, as in NCC: screens dispatch `createUpdateStoreItem`, `removeStoreItem`
 * or `getStoreItems`, and these effects run the operation on the shared Apollo client, unwrap the
 * envelope with the same rules as ApiService, and write the result into the store.
 *
 * As in NCC, a successful write calls `successMessage()`, which also closes every open dialog: that is
 * how an add/edit dialog closes after its save. Every request also ends in an outcome action
 * (`storeItemSaved`, `storeItemRemoved`, `storeItemsLoaded` or `storeItemRequestFailed`) carrying
 * the request's `ref`, for screens that need to react to their own answer.
 */
@Injectable()
export class StoreItemEffects {
  private readonly actions$ = inject(Actions);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  /**
   * Writes run one after another, in order. NCC used exhaustMap, which silently drops a second save
   * while the first is in flight; a dialog already guards against double submits.
   */
  save$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.createUpdateStoreItem),
    concatMap(action => this.mutate<Row>(action.mutation, action.isInput ? {input: action.input} : {...action.input}).pipe(
      mergeMap(result => {
        const saved = result.data ? withId(result.data) : null;
        const message = result.message || 'Saved.';
        this.notification.successMessage(message);
        const out: Action[] = [];
        if (saved) out.push(StoreItemActions.upsertStoreItem({entity: action.entity, storeItem: saved}));
        out.push(StoreItemActions.storeItemSaved({entity: action.entity, storeItem: saved, message, ref: action.ref}));
        return from(out);
      }),
      catchError(error => of(this.failed(action.entity, 'save', error, action.ref))),
    )),
  ));

  remove$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.removeStoreItem),
    concatMap(action => this.mutate<Row>(action.mutation, action.isInput ? {input: action.input} : {...action.input}).pipe(
      mergeMap(result => {
        const message = result.message || 'Removed.';
        this.notification.successMessage(message);
        return from([
          StoreItemActions.deleteStoreItem({entity: action.entity, id: action.id}),
          StoreItemActions.storeItemRemoved({entity: action.entity, id: action.id, message, ref: action.ref}),
        ]);
      }),
      catchError(error => of(this.failed(action.entity, 'remove', error, action.ref))),
    )),
  ));

  /**
   * A newer read of an entity cancels the older one (typing in a search box), but reads of different
   * entities never cancel each other: NCC's single switchMap did, hence its separate MergeMap action.
   */
  get$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.getStoreItems),
    groupBy(action => action.entity),
    mergeMap(reads => reads.pipe(switchMap(action => this.read(action)))),
  ));

  /** Reads that must all land, e.g. several pickers filling the same entity. */
  getMergeMap$ = createEffect(() => this.actions$.pipe(
    ofType(StoreItemActions.getStoreItemsMergeMap),
    mergeMap(action => this.read(action)),
  ));

  private read(action: StoreItemFiltering): Observable<Action> {
    const variables: Record<string, unknown> = action.isNotFiltering
      ? {...action.filtering}
      : {filtering: action.filtering};
    if (action.searchDto) variables['searchDto'] = action.searchDto;
    return this.apollo.query<Record<string, Envelope<Row>>>({query: action.query, variables, fetchPolicy: 'network-only', errorPolicy: 'all'}).pipe(
      map(response => readEnvelope(action.query, response)),
      mergeMap(result => {
        const rows = (result.content ?? result.dataList ?? (result.data ? [result.data] : []))
          .filter((row): row is Row => !!row).map(withId);
        const out: Action[] = [];
        if (result.page) out.push(StoreItemActions.setStoreItemPagination({entity: action.entity, page: result.page as Pagination}));
        out.push(action.useUpsert
          ? StoreItemActions.upsertStoreItem({entity: action.entity, storeItem: rows})
          : StoreItemActions.loadStoreItems({entity: action.entity, storeItems: rows}));
        out.push(StoreItemActions.storeItemsLoaded({entity: action.entity, count: rows.length, ref: action.ref}));
        return from(out);
      }),
      catchError(error => of(this.failed(action.entity, 'load', error, action.ref))),
    );
  }

  private mutate<T>(mutation: DocumentNode, variables: Record<string, unknown>): Observable<Envelope<T>> {
    return this.apollo.mutate<Record<string, Envelope<T>>>({mutation, variables, errorPolicy: 'all'}).pipe(
      map(response => readEnvelope<T>(mutation, response as EnvelopeResponse<T>)),
    );
  }

  /** Writes report failure as a toast, as NCC did; reads leave it to the screen, which shows it in place. */
  private failed(entity: StoreItemEntity, operation: StoreItemOperation, error: unknown, ref?: string): Action {
    const problem = failure(error);
    followSessionRestriction(this.router, problem);
    if (operation !== 'load') this.notification.errorMessage(problem.message);
    return StoreItemActions.storeItemRequestFailed({entity, operation, message: problem.message, code: problem.code, ref});
  }
}

/** The store keys rows by `id`; the API's records carry `uid`. */
function withId(row: Row): StoreItem {
  return {...row, id: String(row['id'] ?? row['uid'])} as StoreItem;
}
