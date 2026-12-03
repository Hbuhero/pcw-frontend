import {ChangeDetectionStrategy,Component,HostListener,computed,inject,signal,viewChild} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {CanDeactivateFn} from '@angular/router';
import {DataTableComponent,DataColumn,TableSort,CellAction} from '../../shared/ui/data/lists.components';
import {ButtonComponent,SegmentedComponent} from '../../shared/ui/actions/actions.components';
import {InputComponent,SearchFieldComponent} from '../../shared/ui/forms/forms.components';
import {DecimalHoursFieldComponent,EntityPickerComponent} from '../../shared/ui/forms/phase-fields.components';
import {GlassCardComponent,StatusChipComponent} from '../../shared/ui/core/core.components';
import {MoneyComponent,DurationComponent} from '../../shared/ui/core/presentation.components';
import {TabsComponent} from '../../shared/ui/navigation/tabs.component';
import {WorkItemAccordionComponent} from '../../shared/ui/data/work-item-accordion.component';
import {WorkspaceLayoutComponent} from '../../shared/ui/core/workspace-layout.component';
import {ConfirmService,DialogComponent,ModalHeaderComponent,DrawerComponent} from '../../shared/ui/overlays/overlays.components';
import {EquipmentFormComponent} from '../../shared/domain/forms/equipment-form.component';
import {RentalItemsFormComponent} from '../../shared/domain/forms/rental-items-form.component';
import {PcwNavigationService} from '../../layout/pcw-navigation.service';
import {Equipment,CreateRentalInput} from '../../shared/domain/interfaces';
import {EquipmentDraft} from '../../store/entities/equipment/equipment.model';
import {SharedModule} from '../../shared/shared.module';
import {TableConfiguration} from '../../shared/components/paginated-table/paginated-data-table/paginated-table-configuration.model';
import {PREVIEW_CURRENCIES,PREVIEW_EQUIPMENT,PREVIEW_CUSTOMERS,PREVIEW_OPERATORS} from './component-fixtures';
interface PreviewRow extends Equipment { availability:{label:string;tone:string}; action:CellAction; }

