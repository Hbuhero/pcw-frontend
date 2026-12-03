import {ChangeDetectionStrategy, Component, HostListener, computed, inject, signal, viewChild} from '@angular/core';
import {CanDeactivateFn} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatTabsModule} from '@angular/material/tabs';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {CellAction, DataColumn, TableSort} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {CounterCardComponent} from '../../../shared/components/counter-card/counter-card.component';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';
import {EquipmentFormComponent} from '../../../shared/domain/forms/equipment-form/equipment-form.component';
import {PcwNavigationService} from '../../../layout/pcw-navigation.service';
import {Equipment} from '../../../shared/domain/interfaces';
import {EquipmentDraft} from '../../../store/entities/equipment/equipment.model';
import {SharedModule} from '../../../shared/shared.module';
import {DialogService} from '../../../services/dialog.service';
import {TableConfiguration} from '../../../shared/components/paginated-table/paginated-data-table/paginated-table-configuration.model';
import {PREVIEW_CURRENCIES, PREVIEW_EQUIPMENT} from '../component-fixtures';
import {PreviewDialogComponent} from './preview-dialog/preview-dialog.component';

interface PreviewRow extends Equipment { availability: {label: string; tone: string}; action: CellAction; }

export const previewLeaveGuard: CanDeactivateFn<ComponentPreviewComponent> = component => component.canLeave();

/** Development-only gallery of the shared components (shared/components), on fictional fixtures. */
@Component({
  selector: 'pcw-component-preview', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatButtonToggleModule, MatTabsModule, DataTableComponent, SearchFieldComponent, StatusChipComponent,
    CounterCardComponent, EmptyDataComponent, EquipmentFormComponent, SharedModule],
  templateUrl: './component-preview.component.html',
  styleUrl: './component-preview.component.scss',
})
export class ComponentPreviewComponent {
  readonly currencies = PREVIEW_CURRENCIES;
  private readonly nav = inject(PcwNavigationService);
  private readonly dialog = inject(DialogService);
  readonly readonly = computed(() => this.nav.previewRole() === 'SUPER_ADMIN');
  readonly active = signal('table'); readonly query = signal(''); readonly tableState = signal('ready'); readonly page = signal(1);
  readonly sort = signal<TableSort>({key: 'code', direction: 'asc'}); readonly selected = signal<Array<string | number>>([]);
  readonly eventMessage = signal('Selection and row actions are independent.'); readonly payload = signal('');
  readonly busy = signal(false); readonly serverError = signal<string | null>(null);
  private readonly register = viewChild(EquipmentFormComponent);
  readonly equipment = PREVIEW_EQUIPMENT;
  readonly views = [{key: 'table', label: 'Data table'}, {key: 'legacy-table', label: 'Paginated table'}, {key: 'register', label: 'Register form'},
    {key: 'primitives', label: 'Primitives'}];
  readonly legacyState = signal('ready');
  readonly legacyStates = [{value: 'ready', label: 'Ready'}, {value: 'loading', label: 'Loading'}, {value: 'empty', label: 'Empty'},
    {value: 'filtered', label: 'Filtered empty'}, {value: 'error', label: 'Error'}, {value: 'permission', label: 'Read only'}];
  readonly legacyRows = PREVIEW_EQUIPMENT.map((equipment, index) => ({...equipment, id: index + 1,
    rateLabel: `TZS ${Number(equipment.dailyRate).toLocaleString('en-US', {maximumFractionDigits: 0})}`,
    status: equipment.uid === 'demo-equipment-03' ? 'Under repair' : 'Available'}));
  readonly legacyVisibleRows = computed(() => ['empty', 'filtered', 'permission', 'loading', 'error'].includes(this.legacyState()) ? [] : this.legacyRows);
  readonly legacyConfig: TableConfiguration = {
    tableColumns: [{name: 'code', label: 'Code'}, {name: 'name', label: 'Equipment'}, {name: 'rateLabel', label: 'Daily rate', align: 'right'},
      {name: 'status', label: 'Status', type: 'status', statusTone: (row) => row.status === 'Available' ? 'green' : 'amber'}],
    actionIcons: {}, deleting: {}, active: {}, useRowClick: true, useFullObject: true, allowPagination: true, showNumbers: false,
    empty_msg: 'No equipment yet',
  };
  readonly tableStates = [{value: 'ready', label: 'Ready'}, {value: 'loading', label: 'Loading'}, {value: 'empty', label: 'Empty'}];
  readonly columns: DataColumn[] = [{key: 'code', label: 'Code', sortable: true}, {key: 'name', label: 'Equipment', sortable: true},
    {key: 'dailyRate', label: 'Daily rate', align: 'right', type: 'template'}, {key: 'availability', label: 'Availability', type: 'chip'},
    {key: 'action', label: 'Details', type: 'action'}];
  readonly filteredRows = computed<PreviewRow[]>(() => {
    const q = this.query().toLocaleLowerCase(), sort = this.sort();
    return this.equipment.filter(item => (item.code + ' ' + item.name).toLocaleLowerCase().includes(q))
      .map(item => ({...item, availability: {label: item.uid === 'demo-equipment-03' ? 'Under repair' : 'Available', tone: item.uid === 'demo-equipment-03' ? 'amber' : 'accent'}, action: {label: 'Open details'}}))
      .sort((a, b) => String(a[sort.key as keyof Equipment]).localeCompare(String(b[sort.key as keyof Equipment])) * (sort.direction === 'asc' ? 1 : -1));
  });
  readonly visibleRows = computed(() => this.tableState() === 'empty' ? [] : this.filteredRows().slice((this.page() - 1) * 2, this.page() * 2));

  search(value: string): void { this.query.set(value || ''); this.page.set(1); }
  sortTable(value: TableSort): void { this.sort.set(value); this.page.set(1); this.eventMessage.set('Sort intent: ' + value.key + ' ' + value.direction); }
  openEquipment(equipment: Equipment): void { this.eventMessage.set('Opened ' + equipment.code); }
  equipmentPayload(value: EquipmentDraft): void { this.payload.set(JSON.stringify(value, null, 2)); }
  async openDialog(): Promise<void> {
    const phone = await this.dialog.open<string>({component: PreviewDialogComponent, width: '480px'});
    this.eventMessage.set(phone ? `Dialog closed with ${phone}.` : 'Dialog dismissed.');
  }
  async confirmPreview(): Promise<void> {
    const accepted = await this.dialog.confirmation({title: 'Discard preview changes?', message: 'This only demonstrates a confirmation. No records will be changed.', tone: 'rose', confirmLabel: 'Discard preview'});
    this.eventMessage.set(accepted ? 'Preview confirmation accepted. No changes were saved.' : 'Preview confirmation cancelled.');
  }
  isDirty(): boolean { return !!this.register()?.isDirty(); }
  canLeave(): Promise<boolean> | boolean {
    return !this.isDirty() || this.dialog.confirmation({title: 'Leave unsaved preview?', message: 'These local entries have not been saved and will be discarded.', confirmLabel: 'Leave preview'});
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(event: BeforeUnloadEvent): void { if (this.isDirty()) { event.preventDefault(); event.returnValue = ''; } }
}
