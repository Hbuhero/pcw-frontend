import {inject, Injectable} from '@angular/core';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItem} from '../../../store/entities/store-item/store-item.model';
import {PcwApiService} from '../../domain/pcw-api.service';
import {ReferenceApi} from './reference-api.model';

export interface ReferenceRow extends StoreItem {uid: string; name: string; [key: string]: unknown;}
export interface ReferencePage<T> {items: T[]; total: number; page: number;}

/** Adapts the live flat PCW envelope to the generic store-item entity cache. */
@Injectable({providedIn: 'root'})
export class ReferenceStoreService {
  private readonly api = inject(PcwApiService);
  private readonly store = inject(Store<AppState>);

  async page<T extends ReferenceRow>(spec: ReferenceApi<unknown>, options: {
    page: number; search: string; includeInactive: boolean;
  }): Promise<ReferencePage<T>> {
    const def = spec.definition;
    const result = await this.api.page<T>(def.pageField, def.filterType, def.selection, {
      page: options.page, size: 15,
      filtering: {[def.inactiveFilter]: options.includeInactive, ...(options.search.trim() ? {search: options.search.trim()} : {})},
    });
    // The old store-item adapter identifies rows by `id`; the current PCW API uses `uid`.
    const items = result.items.map(row => ({...row, id: row.uid}));
    return {...result, items};
  }

  replacePage(spec: ReferenceApi<unknown>, items: ReferenceRow[]): void {
    this.store.dispatch(StoreItemActions.loadStoreItems({entity: spec.entity, storeItems: items}));
  }

  async choices<T extends ReferenceRow>(spec: ReferenceApi<unknown>, search: string): Promise<T[]> {
    const def = spec.definition;
    const result = await this.api.page<T>(def.pageField, def.filterType, def.selection, {
      page: 1, size: 100, filtering: {[def.inactiveFilter]: false, ...(search.trim() ? {search: search.trim()} : {})},
    });
    return result.items;
  }

  async one<T extends ReferenceRow>(spec: ReferenceApi<unknown>, uid: string): Promise<T> {
    return this.api.one<T>(spec.definition.detailField, spec.definition.selection, uid);
  }

  async save<T extends ReferenceRow>(spec: ReferenceApi<unknown>, value: Record<string, unknown>, uid?: string): Promise<T> {
    const def = spec.definition;
    const input = spec.toInput(value) as Record<string, unknown>;
    const row = uid
      ? await this.api.command<T>(def.updateField, def.inputType, {...input,uid}, def.selection)
      : await this.api.command<T>(def.createField, def.inputType, input, def.selection);
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity: spec.entity, storeItem: {...row, id: row.uid}}));
    return row;
  }

  async archive<T extends ReferenceRow>(spec: ReferenceApi<unknown>, uid: string): Promise<T> {
    const def = spec.definition;
    const existing=await this.one<T>(spec,uid);
    const row = def.archiveField.startsWith('createUpdate')
      ? await this.api.command<T>(def.archiveField,def.inputType,{...spec.toInput(existing),uid,active:false},def.selection)
      : await this.api.commandUid<T>(def.archiveField,uid,def.selection);
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity: spec.entity, storeItem: {...row, id: row.uid}}));
    return row;
  }
}
