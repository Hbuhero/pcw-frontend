import {ChangeDetectionStrategy, Component, computed, inject, OnDestroy, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute} from '@angular/router';
import {CheckboxComponent, InputComponent, SearchFieldComponent, SelectComponent, TextareaComponent} from '../../../shared/ui/forms/forms.components';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {DataTableComponent, DataColumn, TableSort} from '../../../shared/ui/data/lists.components';
import {DrawerComponent, ConfirmService} from '../../../shared/ui/overlays/overlays.components';
import {StatusChipComponent} from '../../../shared/ui/core/core.components';
import {EmptyDataComponent} from '../../../shared/ui/feedback/feedback.components';
import {ValidationSummaryComponent, ValidationIssue, focusFormField} from '../../../shared/ui/forms/validation-summary.component';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {REGISTER_DEFINITIONS, RegisterDefinition, RegisterKey} from '../../../shared/domain/registers';
import {END_EQUIPMENT_UNAVAILABILITY, EQUIPMENT_AVAILABILITY_PAGE, RECORD_EQUIPMENT_UNAVAILABILITY} from '../../../store/entities/equipment/equipment.graphql';
import {businessTimestamp, darDate, darTime} from '../../../shared/domain/operational-date';
import {EquipmentAvailability, EquipmentUnavailability} from '../../../shared/domain/interfaces';

