import {Injectable, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../store';
import {StoreItemActions} from '../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../store/entities/store-item/store-item.selectors';
import {MaintenanceDraft, MaintenanceEvent, MaintenanceReleaseDecision, MaintenanceTask} from '../../store/entities/maintenance/maintenance.model';
import {RentalEquipmentChoice} from '../../store/entities/rental/rental.model';
import {RentalPreviewService} from './rental-preview.service';
import {WorkLogPreviewService, darDate} from './work-log-preview.service';

export class MaintenancePreviewError extends Error {constructor(message:string){super(message);}}

const people=[{uid:'maint-juma',name:'Juma Salum'},{uid:'maint-neema',name:'Neema Charles'},
  {uid:'maint-hassan',name:'Hassan Rashid'},{uid:'maint-grace',name:'Grace Kimaro'}];
const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0,10)===value;

function fixtures(rentals:RentalPreviewService):MaintenanceTask[]{
  const equipment=(uid:string)=>rentals.equipment().find(row=>row.uid===uid)!;
  const make=(reference:string,uid:string,type:MaintenanceTask['type'],title:string,dueDate:string,
    status:MaintenanceTask['status'],assignee=people[0],incidentUid:string|null=null):MaintenanceTask=>{
    const machine=equipment(uid),id=`preview-maintenance-${reference.slice(-3)}`,now=new Date().toISOString();
    return {id,uid:id,reference,equipmentUid:uid,equipmentCode:machine.code,equipmentName:machine.name,
      type,title,dueDate,assigneeUid:assignee.uid,assigneeName:assignee.name,notes:'',incidentUid,status,
      scheduledAt:`${darDate(-7)}T09:00:00+03:00`,startedAt:status==='IN_PROGRESS'||status==='COMPLETED'?`${darDate(-1)}T08:15:00+03:00`:null,
      completedAt:status==='COMPLETED'?`${darDate(-1)}T15:40:00+03:00`:null,cancelledAt:status==='CANCELLED'?`${darDate(-2)}T10:00:00+03:00`:null,
      performedWork:status==='COMPLETED'?'Inspected hydraulic lines, cleaned filters and checked service points.':null,
      costAmount:status==='COMPLETED'?125000:null,costCurrency:'TZS',releaseDecision:status==='COMPLETED'?'KEEP_UNAVAILABLE':null,
      history:[{uid:`${id}-scheduled`,at:`${darDate(-7)}T09:00:00+03:00`,author:'Operations lead',action:'SCHEDULED',note:'Initial maintenance schedule.'},
        ...(status==='IN_PROGRESS'||status==='COMPLETED'?[{uid:`${id}-started`,at:`${darDate(-1)}T08:15:00+03:00`,author:assignee.name,
          action:'STARTED' as const,note:'Task started.'}]:[]),
        ...(status==='COMPLETED'?[{uid:`${id}-completed`,at:`${darDate(-1)}T15:40:00+03:00`,author:assignee.name,
          action:'COMPLETED' as const,note:'Service work completed.'}]:[])],version:1};
  };
  return [make('MT-2026-024','eq-gd018','INSPECTION','Undercarriage inspection',darDate(-3),'SCHEDULED',people[1]),
    make('MT-2026-025','eq-tp030','SERVICE','Hydraulic system service',darDate(2),'SCHEDULED',people[0]),
    make('MT-2026-026','eq-ex014','REPAIR','Replace failed hydraulic line',darDate(),'IN_PROGRESS',people[2],'preview-breakdown-048'),
    make('MT-2026-023','eq-wl006','SERVICE','Routine 250-hour service review',darDate(-2),'COMPLETED',people[3])];
}

