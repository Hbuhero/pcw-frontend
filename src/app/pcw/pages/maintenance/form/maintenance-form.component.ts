import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {InputComponent, SelectComponent, SelectOption, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {RentalService} from '../../../data/rental.service';
import {WorkLogService, darDate} from '../../../data/work-log.service';
import {MaintenanceService} from '../../../data/maintenance.service';
import {PcwAccessService} from '../../../data/pcw-access.service';
import {MaintenanceDraft, MaintenanceTask, MaintenanceType} from '../../../../store/entities/maintenance/maintenance.model';

interface FormState {equipmentUid:string;type:MaintenanceType;title:string;dueDate:string;assigneeUid:string;notes:string;incidentUid:string;}
const blank=():FormState=>({equipmentUid:'',type:'SERVICE',title:'',dueDate:darDate(),assigneeUid:'',notes:'',incidentUid:''});

@Component({selector:'pcw-maintenance-form',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DialogComponent,ModalHeaderComponent,InputComponent,SelectComponent,TextareaComponent],
  templateUrl:'./maintenance-form.component.html',styleUrl:'./maintenance-form.component.scss'})
export class MaintenanceFormComponent {
  protected readonly currencyCode=signal('');
  protected readonly currencyOptions=computed(()=>this.rentals.currencies().map(row=>({value:row.code,label:row.code+' · '+row.name})));
  protected readonly maintenanceDate=darDate();
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly maintenance=inject(MaintenanceService);
  protected readonly access=inject(PcwAccessService);
  readonly open=input(false);readonly busy=input(false);readonly serverError=input<string|null>(null);
  readonly cancel=output<void>();readonly submitted=output<{draft:MaintenanceDraft;version:number|null;uid:string|null}>();
  protected readonly state=signal<FormState>(blank());protected readonly editing=signal<MaintenanceTask|null>(null);
  protected readonly error=signal<string|null>(null);private idempotencyKey=crypto.randomUUID();
  protected readonly incidentSearch=signal('');
  protected readonly contextLoading=signal(false);
  private contextRequest=0;
  private readonly contextKey=computed(()=>this.state().equipmentUid+'|'+this.state().incidentUid);

  constructor(){
    effect(()=>{
      const [equipmentUid,incidentUid]=this.contextKey().split('|'),search=this.incidentSearch();
      const request=++this.contextRequest;
      if(!this.open() || !equipmentUid){this.contextLoading.set(false);return;}
      this.contextLoading.set(true);
      void this.loadContext(equipmentUid,incidentUid,search).catch(error=>{
        if(request===this.contextRequest)this.error.set((error as Error).message);
      }).finally(()=>{if(request===this.contextRequest)this.contextLoading.set(false);});
    });
  }
  private async loadContext(equipmentUid:string,incidentUid:string,search:string):Promise<void>{
    await this.rentals.loadEquipmentChoice(equipmentUid);
    if(!this.access.can('can_view_breakdowns'))return;
    const incidents=await this.work.loadIncidents({equipmentUid,...(search?{search}:{})});
    if(incidents===null)throw new Error(this.work.error() || 'Could not load equipment breakdowns.');
    if(incidentUid && !incidents.items.some(row=>row.uid===incidentUid))await this.work.loadIncident(incidentUid);
  }

  protected readonly typeOptions:SelectOption<MaintenanceType>[]=[{value:'INSPECTION',label:'Inspection'},
    {value:'SERVICE',label:'Service'},{value:'REPAIR',label:'Repair'},{value:'OTHER',label:'Other'}];
  protected readonly equipmentOptions=computed<SelectOption<string>[]>(()=>this.rentals.equipment().map(row=>({
    value:row.uid,label:`${row.code} · ${row.name}`,disabled:!!row.retired,note:row.retired?'Retired':undefined,
  })));
  protected readonly assigneeOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'Unassigned'},
    ...this.maintenance.assignees().map(row=>({value:row.uid,label:row.name}))]);
  protected readonly incidentOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'No linked breakdown'},
    ...this.work.incidents().filter(row=>this.access.can('can_view_breakdowns') && row.equipmentUid===this.state().equipmentUid)
      .map(row=>({value:row.uid,label:`${row.title || row.uid} · ${row.equipmentName || row.equipmentCode} · ${row.repairStatus.replace('_',' ')}`}))]);
  protected readonly selectedIncident=computed(()=>this.access.can('can_view_breakdowns')?
    this.work.incidents().find(row=>row.uid===this.state().incidentUid):undefined);
  protected readonly selectedEquipment=computed(()=>this.rentals.equipment().find(row=>row.uid===this.state().equipmentUid));
  start(task:MaintenanceTask|null=null,preset:{equipmentUid?:string;incidentUid?:string}={}):void{
    this.incidentSearch.set('');
    this.currencyCode.set(task?.costCurrency || this.rentals.currencies()[0]?.code || '');
    this.editing.set(task);this.state.set(task?{equipmentUid:task.equipmentUid,type:task.type,title:task.title,dueDate:task.dueDate,
      assigneeUid:task.assigneeUid || '',notes:task.notes,incidentUid:task.incidentUid || ''}:
      {...blank(),equipmentUid:preset.equipmentUid || '',incidentUid:preset.incidentUid || ''});
    this.error.set(null);this.idempotencyKey=crypto.randomUUID();
  }
  isDirty():boolean{const value=this.state();return !!(value.equipmentUid || value.title.trim() || value.notes.trim() || value.incidentUid);}
  protected change<K extends keyof FormState>(key:K,value:FormState[K]):void{this.state.update(row=>({...row,[key]:value}));this.error.set(null);}
  protected changeEquipment(uid:string|null):void{if(this.editing()?.incidentUid && !this.access.can('can_view_breakdowns'))return;
    this.state.update(row=>({...row,equipmentUid:uid || '',incidentUid:''}));this.error.set(null);}
  protected submit():void{
    if(this.busy() || this.contextLoading())return;const value=this.state();
    if(!value.equipmentUid || !this.selectedEquipment() || this.selectedEquipment()?.retired){this.error.set('Choose an active physical machine.');return;}
    if(value.title.trim().length<4){this.error.set('Enter a descriptive task title (at least four characters).');return;}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value.dueDate) ||
      (value.dueDate<darDate() && value.dueDate!==this.editing()?.dueDate)){
      this.error.set('Choose a due date today or later, or retain the existing overdue date.');return;
    }
    if(value.incidentUid && (this.access.can('can_view_breakdowns')?!this.selectedIncident():value.incidentUid!==this.editing()?.incidentUid)){
      this.error.set('Choose an accessible breakdown affecting this machine.');return;
    }
    this.submitted.emit({uid:this.editing()?.uid || null,version:this.editing()?.version ?? null,
      draft:{currencyCode:this.currencyCode(),equipmentUid:value.equipmentUid,type:value.type,title:value.title.trim(),dueDate:value.dueDate,
        assigneeUid:value.assigneeUid || null,notes:value.notes.trim(),incidentUid:value.incidentUid || null,
        idempotencyKey:this.idempotencyKey}});
  }
}
