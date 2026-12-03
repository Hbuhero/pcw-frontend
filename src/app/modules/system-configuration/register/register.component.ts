import {ChangeDetectionStrategy, Component, computed, inject, OnDestroy, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {MatButtonModule} from '@angular/material/button';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatDialogRef, MatDialogState} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {ActivatedRoute} from '@angular/router';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn, TableSort} from '../../../shared/components/data-table/data-table.model';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService, requestClose} from '../../../services/dialog.service';
import {REGISTER_DEFINITIONS, RegisterDefinition, RegisterKey} from '../../../shared/domain/registers';
import {EQUIPMENT_AVAILABILITY_PAGE} from '../../../store/entities/equipment/equipment.graphql';
import {EquipmentAvailability} from '../../../shared/domain/interfaces';
import {RegisterRecordComponent, RegisterRecordData} from './register-record/register-record.component';

/**
 * A reference register (currencies, and the customer/equipment/operator definitions): a searchable
 * list, and a side sheet per record. Leaving the page asks the open sheet first, so a draft isn't lost.
 */
@Component({
  selector: 'pcw-register-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule, DataTableComponent, EmptyDataComponent, SearchFieldComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);
  private readonly currencyCache = toSignal(this.store.select(selectStoreItems(StoreItemEntity.currency)), {initialValue: []});
  protected readonly access = inject(AccessService);
  protected readonly key = this.route.snapshot.data['register'] as RegisterKey;
  protected readonly definition: RegisterDefinition = REGISTER_DEFINITIONS[this.key];
  private readonly otherRows = signal<Record<string, any>[]>([]);
  private readonly pageUids = signal<string[]>([]);
  protected readonly rows = computed(() => {
    if (this.key !== 'currencies') return this.otherRows();
    const byUid = new Map((this.currencyCache() as Record<string, any>[]).map(row => [row['uid'], row]));
    return this.pageUids().flatMap(uid => byUid.has(uid) ? [byUid.get(uid)!] : []);
  });
  protected readonly displayRows = computed(() => this.rows().map(row => ({...row, state: row['active'] === false ? 'Inactive' : 'Active'})));
  protected readonly loading = signal(false);
  protected readonly listError = signal<string | null>(null);
  protected readonly page = signal(1); protected readonly total = signal(0); protected readonly search = signal('');
  protected readonly sort = signal<TableSort | null>(null); protected readonly includeInactive = signal(false);
  protected readonly availabilityRows = signal<Array<Record<string, any>>>([]); protected readonly availabilityLoading = signal(false);
  protected readonly availabilityError = signal<string | null>(null); protected readonly availabilityPage = signal(1); protected readonly availabilityTotal = signal(0);
  protected readonly availabilityColumns: DataColumn[] = [{key: 'code', label: 'Code'}, {key: 'name', label: 'Equipment'},
    {key: 'readiness', label: 'Readiness'}, {key: 'possession', label: 'Possession'}, {key: 'reason', label: 'Context'}];
  protected readonly availabilityKey = (row: Record<string, any>) => row['equipmentUid'] as string;
  private sheet: MatDialogRef<unknown> | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private listRequest = 0;

  constructor() { void this.init(); }
  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) { await this.load(); if (this.key === 'equipment') await this.loadAvailability(); }
  }
  protected canView(): boolean { return this.access.can(this.definition.viewPermission); }
  protected canManage(): boolean { return this.access.can(this.definition.managePermission); }

  protected async load(): Promise<void> {
    if (!this.canView()) return;
    const request = ++this.listRequest;
    this.loading.set(true); this.listError.set(null);
    try {
      const filtering: Record<string, unknown> = {[this.definition.inactiveFilter]: this.includeInactive()};
      if (this.search().trim()) filtering['search'] = this.search().trim();
      const result = await this.api.page<Record<string, any>>(this.definition.documents.page,
        {page: this.page(), sortBy: this.sort()?.key || 'createdAt', sortDirection: this.sort()?.direction === 'asc' ? 'ASC' : 'DESC'}, {filtering});
      if (request !== this.listRequest) return;
      result.items.forEach(row => this.cacheCurrency(row));
      this.pageUids.set(result.items.map(row => row['uid']));
      this.otherRows.set(result.items); this.total.set(result.total); this.page.set(result.page);
    } catch (error) { if (request === this.listRequest) this.listError.set((error as Error).message); }
    finally { if (request === this.listRequest) this.loading.set(false); }
  }
  protected searchChanged(value: string): void {
    this.search.set(value); this.page.set(1); if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.load(), 300);
  }
  protected toggleInactive(value: boolean): void { this.includeInactive.set(value); this.page.set(1); void this.load(); }
  protected setPage(value: number): void { this.page.set(value); void this.load(); }
  protected sortBy(value: TableSort): void { this.sort.set(value); this.page.set(1); void this.load(); }

  protected open(row: Record<string, any> | null): void {
    if (!this.canView() || (!row && !this.canManage()) || this.sheet) return;
    const data: RegisterRecordData = {key: this.key, definition: this.definition, row, canManage: this.canManage(), onChange: () => this.changed()};
    this.sheet = this.dialog.sheetRef({component: RegisterRecordComponent, data, width: '540px', closeOnNavigation: false});
    this.sheet.afterClosed().subscribe(() => this.sheet = null);
  }

  /** The route guard: an open sheet decides (it asks about unsaved changes, and closes if allowed). */
  async canLeave(): Promise<boolean> {
    if (!this.sheet || this.sheet.getState() !== MatDialogState.OPEN) return true;
    return requestClose(this.sheet);
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    ++this.listRequest;
    this.sheet?.close();
  }

  private changed(): void {
    void this.load();
    if (this.key === 'equipment') void this.loadAvailability();
  }
  private cacheCurrency(row: Record<string, any>): void {
    if (this.key !== 'currencies') return;
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity: StoreItemEntity.currency, storeItem: {...row, id: row['uid']}}));
  }

  protected async loadAvailability(): Promise<void> {
    if (this.key !== 'equipment') return; this.availabilityLoading.set(true); this.availabilityError.set(null);
    try {
      const result = await this.api.page<EquipmentAvailability>(EQUIPMENT_AVAILABILITY_PAGE, {page: this.availabilityPage(), size: 15, sortBy: 'code'}, {from: new Date().toISOString()});
      this.availabilityRows.set(result.items.map(item => ({...item, readiness: item.operationallyReady ? 'Ready' : 'Unavailable',
        possession: item.physicallyHeld ? 'Held on site' : 'Released', reason: item.currentUnavailabilityReason || item.currentRentalNumber || '—'})));
      this.availabilityTotal.set(result.total); this.availabilityPage.set(result.page);
    } catch (error) { this.availabilityError.set((error as Error).message); } finally { this.availabilityLoading.set(false); }
  }
  protected setAvailabilityPage(value: number): void { this.availabilityPage.set(value); void this.loadAvailability(); }
}