/** Mock maintenance adapter; all task records live in the generic store-item cache. */
@Injectable({providedIn:'root'})
export class MaintenancePreviewService {
  private readonly store=inject(Store<AppState>);
  private readonly rentals=inject(RentalPreviewService);
  private readonly work=inject(WorkLogPreviewService);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.maintenance)),{initialValue:[]});
  readonly rows=computed(()=>(this.source() || []) as MaintenanceTask[]);
  readonly assignees=people;
  private seeded=false;
  private readonly completed=new Map<string,string>();
  ensureSeeded():void{if(this.seeded)return;this.seeded=true;this.rentals.ensureSeeded();
    if(!this.rows().length)this.store.dispatch(StoreItemActions.loadStoreItems({entity:StoreItemEntity.maintenance,storeItems:fixtures(this.rentals)}));}
  get(uid:string):MaintenanceTask|undefined{return this.rows().find(row=>row.uid===uid);}
  private event(action:MaintenanceEvent['action'],author:string,note:string,at=new Date().toISOString()):MaintenanceEvent{
    return {uid:`preview-maint-event-${crypto.randomUUID()}`,at,author,action,note};
  }
  private save(row:MaintenanceTask):MaintenanceTask{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.maintenance,storeItem:row}));return row;}
  private validate(draft:MaintenanceDraft,existing?:MaintenanceTask):{equipment:RentalEquipmentChoice;assignee:typeof people[number]|undefined}{
    const equipment=this.rentals.equipment().find(row=>row.uid===draft.equipmentUid);
    if(!equipment || equipment.retired)throw new MaintenancePreviewError('Choose an active physical machine.');
    if(!draft.title.trim() || draft.title.trim().length<4)throw new MaintenancePreviewError('Enter a descriptive task title (at least four characters).');
    if(!['INSPECTION','SERVICE','REPAIR','OTHER'].includes(draft.type))throw new MaintenancePreviewError('Choose a task type.');
    if(!validDate(draft.dueDate) || (draft.dueDate<darDate() && draft.dueDate!==existing?.dueDate))
      throw new MaintenancePreviewError('Choose a valid due date today or later. An existing overdue date can be retained.');
    const assignee=people.find(row=>row.uid===draft.assigneeUid);
    if(draft.assigneeUid && !assignee)throw new MaintenancePreviewError('Choose a responsible person from the available team.');
    const incident=draft.incidentUid?this.work.incidents().find(row=>row.uid===draft.incidentUid):null;
    if(draft.incidentUid && (!incident || incident.equipmentUid!==equipment.uid))
      throw new MaintenancePreviewError('The linked breakdown must affect this physical machine.');
    if(existing && existing.status!=='SCHEDULED')throw new MaintenancePreviewError('Only scheduled tasks can be revised.');
    return {equipment,assignee};
  }
  schedule(draft:MaintenanceDraft,author:string):MaintenanceTask{
    const previous=this.completed.get(draft.idempotencyKey);if(previous)return this.get(previous)!;
    const {equipment,assignee}=this.validate(draft),now=new Date().toISOString();
    const reference=`MT-${new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',year:'numeric'}).format(new Date())}-${String(
      Math.max(26,...this.rows().map(row=>Number(row.reference.slice(-3))||0))+1).padStart(3,'0')}`;
    const uid=`preview-maintenance-${crypto.randomUUID()}`;
    const row:MaintenanceTask={id:uid,uid,reference,equipmentUid:equipment.uid,equipmentCode:equipment.code,equipmentName:equipment.name,
      type:draft.type,title:draft.title.trim(),dueDate:draft.dueDate,assigneeUid:assignee?.uid || null,assigneeName:assignee?.name || null,
      notes:draft.notes.trim(),incidentUid:draft.incidentUid || null,status:'SCHEDULED',scheduledAt:now,startedAt:null,completedAt:null,
      cancelledAt:null,performedWork:null,costAmount:null,costCurrency:'TZS',releaseDecision:null,
      history:[this.event('SCHEDULED',author,'Task scheduled.')],version:1};
    this.completed.set(draft.idempotencyKey,uid);return this.save(row);
  }
  revise(uid:string,draft:MaintenanceDraft,expectedVersion:number,author:string):MaintenanceTask{
    const row=this.get(uid);if(!row)throw new MaintenancePreviewError('Maintenance task not found.');
    if(row.version!==expectedVersion)throw new MaintenancePreviewError('This task changed. Review the latest details before saving.');
    const {equipment,assignee}=this.validate(draft,row);
    return this.save({...row,equipmentUid:equipment.uid,equipmentCode:equipment.code,equipmentName:equipment.name,
      type:draft.type,title:draft.title.trim(),dueDate:draft.dueDate,assigneeUid:assignee?.uid || null,assigneeName:assignee?.name || null,
      notes:draft.notes.trim(),incidentUid:draft.incidentUid || null,
      history:[...row.history,this.event('REVISED',author,'Schedule or scope revised.')],version:row.version+1});
  }
  start(uid:string,expectedVersion:number,author:string):MaintenanceTask{
    const row=this.get(uid);if(!row || row.status!=='SCHEDULED')throw new MaintenancePreviewError('Only a scheduled task can be started.');
    if(row.version!==expectedVersion)throw new MaintenancePreviewError('This task changed. Refresh before starting.');
    const now=new Date().toISOString();return this.save({...row,status:'IN_PROGRESS',startedAt:now,
      history:[...row.history,this.event('STARTED',author,'Maintenance work started.',now)],version:row.version+1});
  }
  complete(uid:string,expectedVersion:number,at:string,performedWork:string,costAmount:number|null,
    releaseDecision:MaintenanceReleaseDecision,author:string):MaintenanceTask{
    const row=this.get(uid);if(!row || row.status!=='IN_PROGRESS')throw new MaintenancePreviewError('Start this task before completing it.');
    if(row.version!==expectedVersion)throw new MaintenancePreviewError('This task changed. Review it before completing.');
    if(!at || Number.isNaN(Date.parse(at)) || Date.parse(at)<Date.parse(row.startedAt!) || Date.parse(at)>Date.now())
      throw new MaintenancePreviewError('Completion time must follow the start and cannot be in the future.');
    if(!performedWork.trim())throw new MaintenancePreviewError('Describe the work performed.');
    if(costAmount!==null && (!Number.isSafeInteger(costAmount)||costAmount<0))throw new MaintenancePreviewError('Enter a nonnegative whole-shilling operational cost.');
    if(releaseDecision==='REQUEST_RELEASE' && this.work.incidents().some(incident=>incident.equipmentUid===row.equipmentUid && incident.repairStatus!=='REPAIRED'))
      throw new MaintenancePreviewError('An open breakdown still blocks this machine. Resolve the physical repair separately before requesting release.');
    const time=new Date(at).toISOString();return this.save({...row,status:'COMPLETED',completedAt:time,performedWork:performedWork.trim(),
      costAmount,releaseDecision,history:[...row.history,this.event('COMPLETED',author,performedWork.trim(),time)],version:row.version+1});
  }
  cancel(uid:string,expectedVersion:number,reason:string,author:string):MaintenanceTask{
    const row=this.get(uid);if(!row || !['SCHEDULED','IN_PROGRESS'].includes(row.status))
      throw new MaintenancePreviewError('Only a scheduled or in-progress task can be cancelled.');
    if(row.version!==expectedVersion)throw new MaintenancePreviewError('This task changed. Review it before cancelling.');
    if(!reason.trim())throw new MaintenancePreviewError('Enter a cancellation reason.');
    const now=new Date().toISOString();return this.save({...row,status:'CANCELLED',cancelledAt:now,
      history:[...row.history,this.event('CANCELLED',author,reason.trim(),now)],version:row.version+1});
  }
}