export const previewLeaveGuard:CanDeactivateFn<ComponentPreviewPage>=component=>component.canLeave();
@Component({
  selector:'pcw-component-preview',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DataTableComponent,ButtonComponent,SegmentedComponent,SearchFieldComponent,GlassCardComponent,StatusChipComponent,
    MoneyComponent,DurationComponent,TabsComponent,WorkItemAccordionComponent,WorkspaceLayoutComponent,
    DialogComponent,DrawerComponent,ModalHeaderComponent,InputComponent,DecimalHoursFieldComponent,EntityPickerComponent,
    EquipmentFormComponent,RentalItemsFormComponent,SharedModule],
  template:`
    <p class="intro">Inspect the shared table, typed forms and interaction primitives. All records on this page are fictional; payloads are never sent or saved.</p>
    <pcw-tabs #tabs [options]="views" [active]="active()" label="Component previews" (activeChange)="active.set($event)"/>
    @for(view of views;track view.key) {
      <section role="tabpanel" [id]="tabs.panelId(view.key)" [attr.aria-labelledby]="tabs.tabId(view.key)" [hidden]="active() !== view.key" class="tab-panel">
        @switch(view.key) {
          @case('table') {
            <div class="toolbar">
              <ea-search-field label="Search equipment" [ngModel]="query()" (ngModelChange)="search($event)" placeholder="Code or name"/>
              <ea-segmented [options]="tableStates" [value]="tableState()" (valueChange)="tableState.set($event)"/>
              <ea-button variant="secondary" (pressed)="tableState.set('error')">Simulate table error</ea-button>
            </div>
            <ng-template #rateCell let-row><pcw-money [value]="row.dailyRate" [currency]="row.currency" [precision]="0"/></ng-template>
            <ea-data-table [mobileCards]="true" label="Fictional equipment" [columns]="columns" [rows]="visibleRows()" [templates]="{dailyRate:rateCell}"
              [clickable]="true" [selectable]="true" [selectedIds]="selected()" (selectionChange)="selected.set($event)"
              [sort]="sort()" (sortChange)="sortTable($event)" [page]="page()" [pageSize]="2" [total]="tableState() === 'empty' ? 0 : filteredRows().length"
              (pageChange)="page.set($event)" [loading]="tableState() === 'loading'" [error]="tableState() === 'error' ? 'Preview error: records could not be loaded. Your filters and selection are retained.' : null"
              (retry)="tableState.set('ready')" emptyTitle="No equipment matches" emptyBody="Try another code or name."
              (rowClick)="openEquipment($event)" (rowAction)="openEquipment($event.row)"/>
            <p class="hint" role="status">{{ selected().length }} selected · {{ eventMessage() }}</p>
          }
          @case('legacy-table') {
            <p class="hint">The older Material table renders supplied fixture rows here. Search, density, columns and card view can be inspected without a GraphQL query.</p>
            <div class="toolbar">
              <ea-segmented [options]="legacyStates" [value]="legacyState()" (valueChange)="legacyState.set($event)"/>
              <span class="hint">Try a narrow viewport to see the card layout.</span>
            </div>
            <app-paginated-data-table tableTitle="Equipment snapshot" subTitle="Fixture records · visual review only"
              [tableList]="legacyVisibleRows()" [tableConfigurations]="legacyConfig" [pageSize]="3"
              [showTableFilters]="false" [showTableSelect]="false" [showExportButton]="false"
              [loading]="legacyState() === 'loading'" [errorMessage]="legacyState() === 'error' ? 'Preview error: equipment could not be loaded.' : null"
              [emptyKind]="legacyState() === 'filtered' ? 'filtered' : legacyState() === 'permission' ? 'permission' : 'initial'"
              (retry)="legacyState.set('ready')" (rowPreview)="eventMessage.set('Opened fixture equipment ' + $event.code)"/>
            <p class="hint" role="status">{{ eventMessage() }}</p>
          }
          @case('register') {
            <div class="toolbar"><h2>Equipment register form</h2><ea-button variant="secondary" (pressed)="busy.set(!busy())">{{ busy() ? 'End busy preview' : 'Preview busy state' }}</ea-button>
              <ea-button variant="secondary" (pressed)="serverError.set(serverError() ? null : 'Preview conflict: this record changed elsewhere. Your entries are retained; reload or review before resubmitting.')">Toggle supplied error</ea-button></div>
            <ea-glass-card><pcw-equipment-form [currencies]="currencies" [readonly]="readonly()" [busy]="busy()" [serverError]="serverError()" (submitted)="equipmentPayload($event)"/></ea-glass-card>
          }
          @case('items') {
            <div class="toolbar"><h2>Multi-item form composition</h2><ea-button variant="secondary" (pressed)="busy.set(!busy())">{{ busy() ? 'End busy preview' : 'Preview busy state' }}</ea-button></div>
            <ea-glass-card><pcw-rental-items-form [customers]="customers" [operators]="operators" [equipmentChoices]="equipment"
              [unavailableEquipment]="{'demo-equipment-03':'Under repair'}" [readonly]="readonly()" [busy]="busy()" [serverError]="serverError()"
              (customerSearch)="eventMessage.set('Customer search intent: ' + $event)" (equipmentSearch)="eventMessage.set('Equipment search intent: ' + $event)"
              (submitted)="rentalPayload($event)"/></ea-glass-card>
          }
          @case('primitives') {
            <pcw-workspace-layout [hasSummary]="true">
              <ea-glass-card><h2>Actions and statuses</h2><div class="examples">
                <ea-button [busy]="busy()" (pressed)="busy.set(true)">Preview action</ea-button>
                <ea-button variant="secondary" (pressed)="busy.set(false)">Clear busy state</ea-button>
                <ea-status-chip tone="accent">Active</ea-status-chip><ea-status-chip tone="amber">Under repair</ea-status-chip><ea-status-chip tone="neutral">Completed</ea-status-chip>
              </div><div class="examples"><ea-button variant="secondary" (pressed)="dialogOpen.set(true)">Open dialog</ea-button>
                <ea-button variant="secondary" (pressed)="drawerOpen.set(true)">Open detail drawer</ea-button>
                <ea-button variant="secondary" (pressed)="confirmPreview()">Preview confirmation</ea-button></div></ea-glass-card>
              <ea-glass-card summary><h2>Presentation only</h2><p>Equipment charge: <pcw-money value="1250000.50" currency="TZS"/></p>
                <p>Actual duration: <pcw-duration [minutes]="495"/></p><p class="hint">No billing formulas are reproduced here. This panel stacks below the content at container widths under 1040 px.</p></ea-glass-card>
            </pcw-workspace-layout>
            <ng-template #itemDetail let-item><p>Editor region for {{ item.title }}. Exactly one equipment item is expanded.</p><ea-input label="Focus test field" placeholder="Keyboard preview"/></ng-template>
            <h2 class="section-title">Work-item accordion</h2>
            <pcw-work-item-accordion [items]="accordionItems" [expandedUid]="expanded()" (expandedUidChange)="expanded.set($event)" [contentTemplate]="itemDetail"/>
          }
          @case('phase-fields') {
            <p class="hint">These are fixture-driven field states. No availability check or work entry is sent to the backend.</p>
            <div class="preview-grid">
              <ea-glass-card>
                <h2>Measured hours</h2>
                <pcw-decimal-hours-field label="Actual worked hours" [required]="true" [readonly]="readonly()"
                  hint="Actual worked hours exclude extension hours." [ngModel]="hours()" (ngModelChange)="hours.set($event)"/>
                <div class="examples">
                  <ea-button size="sm" variant="secondary" (pressed)="hours.set('0')">Set zero</ea-button>
                  <ea-button size="sm" variant="secondary" (pressed)="hours.set('7.5')">Set 7.5</ea-button>
                  <ea-button size="sm" variant="secondary" (pressed)="hours.set('-2')">Show invalid</ea-button>
                </div>
                <p class="hint">Blank, zero and malformed input remain distinct. Charge calculations are not previewed.</p>
              </ea-glass-card>
              <ea-glass-card>
                <h2>Context-aware equipment</h2>
                <ea-segmented [options]="pickerContexts" [value]="pickerContext()" (valueChange)="pickerContext.set($event)"/>
                <pcw-entity-picker kind="equipment" label="Equipment" [contextKey]="pickerContext()" [options]="pickerOptions()"
                  [readonly]="readonly()" [required]="true" [ngModel]="selectedEquipment()"
                  (ngModelChange)="selectedEquipment.set($event)" (invalidated)="eventMessage.set($event)"
                  hint="Choose by equipment code. Changing context clears an old choice."/>
                <div class="examples"><ea-button size="sm" variant="secondary" (pressed)="blockEquipment.set(!blockEquipment())">
                  {{ blockEquipment() ? 'Make roller available' : 'Mark roller unavailable' }}</ea-button></div>
                <p class="hint" role="status">{{ selectedEquipment() || 'No equipment selected' }} · {{ eventMessage() }}</p>
              </ea-glass-card>
            </div>
          }
        }
      </section>
    }
    @if(payload()) { <ea-glass-card class="payload"><h2>Preview payload ready · Nothing saved</h2><pre>{{ payload() }}</pre><ea-button variant="ghost" (pressed)="payload.set('')">Clear payload</ea-button></ea-glass-card> }
    <ea-dialog [open]="dialogOpen()" ariaLabel="Component dialog preview" (close)="dialogOpen.set(false)">
      <ea-modal-header title="Dialog preview" sub="Tab stays inside; Escape closes and restores focus." (close)="dialogOpen.set(false)"/>
      <div class="overlay-body"><ea-input label="Preview field"/><ea-button variant="secondary" (pressed)="dialogOpen.set(false)">Close dialog</ea-button></div>
    </ea-dialog>
    <ea-drawer [open]="drawerOpen()" title="Equipment detail preview" [sub]="detail()?.code || 'Fictional record'" [width]="480" (close)="drawerOpen.set(false)">
      <div class="overlay-body"><h2>{{ detail()?.name || 'Example equipment' }}</h2><p>This is a development-only detail surface.</p>
        <pcw-money [value]="detail()?.dailyRate || '650000.00'" [currency]="detail()?.currency || 'TZS'"/><ea-button variant="secondary" (pressed)="drawerOpen.set(false)">Close details</ea-button></div>
    </ea-drawer>
  `,
  styles:[`
    :host { display:block; min-width:0; } .intro { margin:0 0 24px; color:var(--color-text-secondary); max-width:72ch; }
    .tab-panel { padding-top:24px; } .tab-panel[hidden] { display:none; }
    .toolbar { display:flex; flex-wrap:wrap; gap:16px; align-items:flex-end; margin-bottom:24px; } .toolbar h2 { margin-right:auto; }
    h2 { font-size:18px; line-height:26px; font-weight:600; margin:0 0 16px; }
    .hint { font-size:12px; line-height:18px; color:var(--color-text-secondary); margin:16px 0 0; }
    .examples { display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin-top:16px; }
    .preview-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; margin-top:18px; }
    .preview-grid ea-glass-card { display:grid; align-content:start; gap:16px; }
    .section-title { margin-top:24px; } .payload { margin-top:24px; } pre { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12px; }
    .overlay-body { padding:24px; display:grid; gap:24px; }
    @media(max-width:900px) { .preview-grid { grid-template-columns:1fr; } }
    @media(max-width:767px) { ea-search-field { width:100%; } .overlay-body { padding:16px; } }
  `],
})
export class ComponentPreviewPage {
  readonly currencies=PREVIEW_CURRENCIES;
  private readonly nav=inject(PcwNavigationService); private readonly confirm=inject(ConfirmService);
  readonly readonly=computed(()=>this.nav.previewRole()==='SUPER_ADMIN');
  readonly active=signal('table'); readonly query=signal(''); readonly tableState=signal('ready'); readonly page=signal(1);
  readonly sort=signal<TableSort>({key:'code',direction:'asc'}); readonly selected=signal<Array<string | number>>([]);
  readonly eventMessage=signal('Selection and row actions are independent.'); readonly payload=signal('');
  readonly busy=signal(false); readonly serverError=signal<string | null>(null);
  readonly dialogOpen=signal(false); readonly drawerOpen=signal(false); readonly detail=signal<Equipment | null>(null); readonly expanded=signal<string | null>('work-item-01');
  readonly hours=signal(''); readonly pickerContext=signal('Today'); readonly selectedEquipment=signal<string | null>(null);
  readonly blockEquipment=signal(false);
  private readonly register=viewChild(EquipmentFormComponent); private readonly items=viewChild(RentalItemsFormComponent);
  readonly equipment=PREVIEW_EQUIPMENT; readonly customers=PREVIEW_CUSTOMERS; readonly operators=PREVIEW_OPERATORS;
  readonly views=[{key:'table',label:'Data table'},{key:'legacy-table',label:'Older shared table'},{key:'register',label:'Register form'},{key:'items',label:'Multi-item form'},
    {key:'phase-fields',label:'Phase 1 fields'},{key:'primitives',label:'Primitives'}];
  readonly legacyState=signal('ready');
  readonly legacyStates=[{value:'ready',label:'Ready'},{value:'loading',label:'Loading'},{value:'empty',label:'Empty'},
    {value:'filtered',label:'Filtered empty'},{value:'error',label:'Error'},{value:'permission',label:'Read only'}];
  readonly legacyRows=PREVIEW_EQUIPMENT.map((equipment,index)=>({...equipment,id:index+1,
    rateLabel:`TZS ${Number(equipment.dailyRate).toLocaleString('en-US',{maximumFractionDigits:0})}`,
    status:equipment.uid==='demo-equipment-03'?'Under repair':'Available'}));
  readonly legacyVisibleRows=computed(()=>['empty','filtered','permission','loading','error'].includes(this.legacyState())?[]:this.legacyRows);
  readonly legacyConfig:TableConfiguration={
    tableColumns:[{name:'code',label:'Code'},{name:'name',label:'Equipment'},{name:'rateLabel',label:'Daily rate',align:'right'},
      {name:'status',label:'Status',type:'status',statusTone:(row)=>row.status==='Available'?'green':'amber'}],
    actionIcons:{},deleting:{},active:{},useRowClick:true,useFullObject:true,allowPagination:true,showNumbers:false,
    empty_msg:'No equipment yet',
  };
  readonly pickerContexts=[{value:'Today',label:'Today'},{value:'Next week',label:'Next week'}];
  readonly pickerOptions=computed(()=>this.equipment.map(item=>({value:item.uid,label:item.code+' · '+item.name,
    note:item.uid==='demo-equipment-03' && this.blockEquipment()?'Unavailable for this context':undefined,
    disabled:item.uid==='demo-equipment-03' && this.blockEquipment()})));
  readonly tableStates=[{value:'ready',label:'Ready'},{value:'loading',label:'Loading'},{value:'empty',label:'Empty'}];
  readonly accordionItems=[{uid:'work-item-01',title:'EXC-014 · Excavator',summary:'Day shift · Preview only'},{uid:'work-item-02',title:'GRD-006 · Motor grader',summary:'No work recorded · Preview only'}];
  readonly columns:DataColumn[]=[{key:'code',label:'Code',sortable:true},{key:'name',label:'Equipment',sortable:true},{key:'dailyRate',label:'Daily rate',align:'right',type:'template'},{key:'availability',label:'Availability',type:'chip'},{key:'action',label:'Details',type:'action'}];
  readonly filteredRows=computed<PreviewRow[]>(()=> {
    const q=this.query().toLocaleLowerCase(), sort=this.sort();
    return this.equipment.filter(item=>(item.code+' '+item.name).toLocaleLowerCase().includes(q))
      .map(item=>({...item,availability:{label:item.uid==='demo-equipment-03'?'Under repair':'Available',tone:item.uid==='demo-equipment-03'?'amber':'accent'},action:{label:'Open details'}}))
      .sort((a,b)=>String(a[sort.key as keyof Equipment]).localeCompare(String(b[sort.key as keyof Equipment]))*(sort.direction==='asc'?1:-1));
  });
  readonly visibleRows=computed(()=>this.tableState()==='empty'?[]:this.filteredRows().slice((this.page()-1)*2,this.page()*2));
  search(value:string):void { this.query.set(value || ''); this.page.set(1); }
  sortTable(value:TableSort):void { this.sort.set(value); this.page.set(1); this.eventMessage.set('Sort intent: '+value.key+' '+value.direction); }
  openEquipment(equipment:Equipment):void { this.detail.set(equipment); this.drawerOpen.set(true); this.eventMessage.set('Opened '+equipment.code); }
  equipmentPayload(value:EquipmentDraft):void { this.payload.set(JSON.stringify(value,null,2)); }
  rentalPayload(value:CreateRentalInput):void { this.payload.set(JSON.stringify(value,null,2)); }
  async confirmPreview():Promise<void> {
    const accepted=await this.confirm.ask({title:'Discard preview changes?',message:'This only demonstrates a confirmation. No records will be changed.',tone:'rose',confirmLabel:'Discard preview'});
    this.eventMessage.set(accepted?'Preview confirmation accepted. No changes were saved.':'Preview confirmation cancelled.');
  }
  isDirty():boolean { return !!(this.register()?.isDirty() || this.items()?.isDirty()); }
  canLeave():Promise<boolean> | boolean {
    return !this.isDirty() || this.confirm.ask({title:'Leave unsaved preview?',message:'These local entries have not been saved and will be discarded.',confirmLabel:'Leave preview'});
  }
  @HostListener('window:beforeunload',['$event']) beforeUnload(event:BeforeUnloadEvent):void { if(this.isDirty()) { event.preventDefault(); event.returnValue=''; } }
}
