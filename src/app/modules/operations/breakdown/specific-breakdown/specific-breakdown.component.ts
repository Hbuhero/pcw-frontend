import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {RentalService} from '../../../../services/rental.service';
import {WorkLogService} from '../../../../services/work-log.service';
import {AccessService} from '../../../../services/access.service';
import {DialogService} from '../../../../services/dialog.service';
import {WorkLogIncident, WorkLogRecord} from '../../../../store/entities/work-log/work-log.model';
import {AssignmentDialogComponent, AssignmentSaved} from '../assignment/assignment-dialog.component';
import {RepairUpdateComponent} from './repair-update/repair-update.component';
import {BreakdownDecision, BreakdownDecisionComponent, BreakdownDecisionData} from './breakdown-decision/breakdown-decision.component';

@Component({selector:'pcw-specific-breakdown',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[RouterLink,MatButtonModule],
  templateUrl:'./specific-breakdown.component.html',styleUrl:'./specific-breakdown.component.scss'})
export class SpecificBreakdownComponent {
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(AccessService);
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly dialog=inject(DialogService);
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  protected readonly uid=computed(()=>this.params().get('id') || '');
  protected readonly row=computed(()=>this.work.incidents().find(row=>row.uid===this.uid()));
  protected readonly rental=computed(()=>this.rentals.get(this.row()?.rentalUid || ''));
  protected readonly item=computed(()=>this.rental()?.items.find(item=>item.uid===this.row()?.itemUid));
  protected readonly linked=computed(()=>this.work.rows().filter(log=>!!this.row() && log.plannedWorkDayUid===this.row()!.plannedWorkDayUid)
    .sort((a,b)=>a.workDate.localeCompare(b.workDate)));
  protected readonly actualMinutes=computed(()=>this.row()?.actualMinutes || 0);
  protected readonly active=computed(()=>this.row()?.assignments.find(row=>!row.effectiveUntil));
  protected readonly error=signal<string|null>(null);protected readonly notice=signal<string|null>(null);
  constructor(){effect(()=>{this.uid();if(this.access.can('can_view_breakdowns'))void this.load();});}
  protected async load():Promise<void>{try{const row=await this.work.loadIncident(this.uid());void this.rentals.ensureLoaded();
    if(this.access.can('can_view_rentals'))await this.rentals.loadOne(row.rentalUid);
  }catch(error){this.error.set((error as Error).message);}}
  protected async openDecision(action:BreakdownDecision):Promise<void>{
    const incident=this.row();if(!incident)return;
    const saved=await this.dialog.open<boolean,BreakdownDecisionData>({component:BreakdownDecisionComponent,data:{action,incident}});
    if(saved)this.notice.set(action==='READY'?'Equipment marked ready for use.':'Incident corrected.');
  }
  protected readonly assignmentItem=(row:{itemUid:string})=>row.itemUid===this.row()?.itemUid;
  protected async moreAssignments():Promise<void>{try{const row=this.row();if(row)await this.work.loadMoreAssignments(row.itemUid);}catch(error){this.error.set((error as Error).message);}}
  protected async moreRepairs():Promise<void>{try{await this.work.loadMoreRepairs(this.uid());}catch(error){this.error.set((error as Error).message);}}
  protected async moreWork():Promise<void>{
    const planUid=this.row()?.plannedWorkDayUid;if(!planUid)return;
    try{await this.work.loadPlanWork(planUid,(this.work.planWorkPages()[planUid]?.page || 1)+1);}
    catch(error){this.error.set((error as Error).message);}
  }
  protected dateTime(value:string|null):string{
    if(!value)return 'Ongoing';
    return new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
  }
  protected hours(minutes:number):string{return `${(minutes/60).toLocaleString('en-GB',{maximumFractionDigits:2})} h`;}
  protected logLabel(log:WorkLogRecord):string{return log.mode==='BREAKDOWN'?'Interrupted':log.mode==='RESUME'?'Continuation':'Recorded';}
  protected async openAssignment():Promise<void>{
    const incident=this.row();if(!incident)return;
    const saved=await this.dialog.open<AssignmentSaved,WorkLogIncident>({component:AssignmentDialogComponent,data:incident,width:'720px'});
    if(saved)this.notice.set(`${saved.equipmentCode} now works this item. Log its hours as normal work entries.`);
  }
  protected async openRepair():Promise<void>{
    const incident=this.row();if(!incident)return;
    const saved=await this.dialog.open<boolean,WorkLogIncident>({component:RepairUpdateComponent,data:incident});
    if(saved)this.notice.set('Repair update saved. Work hours and replacement assignment remain unchanged.');
  }
  protected resume():void{const row=this.row();if(!row)return;void this.router.navigate([this.prefix+'/work-logs'],
    {queryParams:{rental:row.rentalUid,item:row.itemUid,incident:row.uid,log:1,mode:'RESUME'}});}
}
