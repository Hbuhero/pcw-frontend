import {ChangeDetectionStrategy, Component, ViewChild, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ButtonComponent} from '../../../../shared/ui/actions/actions.components';
import {InputComponent, SelectComponent, SelectOption, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {RentalService} from '../../../data/rental.service';
import {WorkLogService, businessTimestamp, darTime} from '../../../data/work-log.service';
import {PcwAccessService} from '../../../data/pcw-access.service';
import {WorkLogIncident, WorkLogRecord} from '../../../../store/entities/work-log/work-log.model';
import {AssignmentDialogComponent} from '../assignment/assignment-dialog.component';

@Component({selector:'pcw-specific-breakdown',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,RouterLink,ButtonComponent,InputComponent,SelectComponent,TextareaComponent,DialogComponent,ModalHeaderComponent,AssignmentDialogComponent],
  templateUrl:'./specific-breakdown.component.html',styleUrl:'./specific-breakdown.component.scss'})
export class SpecificBreakdownComponent {
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(PcwAccessService);
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  @ViewChild(AssignmentDialogComponent) private assignmentDialog?:AssignmentDialogComponent;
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
  protected readonly assignmentOpen=signal(false);protected readonly endOpen=signal(false);protected readonly repairOpen=signal(false);
  protected readonly endDate=signal(this.work.today);protected readonly endTime=signal(darTime());protected readonly endNotes=signal('');
  protected readonly repairStatus=signal<WorkLogIncident['repairStatus']>('UNDER_REPAIR');
  protected readonly repairNote=signal('');protected readonly repairCost=signal('');
  protected readonly busy=signal(false);protected readonly error=signal<string|null>(null);protected readonly notice=signal<string|null>(null);
  protected readonly repairOptions:SelectOption<WorkLogIncident['repairStatus']>[]=[{value:'OPEN',label:'Open'},
    {value:'UNDER_REPAIR',label:'Under repair'},{value:'REPAIRED',label:'Repaired (not yet released)'}];
  constructor(){effect(()=>{this.uid();if(this.access.can('can_view_breakdowns'))void this.load();});}
  protected async load():Promise<void>{try{const row=await this.work.loadIncident(this.uid());void this.rentals.ensureLoaded();
    if(this.access.can('can_view_rentals'))await this.rentals.loadOne(row.rentalUid);
  }catch(error){this.error.set((error as Error).message);}}
  protected readonly lifecycleOpen=signal(false);protected readonly lifecycleAction=signal<'READY'|'REOPEN'|'CORRECT'|'RETURN'>('READY');
  protected readonly returnAssignmentUid=signal('');protected readonly returnDate=signal(this.work.today);protected readonly returnTime=signal(darTime());
  protected readonly lifecycleReason=signal('');protected readonly correctedDescription=signal('');protected readonly correctedTitle=signal('');
  protected readonly repairCurrency=signal('');
  protected readonly currencyOptions=computed(()=>this.rentals.currencies().map(row=>({value:row.code,label:row.code})));
  protected openLifecycle(action:'READY'|'REOPEN'|'CORRECT'|'RETURN'):void{this.lifecycleAction.set(action);this.lifecycleReason.set('');this.correctedDescription.set(this.row()?.description || '');this.correctedTitle.set(this.row()?.title || '');this.error.set(null);this.lifecycleOpen.set(true);}
  protected openReturn(uid:string):void{this.returnAssignmentUid.set(uid);this.returnDate.set(this.work.today);this.returnTime.set(darTime());this.openLifecycle('RETURN');}
  protected async saveLifecycle():Promise<void>{if(this.busy())return;this.busy.set(true);try{
    if(this.lifecycleAction()==='READY')await this.work.markReady(this.uid(),this.lifecycleReason());
    else if(this.lifecycleAction()==='REOPEN')await this.work.reopenIncident(this.uid(),this.lifecycleReason());
    else if(this.lifecycleAction()==='RETURN'){throw new Error('Release or return machines from the rental page.');}
    else await this.work.correctIncident(this.uid(),this.correctedTitle(),this.correctedDescription(),this.lifecycleReason());
    this.lifecycleOpen.set(false);await this.load();
  }catch(error){this.error.set((error as Error).message);}finally{this.busy.set(false);}}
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
  protected openAssignment():void{this.assignmentDialog?.start(this.work.today);this.assignmentOpen.set(true);}
  protected assignmentSaved(value:{assignmentUid:string;equipmentCode:string;revision:number}):void{
    this.notice.set(`${value.equipmentCode} now works this item. Log its hours as normal work entries.`);
  }
  protected openEnd():void{this.endDate.set(this.work.today);this.endTime.set(darTime());this.endNotes.set('');this.error.set(null);this.endOpen.set(true);}
  protected async endAssignment():Promise<void>{
    if(!this.access.can('can_write_breakdowns')){this.error.set('Not authorised to end assignments.');return;}
    const incident=this.row(),assignment=this.active();if(!incident || !assignment)return;
    try{
      await this.work.endReplacement(incident.uid,businessTimestamp(this.endDate(),this.endTime()),this.endNotes(),this.rentals.rows());
      this.endOpen.set(false);this.notice.set('Assignment ended. The physical repair and planned work states are unchanged.');
    }catch(error){this.error.set((error as Error).message);}
  }
  protected openRepair():void{this.repairStatus.set(this.row()?.repairStatus || 'UNDER_REPAIR');this.repairNote.set('');
    this.repairCost.set('');this.repairCurrency.set(this.rentals.currencies()[0]?.code || '');this.error.set(null);this.repairOpen.set(true);}
  protected async saveRepair():Promise<void>{
    if(!this.access.can('can_write_breakdowns')){this.error.set('Not authorised to update repairs.');return;}
    if(this.busy())return;this.busy.set(true);
    const amount=this.repairCost().trim() || null;
    try{await this.work.recordRepair(this.uid(),this.repairStatus(),this.repairNote(),amount,this.access.displayName(),this.repairCurrency());
      this.repairOpen.set(false);this.notice.set('Repair update saved. Work hours and replacement assignment remain unchanged.');
    }catch(error){this.error.set((error as Error).message);}finally{this.busy.set(false);}
  }
  protected resume():void{const row=this.row();if(!row)return;void this.router.navigate([this.prefix+'/work-logs'],
    {queryParams:{rental:row.rentalUid,item:row.itemUid,incident:row.uid,log:1,mode:'RESUME'}});}
}
