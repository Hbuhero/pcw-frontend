import {Injectable, computed, inject, signal} from '@angular/core';
import {Actions,ofType} from '@ngrx/effects';
import {sessionEnded} from '../store/session.actions';
import {takeUntilDestroyed,toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../store';
import {StoreItemActions} from '../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../store/entities/store-item/store-item.selectors';
import {MaintenanceDraft, MaintenanceEvent, MaintenanceResponse, MaintenanceTask, toMaintenanceTask} from '../store/entities/maintenance/maintenance.model';
import {
  CANCEL_MAINTENANCE, COMPLETE_MAINTENANCE, MAINTENANCE_ASSIGNEES, MAINTENANCE_DETAIL, MAINTENANCE_HISTORY, MAINTENANCE_PAGE, MAINTENANCE_SUMMARY,
  SAVE_MAINTENANCE_TASK, START_MAINTENANCE,
} from '../store/entities/maintenance/maintenance.graphql';
import {GraphqlService} from './graphql.service';
import {mutateData, mutateRecord, queryData, queryPage, queryRecord} from './graphql-envelope';

const TRANSITIONS = {startMaintenance: START_MAINTENANCE, completeMaintenance: COMPLETE_MAINTENANCE, cancelMaintenance: CANCEL_MAINTENANCE};

interface MaintenanceHistory {uid:string;actorName:string;action:string;createdAt:string;objectRepr:string;changes:Record<string,{from:unknown;to:unknown}>;}

function historyEvent(event:MaintenanceHistory):MaintenanceEvent {
  const status=event.changes?.['status']?.to;
  const actions:Record<string,MaintenanceEvent['action']>={SCHEDULED:'SCHEDULED',IN_PROGRESS:'STARTED',COMPLETED:'COMPLETED',CANCELLED:'CANCELLED'};
  return {uid:event.uid,at:event.createdAt,author:event.actorName,action:actions[String(status)] || 'REVISED',
    note:String(event.changes?.['performed_work']?.to || event.changes?.['cancellation_reason']?.to || event.changes?.['notes']?.to || (status?'Status changed to '+status:event.objectRepr))};
}

@Injectable({providedIn:'root'})
export class MaintenanceService {
  private readonly graphql=inject(GraphqlService);private readonly store=inject(Store<AppState>);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.maintenance)),{initialValue:[]});
  readonly rows=computed(()=>(this.source() || []) as MaintenanceTask[]);
  readonly assignees=signal<Array<{uid:string;name:string}>>([]);
  readonly summary=signal({overdue:0,dueSoon:0,inProgress:0});
  readonly historyPage=signal(1);readonly historyTotal=signal(0);
  readonly loading=signal(false);readonly error=signal<string|null>(null);
  private pending:Promise<void>|null=null;

  constructor(){inject(Actions).pipe(ofType(sessionEnded),takeUntilDestroyed()).subscribe(()=>{this.pending=null;this.historyPage.set(1);this.historyTotal.set(0);this.summary.set({overdue:0,dueSoon:0,inProgress:0});this.loading.set(false);this.assignees.set([]);this.error.set(null);});}

  ensureLoaded():Promise<void>{
    if(!this.pending)this.pending=queryPage<{uid:string;name:string}>(this.graphql,MAINTENANCE_ASSIGNEES,{page:1,size:100})
      .then(result=>{this.assignees.set(result.items);}).catch(error=>{this.error.set((error as Error).message);this.pending=null;});
    return this.pending;
  }
  async searchAssignees(search:string):Promise<void>{try{
    const result=await queryPage<{uid:string;name:string}>(this.graphql,MAINTENANCE_ASSIGNEES,{page:1,size:100},{search});
    const rows=new Map(this.assignees().map(row=>[row.uid,row]));result.items.forEach(row=>rows.set(row.uid,row));this.assignees.set([...rows.values()]);
  }catch(error){this.error.set((error as Error).message);}}
  private row(raw:MaintenanceResponse):MaintenanceTask{return toMaintenanceTask(raw);}
  private save(row:MaintenanceTask):void{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.maintenance,storeItem:row}));}
  get(uid:string):MaintenanceTask|undefined{return this.rows().find(row=>row.uid===uid);}
  /** The register's headline counts, across every task the person can see. */
  async loadSummary():Promise<void>{
    try{this.summary.set(await queryData<{overdue:number;dueSoon:number;inProgress:number}>(this.graphql,MAINTENANCE_SUMMARY,{filtering:{}}));}
    catch(error){this.error.set((error as Error).message);}
  }
  async loadOne(uid:string):Promise<MaintenanceTask>{
    this.loading.set(true);this.error.set(null);
    try{
      const raw=await queryRecord<MaintenanceResponse>(this.graphql,MAINTENANCE_DETAIL,{uid:uid});
      const history=await queryPage<MaintenanceHistory>(this.graphql,MAINTENANCE_HISTORY,{page:1,size:100},{uid});
      this.historyPage.set(1);this.historyTotal.set(history.total);
      const row=this.row(raw);row.history=history.items.map(historyEvent);
      this.save(row);return row;
    }catch(error){this.error.set((error as Error).message);throw error;}
    finally{this.loading.set(false);}
  }
  async loadEquipmentHistory(equipmentUid:string,currentUid:string):Promise<void>{
    const result=await queryPage<MaintenanceResponse>(this.graphql,MAINTENANCE_PAGE,{page:1,size:6},{filtering:{equipmentUid}});
    result.items.filter(row=>row.uid!==currentUid).map(row=>this.row(row)).forEach(row=>this.save(row));
  }
  async loadMoreHistory(uid:string):Promise<void>{
    const page=this.historyPage()+1;
    const result=await queryPage<MaintenanceHistory>(this.graphql,MAINTENANCE_HISTORY,{page:page,size:100},{uid});
    const row=this.get(uid);if(!row)return;
    this.save({...row,history:[...row.history,...result.items.map(historyEvent)]});
    this.historyPage.set(page);this.historyTotal.set(result.total);
  }
  private async saveDraft(draft:MaintenanceDraft,uid?:string):Promise<MaintenanceTask>{
    const raw=await mutateRecord<MaintenanceResponse>(this.graphql,SAVE_MAINTENANCE_TASK,{input:{
      ...(uid?{uid}:{}),equipmentUid:draft.equipmentUid,taskType:draft.type,title:draft.title,dueDate:draft.dueDate,
      assigneeUid:draft.assigneeUid,breakdownUid:draft.incidentUid,notes:draft.notes,currencyCode:draft.currencyCode,
    }});const row=this.row(raw);this.save(row);return row;
  }
  schedule(draft:MaintenanceDraft,_author:string):Promise<MaintenanceTask>{return this.saveDraft(draft);}
  revise(uid:string,draft:MaintenanceDraft,_version:number,_author:string):Promise<MaintenanceTask>{return this.saveDraft(draft,uid);}
  private async transition(uid:string,field:keyof typeof TRANSITIONS,input:Record<string,unknown>):Promise<MaintenanceTask>{
    await mutateData(this.graphql,TRANSITIONS[field],{input:{uid,...input}});return this.loadOne(uid);
  }
  start(uid:string,_version:number,_author:string):Promise<MaintenanceTask>{return this.transition(uid,'startMaintenance',{performedAt:new Date().toISOString()});}
  complete(uid:string,_version:number,at:string,performedWork:string,costAmount:string|null,_author:string):Promise<MaintenanceTask>{
    return this.transition(uid,'completeMaintenance',{performedAt:at,performedWork,costAmount:costAmount===null?null:String(costAmount)});
  }
  cancel(uid:string,_version:number,reason:string,_author:string):Promise<MaintenanceTask>{return this.transition(uid,'cancelMaintenance',{performedAt:new Date().toISOString(),reason});}
}

