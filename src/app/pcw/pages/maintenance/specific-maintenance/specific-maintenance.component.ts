import {ChangeDetectionStrategy, Component, ViewChild, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ButtonComponent} from '../../../../shared/ui/actions/actions.components';
import {InputComponent, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {ConfirmService, DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {MaintenanceService} from '../../../data/maintenance.service';
import {RentalService} from '../../../data/rental.service';
import {WorkLogService, businessTimestamp, darDate, darTime} from '../../../data/work-log.service';
import {PcwAccessService} from '../../../data/pcw-access.service';
import {MaintenanceDraft, MaintenanceTask} from '../../../../store/entities/maintenance/maintenance.model';
import {MaintenanceFormComponent} from '../form/maintenance-form.component';

@Component({selector:'pcw-specific-maintenance',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,RouterLink,ButtonComponent,InputComponent,TextareaComponent,DialogComponent,ModalHeaderComponent,MaintenanceFormComponent],
  templateUrl:'./specific-maintenance.component.html',styleUrl:'./specific-maintenance.component.scss'})
export class SpecificMaintenanceComponent {
  protected readonly maintenance=inject(MaintenanceService);
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(PcwAccessService);
  private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);private readonly confirm=inject(ConfirmService);
  @ViewChild(MaintenanceFormComponent) private editor?:MaintenanceFormComponent;
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  protected readonly uid=computed(()=>this.params().get('id') || '');
  protected readonly row=computed(()=>this.maintenance.get(this.uid()));
  protected readonly incident=computed(()=>this.work.incidents().find(row=>row.uid===this.row()?.incidentUid));
  protected readonly linkedReplacementActive=computed(()=>!!this.incident()?.assignments.some(assignment=>!assignment.effectiveUntil));
  protected readonly equipmentHistory=computed(()=>this.maintenance.rows().filter(row=>row.equipmentUid===this.row()?.equipmentUid && row.uid!==this.uid())
    .sort((a,b)=>b.scheduledAt.localeCompare(a.scheduledAt)).slice(0,5));
  protected readonly otherOpenIncidents=computed(()=>this.work.incidents().filter(row=>row.equipmentUid===this.row()?.equipmentUid && !row.repairReady));
  protected readonly editOpen=signal(false);protected readonly completeOpen=signal(false);protected readonly cancelOpen=signal(false);
  protected readonly completeDate=signal(darDate());protected readonly completeTime=signal(darTime());
  protected readonly performedWork=signal('');protected readonly cost=signal('');
  protected readonly cancelReason=signal('');
  protected readonly error=signal<string|null>(null);protected readonly notice=signal<string|null>(null);
  constructor(){void this.rentals.ensureLoaded();void this.maintenance.ensureLoaded();effect(()=>{this.uid();if(this.canView())void this.load();});}
  protected async load():Promise<void>{try{const row=await this.maintenance.loadOne(this.uid());await this.maintenance.loadEquipmentHistory(row.equipmentUid,row.uid);if(this.access.can('can_view_breakdowns'))await this.work.loadIncidents({equipmentUid:row.equipmentUid,needsReadiness:true});if(row.incidentUid && this.access.can('can_view_breakdowns'))await this.work.loadIncident(row.incidentUid);}catch(error){this.error.set((error as Error).message);}}
  protected async moreHistory():Promise<void>{try{await this.maintenance.loadMoreHistory(this.uid());}catch(error){this.error.set((error as Error).message);}}
  protected canView():boolean{return this.access.can('can_view_maintenance');}
  protected canManage():boolean{return this.access.can('can_manage_maintenance');}
  protected dateTime(value:string|null):string{if(!value)return 'Not recorded';return new Intl.DateTimeFormat('en-GB',{
    timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',
  }).format(new Date(value.includes('T')?value:`${value}T12:00:00+03:00`));}
  protected shortDate(value:string):string{return new Intl.DateTimeFormat('en-GB',{
    timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',
  }).format(new Date(`${value}T12:00:00+03:00`));}
  protected status(value:MaintenanceTask):string{return value.status==='SCHEDULED' && value.dueDate<darDate()?'Overdue':value.status.replace('_',' ').toLowerCase();}
  protected beginRevise():void{const row=this.row();if(!row || !this.canManage() || row.status!=='SCHEDULED')return;
    this.editor?.start(row);this.error.set(null);this.editOpen.set(true);}
  protected async closeRevise():Promise<void>{if(this.editor?.isDirty() && !await this.confirm.ask({title:'Discard maintenance revision?',
    message:'Unsaved changes to this task will be lost.',confirmLabel:'Discard changes'}))return;
    this.editOpen.set(false);this.error.set(null);}
  protected async saveRevision(value:{draft:MaintenanceDraft;version:number|null;uid:string|null}):Promise<void>{
    if(!this.canManage()||!value.uid)return;
    try{await this.maintenance.revise(value.uid,value.draft,value.version!,this.access.displayName());this.editOpen.set(false);
      this.notice.set('Schedule revised. Rental work, repairs and prices remain unchanged.');}
    catch(error){this.error.set((error as Error).message);}
  }
  protected async start():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    if(!await this.confirm.ask({title:`Start ${row.reference}?`,message:'Starting creates this task’s downtime block. Rental hours remain separate.',confirmLabel:'Start task'}))return;
    try{await this.maintenance.start(row.uid,row.version,this.access.displayName());this.notice.set('Maintenance task started.');}
    catch(error){this.notice.set((error as Error).message);}
  }
  protected openComplete():void{this.completeDate.set(darDate());this.completeTime.set(darTime());this.performedWork.set('');this.cost.set('');
    this.error.set(null);this.completeOpen.set(true);}
  protected async complete():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    const cost=this.cost().trim() || null;
    try{await this.maintenance.complete(row.uid,row.version,businessTimestamp(this.completeDate(),this.completeTime()),
      this.performedWork(),cost,this.access.displayName());this.completeOpen.set(false);
      this.notice.set('Task completed. No rental hours, charges, breakdown state or replacement assignment changed.');}
    catch(error){this.error.set((error as Error).message);}
  }
  protected openCancel():void{this.cancelReason.set('');this.error.set(null);this.cancelOpen.set(true);}
  protected async cancel():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    try{await this.maintenance.cancel(row.uid,row.version,this.cancelReason(),this.access.displayName());this.cancelOpen.set(false);
      this.notice.set('Task cancelled with its reason retained in history.');}
    catch(error){this.error.set((error as Error).message);}
  }
}
