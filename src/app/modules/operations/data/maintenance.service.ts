import {Injectable, computed, inject, signal} from '@angular/core';
import {Actions,ofType} from '@ngrx/effects';
import {sessionEnded} from '../../../store/session.actions';
import {takeUntilDestroyed,toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {MaintenanceDraft, MaintenanceTask, MaintenanceEvent} from '../../../store/entities/maintenance/maintenance.model';
import {MAINTENANCE_ASSIGNEES, MAINTENANCE_FIELDS, MAINTENANCE_HISTORY, MAINTENANCE_PAGE, MAINTENANCE_SUMMARY} from '../../../store/entities/maintenance/maintenance.graphql';
import {PcwApiService} from '../../../shared/domain/pcw-api.service';
import {searchDto} from '../../../shared/domain/operational-date';

interface MaintenanceResponse extends Omit<MaintenanceTask,'type'|'incidentUid'|'costAmount'> {
  taskType:MaintenanceTask['type'];breakdownUid:string|null;currencyCode:string;createdAt:string;costAmount:string|null;
}

interface MaintenanceHistory {uid:string;actorName:string;action:string;createdAt:string;objectRepr:string;changes:Record<string,{from:unknown;to:unknown}>;}

function historyEvent(event:MaintenanceHistory):MaintenanceEvent {
  const status=event.changes?.['status']?.to;
  const actions:Record<string,MaintenanceEvent['action']>={SCHEDULED:'SCHEDULED',IN_PROGRESS:'STARTED',COMPLETED:'COMPLETED',CANCELLED:'CANCELLED'};
  return {uid:event.uid,at:event.createdAt,author:event.actorName,action:actions[String(status)] || 'REVISED',
    note:String(event.changes?.['performed_work']?.to || event.changes?.['cancellation_reason']?.to || event.changes?.['notes']?.to || (status?'Status changed to '+status:event.objectRepr))};
}

@Injectable({providedIn:'root'})
export class MaintenanceService {
  private readonly api=inject(PcwApiService);private readonly store=inject(Store<AppState>);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.maintenance)),{initialValue:[]});
  readonly rows=computed(()=>(this.source() || []) as MaintenanceTask[]);
  readonly pageRows=signal<MaintenanceTask[]>([]);readonly total=signal(0);
  readonly assignees=signal<Array<{uid:string;name:string}>>([]);
  readonly summary=signal({overdue:0,dueSoon:0,inProgress:0});
  readonly historyPage=signal(1);readonly historyTotal=signal(0);
  readonly loading=signal(false);readonly error=signal<string|null>(null);
  private pending:Promise<void>|null=null;private request=0;

  constructor(){inject(Actions).pipe(ofType(sessionEnded),takeUntilDestroyed()).subscribe(()=>{this.pending=null;this.request++;this.historyPage.set(1);this.historyTotal.set(0);this.summary.set({overdue:0,dueSoon:0,inProgress:0});this.loading.set(false);this.assignees.set([]);this.pageRows.set([]);this.total.set(0);this.error.set(null);});}

  ensureLoaded():Promise<void>{
    if(!this.pending)this.pending=this.api.readPage<{uid:string;name:string}>(MAINTENANCE_ASSIGNEES,'getMaintenanceAssigneePageable',{searchDto:searchDto(1,100)})
      .then(result=>{this.assignees.set(result.items);}).catch(error=>{this.error.set((error as Error).message);this.pending=null;});
    return this.pending;
  }
  async searchAssignees(search:string):Promise<void>{try{
    const result=await this.api.readPage<{uid:string;name:string}>(MAINTENANCE_ASSIGNEES,'getMaintenanceAssigneePageable',{searchDto:searchDto(1,100),search});
    const rows=new Map(this.assignees().map(row=>[row.uid,row]));result.items.forEach(row=>rows.set(row.uid,row));this.assignees.set([...rows.values()]);
  }catch(error){this.error.set((error as Error).message);}}
  private row(raw:MaintenanceResponse):MaintenanceTask{return {...raw,id:raw.uid,type:raw.taskType,incidentUid:raw.breakdownUid,
    costAmount:raw.costAmount===null?null:Number(raw.costAmount),costCurrency:raw.currencyCode,scheduledAt:raw.createdAt,releaseDecision:null,history:[],version:0};}
  private save(row:MaintenanceTask):void{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.maintenance,storeItem:row}));}
  get(uid:string):MaintenanceTask|undefined{return this.rows().find(row=>row.uid===uid);}
  async loadPage(filters:Record<string,unknown>,page=1):Promise<void>{
    const request=++this.request;this.loading.set(true);this.error.set(null);
    try{
      const [result,summary]=await Promise.all([
        this.api.readPage<MaintenanceResponse>(MAINTENANCE_PAGE,'getMaintenanceTaskPageable',{searchDto:searchDto(page,8,'dueDate'),filters}),
        this.api.read<{overdue:number;dueSoon:number;inProgress:number}>(MAINTENANCE_SUMMARY,'getMaintenanceSummary',{filters}),
      ]);
      if(request!==this.request)return;
      const rows=result.items.map(row=>this.row(row));rows.forEach(row=>this.save(row));this.pageRows.set(rows);this.total.set(result.total);this.summary.set(summary);
    }catch(error){if(request===this.request)this.error.set((error as Error).message);}
    finally{if(request===this.request)this.loading.set(false);}
  }
  async loadOne(uid:string):Promise<MaintenanceTask>{
    this.loading.set(true);this.error.set(null);
    try{
      const raw=await this.api.one<MaintenanceResponse>('getMaintenanceTask',MAINTENANCE_FIELDS,uid);
      const history=await this.api.readPage<MaintenanceHistory>(MAINTENANCE_HISTORY,'getMaintenanceHistoryPageable',{uid,searchDto:searchDto(1,100)});
      this.historyPage.set(1);this.historyTotal.set(history.total);
      const row=this.row(raw);row.history=history.items.map(historyEvent);
      this.save(row);return row;
    }catch(error){this.error.set((error as Error).message);throw error;}
    finally{this.loading.set(false);}
  }
  async loadEquipmentHistory(equipmentUid:string,currentUid:string):Promise<void>{
    const result=await this.api.readPage<MaintenanceResponse>(MAINTENANCE_PAGE,'getMaintenanceTaskPageable',{searchDto:searchDto(1,6),filters:{equipmentUid}});
    result.items.filter(row=>row.uid!==currentUid).map(row=>this.row(row)).forEach(row=>this.save(row));
  }
  async loadMoreHistory(uid:string):Promise<void>{
    const page=this.historyPage()+1;
    const result=await this.api.readPage<MaintenanceHistory>(MAINTENANCE_HISTORY,'getMaintenanceHistoryPageable',{uid,searchDto:searchDto(page,100)});
    const row=this.get(uid);if(!row)return;
    this.save({...row,history:[...row.history,...result.items.map(historyEvent)]});
    this.historyPage.set(page);this.historyTotal.set(result.total);
  }
  private async saveDraft(draft:MaintenanceDraft,uid?:string):Promise<MaintenanceTask>{
    const raw=await this.api.command<MaintenanceResponse>('createUpdateMaintenanceTask','MaintenanceTaskInput',{
      ...(uid?{uid}:{}),equipmentUid:draft.equipmentUid,taskType:draft.type,title:draft.title,dueDate:draft.dueDate,
      assigneeUid:draft.assigneeUid,breakdownUid:draft.incidentUid,notes:draft.notes,currencyCode:draft.currencyCode,
    },MAINTENANCE_FIELDS);const row=this.row(raw);this.save(row);return row;
  }
  schedule(draft:MaintenanceDraft,_author:string):Promise<MaintenanceTask>{return this.saveDraft(draft);}
  revise(uid:string,draft:MaintenanceDraft,_version:number,_author:string):Promise<MaintenanceTask>{return this.saveDraft(draft,uid);}
  private async transition(uid:string,field:string,input:Record<string,unknown>):Promise<MaintenanceTask>{
    await this.api.command(field,'MaintenanceTransitionInput',{uid,...input},MAINTENANCE_FIELDS);return this.loadOne(uid);
  }
  start(uid:string,_version:number,_author:string):Promise<MaintenanceTask>{return this.transition(uid,'startMaintenance',{performedAt:new Date().toISOString()});}
  complete(uid:string,_version:number,at:string,performedWork:string,costAmount:string|null,_author:string):Promise<MaintenanceTask>{
    return this.transition(uid,'completeMaintenance',{performedAt:at,performedWork,costAmount:costAmount===null?null:String(costAmount)});
  }
  cancel(uid:string,_version:number,reason:string,_author:string):Promise<MaintenanceTask>{return this.transition(uid,'cancelMaintenance',{performedAt:new Date().toISOString(),reason});}
}

export {PcwApiError as MaintenancePreviewError} from '../../../shared/domain/pcw-api.service';
