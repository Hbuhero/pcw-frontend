import {ChangeDetectionStrategy,Component,HostListener,computed,inject,signal,viewChild} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {CanDeactivateFn} from '@angular/router';
import {DataTableComponent,DataColumn,TableSort,CellAction} from '../../../shared/ui/data/lists.components';
import {ButtonComponent,SegmentedComponent} from '../../../shared/ui/actions/actions.components';
import {InputComponent,SearchFieldComponent} from '../../../shared/ui/forms/forms.components';
import {DecimalHoursFieldComponent,EntityPickerComponent} from '../../../shared/ui/forms/phase-fields.components';
import {GlassCardComponent,StatusChipComponent} from '../../../shared/ui/core/core.components';
import {MoneyComponent,DurationComponent} from '../../../shared/ui/core/presentation.components';
import {TabsComponent} from '../../../shared/ui/navigation/tabs.component';
import {WorkItemAccordionComponent} from '../../../shared/ui/data/work-item-accordion.component';
import {WorkspaceLayoutComponent} from '../../../shared/ui/core/workspace-layout.component';
import {ConfirmService,DialogComponent,ModalHeaderComponent,DrawerComponent} from '../../../shared/ui/overlays/overlays.components';
import {EquipmentFormComponent} from '../../../shared/domain/forms/equipment-form/equipment-form.component';
import {RentalItemsFormComponent} from '../../../shared/domain/forms/rental-items-form/rental-items-form.component';
import {PcwNavigationService} from '../../../layout/pcw-navigation.service';
import {Equipment,CreateRentalInput} from '../../../shared/domain/interfaces';
import {EquipmentDraft} from '../../../store/entities/equipment/equipment.model';
import {SharedModule} from '../../../shared/shared.module';
import {TableConfiguration} from '../../../shared/components/paginated-table/paginated-data-table/paginated-table-configuration.model';
import {PREVIEW_CURRENCIES,PREVIEW_EQUIPMENT,PREVIEW_CUSTOMERS,PREVIEW_OPERATORS} from '../component-fixtures';
interface PreviewRow extends Equipment { availability:{label:string;tone:string}; action:CellAction; }

export const previewLeaveGuard:CanDeactivateFn<ComponentPreviewComponent>=component=>component.canLeave();
@Component({
  selector:'pcw-component-preview',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DataTableComponent,ButtonComponent,SegmentedComponent,SearchFieldComponent,GlassCardComponent,StatusChipComponent,
    MoneyComponent,DurationComponent,TabsComponent,WorkItemAccordionComponent,WorkspaceLayoutComponent,
    DialogComponent,DrawerComponent,ModalHeaderComponent,InputComponent,DecimalHoursFieldComponent,EntityPickerComponent,
    EquipmentFormComponent,RentalItemsFormComponent,SharedModule],
  templateUrl: './component-preview.component.html',
  styleUrl: './component-preview.component.scss',
})
export class ComponentPreviewComponent {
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