@Component({
  selector: 'pcw-register-page', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, InputComponent, SearchFieldComponent, SelectComponent,
    TextareaComponent, DataTableComponent, DrawerComponent, StatusChipComponent,
    EmptyDataComponent, ValidationSummaryComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly store = inject(Store<AppState>);
  private readonly currencyCache = toSignal(this.store.select(selectStoreItems(StoreItemEntity.currency)), {initialValue: []});
  protected readonly access = inject(AccessService);
  private readonly confirm = inject(ConfirmService);
  protected readonly key = this.route.snapshot.data['register'] as RegisterKey;
  protected readonly definition: RegisterDefinition = REGISTER_DEFINITIONS[this.key];
  private readonly otherRows = signal<Record<string, any>[]>([]);
  private readonly pageUids = signal<string[]>([]);
  protected readonly rows = computed(() => {
    if (this.key !== 'currencies') return this.otherRows();
    const byUid = new Map((this.currencyCache() as Record<string, any>[]).map(row => [row['uid'], row]));
    return this.pageUids().flatMap(uid => byUid.has(uid) ? [byUid.get(uid)!] : []);
  });
  protected readonly displayRows = computed(() => this.rows().map(row => ({
    ...row,
    state: row['active'] === false ? 'Inactive' : 'Active',
  })));
  protected readonly loading = signal(false);
  protected readonly listError = signal<string | null>(null);
  protected readonly page = signal(1); protected readonly total = signal(0); protected readonly search = signal('');
  protected readonly sort = signal<TableSort | null>(null); protected readonly includeInactive = signal(false);
  protected readonly drawerOpen = signal(false); protected readonly creating = signal(false); protected readonly selected = signal<Record<string, any> | null>(null);
  protected readonly detailLoading = signal(false); protected readonly saving = signal(false);
  protected readonly detailError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null); protected readonly saveMessage = signal<string | null>(null);
  protected readonly submitted = signal(false); protected draft: Record<string, any> = {};
  protected readonly availabilityRows = signal<Array<Record<string, any>>>([]); protected readonly availabilityLoading = signal(false);
  protected readonly availabilityError = signal<string | null>(null); protected readonly availabilityPage = signal(1); protected readonly availabilityTotal = signal(0);
  protected readonly availabilityColumns: DataColumn[] = [{key: 'code', label: 'Code'}, {key: 'name', label: 'Equipment'},
    {key: 'readiness', label: 'Readiness'}, {key: 'possession', label: 'Possession'}, {key: 'reason', label: 'Context'}];
  protected readonly availabilityKey = (row: Record<string, any>) => row['equipmentUid'] as string;
  protected unavailableReason = ''; protected unavailableAt = darDate()+'T'+darTime();
  protected readonly openPeriodUid = signal<string | null>(null);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private draftSnapshot = '';
  private listRequest = 0;
  private detailRequest = 0;

  constructor() { void this.init(); }
  private async init(): Promise<void> { await this.access.ensureLoaded(); if(this.canView()) { await this.load(); if(this.key === 'equipment') await this.loadAvailability(); } }
  protected canView(): boolean { return this.access.can(this.definition.viewPermission); }
  protected canManage(): boolean { return this.access.can(this.definition.managePermission); }
  protected selectedName(): string { const row=this.selected(); return row?.['name'] || row?.['code'] || this.definition.singular; }
  protected isInactive(): boolean { const row=this.selected(); return !!row && (!!row['archivedAt'] || row['active'] === false || row['isActive'] === false); }
  protected async load(): Promise<void> {
    if (!this.canView()) return;
    const request = ++this.listRequest;
    this.loading.set(true); this.listError.set(null);
    try {
      const filtering: Record<string, unknown> = {[this.definition.inactiveFilter]: this.includeInactive()};
      if(this.search().trim()) filtering['search'] = this.search().trim();
      const result = await this.api.page<Record<string, any>>(this.definition.documents.page,
        {page:this.page(),sortBy:this.sort()?.key || 'createdAt',sortDirection:this.sort()?.direction === 'asc' ? 'ASC' : 'DESC'},{filtering});
      if (request !== this.listRequest) return;
      result.items.forEach(row => this.cacheCurrency(row));
      this.pageUids.set(result.items.map(row => row['uid']));
      this.otherRows.set(result.items); this.total.set(result.total); this.page.set(result.page);
    } catch(error) { if (request === this.listRequest) this.listError.set((error as Error).message); }
    finally { if (request === this.listRequest) this.loading.set(false); }
  }
  protected searchChanged(value: string): void {
    this.search.set(value); this.page.set(1); if(this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(()=>void this.load(),300);
  }
  protected toggleInactive(value: boolean): void { this.includeInactive.set(value); this.page.set(1); void this.load(); }
  protected setPage(value: number): void { this.page.set(value); void this.load(); }
  protected sortBy(value: TableSort): void { this.sort.set(value); this.page.set(1); void this.load(); }
  protected create(): void {
    if (!this.canView() || !this.canManage() || this.saving()) return;
    ++this.detailRequest; this.detailLoading.set(false); this.detailError.set(null);
    this.creating.set(true); this.selected.set(null); this.openPeriodUid.set(null); this.draft = Object.fromEntries(this.definition.fields.map(field=>[field.key, field.key==='currency'?'TZS':field.key==='decimalPlaces'?2:''])); this.draftSnapshot=JSON.stringify(this.draft); this.submitted.set(false); this.saveError.set(null); this.saveMessage.set(null); this.drawerOpen.set(true);
  }
  protected async open(row: Record<string, any>): Promise<void> {
    if (!this.canView() || this.saving()) return;
    const request = ++this.detailRequest;
    this.detailError.set(null);
    this.creating.set(false); this.selected.set(row); this.openPeriodUid.set(null); this.draft={}; this.draftSnapshot='{}'; this.drawerOpen.set(true); this.detailLoading.set(true); this.saveError.set(null); this.saveMessage.set(null); this.submitted.set(false);
    try { const current=await this.api.one<Record<string, any>>(this.definition.documents.detail,{uid:row['uid']});
      if (request !== this.detailRequest) return;
      this.selected.set(current); this.draft=Object.fromEntries(this.definition.fields.map(field=>[field.key,current[field.key] ?? ''])); this.draftSnapshot=JSON.stringify(this.draft);
    } catch(error) { if (request === this.detailRequest) this.detailError.set((error as Error).message); }
    finally { if (request === this.detailRequest) this.detailLoading.set(false); }
  }
  protected async closeDrawer(): Promise<void> {
    if (!await this.canLeave()) return;
    ++this.detailRequest;
    this.drawerOpen.set(false);
  }

  /** Protect drafts when closing the editor or navigating between settings sections. */
  async canLeave(): Promise<boolean> {
    if (this.saving()) return false;
    if (!this.drawerOpen() || !this.canManage() || JSON.stringify(this.draft) === this.draftSnapshot) return true;

    return this.confirm.ask({title: 'Discard unsaved changes?', message: 'Your changes to this record will be lost.', confirmLabel: 'Discard'});
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    ++this.listRequest;
    ++this.detailRequest;
  }
  protected fieldError(key: string): string | null {
    if(!this.submitted())return null;
    const field=this.definition.fields.find(item=>item.key===key);
    const value=String(this.draft[key] ?? '').trim();
    if(field?.required && !value)return `${field.label} is required.`;
    if(key==='currency' && !/^[A-Z]{3}$/.test(value))return 'Use a three-letter uppercase currency code.';
    if(key==='code' && this.key==='currencies' && !/^[A-Z]{3}$/.test(value.toUpperCase()))return 'Use a three-letter currency code.';
    if(key==='dailyRate' && !/^\d{1,10}(\.\d{1,2})?$/.test(value))return 'Use a nonnegative amount with up to two decimal places.';
    if(key==='decimalPlaces' && (!/^\d$/.test(value) || Number(value)>2))return 'Use 0 to 2 decimal places.';
    if (this.key === 'currencies' && key === 'name' && value.length > 100) return 'Use at most 100 characters.';
    if (this.key === 'currencies' && key === 'symbol' && value.length > 8) return 'Use at most eight characters.';
    if(key==='email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))return 'Enter a valid email address.';
    return null;
  }
  protected issues(): ValidationIssue[] { return this.definition.fields.flatMap(field=>{const message=this.fieldError(field.key);return message?[{key:field.key,message}]:[];}); }
  protected focusField(form: HTMLElement, key: string): void { focusFormField(form,key); }
  private cacheCurrency(row: Record<string, any>): void {
    if (this.key !== 'currencies') return;
    this.store.dispatch(StoreItemActions.upsertStoreItem({
      entity: StoreItemEntity.currency,
      storeItem: {...row, id: row['uid']},
    }));
  }
  protected async save(form: HTMLElement): Promise<void> {
    if(!this.canView() || !this.canManage() || this.saving() || this.detailLoading() || this.detailError())return;
    this.submitted.set(true); this.saveError.set(null); this.saveMessage.set(null);
    if(this.issues().length){focusFormField(form,this.issues()[0].key);return;}
    const input:Record<string,unknown>={};
    for (const field of this.definition.fields) {
      if (!this.creating() && field.immutable && this.key !== 'currencies') continue;
      const value = String(this.draft[field.key] ?? '').trim();

      // Preserve explicit nulls when clearing optional category bounds.
      input[field.key] = field.kind === 'number' ? (value === '' ? null : Number(value)) : value;
    }
    if (this.key === 'currencies') input['code'] = String(input['code']).toUpperCase();
    this.saving.set(true);
    try {
      const row=await this.api.save<Record<string,any>>(this.definition.documents.save,{input:this.creating()?input:{...input,uid:this.selected()!['uid']}});
      this.cacheCurrency(row);
      this.selected.set(row); this.creating.set(false); this.draft=Object.fromEntries(this.definition.fields.map(field=>[field.key,row[field.key] ?? '']));
      this.draftSnapshot=JSON.stringify(this.draft); this.saveMessage.set('Changes saved.');
      await this.load(); if(this.key==='equipment') await this.loadAvailability();
    } catch(error) { this.saveError.set((error as Error).message); } finally { this.saving.set(false); }
  }
  protected async archive(): Promise<void> {
    const row=this.selected(); if(!row || !this.canView() || !this.canManage() || this.saving() || this.detailLoading() || this.detailError())return;
    if (!await this.canLeave()) return;
    const approved=await this.confirm.ask({title:`${this.definition.archiveVerb} ${this.definition.singular}?`,message:'The record will remain in history but will no longer appear in active choices.',confirmLabel:this.definition.archiveVerb});
    if(!approved)return;
    this.saving.set(true); this.saveError.set(null);
    try { const documents=this.definition.documents;
      const changed=await this.api.save<Record<string,any>>(documents.archive,documents.archiveBy==='input'?{input:{uid:row['uid'],active:false}}:{uid:row['uid']});
      this.cacheCurrency(changed); this.selected.set(changed);
      this.draft = Object.fromEntries(this.definition.fields.map(field => [field.key, changed[field.key] ?? '']));
      this.draftSnapshot = JSON.stringify(this.draft);
      this.saveMessage.set('Record is now inactive. Historical references are preserved.');
      await this.load();
    } catch(error) { this.saveError.set((error as Error).message); } finally { this.saving.set(false); }
  }
  protected async loadAvailability(): Promise<void> {
    if(this.key!=='equipment')return; this.availabilityLoading.set(true); this.availabilityError.set(null);
    try { const result=await this.api.page<EquipmentAvailability>(EQUIPMENT_AVAILABILITY_PAGE,{page:this.availabilityPage(),size:15,sortBy:'code'},{from:new Date().toISOString()});
      this.availabilityRows.set(result.items.map(item=>({...item,readiness:item.operationallyReady?'Ready':'Unavailable',
        possession:item.physicallyHeld?'Held on site':'Released',reason:item.currentUnavailabilityReason || item.currentRentalNumber || '—'})));
      this.availabilityTotal.set(result.total); this.availabilityPage.set(result.page);
    } catch(error) { this.availabilityError.set((error as Error).message); } finally { this.availabilityLoading.set(false); }
  }
  protected setAvailabilityPage(value:number):void { this.availabilityPage.set(value); void this.loadAvailability(); }
  protected async recordUnavailable(): Promise<void> {
    const uid=this.selected()?.['uid']; if(!uid || !this.unavailableReason.trim() || !this.unavailableAt)return;
    this.saving.set(true); this.saveError.set(null);
    try {const result=await this.api.save<EquipmentUnavailability>(RECORD_EQUIPMENT_UNAVAILABILITY,{input:{equipmentUid:uid,startedAt:businessTimestamp(this.unavailableAt.slice(0,10),this.unavailableAt.slice(11)),reason:this.unavailableReason.trim()}});
      this.openPeriodUid.set(result.uid); this.saveMessage.set('Unavailability recorded. The machine is unavailable for assignment.'); await this.loadAvailability();
    } catch(error) {this.saveError.set((error as Error).message);} finally {this.saving.set(false);}
  }
  protected async endUnavailable(): Promise<void> {
    const uid=this.openPeriodUid(); if(!uid)return;
    if(!this.unavailableReason.trim()){this.saveError.set('Enter a reason for ending this unavailability.');return;}
    this.saving.set(true); this.saveError.set(null);
    try {await this.api.run(END_EQUIPMENT_UNAVAILABILITY,{uid,endedAt:new Date().toISOString(),reason:this.unavailableReason.trim()});
      this.openPeriodUid.set(null); this.saveMessage.set('Unavailability ended. Check the availability register for current possession.'); await this.loadAvailability();
    } catch(error) {this.saveError.set((error as Error).message);} finally {this.saving.set(false);}
  }
}
