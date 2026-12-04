import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngrx/store';
import {Actions} from '@ngrx/effects';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {SharedModule} from '../../../shared/shared.module';
import {TableConfiguration} from '../../../shared/components/paginated-table/paginated-data-table/paginated-table-configuration.model';
import {FieldConfig, FieldType} from '../../../shared/components/dynamic-forms-components/field.interface';
import {AppState} from '../../../store';
import {isFailure, settled, StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {newRequestRef, StoreItemEntity, StoreItem} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItemPage, selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {EQUIPMENT_PAGE, SAVE_EQUIPMENT} from '../../../store/entities/registers/registers.graphql';
import {searchDto} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {EquipmentAddComponent, EquipmentAddData, equipmentInput} from './equipment-add/equipment-add.component';

type EquipmentRow = StoreItem & {uid: string; name: string; [key: string]: unknown};

@Component({
  selector: 'equipment', standalone: true, imports: [SharedModule],
  templateUrl: './equipment.component.html', styleUrl: './equipment.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentCatalogueComponent implements OnInit {
  private readonly actions$ = inject(Actions);
  private readonly store = inject(Store<AppState>);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(DialogService);
  protected readonly access = inject(AccessService);

  protected readonly rows = toSignal(this.store.select(selectStoreItems(StoreItemEntity.equipment)), {initialValue: [] as EquipmentRow[]});
  protected readonly displayRows = computed(() => this.rows().map(row => ({
    ...row, state: row['active'] === false ? 'Inactive' : 'Active',
  })));
  protected readonly loading = signal(false); protected readonly error = signal<string | null>(null);
  protected readonly page = signal(1);
  private readonly pagination = toSignal(this.store.select(selectStoreItemPage(StoreItemEntity.equipment)));
  protected readonly total = computed(() => this.pagination()?.totalElements ?? 0);
  protected readonly search = signal(''); protected readonly includeInactive = signal(false);
  protected table!: TableConfiguration;
  protected filterFields: FieldConfig[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.table = {
      tableColumns: [
        {name: 'code', label: 'Code', align: undefined},
        {name: 'name', label: 'Equipment', align: undefined},
        {name: 'dailyRate', label: 'Daily rate', align: 'right'},
        {name: 'currency', label: 'Currency', align: undefined},
        {name: 'state', label: 'State', type: 'status', statusTone: (row: EquipmentRow) => row['state'] === 'Inactive' ? 'neutral' : 'green'},
      ],
      tableCaption: 'Equipment', allowPagination: true, useRowClick: true,
      actionIcons: {edit: true, delete: true, more: true}, deleting: {}, active: {},
      showSearch: true, showBorder: true, showNumbers: false, useMultiViews: false,
      empty_msg: 'No equipment yet',
    };
    const params = this.route.snapshot.queryParamMap;
    this.search.set(params.get('search') || '');
    this.includeInactive.set(params.get('inactive') === 'true');
    this.page.set(Math.max(1, Number(params.get('page')) || 1));
    this.filterFields = [{type: FieldType.checkbox, key: 'includeInactive', label: 'Include inactive records', value: this.includeInactive()}];
    void this.init();
  }

  private async init(): Promise<void> { await this.access.ensureLoaded(); if (this.canView()) this.load(); }
  protected canView(): boolean { return this.access.can('can_view_equipments'); }
  protected canManage(): boolean { return this.access.can('can_manage_equipments'); }

  /**
   * Ask the store for this page. A newer load cancels an older one in the effect, so a fast typist
   * never sees an earlier search land last; the outcome of this load (by its ref) ends the spinner.
   */
  protected load(): void {
    if (!this.canView()) return;
    this.loading.set(true); this.error.set(null);
    const filtering: Record<string, unknown> = {includeInactive: this.includeInactive()};
    if (this.search().trim()) filtering['search'] = this.search().trim();
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(outcome => {
      this.loading.set(false);
      if (isFailure(outcome)) this.error.set(outcome.message);
    });
    this.store.dispatch(StoreItemActions.getStoreItems({
      ref, entity: StoreItemEntity.equipment, query: EQUIPMENT_PAGE,
      searchDto: searchDto({page: this.page(), size: 15}), filtering,
    }));
  }

  private syncUrl(): void {
    void this.router.navigate([], {relativeTo: this.route, queryParams: {
      search: this.search() || null, inactive: this.includeInactive() ? 'true' : null,
      page: this.page() === 1 ? null : this.page(),
    }, queryParamsHandling: 'merge', replaceUrl: true});
  }
  protected searchChanged(value: string): void {
    this.search.set(value); this.page.set(1); this.syncUrl();
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 300);
  }
  protected filtersChanged(value: Record<string, unknown>): void {
    const inactive = !!value?.['includeInactive'];
    if (inactive === this.includeInactive()) return;
    this.includeInactive.set(inactive); this.page.set(1); this.syncUrl(); this.load();
  }
  protected pageChanged(value: number): void { this.page.set(value); this.syncUrl(); this.load(); }
  protected open(row: EquipmentRow): void { void this.router.navigate([row.uid], {relativeTo: this.route}); }
  protected async edit(row: EquipmentRow): Promise<void> {
    if (!this.canManage()) return;
    const saved = await this.dialog.open<boolean, EquipmentAddData>({component: EquipmentAddComponent, data: {record: row}, width: '640px'});
    if (saved) this.load();
  }

  protected async remove(row: EquipmentRow): Promise<void> {
    if (!this.canManage()) return;
    const ok = await this.dialog.confirmation({title: 'Archive equipment?',
      message: `${row['name'] || 'This record'} will be hidden from pickers but kept for history.`,
      tone: 'rose', confirmLabel: 'Archive'});
    if (!ok) return;
    // Success and failure are toasted by the effect; the reload drops the row unless inactive ones are shown.
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(outcome => { if (!isFailure(outcome)) this.load(); });
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.equipment, mutation: SAVE_EQUIPMENT, isInput: true,
      input: equipmentInput(row, {uid: row.uid, active: false}),
    }));
  }

  protected async create(): Promise<void> {
    if (!this.canManage()) return;
    const saved = await this.dialog.open<boolean, EquipmentAddData>({component: EquipmentAddComponent, data: {}, width: '640px'});
    if (saved) { this.page.set(1); this.syncUrl(); this.load(); }
  }
}
