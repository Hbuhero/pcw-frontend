import {Injectable, computed, inject, signal} from '@angular/core';
import {Actions,ofType} from '@ngrx/effects';
import {sessionEnded} from '../../../store/session.actions';
import {takeUntilDestroyed,toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {WorkLogAssignment, WorkLogDraft, WorkLogExpectedItem, WorkLogIncident, WorkLogRecord} from '../../../store/entities/work-log/work-log.model';
import {RentalEquipmentChoice, RentalPreview} from '../../../store/entities/rental/rental.model';
import {DAILY_SUMMARY, HIRE_PERIODS, INCIDENT_FIELDS, INCIDENT_PAGE, INCIDENT_SUMMARY, INTERRUPTED_DAYS, MISSING_PAGE, WORK_DAY, WORK_DAY_FIELDS, WORK_EXPORT, WORK_FIELDS, WORK_PAGE} from '../../../store/entities/work-log/work-log.graphql';
import {PcwApiService} from '../../../shared/domain/pcw-api.service';
import {PcwAccessService} from '../../../services/access.service';
import {assignmentCoversDate, businessTimestamp, darDate, searchDto} from '../../../shared/domain/operational-date';

/** v1 day types are fixed by the client's rules; the backend stores expected hours, not categories. */
const DAY_TYPES=[
  {uid:'HALF',name:'Half day',day:240,night:0},
  {uid:'FULL',name:'Full day',day:480,night:0},
  {uid:'DAY_NIGHT',name:'Day + night',day:480,night:480},
] as const;
function dayType(expectedDay:number,expectedNight:number):string{return expectedNight>0?'DAY_NIGHT':expectedDay<300?'HALF':'FULL';}
function typeOf(uid:string|null|undefined){return DAY_TYPES.find(row=>row.uid===uid) || DAY_TYPES[1];}
/** Inclusive hire dates as the half-open business-time interval the screens compare against. */
function dateStart(value:string):string{return businessTimestamp(value,'00:00');}
function dayAfter(value:string):string{return new Date(Date.parse(businessTimestamp(value,'00:00'))+86400000).toISOString();}

interface WorkResponse {
  uid:string;kind:'NORMAL'|'RESUME';workDate:string;workDayUid:string;dayDate:string;rentalUid:string;rentalReference:string;rentalTitle:string;customerName:string;
  itemUid:string;itemEquipmentUid:string;itemEquipmentCode:string;itemEquipmentName:string;expectedDayMinutes:number;expectedNightMinutes:number;expectedExtensionMinutes:number;
  breakdownUid:string|null;dayComplete:boolean;equipmentUid:string;equipmentCode:string;equipmentName:string;substitute:boolean;operatorUid:string;operatorName:string;
  dayMinutes:number;nightMinutes:number;extensionMinutes:number;totalMinutes:number;notes:string;voidedAt:string|null;voidReason:string;
  correctionReason:string;correctionActor:string|null;createdAt:string;updatedAt:string;
}
interface WorkDayResponse {
  uid:string;workDate:string;rentalUid:string;itemUid:string;expectedDayMinutes:number;expectedNightMinutes:number;expectedExtensionMinutes:number;
  loggedDayMinutes:number;loggedNightMinutes:number;loggedExtensionMinutes:number;remainingDayMinutes:number;remainingNightMinutes:number;interrupted:boolean;
}
interface IncidentResponse {
  uid:string;reference:string;title:string;equipmentUid:string;equipmentCode:string;equipmentName:string;workDayUid:string|null;workDate:string|null;
  rentalUid:string|null;itemUid:string|null;occurredAt:string;resolvedAt:string|null;description:string;repairNotes:string;repairCost:string|null;
  currencyCode:string|null;open:boolean;replacementEquipmentUid:string|null;replacementEquipmentCode:string|null;replacementEquipmentName:string|null;replacementFrom:string|null;updatedAt:string;
}
interface HireResponse {
  uid:string;rentalUid:string;itemUid:string;itemEquipmentUid:string;itemEquipmentCode:string;itemEquipmentName:string;equipmentUid:string;equipmentCode:string;equipmentName:string;
  substitute:boolean;breakdownUid:string|null;breakdownTitle:string|null;startDate:string;endDate:string|null;notes:string;
}
interface MissingResponse {
  itemUid:string;logState:string;rentalUid:string;rentalReference:string;rentalTitle:string;customerName:string;itemEquipmentCode:string;itemEquipmentName:string;actualEquipmentUid:string;actualEquipmentCode:string;actualEquipmentName:string;
}
export interface AssignmentResponse extends WorkLogAssignment {
  itemUid:string;rentalUid:string;breakdownUid:string|null;equipmentReleasedAt:string|null;
}
export interface DailySummary {total:number;missing:number;logged:number;baseMinutes:number;extensionMinutes:number;operators:number;workingEquipment:number;}

@Injectable({providedIn:'root'})
export class WorkLogService {
  private readonly api=inject(PcwApiService);
  private readonly store=inject(Store<AppState>);
  private readonly access=inject(PcwAccessService);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.workLog)),{initialValue:[]});
  private readonly incidentSource=toSignal(this.store.select(selectStoreItems(StoreItemEntity.workLogIncident)),{initialValue:[]});
  readonly rows=computed(()=>((this.source() || []) as WorkLogRecord[]).filter(row=>!row.voidedAt));
  readonly incidents=computed(()=>(this.incidentSource() || []) as WorkLogIncident[]);
  readonly operators=signal<Array<{uid:string;name:string}>>([]);
  readonly categories=signal<Array<{uid:string;name:string}>>(DAY_TYPES.map(row=>({uid:row.uid,name:row.name})));
  private readonly eligibleFor=signal<Record<string,string[]>>({});
  private readonly assignmentSource=toSignal(this.store.select(selectStoreItems(StoreItemEntity.equipmentAssignment)),{initialValue:[]});
  readonly assignments=computed(()=>(this.assignmentSource() || []) as AssignmentResponse[]);
  readonly assignmentPages=signal<Record<string,{page:number;total:number}>>({});
  readonly repairPages=signal<Record<string,{page:number;total:number}>>({});
  readonly planWorkPages=signal<Record<string,{page:number;total:number}>>({});
  readonly today=darDate();
  readonly loading=signal(false);readonly error=signal<string|null>(null);
  readonly total=signal(0);readonly missingTotal=signal(0);readonly incidentTotal=signal(0);
  private readonly missingSource=toSignal(this.store.select(selectStoreItems(StoreItemEntity.workLogMissing)),{initialValue:[]});
  readonly missingRows=computed(()=>(this.missingSource() || []) as WorkLogExpectedItem[]);
  readonly summary=signal<DailySummary|null>(null);
  readonly incidentSummary=signal({open:0,awaiting:0,replacements:0,interrupted:0});
  readonly pageRows=signal<WorkLogRecord[]>([]);readonly incidentPageRows=signal<WorkLogIncident[]>([]);
  private sequence=0;private incidentSequence=0;private initialized:Promise<void>|null=null;

  constructor(){inject(Actions).pipe(ofType(sessionEnded),takeUntilDestroyed()).subscribe(()=>{
    this.initialized=null;this.sequence++;this.incidentSequence++;this.eligibleFor.set({});this.assignmentPages.set({});
    this.repairPages.set({});this.planWorkPages.set({});this.operators.set([]);this.summary.set(null);this.pageRows.set([]);
    this.incidentPageRows.set([]);this.total.set(0);this.missingTotal.set(0);this.incidentTotal.set(0);this.error.set(null);this.loading.set(false);
  });}

  ensureLoaded():Promise<void>{
    if(!this.initialized)this.initialized=this.loadChoices().catch(error=>{this.error.set((error as Error).message);this.initialized=null;});
    return this.initialized;
  }
  private async loadChoices():Promise<void>{
    const operators=this.access.can('can_view_operators')
      ?await this.api.page<{uid:string;name:string}>('getOperatorPageable','OperatorFilterInput','uid name',{size:100})
      :{items:[] as Array<{uid:string;name:string}>};
    this.operators.set(operators.items);
  }
  async searchOperators(search:string):Promise<void>{try{
    const result=await this.api.page<{uid:string;name:string}>('getOperatorPageable','OperatorFilterInput','uid name',{size:100,sortBy:'name',filtering:{search}});
    const rows=new Map(this.operators().map(row=>[row.uid,row]));result.items.forEach(row=>rows.set(row.uid,row));this.operators.set([...rows.values()]);
  }catch(error){this.error.set((error as Error).message);}}
  categoryLabel(uid:string):string{return this.categories().find(row=>row.uid===uid)?.name || uid;}

  // ── Adapters: v1 API rows → the view models the screens already use ──────────
  private workRow(row:WorkResponse):WorkLogRecord{
    const type=dayType(row.expectedDayMinutes,row.expectedNightMinutes);
    const interrupted=row.kind==='NORMAL' && !!row.breakdownUid && row.workDate===row.dayDate;
    const mode=row.kind==='RESUME'?'RESUME':interrupted?'BREAKDOWN':'NORMAL';
    return {
      id:row.uid,uid:row.uid,rentalUid:row.rentalUid,rentalReference:row.rentalTitle || row.rentalReference,customerName:row.customerName,itemUid:row.itemUid,
      originalEquipmentUid:row.itemEquipmentUid,originalEquipmentCode:row.itemEquipmentCode,actualEquipmentUid:row.equipmentUid,actualEquipmentCode:row.equipmentCode,
      originalEquipmentName:row.itemEquipmentName,actualEquipmentName:row.equipmentName,operatorUid:row.operatorUid,operatorName:row.operatorName,workDate:row.workDate,mode,category:type,categoryName:this.categoryLabel(type),
      expectedCategory:mode==='NORMAL'?null:type,actualMinutes:row.dayMinutes+row.nightMinutes,dayMinutes:row.dayMinutes,nightMinutes:row.nightMinutes,extensionMinutes:row.extensionMinutes,
      expectedExtensionMinutes:row.expectedExtensionMinutes,incidentUid:row.breakdownUid,rootUid:null,expectedComplete:row.dayComplete,
      notes:row.notes,status:mode==='BREAKDOWN'?'INTERRUPTED':mode==='RESUME'?'RESUMED':'RECORDED',
      plannedWorkDayUid:row.workDayUid,plannedDate:row.dayDate,assignmentUid:'',voidedAt:row.voidedAt,
      correctedAt:row.correctionReason?row.updatedAt:null,correctionActor:row.correctionActor,correctionReason:row.correctionReason || null,
      createdAt:row.createdAt,updatedAt:row.updatedAt,version:0,
    };
  }
  private hireRow(row:HireResponse):AssignmentResponse{
    // A hire still running (no end, or ending today or later) shows as the current assignment.
    const running=!row.endDate || row.endDate>=darDate();
    return {uid:row.uid,itemUid:row.itemUid,rentalUid:row.rentalUid,breakdownUid:row.breakdownUid,breakdownTitle:row.breakdownTitle,equipmentReleasedAt:null,
      originalEquipmentName:row.itemEquipmentName,equipmentName:row.equipmentName,
      originalEquipmentUid:row.itemEquipmentUid,originalEquipmentCode:row.itemEquipmentCode,equipmentUid:row.equipmentUid,equipmentCode:row.equipmentCode,
      effectiveFrom:dateStart(row.startDate),effectiveUntil:running?null:dayAfter(row.endDate!),author:'',reason:row.notes,endNotes:null};
  }
  private incidentRow(row:IncidentResponse,day?:WorkDayResponse|null):WorkLogIncident{
    const assignments=this.assignments().filter(value=>value.breakdownUid===row.uid);
    const status:WorkLogIncident['repairStatus']=!row.open?'REPAIRED':row.repairNotes?'UNDER_REPAIR':'OPEN';
    const previous=this.incidents().find(value=>value.uid===row.uid);
    const type=day?dayType(day.expectedDayMinutes,day.expectedNightMinutes):(previous?.expectedCategory || 'FULL');
    return {
      id:row.uid,uid:row.uid,title:row.title || row.reference,workDate:row.workDate,rentalUid:row.rentalUid || '',itemUid:row.itemUid || '',rootUid:'',equipmentUid:row.equipmentUid,equipmentCode:row.equipmentCode,equipmentName:row.equipmentName,
      occurredAt:row.occurredAt,description:row.description,expectedCategory:type,expectedCategoryName:this.categoryLabel(type),
      expectedExtensionMinutes:day?.expectedExtensionMinutes ?? previous?.expectedExtensionMinutes ?? 0,
      repairReady:!row.open,repairStatus:status,readyForWorkAt:row.resolvedAt,plannedWorkDayUid:row.workDayUid || undefined,
      expectedComplete:day?(day.remainingDayMinutes===0 && day.remainingNightMinutes===0):(previous?.expectedComplete ?? false),
      actualMinutes:day?day.loggedDayMinutes+day.loggedNightMinutes+day.loggedExtensionMinutes:previous?.actualMinutes,
      replacementEquipmentUid:row.replacementEquipmentUid,replacementEquipmentCode:row.replacementEquipmentCode,replacementEquipmentName:row.replacementEquipmentName,
      replacementStartedAt:row.replacementFrom?dateStart(row.replacementFrom):null,replacementEndedAt:null,assignments,
      repairUpdates:row.repairNotes?[{uid:`${row.uid}-repair`,recordedAt:row.resolvedAt || row.updatedAt,author:'',status,note:row.repairNotes,
        costAmount:row.repairCost===null?null:Number(row.repairCost),costCurrency:row.currencyCode || ''}]:[],
      version:0,
    };
  }
  private saveWork(rows:WorkLogRecord[]):void{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.workLog,storeItem:rows}));}
  private saveIncident(row:WorkLogIncident):void{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.workLogIncident,storeItem:row}));}
  /** Keep only the filters the v1 API accepts; categories are fixed day types now. */
  private workFilters(filters:Record<string,unknown>):Record<string,unknown>{
    const {categoryUid:_category,plannedWorkDayUid,mode,...rest}=filters as Record<string,unknown> & {categoryUid?:unknown;plannedWorkDayUid?:unknown;mode?:unknown};
    return {...rest,...(plannedWorkDayUid?{workDayUid:plannedWorkDayUid}:{}),...(mode==='RESUME'?{kind:'RESUME'}:{})};
  }
  private incidentFilters(filters:Record<string,unknown>):Record<string,unknown>{
    const allowed:Record<string,unknown>={};
    for(const key of ['rentalUid','itemUid','equipmentUid','search','occurredDate'])if(filters[key]!==undefined && filters[key]!=='')allowed[key]=filters[key];
    if(filters['needsReadiness']!==undefined)allowed['open']=filters['needsReadiness'];
    if(filters['repairStatus'])allowed['open']=filters['repairStatus']!=='REPAIRED';
    return allowed;
  }

  // ── Work register ─────────────────────────────────────────────────────────
  async loadPage(date:string,options:{page:number;tab:string;search:string;rentalUid:string;categoryUid:string;size?:number}):Promise<void>{
    const request=++this.sequence;this.loading.set(true);this.error.set(null);
    const filters={workDate:date,...(options.search?{search:options.search}:{}),...(options.rentalUid?{rentalUid:options.rentalUid}:{})};
    try{
      const [page,summary]=await Promise.all([
        options.tab==='missing'
          ?this.api.readPage<MissingResponse>(MISSING_PAGE,'getMissingWorkLogPageable',{workDate:date,searchDto:searchDto(options.page,options.size || 8),filters:{...(options.search?{search:options.search}:{}),...(options.rentalUid?{rentalUid:options.rentalUid}:{})}})
          :this.api.readPage<WorkResponse>(WORK_PAGE,'getWorkEntryPageable',{searchDto:searchDto(options.page,options.size || 8,'workDate'),filters}),
        this.api.read<{total:number;missing:number;logged:number;dayMinutes:number;nightMinutes:number;extensionMinutes:number;operators:number;workingEquipment:number}>(
          DAILY_SUMMARY,'getDailyWorkSummary',{workDate:date,rentalUid:options.rentalUid || null,filters}),
      ]);
      if(request!==this.sequence)return;
      this.summary.set({total:summary.total,missing:summary.missing,logged:summary.logged,baseMinutes:summary.dayMinutes+summary.nightMinutes,
        extensionMinutes:summary.extensionMinutes,operators:summary.operators,workingEquipment:summary.workingEquipment});
      if(options.tab==='missing'){
        const rows=(page.items as MissingResponse[]).map(row=>({id:row.itemUid,itemUid:row.itemUid,rentalUid:row.rentalUid,rentalReference:row.rentalTitle || row.rentalReference,
          customerName:row.customerName,originalEquipmentUid:'',originalEquipmentCode:row.itemEquipmentCode,originalEquipmentName:row.itemEquipmentName,actualEquipmentUid:row.actualEquipmentUid,
          actualEquipmentCode:row.actualEquipmentCode,actualEquipmentName:row.actualEquipmentName,replacement:row.actualEquipmentCode!==row.itemEquipmentCode,unfinishedBreakdownUid:null}));
        this.store.dispatch(StoreItemActions.loadStoreItems({entity:StoreItemEntity.workLogMissing,storeItems:rows}));
        this.missingTotal.set(page.total);
      }else{const rows=(page.items as WorkResponse[]).map(row=>this.workRow(row));this.saveWork(rows);this.pageRows.set(rows);this.total.set(page.total);}
    }catch(error){if(request===this.sequence)this.error.set((error as Error).message);}
    finally{if(request===this.sequence)this.loading.set(false);}
  }
  async loadTable(page:number,size:number,search:string,sortBy='workDate',direction='desc'):Promise<void>{
    const request=++this.sequence;this.loading.set(true);this.error.set(null);try{
      const fields:Record<string,string>={workDate:'workDate',equipment:'equipment__code',rental:'work_day__rental_item__rental__reference',operator:'operator__name',hours:'totalMinutes',state:'kind'};
      const dto=searchDto(page,size,fields[sortBy] || 'workDate');dto.pageableParam.sortDirection=direction.toUpperCase();
      const result=await this.api.readPage<WorkResponse>(WORK_PAGE,'getWorkEntryPageable',{searchDto:dto,filters:{search}});
      if(request!==this.sequence)return;
      const rows=result.items.map(row=>this.workRow(row));this.saveWork(rows);this.pageRows.set(rows);this.total.set(result.total);
    }catch(error){if(request===this.sequence)this.error.set((error as Error).message);}
    finally{if(request===this.sequence)this.loading.set(false);}
  }
  async exportRows(date:string,filters:Record<string,unknown>):Promise<WorkLogRecord[]>{
    const rows:WorkLogRecord[]=[];
    for(let page=1;;page++){
      const result=await this.api.readPage<WorkResponse>(WORK_EXPORT,'getWorkEntryExportPageable',{searchDto:searchDto(page,200,'workDate'),filters:{...this.workFilters(filters),workDate:date}});
      rows.push(...result.items.map(row=>this.workRow(row)));
      if(rows.length>=result.total || !result.items.length)return rows;
    }
  }
  /** Hire periods of an item, shown to the screens as its assignments. */
  async loadAssignments(itemUid:string,workDate?:string,page=1):Promise<AssignmentResponse[]>{
    const result=await this.api.readPage<HireResponse>(HIRE_PERIODS,'getHirePeriodPageable',{itemUid,searchDto:searchDto(page,100,'startDate'),workDate:workDate || null});
    if(!workDate)this.assignmentPages.update(all=>({...all,[itemUid]:{page:Math.max(page,all[itemUid]?.page || 1),total:result.total}}));
    const rows=result.items.map(row=>this.hireRow(row));
    const known=new Map(this.assignments().map(row=>[row.uid,row]));rows.forEach(row=>known.set(row.uid,row));
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.equipmentAssignment,storeItem:[...known.values()].map(row=>({...row,id:row.uid}))}));
    return rows;
  }
  async loadContext(itemUid:string,workDate:string):Promise<void>{
    this.eligibleFor.update(all=>({...all,[itemUid+'|'+workDate]:[]}));
    try{
      await this.loadAssignments(itemUid,workDate);
      if(!this.access.can('can_view_breakdowns'))return;
      // Days a breakdown interrupted whose expected hours are not yet all logged can be resumed.
      const [days,incidents]=await Promise.all([
        this.api.readPage<WorkDayResponse>(INTERRUPTED_DAYS,'getInterruptedWorkDayPageable',{itemUid,searchDto:searchDto(1,100,'workDate')}),
        this.api.readPage<IncidentResponse>(INCIDENT_PAGE,'getBreakdownPageable',{searchDto:searchDto(1,100,'occurredAt'),filters:{itemUid}}),
      ]);
      const open=new Map(days.items.filter(day=>day.remainingDayMinutes>0 || day.remainingNightMinutes>0).map(day=>[day.uid,day]));
      const eligible=incidents.items.filter(row=>row.workDayUid && open.has(row.workDayUid) && (row.workDate || '')<=workDate);
      eligible.forEach(row=>this.saveIncident(this.incidentRow(row,open.get(row.workDayUid!))));
      this.eligibleFor.update(all=>({...all,[itemUid+'|'+workDate]:eligible.map(row=>row.uid)}));
    }catch(error){this.error.set((error as Error).message);throw error;}
  }
  expected(date:string,rentals:RentalPreview[]):WorkLogExpectedItem[]{
    return rentals.filter(row=>row.status==='ACTIVE' && row.startDate<=date && (!row.endDate || date<=row.endDate)).flatMap(rental=>rental.items.map(item=>{
      const assignment=this.assignments().filter(row=>row.itemUid===item.uid && assignmentCoversDate(row,date))
        .sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
      return {rentalUid:rental.uid,rentalReference:rental.reference,customerName:rental.customerName,itemUid:item.uid,
        originalEquipmentUid:item.equipmentUid,originalEquipmentCode:item.equipmentCode,originalEquipmentName:item.equipmentName,
        actualEquipmentUid:assignment?.equipmentUid || item.equipmentUid,actualEquipmentCode:assignment?.equipmentCode || item.equipmentCode,
        actualEquipmentName:assignment?assignment.equipmentName:item.equipmentName,
        replacement:!!assignment && assignment.equipmentUid!==item.equipmentUid};
    }));
  }
  eligibleIncidents(date:string,rentalUid:string,itemUid:string):WorkLogIncident[]{const eligible=this.eligibleFor()[itemUid+'|'+date] || [];return this.incidents().filter(row=>eligible.includes(row.uid) && row.rentalUid===rentalUid && !row.expectedComplete);}

  /** Normal and resumed hours become one entry; a breakdown also reports the failure against that day. */
  async save(draft:WorkLogDraft,_rentals:RentalPreview[]):Promise<WorkLogRecord>{
    const hires=await this.loadAssignments(draft.itemUid,draft.workDate);
    if(!hires.length)throw new Error('This item is not on hire on that date.');
    const own=hires.filter(row=>row.equipmentUid===row.originalEquipmentUid),others=hires.filter(row=>row.equipmentUid!==row.originalEquipmentUid);
    const latest=[...hires].sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
    const performer=draft.mode==='RESUME'?(draft.performer==='ORIGINAL'?own[0]:others[0]):draft.mode==='BREAKDOWN'?(own[0] || latest):latest;
    if(!performer)throw new Error(draft.performer==='ORIGINAL'?'The original machine is not on hire that day.':'No replacement machine is on hire that day.');

    if(draft.mode==='RESUME'){
      const incident=this.incidents().find(row=>row.uid===draft.incidentUid);
      if(!incident?.plannedWorkDayUid)throw new Error('Choose the breakdown whose day you are finishing.');
      const raw=await this.api.command<WorkResponse>('createUpdateWorkEntry','WorkEntryInput',{
        itemUid:draft.itemUid,workDate:draft.workDate,equipmentUid:performer.equipmentUid,operatorUid:draft.operatorUid,
        dayMinutes:draft.dayMinutes,nightMinutes:draft.nightMinutes,extensionMinutes:draft.extensionMinutes,
        resumesWorkDayUid:incident.plannedWorkDayUid,notes:draft.notes,
      },WORK_FIELDS);
      const row=this.workRow(raw);this.saveWork([row]);await this.loadIncident(incident.uid);return row;
    }

    const type=typeOf(draft.mode==='BREAKDOWN'?draft.expectedCategory || draft.category:draft.category);
    const expected={dayMinutes:type.day,nightMinutes:type.night,extensionMinutes:draft.expectedExtensionMinutes || 0};
    if(draft.mode==='BREAKDOWN'){
      // One save: the backend records the day, the hours before the failure and the breakdown together,
      // so a refused breakdown (e.g. a future time) never leaves hours behind to be entered twice.
      const incident=await this.api.command<IncidentResponse>('reportBreakdown','ReportBreakdownInput',{
        equipmentUid:performer.equipmentUid,occurredAt:businessTimestamp(draft.workDate,draft.incidentTime),
        title:draft.incidentTitle || 'Breakdown',description:draft.notes?.trim() || 'Breakdown',itemUid:draft.itemUid,operatorUid:draft.operatorUid || null,
        dayMinutes:draft.dayMinutes,nightMinutes:draft.nightMinutes,extensionMinutes:draft.extensionMinutes,expected,
      },INCIDENT_FIELDS);
      await this.loadIncident(incident.uid);
      const entries=incident.workDayUid
        ?await this.api.readPage<WorkResponse>(WORK_PAGE,'getWorkEntryPageable',{searchDto:searchDto(1,1,'createdAt'),filters:{workDayUid:incident.workDayUid}}):{items:[]};
      const entry=entries.items[0];
      if(entry){const row={...this.workRow(entry),mode:'BREAKDOWN' as const,status:'INTERRUPTED' as const,incidentUid:incident.uid,expectedCategory:type.uid};this.saveWork([row]);return row;}
      const day=incident.workDayUid || '';
      return {...this.blankRecord(draft,performer),plannedWorkDayUid:day,uid:day,id:day,incidentUid:incident.uid};
    }
    if(draft.actualMinutes+draft.extensionMinutes===0)throw new Error('Record some hours, or record a breakdown for the day.');
    const raw=await this.api.command<WorkResponse>('createUpdateWorkEntry','WorkEntryInput',{
      itemUid:draft.itemUid,workDate:draft.workDate,equipmentUid:performer.equipmentUid,operatorUid:draft.operatorUid,
      dayMinutes:draft.dayMinutes,nightMinutes:draft.nightMinutes,extensionMinutes:draft.extensionMinutes,expected,notes:draft.notes,
    },WORK_FIELDS);
    const row=this.workRow(raw);this.saveWork([row]);
    return row;
  }
  /** A breakdown on a day with no hours has no entry; the screens still expect a record to show. */
  private blankRecord(draft:WorkLogDraft,performer:AssignmentResponse):WorkLogRecord{
    const now=new Date().toISOString();
    return {id:'',uid:'',rentalUid:draft.rentalUid,rentalReference:'',customerName:'',itemUid:draft.itemUid,
      originalEquipmentUid:performer.originalEquipmentUid,originalEquipmentCode:performer.originalEquipmentCode,
      actualEquipmentUid:performer.equipmentUid,actualEquipmentCode:performer.equipmentCode,operatorUid:draft.operatorUid,operatorName:'',
      workDate:draft.workDate,mode:'BREAKDOWN',category:draft.expectedCategory || draft.category,expectedCategory:draft.expectedCategory,actualMinutes:0,
      extensionMinutes:0,expectedExtensionMinutes:draft.expectedExtensionMinutes,incidentUid:null,rootUid:null,expectedComplete:false,notes:draft.notes,
      status:'INTERRUPTED',correctedAt:null,correctionActor:null,correctionReason:null,createdAt:now,updatedAt:now,version:0};
  }
  async loadRentalWork(rentalUid:string,page=1,size=5,filters:Record<string,unknown>={}):Promise<{items:WorkLogRecord[];total:number}>{
    const result=await this.api.readPage<WorkResponse>(WORK_PAGE,'getWorkEntryPageable',{searchDto:searchDto(page,size,'workDate'),filters:{...this.workFilters(filters),rentalUid}});
    const rows=result.items.map(row=>this.workRow(row));this.saveWork(rows);return {items:rows,total:result.total};
  }

  // ── Breakdowns ──────────────────────────────────────────────────────────
  async loadIncidents(filters:Record<string,unknown>={},page=1):Promise<{items:WorkLogIncident[];total:number}|null>{
    const request=++this.incidentSequence;this.loading.set(true);this.error.set(null);
    const criteria=this.incidentFilters(filters);
    try{
      const [summary,result]=await Promise.all([
        this.api.read<{open:number;resolved:number;interruptingWork:number}>(INCIDENT_SUMMARY,'getBreakdownSummary',{filters:criteria}),
        this.api.readPage<IncidentResponse>(INCIDENT_PAGE,'getBreakdownPageable',{searchDto:searchDto(page,8,'occurredAt'),filters:criteria}),
      ]);
      await Promise.all([...new Set(result.items.map(row=>row.itemUid).filter((uid):uid is string=>!!uid))].map(uid=>this.loadAssignments(uid)));
      if(request!==this.incidentSequence)return null;
      const rows=result.items.map(row=>this.incidentRow(row));rows.forEach(row=>this.saveIncident(row));this.incidentPageRows.set(rows);this.incidentTotal.set(result.total);
      this.incidentSummary.set({open:summary.open,awaiting:summary.open,replacements:rows.filter(row=>row.replacementEquipmentUid && !row.repairReady).length,interrupted:summary.interruptingWork});
      return {items:rows,total:result.total};
    }catch(error){if(request===this.incidentSequence)this.error.set((error as Error).message);return null;}
    finally{if(request===this.incidentSequence)this.loading.set(false);}
  }
  async loadIncident(uid:string):Promise<WorkLogIncident>{
    const raw=await this.api.one<IncidentResponse>('getBreakdown',INCIDENT_FIELDS,uid);
    if(raw.itemUid)await this.loadAssignments(raw.itemUid);
    const day=raw.workDayUid && this.access.can('can_view_workdays')
      ?await this.api.read<WorkDayResponse>(WORK_DAY,'getWorkDay',{uid:raw.workDayUid}):null;
    const row=this.incidentRow(raw,day);this.repairPages.update(all=>({...all,[uid]:{page:1,total:row.repairUpdates.length}}));
    if(day)await this.loadPlanWork(day.uid);
    this.saveIncident(row);return row;
  }
  async loadPlanWork(planUid:string,page=1):Promise<void>{
    const result=await this.api.readPage<WorkResponse>(WORK_PAGE,'getWorkEntryPageable',{searchDto:searchDto(page,100,'workDate'),filters:{workDayUid:planUid}});
    this.saveWork(result.items.map(row=>this.workRow(row)));
    this.planWorkPages.update(all=>({...all,[planUid]:{page:Math.max(page,all[planUid]?.page || 1),total:result.total}}));
  }
  async loadMoreAssignments(itemUid:string):Promise<void>{await this.loadAssignments(itemUid,undefined,(this.assignmentPages()[itemUid]?.page || 1)+1);}
  async loadMoreRepairs(_uid:string):Promise<void>{/* v1 keeps one repair record per breakdown. */}
  /** A free machine takes over the broken one's item from the chosen day, at the agreed price. */
  async assignReplacement(incidentUid:string,equipment:RentalEquipmentChoice,effectiveAt:string,reason:string,_author:string,_rentals:RentalPreview[],_pool:RentalEquipmentChoice[]):Promise<WorkLogAssignment>{
    // The dialog sends a Dar es Salaam business timestamp; its date part is the first replacement day.
    const fromDate=effectiveAt.slice(0,10);
    const raw=await this.api.command<IncidentResponse>('replaceBrokenEquipment','ReplaceBrokenEquipmentInput',{
      breakdownUid:incidentUid,replacementEquipmentUid:equipment.uid,fromDate,reason,
    },INCIDENT_FIELDS);
    const incident=await this.loadIncident(raw.uid);
    const assignment=this.assignments().find(row=>row.breakdownUid===incident.uid);
    if(!assignment)throw new Error('The replacement was saved; reload to see its hire.');
    return assignment;
  }
  async endReplacement(_incidentUid:string,_effectiveAt:string,_notes:string,_rentals:RentalPreview[]):Promise<void>{
    throw new Error('Ending a replacement is not part of v1. The replacement stays on the item until the rental ends.');
  }
  /** "Repaired" resolves the breakdown; other updates keep it open with the latest repair notes. */
  async recordRepair(incidentUid:string,status:WorkLogIncident['repairStatus'],note:string,costAmount:string|null,_author:string,currencyCode='TZS'):Promise<void>{
    const cost=costAmount===null || costAmount===''?{}:{repairCost:String(costAmount),currencyCode};
    if(status==='REPAIRED')await this.api.command('resolveBreakdown','ResolveBreakdownInput',{uid:incidentUid,resolvedAt:new Date().toISOString(),repairNotes:note,...cost},INCIDENT_FIELDS);
    else await this.api.command('updateBreakdown','UpdateBreakdownInput',{uid:incidentUid,repairNotes:note,...cost},INCIDENT_FIELDS);
    await this.loadIncident(incidentUid);
  }
  async correctIncident(uid:string,title:string,description:string,_reason:string):Promise<void>{await this.api.command('updateBreakdown','UpdateBreakdownInput',{uid,title,description},INCIDENT_FIELDS);await this.loadIncident(uid);}
  async markReady(uid:string,reason:string):Promise<void>{
    const incident=this.incidents().find(row=>row.uid===uid);
    if(!incident?.repairReady)await this.api.command('resolveBreakdown','ResolveBreakdownInput',{uid,resolvedAt:new Date().toISOString(),repairNotes:reason},INCIDENT_FIELDS);
    await this.loadIncident(uid);
  }
  async reopenIncident(_uid:string,_reason:string):Promise<void>{throw new Error('Reopening is not part of v1. Report a new breakdown instead.');}

  // ── Corrections ─────────────────────────────────────────────────────────
  async correctPlan(uid:string,categoryUid:string,expectedExtensionMinutes:number,reason:string):Promise<void>{
    const entry=this.rows().find(row=>row.plannedWorkDayUid===uid);
    if(!entry?.plannedDate)throw new Error('Reload this day before correcting its expected hours.');
    const type=typeOf(categoryUid);
    await this.api.command('saveWorkDay','WorkDayInput',{itemUid:entry.itemUid,workDate:entry.plannedDate,
      expected:{dayMinutes:type.day,nightMinutes:type.night,extensionMinutes:expectedExtensionMinutes},notes:reason},WORK_DAY_FIELDS);
  }
  async correct(row:WorkLogRecord,shifts:{dayMinutes:number;nightMinutes:number},extension:number,notes:string,reason:string,attribution?:{assignmentUid:string;workDate:string},operatorUid?:string):Promise<void>{
    if(attribution && attribution.workDate!==row.workDate)throw new Error('To change the date, void this entry and record it again.');
    const hire=attribution?this.assignments().find(value=>value.uid===attribution.assignmentUid):undefined;
    const raw=await this.api.command<WorkResponse>('createUpdateWorkEntry','WorkEntryInput',{
      uid:row.uid,...shifts,extensionMinutes:extension,notes,correctionReason:reason,
      ...(hire?{equipmentUid:hire.equipmentUid}:{}),...(operatorUid?{operatorUid}:{}),
    },WORK_FIELDS);
    this.saveWork([this.workRow(raw)]);
  }
  async voidEntry(uid:string,reason:string):Promise<void>{
    const raw=await this.api.command<WorkResponse>('voidWorkEntry','VoidWorkEntryInput',{uid,reason},WORK_FIELDS);this.saveWork([this.workRow(raw)]);
  }
  async setComplete(_planUid:string,_complete:boolean,_reason=''):Promise<void>{
    throw new Error('A day completes automatically once its expected hours are logged; correct the hours or expected day type instead.');
  }
}

export {PcwApiError as WorkLogPreviewError} from '../../../shared/domain/pcw-api.service';
export {businessTimestamp, darDate, darTime} from '../../../shared/domain/operational-date';
