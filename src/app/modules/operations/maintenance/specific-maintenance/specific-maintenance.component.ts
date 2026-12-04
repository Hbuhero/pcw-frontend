import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MaintenanceService} from '../../../../services/maintenance.service';
import {RentalService} from '../../../../services/rental.service';
import {WorkLogService} from '../../../../services/work-log.service';
import {darDate} from '../../../../shared/helpers/operational-date.helper';
import {AccessService} from '../../../../services/access.service';
import {DialogService} from '../../../../services/dialog.service';
import {MaintenanceTask} from '../../../../store/entities/maintenance/maintenance.model';
import {MaintenanceFormComponent, MaintenanceFormData} from '../form/maintenance-form.component';
import {CompleteTaskComponent} from './complete-task/complete-task.component';
import {CancelTaskComponent} from './cancel-task/cancel-task.component';

@Component({selector:'pcw-specific-maintenance',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[RouterLink,MatButtonModule],
  templateUrl:'./specific-maintenance.component.html',styleUrl:'./specific-maintenance.component.scss'})
export class SpecificMaintenanceComponent {
  protected readonly maintenance=inject(MaintenanceService);
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(AccessService);
  private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);private readonly dialog=inject(DialogService);
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  protected readonly uid=computed(()=>this.params().get('id') || '');
  protected readonly row=computed(()=>this.maintenance.get(this.uid()));
  protected readonly incident=computed(()=>this.work.incidents().find(row=>row.uid===this.row()?.incidentUid));
  protected readonly linkedReplacementActive=computed(()=>!!this.incident()?.assignments.some(assignment=>!assignment.effectiveUntil));
  protected readonly equipmentHistory=computed(()=>this.maintenance.rows().filter(row=>row.equipmentUid===this.row()?.equipmentUid && row.uid!==this.uid())
    .sort((a,b)=>b.scheduledAt.localeCompare(a.scheduledAt)).slice(0,5));
  protected readonly otherOpenIncidents=computed(()=>this.work.incidents().filter(row=>row.equipmentUid===this.row()?.equipmentUid && !row.repairReady));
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
  protected async beginRevise():Promise<void>{const row=this.row();if(!row || !this.canManage() || row.status!=='SCHEDULED')return;
    const saved=await this.dialog.open<MaintenanceTask,MaintenanceFormData>({component:MaintenanceFormComponent,data:{task:row},width:'780px'});
    if(saved)this.notice.set('Schedule revised. Rental work, repairs and prices remain unchanged.');
  }
  protected async start():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    if(!await this.dialog.confirmation({title:`Start ${row.reference}?`,message:'Starting creates this task’s downtime block. Rental hours remain separate.',confirmLabel:'Start task'}))return;
    try{await this.maintenance.start(row.uid,row.version,this.access.displayName());this.notice.set('Maintenance task started.');}
    catch(error){this.notice.set((error as Error).message);}
  }
  protected async openComplete():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    if(await this.dialog.open<boolean,MaintenanceTask>({component:CompleteTaskComponent,data:row,width:'620px'}))
      this.notice.set('Task completed. No rental hours, charges, breakdown state or replacement assignment changed.');
  }
  protected async openCancel():Promise<void>{const row=this.row();if(!row || !this.canManage())return;
    if(await this.dialog.open<boolean,MaintenanceTask>({component:CancelTaskComponent,data:row}))
      this.notice.set('Task cancelled with its reason retained in history.');
  }
}
