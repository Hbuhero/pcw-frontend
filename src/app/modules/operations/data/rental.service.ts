import {Injectable, computed, inject, signal} from '@angular/core';
import {Actions,ofType} from '@ngrx/effects';
import {sessionEnded} from '../../../store/session.actions';
import {takeUntilDestroyed,toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {CreateRentalDraft, RentalCustomerChoice, RentalDetailPreview, RentalEquipmentChoice, RentalItemHire, RentalPreview} from '../../../store/entities/rental/rental.model';
import {EQUIPMENT_CHOICES, HIRE_PERIOD_FIELDS, RENTAL_FIELDS, RENTAL_PAGE, RENTAL_SUMMARY} from '../../../store/entities/rental/rental.graphql';
import {PcwApiService} from '../../../shared/domain/pcw-api.service';
import {PcwAccessService} from '../../../services/access.service';
import {WorkLogService} from './work-log.service';
import {darDate, searchDto} from '../../../shared/domain/operational-date';
import {hireChain} from '../../../shared/domain/hire-chain';

interface RentalResponse extends Omit<RentalPreview,'endDate'|'paymentMode'|'items'> {
  title?:string;plannedEndDate:string|null;operatorPaymentMode:RentalPreview['paymentMode'];
  items:Array<{uid:string;equipmentUid:string;equipmentCode:string;equipmentName:string;agreedDailyRate:string|null;currencyCode:string;hirePeriods?:RentalItemHire[]}>;
}
interface EquipmentResponse {uid:string;code:string;name:string;dailyRate:string|null;currency:string|null;active:boolean;}
interface RentalFilters {page:number;tab:string;search:string;customer:string;type:string;from:string;to:string;}

@Injectable({providedIn:'root'})
export class RentalService {
  private readonly api=inject(PcwApiService);private readonly store=inject(Store<AppState>);
  private readonly work=inject(WorkLogService);private readonly access=inject(PcwAccessService);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.rental)),{initialValue:[]});
  readonly rows=computed(()=>(this.source() || []) as RentalPreview[]);
  readonly pageRows=signal<RentalPreview[]>([]);readonly total=signal(0);
  readonly currencies=signal<Array<{uid:string;code:string;name:string}>>([]);
  readonly customers=signal<RentalCustomerChoice[]>([]);readonly equipment=signal<RentalEquipmentChoice[]>([]);
  readonly loading=signal(false);readonly error=signal<string|null>(null);
  readonly summary=signal({active:0,equipment:0,ending:0,due:0});
  readonly logTotal=signal(0);readonly today=darDate();
  readonly breakdownTotal=signal(0);
  private readonly closureBlockers=signal<Record<string,string[]>>({});
  private readonly details=signal<Record<string,RentalDetailPreview>>({});
  private initialized:Promise<void>|null=null;private request=0;
  private availabilityStart='';private availabilityEnd:string|null=null;private equipmentSearch='';

  constructor(){inject(Actions).pipe(ofType(sessionEnded),takeUntilDestroyed()).subscribe(()=>{this.initialized=null;this.request++;this.logTotal.set(0);this.breakdownTotal.set(0);this.loading.set(false);this.summary.set({active:0,equipment:0,ending:0,due:0});this.availabilityStart='';this.availabilityEnd=null;this.equipmentSearch='';this.customers.set([]);this.equipment.set([]);this.currencies.set([]);this.pageRows.set([]);this.total.set(0);this.details.set({});this.closureBlockers.set({});this.error.set(null);});}

  ensureLoaded():Promise<void>{
    if(!this.initialized)this.initialized=this.loadChoices().catch(error=>{this.error.set((error as Error).message);this.initialized=null;});
    return this.initialized;
  }
  private async loadChoices():Promise<void>{
    const [customers,equipment,currencies]=await Promise.all([
      this.access.can('can_view_customers')?this.api.page<RentalCustomerChoice>('getCustomerPageable','CustomerFilterInput','uid name phone email',{size:100,sortBy:'name'}):Promise.resolve({items:[] as RentalCustomerChoice[]}),
      this.access.can('can_view_equipments')?this.api.page<EquipmentResponse>('getEquipmentPageable','EquipmentFilterInput','uid code name dailyRate currency active',{size:100,sortBy:'code'}):Promise.resolve({items:[] as EquipmentResponse[]}),
      this.access.can('can_view_currencies')?this.api.page<{uid:string;code:string;name:string}>('getCurrencyPageable','CurrencyFilterInput','uid code name',{size:100,sortBy:'code'}):Promise.resolve({items:[] as Array<{uid:string;code:string;name:string}>}),
      this.access.can('can_view_workdays')?this.work.ensureLoaded():Promise.resolve(),
    ]);
    this.customers.set(customers.items);this.currencies.set(currencies.items);
    this.equipment.set(equipment.items.map(row=>({uid:row.uid,code:row.code,name:row.name,referenceDailyRate:row.dailyRate===null?null:Number(row.dailyRate),
      currency:row.currency || '',catalogueRate:row.dailyRate,rateVersion:0,retired:!row.active,availableForAssignment:null})));
  }
  async loadPickerRentals(search=''):Promise<void>{
    if(!this.access.can('can_view_rentals'))return;
    try{const result=await this.api.readPage<RentalResponse>(RENTAL_PAGE,'getRentalPageable',{searchDto:searchDto(1,100,'startDate'),filters:{status:'ACTIVE',...(search?{search}:{})}});result.items.map(row=>this.row(row)).forEach(row=>this.save(row));}
    catch(error){this.error.set((error as Error).message);}
  }
  async searchCustomers(search:string):Promise<void>{try{
    const result=await this.api.page<RentalCustomerChoice>('getCustomerPageable','CustomerFilterInput','uid name phone email',{size:100,sortBy:'name',filtering:{search}});
    const rows=new Map(this.customers().map(row=>[row.uid,row]));result.items.forEach(row=>rows.set(row.uid,row));this.customers.set([...rows.values()]);
  }catch(error){this.error.set((error as Error).message);}}
  async searchEquipment(search:string):Promise<void>{try{
    this.equipmentSearch=search;
    const result=await this.api.page<EquipmentResponse>('getEquipmentPageable','EquipmentFilterInput','uid code name dailyRate currency active',{size:100,sortBy:'code',filtering:{search}});
    const rows=new Map(this.equipment().map(row=>[row.uid,row]));result.items.forEach(row=>rows.set(row.uid,{uid:row.uid,code:row.code,name:row.name,referenceDailyRate:row.dailyRate===null?null:Number(row.dailyRate),currency:row.currency || '',catalogueRate:row.dailyRate,rateVersion:0,retired:!row.active}));this.equipment.set([...rows.values()]);
    if(this.availabilityStart)await this.checkAvailability(this.availabilityStart,this.availabilityEnd);
  }catch(error){this.error.set((error as Error).message);}}
  async loadEquipmentChoice(uid:string):Promise<void>{
    const row=await this.api.one<EquipmentResponse>('getEquipment','uid code name dailyRate currency active',uid);
    const choice:RentalEquipmentChoice={uid:row.uid,code:row.code,name:row.name,
      referenceDailyRate:row.dailyRate===null?null:Number(row.dailyRate),catalogueRate:row.dailyRate,
      currency:row.currency || '',rateVersion:0,retired:!row.active};
    this.equipment.update(rows=>[...rows.filter(existing=>existing.uid!==uid),choice]);
  }
  private row(raw:RentalResponse):RentalPreview{
    // People know a rental by customer and site; the RNT reference stays for search.
    return {...raw,id:raw.uid,reference:raw.title || raw.reference,endDate:raw.plannedEndDate,paymentMode:raw.operatorPaymentMode,
      items:raw.items.map(item=>({...item,agreedDailyRate:item.agreedDailyRate===null?null:Number(item.agreedDailyRate),currency:item.currencyCode,rateVersion:0})),
      workLogState:raw.workLogState || 'UNKNOWN',missingEquipmentLogs:raw.missingEquipmentLogs || 0,version:0};
  }
  private save(row:RentalPreview):void{this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.rental,storeItem:row}));}
  get(uid:string):RentalPreview|undefined{return this.rows().find(row=>row.uid===uid);}
  wasDeleted(_uid:string):boolean{return false;}
  detail(uid:string):RentalDetailPreview|null{return this.details()[uid] || null;}
  async exportRows(options:RentalFilters):Promise<RentalPreview[]>{
    const filters={...(options.tab!=='all'?{status:options.tab==='completed'?'ENDED':options.tab.toUpperCase()}:{}),...(options.search?{search:options.search}:{}),...(options.customer?{customerUid:options.customer}:{}),...(options.type?{periodType:options.type}:{}),...(options.from?{dateFrom:options.from}:{}),...(options.to?{dateTo:options.to}:{})};
    const rows:RentalPreview[]=[];
    for(let page=1;;page++){
      const result=await this.api.readPage<RentalResponse>(RENTAL_PAGE,'getRentalPageable',{searchDto:searchDto(page,200,'startDate'),filters});
      rows.push(...result.items.map(row=>this.row(row)));
      if(rows.length>=result.total || !result.items.length)return rows;
    }
  }
  async loadPage(options:RentalFilters):Promise<void>{
    const request=++this.request;this.loading.set(true);this.error.set(null);
    const filters={...(options.tab!=='all'?{status:options.tab==='completed'?'ENDED':options.tab.toUpperCase()}:{}),...(options.search?{search:options.search}:{}),
      ...(options.customer?{customerUid:options.customer}:{}),...(options.type?{periodType:options.type}:{}),
      ...(options.from?{dateFrom:options.from}:{}),...(options.to?{dateTo:options.to}:{})};
    try{
      const [page,summary]=await Promise.all([
        this.api.readPage<RentalResponse>(RENTAL_PAGE,'getRentalPageable',{searchDto:searchDto(options.page,6,'startDate'),filters}),
        this.api.read<{active:number;activeItems:number;endingSoon:number;missingLogs:number}>(RENTAL_SUMMARY,'getRentalSummary',{filters}),
      ]);
      if(request!==this.request)return;
      const rows=page.items.map(raw=>this.row(raw));rows.forEach(row=>this.save(row));this.pageRows.set(rows);this.total.set(page.total);
      this.summary.set({active:summary.active,equipment:summary.activeItems,ending:summary.endingSoon,due:summary.missingLogs});
    }catch(error){if(request===this.request)this.error.set((error as Error).message);}
    finally{if(request===this.request)this.loading.set(false);}
  }
  /** Just the agreement and its hires, without the logs and incidents the detail page loads. */
  async fetch(uid:string):Promise<RentalPreview>{const row=this.row(await this.api.one<RentalResponse>('getRental',RENTAL_FIELDS,uid));this.save(row);return row;}
  async loadOne(uid:string,logPage=1,logFilters:Record<string,unknown>={},breakdownPage=1):Promise<RentalPreview>{
    const request=++this.request;
    this.loading.set(true);this.error.set(null);
    try{
      const raw=await this.api.one<RentalResponse>('getRental',RENTAL_FIELDS,uid),row=this.row(raw);
      if(request!==this.request)return row;
      this.save(row);
      const logs=this.access.can('can_view_workdays')?await this.work.loadRentalWork(uid,logPage,5,logFilters):{items:[],total:0};
      if(request!==this.request)return row;
      const incidentPage=this.access.can('can_view_breakdowns')?await this.work.loadIncidents({rentalUid:uid},breakdownPage):{items:[],total:0};
      if(request!==this.request)return row;
      if(incidentPage===null)throw new Error(this.work.error() || 'Could not load rental incidents.');
      this.logTotal.set(logs.total);this.breakdownTotal.set(incidentPage.total);
      await Promise.all(row.items.map(item=>this.work.loadAssignments(item.uid)));
      if(request!==this.request)return row;
      const incidents=incidentPage.items;
      const detail:RentalDetailPreview={
        logs:logs.items.map(log=>({uid:log.uid,itemUid:log.itemUid,workDate:log.workDate,plannedDate:log.plannedDate || log.workDate,
          originalEquipmentCode:log.originalEquipmentCode,actualEquipmentCode:log.actualEquipmentCode,originalEquipmentName:log.originalEquipmentName,actualEquipmentName:log.actualEquipmentName,operatorName:log.operatorName,
          category:log.categoryName || this.work.categoryLabel(log.category),actualMinutes:log.dayMinutes ?? log.actualMinutes,nightMinutes:log.nightMinutes || 0,expectedMinutes:0,extensionMinutes:log.extensionMinutes,
          mode:log.mode==='BREAKDOWN'?'INTERRUPTED':log.mode==='RESUME'?'CONTINUATION':'NORMAL',continuationOfUid:log.rootUid,
          correctedAt:log.correctedAt,correctionActor:log.correctionActor,correctionReason:log.correctionReason})),
        breakdowns:incidents.map(incident=>({uid:incident.uid,title:incident.title || incident.uid,itemUid:incident.itemUid,equipmentCode:incident.equipmentCode,
          equipmentName:incident.equipmentName || incident.equipmentCode,replacementName:incident.replacementEquipmentName || null,occurredAt:incident.occurredAt,
          description:incident.description,repairStatus:incident.repairStatus,expectedMinutes:null,remainingMinutes:null,
          replacementCode:incident.replacementEquipmentCode,replacementUid:incident.replacementEquipmentUid,replacementActive:incident.assignments.some(assignment=>!assignment.effectiveUntil)})),
        // Each machine that took over an item, paired with the one it replaced, so a chain
        // EX-01 → EX-02 → EX-03 reads in order instead of every row pointing at EX-01.
        replacements:row.items.flatMap(item=>hireChain(item,this.today).filter(link=>link.previous).map(link=>({
          uid:link.uid,itemUid:item.uid,originalCode:item.equipmentCode,currentCode:link.equipmentCode,currentName:link.equipmentName,
          previousName:link.previous!.equipmentName,startedAt:link.startDate,endedAt:link.endDate,breakdownUid:link.breakdownUid || '',
          breakdownTitle:link.breakdownTitle,current:link.current}))),
        billingRevision:0,invoiceCount:0,billingReady:null,futureEntryCount:0,
      };
      this.details.update(all=>({...all,[uid]:detail}));
      return row;
    }catch(error){if(request===this.request)this.error.set((error as Error).message);throw error;}
    finally{if(request===this.request)this.loading.set(false);}
  }
  completionIssues(_uid:string):string[]{return ['Billing and invoicing are not part of v1. Use End rental to record the last day on hire.'];}
  async addCustomer(value:{name:string;phone:string;email:string}):Promise<RentalCustomerChoice>{
    const row=await this.api.command<RentalCustomerChoice>('createUpdateCustomer','CustomerInput',value,'uid name phone email');
    this.customers.update(rows=>[row,...rows]);return row;
  }
  async checkAvailability(start:string,end:string|null):Promise<void>{
    if(!start)return;this.availabilityStart=start;this.availabilityEnd=end;
    const until=end?new Date(Date.parse(`${end}T00:00:00+03:00`)+86400000).toISOString():null;
    try{
      const result=await this.api.readPage<{equipmentUid:string;availableForAssignment:boolean}>(EQUIPMENT_CHOICES,'getEquipmentAvailabilityPageable',{
        from:`${start}T00:00:00+03:00`,until,filters:{search:this.equipmentSearch},searchDto:searchDto(1,100,'code'),
      });
      const availability=new Map(result.items.map(row=>[row.equipmentUid,row.availableForAssignment]));
      this.equipment.update(rows=>rows.map(row=>({...row,availableForAssignment:availability.get(row.uid) ?? null})));
    }catch(error){this.error.set((error as Error).message);}
  }
  eligibility(equipment:RentalEquipmentChoice,_type:string,start:string,end:string|null):string|null{
    if(equipment.retired)return 'Inactive equipment';if(!start)return 'Choose a start date';
    return equipment.availableForAssignment===false?'Unavailable for the requested period':null;
  }
  async create(draft:CreateRentalDraft):Promise<RentalPreview>{
    const raw=await this.api.command<RentalResponse>('createUpdateRental','RentalInput',{
      customerUid:draft.customerUid,siteName:draft.siteName,siteAddress:draft.siteAddress,startDate:draft.startDate,
      plannedEndDate:draft.endDate,operatorPaymentMode:draft.paymentMode,notes:draft.notes,
      items:draft.items.map(item=>({equipmentUid:item.equipmentUid,reviewedDailyRate:item.reviewedDailyRate===null?null:String(item.reviewedDailyRate),reviewedCurrencyCode:item.reviewedCurrencyCode,
        ...(item.reviewedCurrencyCode?{}:{currencyCode:draft.currencyCode})})),
    },RENTAL_FIELDS);
    const row=this.row(raw);this.save(row);return row;
  }
  /** Set or clear the planned end date; it is a note and never stops work logs. */
  async extend(uid:string,endDate:string|null,reason:string):Promise<void>{await this.api.command('extendRental','ExtendRentalInput',{uid,plannedEndDate:endDate,reason},RENTAL_FIELDS);await this.loadOne(uid);}
  async cancel(uid:string,reason:string):Promise<void>{await this.api.command('cancelRental','CancelRentalInput',{uid,reason},RENTAL_FIELDS);await this.loadOne(uid);}
  /** Record the rental's last day on hire; every machine is free from the next day. */
  async end(uid:string,endedOn:string,reason:string):Promise<void>{await this.api.command('endRental','EndRentalInput',{uid,endedOn,reason},RENTAL_FIELDS);await this.loadOne(uid);}
  /** Releasing a machine to another rental comes later, as part of replacing a broken machine. */
  /** End a machine's hire early; every hired day up to lastDay must already be logged (no-work days count). */
  async release(rentalUid:string,hirePeriodUid:string,lastDay:string,notes:string):Promise<void>{
    await this.api.command('releaseHirePeriod','ReleaseHirePeriodInput',{uid:hirePeriodUid,lastDay,notes},HIRE_PERIOD_FIELDS);await this.loadOne(rentalUid);
  }
  /** Put a released item's own machine back on hire from fromDate until the rental ends. */
  async returnItem(rentalUid:string,itemUid:string,fromDate:string,notes:string):Promise<void>{
    await this.api.command('returnRentalItem','ReturnRentalItemInput',{itemUid,fromDate,notes},HIRE_PERIOD_FIELDS);await this.loadOne(rentalUid);
  }
}

export {PcwApiError as RentalPreviewError} from '../../../shared/domain/pcw-api.service';
