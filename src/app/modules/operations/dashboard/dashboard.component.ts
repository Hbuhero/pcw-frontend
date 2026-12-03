import {ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Router, RouterLink} from '@angular/router';
import {Store} from '@ngrx/store';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {EQUIPMENT_CHOICES} from '../../../store/entities/rental/rental.graphql';
import {WORK_PAGE,MISSING_PAGE} from '../../../store/entities/work-log/work-log.graphql';
import {searchDto} from '../../../shared/domain/operational-date';
import {PcwApiService} from '../../../shared/domain/pcw-api.service';
import {PcwAccessService} from '../../../services/access.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DASHBOARD_ACTIVITY, DASHBOARD_AVAILABILITY, DASHBOARD_BREAKDOWNS, DASHBOARD_RENTALS, DASHBOARD_SUMMARY} from '../../../store/entities/dashboard/dashboard.graphql';
import {DashboardActivity, DashboardAvailability, DashboardBreakdown, DashboardPanelState, DashboardRental} from '../../../store/entities/dashboard/dashboard.model';

type Panel = 'rentals' | 'availability' | 'breakdowns' | 'activity' | 'work' | 'missing' | 'summary';
const blank = (): DashboardPanelState => ({loading:false,error:null,updatedAt:null});
const TZ = 'Africa/Dar_es_Salaam';

@Component({
  selector:'pcw-dashboard', standalone:true, changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[RouterLink,ButtonComponent],
  templateUrl:'./dashboard.component.html', styleUrl:'./dashboard.component.scss',
})
export class DashboardComponent {
  protected readonly access=inject(PcwAccessService);
  private readonly api=inject(PcwApiService);
  private readonly store=inject(Store<AppState>);
  private readonly router=inject(Router);
  private readonly destroyRef=inject(DestroyRef);

  protected readonly prefix=computed(()=>this.router.url.startsWith('/development/')?'/development':'');
  protected readonly preview=this.router.url.startsWith('/development/');
  protected readonly today=signal(this.localDate());
  protected readonly dateLabel=signal(this.formatDate(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
  protected readonly panels=signal<Record<Panel,DashboardPanelState>>({rentals:blank(),availability:blank(),breakdowns:blank(),activity:blank(),work:blank(),missing:blank(),summary:blank()});
  protected readonly rentals=signal<DashboardRental[]>([]);
  protected readonly availability=signal<DashboardAvailability[]>([]);
  protected readonly breakdowns=signal<DashboardBreakdown[]>([]);
  protected readonly activity=signal<DashboardActivity[]>([]);
  protected readonly activeTotal=signal<number|null>(null);
  protected readonly breakdownTotal=signal<number|null>(null);
  protected readonly fleetTotal=signal<number|null>(null);
  protected readonly availabilityComplete=signal(false);
  protected readonly serverSummary=signal<{workingEquipment:number|null;missingLogs:number|null;availableEquipment:number|null;heldEquipment:number|null;unavailableEquipment:number|null}|null>(null);
  protected readonly recentWork=signal<Array<{uid:string;rentalUid:string;rentalReference:string;equipmentName:string;operatorName:string;normalMinutes:number;extensionMinutes:number}>>([]);
  protected readonly missingWork=signal<Array<{uid:string;rentalUid:string;itemUid:string;rentalReference:string;itemEquipmentName:string;actualEquipmentName:string}>>([]);
  protected readonly availabilityCounts=computed(()=>{const value=this.serverSummary();return value?.availableEquipment!==null && value?.availableEquipment!==undefined
    ?{available:value.availableEquipment,allocated:value.heldEquipment,unavailable:value.unavailableEquipment}:null;});
  private request=0;

  constructor(){
    this.bind(StoreItemEntity.dashboardRental,this.rentals);
    this.bind(StoreItemEntity.dashboardWorkLog,this.recentWork);
    this.bind(StoreItemEntity.dashboardMissing,this.missingWork);
    this.bind(StoreItemEntity.dashboardAvailability,this.availability);
    this.bind(StoreItemEntity.dashboardBreakdown,this.breakdowns);
    this.bind(StoreItemEntity.dashboardActivity,this.activity);
    void this.init();
  }

  private bind<T>(entity:StoreItemEntity,target:{set:(rows:T[])=>void}):void {
    this.store.select(selectStoreItems(entity)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(rows=>target.set((rows || []) as T[]));
  }
  private localDate():string {
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const get=(type:string)=>parts.find(part=>part.type===type)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }
  protected formatDate(value:string|Date|null|undefined,options:Intl.DateTimeFormatOptions={day:'numeric',month:'short',year:'numeric'}):string {
    if(!value)return 'Unavailable';
    const date=value instanceof Date?value:new Date(value.length===10?`${value}T12:00:00+03:00`:value);
    return Number.isNaN(date.getTime())?'Unavailable':new Intl.DateTimeFormat('en-GB',{timeZone:TZ,...options}).format(date);
  }
  protected panel(name:Panel):DashboardPanelState{return this.panels()[name];}
  private setPanel(name:Panel,part:Partial<DashboardPanelState>):void {
    this.panels.update(all=>({...all,[name]:{...all[name],...part}}));
  }
  private clear(entity:StoreItemEntity):void{this.store.dispatch(StoreItemActions.loadStoreItems({entity,storeItems:[]}));}
  private save<T extends {id:string}>(entity:StoreItemEntity,rows:T[]):void {
    this.store.dispatch(StoreItemActions.loadStoreItems({entity,storeItems:rows}));
  }
  private async init():Promise<void>{await this.access.ensureLoaded();await this.refresh();}

  protected async refresh():Promise<void>{
    this.today.set(this.localDate());this.dateLabel.set(this.formatDate(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
    const request=++this.request;
    if(this.preview){this.loadFixtures();return;}
    const tasks:Promise<void>[]=[];
    if(this.access.can('can_view_rentals'))tasks.push(this.loadRentals(request));else{this.clear(StoreItemEntity.dashboardRental);this.activeTotal.set(null);}
    if(this.access.can('can_view_equipments'))tasks.push(this.loadAvailability(request));else{this.clear(StoreItemEntity.dashboardAvailability);this.fleetTotal.set(null);}
    if(this.access.can('can_view_breakdowns'))tasks.push(this.loadBreakdowns(request));else{this.clear(StoreItemEntity.dashboardBreakdown);this.breakdownTotal.set(null);}
    tasks.push(this.loadActivity(request),this.loadSummary(request));
    if(this.access.can('can_view_workdays'))tasks.push(this.loadWork(request),this.loadMissing(request));
    await Promise.allSettled(tasks);
  }

  private async loadRentals(request:number):Promise<void>{
    this.setPanel('rentals',{loading:true,error:null});
    try{
      const result=await this.api.pageBare<DashboardRental>(DASHBOARD_RENTALS.field,DASHBOARD_RENTALS.selection,{size:5});
      if(request!==this.request)return;
      this.activeTotal.set(result.total);
      this.save(StoreItemEntity.dashboardRental,result.items.map(row=>({...row,number:(row as {title?:string}).title || row.reference || row.number,id:row.uid})));
      this.setPanel('rentals',{updatedAt:new Date()});
    }catch(error){if(request===this.request){this.activeTotal.set(null);this.clear(StoreItemEntity.dashboardRental);this.setPanel('rentals',{error:(error as Error).message});}}
    finally{if(request===this.request)this.setPanel('rentals',{loading:false});}
  }

  private async loadAvailability(request:number):Promise<void>{
    this.setPanel('availability',{loading:true,error:null});
    try{
      const first=await this.api.readPage<DashboardAvailability>(EQUIPMENT_CHOICES,'getEquipmentAvailabilityPageable',{
        from:new Date().toISOString(),until:null,searchDto:searchDto(1,4,'code'),
      });
      const rows=first.items;
      if(request!==this.request)return;
      this.fleetTotal.set(first.total);
      this.availabilityComplete.set(rows.length===first.total && rows.every(row=>!!row.equipmentUid));
      this.save(StoreItemEntity.dashboardAvailability,rows.map((row,index)=>({...row,physicallyHeld:(row as {onHire?:boolean}).onHire ?? false,id:row.equipmentUid || `unknown-${index}`})));
      this.setPanel('availability',{updatedAt:new Date()});
    }catch(error){if(request===this.request){this.fleetTotal.set(null);this.availabilityComplete.set(false);this.clear(StoreItemEntity.dashboardAvailability);this.setPanel('availability',{error:(error as Error).message});}}
    finally{if(request===this.request)this.setPanel('availability',{loading:false});}
  }

  private async loadBreakdowns(request:number):Promise<void>{
    this.setPanel('breakdowns',{loading:true,error:null});
    try{
      const result=await this.api.page<DashboardBreakdown>(DASHBOARD_BREAKDOWNS.field,DASHBOARD_BREAKDOWNS.filter,DASHBOARD_BREAKDOWNS.selection,
        {size:5,sortBy:'occurredAt',filtering:{open:true}});
      if(request!==this.request)return;
      this.breakdownTotal.set(result.total);
      this.save(StoreItemEntity.dashboardBreakdown,result.items.map(row=>({...row,repairStatus:(row as {open?:boolean}).open===false?'Resolved':'Open',id:row.uid})));
      this.setPanel('breakdowns',{updatedAt:new Date()});
    }catch(error){if(request===this.request){this.breakdownTotal.set(null);this.clear(StoreItemEntity.dashboardBreakdown);this.setPanel('breakdowns',{error:(error as Error).message});}}
    finally{if(request===this.request)this.setPanel('breakdowns',{loading:false});}
  }

  private async loadSummary(request:number):Promise<void>{
    this.setPanel('summary',{loading:true,error:null});try{
      const value=await this.api.read<NonNullable<ReturnType<typeof this.serverSummary>>>(DASHBOARD_SUMMARY,'getDashboardSummary',{workDate:this.today()});
      if(request===this.request)this.serverSummary.set(value);
    }catch(error){if(request===this.request){this.serverSummary.set(null);this.setPanel('summary',{error:(error as Error).message});}}
    finally{if(request===this.request)this.setPanel('summary',{loading:false});}
  }
  private async loadWork(request:number):Promise<void>{
    this.setPanel('work',{loading:true,error:null});try{
      const value=await this.api.readPage<{uid:string;rentalUid:string;rentalTitle:string;equipmentName:string;operatorName:string;dayMinutes:number;nightMinutes:number;extensionMinutes:number}>(WORK_PAGE,'getWorkEntryPageable',{searchDto:searchDto(1,5,'workDate'),filters:{workDate:this.today()}});
      if(request===this.request)this.save(StoreItemEntity.dashboardWorkLog,value.items.map(row=>({id:row.uid,uid:row.uid,rentalUid:row.rentalUid,rentalReference:row.rentalTitle,
        equipmentName:row.equipmentName,operatorName:row.operatorName,normalMinutes:row.dayMinutes+row.nightMinutes,extensionMinutes:row.extensionMinutes})));
    }catch(error){if(request===this.request)this.setPanel('work',{error:(error as Error).message});}
    finally{if(request===this.request)this.setPanel('work',{loading:false});}
  }
  private async loadMissing(request:number):Promise<void>{
    this.setPanel('missing',{loading:true,error:null});try{
      const value=await this.api.readPage<{itemUid:string;rentalUid:string;rentalTitle:string;itemEquipmentName:string;actualEquipmentName:string|null}>(MISSING_PAGE,'getMissingWorkLogPageable',{workDate:this.today(),searchDto:searchDto(1,5),filters:{}});
      if(request===this.request)this.save(StoreItemEntity.dashboardMissing,value.items.map(row=>({id:row.itemUid,uid:row.itemUid,itemUid:row.itemUid,rentalUid:row.rentalUid,
        rentalReference:row.rentalTitle,itemEquipmentName:row.itemEquipmentName,actualEquipmentName:row.actualEquipmentName || row.itemEquipmentName})));
    }catch(error){if(request===this.request)this.setPanel('missing',{error:(error as Error).message});}
    finally{if(request===this.request)this.setPanel('missing',{loading:false});}
  }
  private async loadActivity(request:number):Promise<void>{
    this.setPanel('activity',{loading:true,error:null});
    try{
      const result=await this.api.page<DashboardActivity>(DASHBOARD_ACTIVITY.field,DASHBOARD_ACTIVITY.filter,DASHBOARD_ACTIVITY.selection,{size:5,filterArgument:'filtering'});
      if(request!==this.request)return;
      this.save(StoreItemEntity.dashboardActivity,result.items.map(row=>({...row,id:row.uid})));
      this.setPanel('activity',{updatedAt:new Date()});
    }catch(error){if(request===this.request){this.clear(StoreItemEntity.dashboardActivity);this.setPanel('activity',{error:(error as Error).message});}}
    finally{if(request===this.request)this.setPanel('activity',{loading:false});}
  }

  protected activityLink(row:DashboardActivity):string|null {
    if(!row.objectUid)return null;
    const model=(row.modelName || '').toLowerCase();
    if(model==='customer' && this.access.can('can_view_customers'))return `${this.prefix()}/customers/${row.objectUid}`;
    if(model==='equipment' && this.access.can('can_view_equipments'))return `${this.prefix()}/equipment/${row.objectUid}`;
    if(model==='operator' && this.access.can('can_view_operators'))return `${this.prefix()}/operators/${row.objectUid}`;
    if(model==='rental' && this.access.can('can_view_rentals'))return `${this.prefix()}/rentals`;
    if(model==='breakdownincident' && this.access.can('can_view_breakdowns'))return `${this.prefix()}/breakdowns`;
    return null;
  }
  protected activityParams(row:DashboardActivity):{open:string}|null {
    const model=(row.modelName || '').toLowerCase();
    return (model==='rental' || model==='breakdownincident') && row.objectUid?{open:row.objectUid}:null;
  }

  private loadFixtures():void {
    const now=new Date();
    this.activeTotal.set(8);this.breakdownTotal.set(2);this.fleetTotal.set(24);this.availabilityComplete.set(false);
    this.save(StoreItemEntity.dashboardRental,[
      {id:'sample-1',uid:'sample-1',number:'PCW-2026-048',customerName:'Kilimanjaro Civil Engineering',startDate:this.today(),status:'ACTIVE',items:[{uid:'a'},{uid:'b'}]},
      {id:'sample-2',uid:'sample-2',number:'PCW-2026-047',customerName:'Mwanza Urban Development Authority',startDate:this.today(),status:'ACTIVE',items:[{uid:'c'}]},
    ]);
    this.save(StoreItemEntity.dashboardAvailability,[
      {id:'eq-1',equipmentUid:'eq-1',code:'EX-014',name:'Excavator',evaluatedAt:now.toISOString(),operationallyReady:true,physicallyHeld:true,availableForAssignment:false,currentUnavailabilityReason:null,currentRentalNumber:'PCW-2026-048'},
      {id:'eq-2',equipmentUid:'eq-2',code:'BH-003',name:'Backhoe loader',evaluatedAt:now.toISOString(),operationallyReady:true,physicallyHeld:false,availableForAssignment:true,currentUnavailabilityReason:null,currentRentalNumber:null},
      {id:'eq-3',equipmentUid:'eq-3',code:'EX-009',name:'Excavator',evaluatedAt:now.toISOString(),operationallyReady:false,physicallyHeld:false,availableForAssignment:false,currentUnavailabilityReason:'Breakdown',currentRentalNumber:null},
    ]);
    this.save(StoreItemEntity.dashboardBreakdown,[
      {id:'incident-1',uid:'incident-1',equipmentCode:'EX-009',equipmentName:'Excavator',rentalUid:null,occurredAt:now.toISOString(),description:'Hydraulic pressure loss',repairStatus:'UNDER_REPAIR',readyForWorkAt:null},
      {id:'incident-2',uid:'incident-2',equipmentCode:'WL-006',equipmentName:'Wheel loader',rentalUid:null,occurredAt:now.toISOString(),description:'Awaiting return to site',repairStatus:'REPAIRED',readyForWorkAt:null},
    ]);
    this.save(StoreItemEntity.dashboardActivity,[{id:'event-1',uid:'event-1',actorName:'Asha M.',actorEmail:null,action:'CREATE',objectRepr:'PCW-2026-048',objectUid:null,appLabel:'rentals',modelName:'rental',createdAt:now.toISOString()}]);
    for(const panel of ['rentals','availability','breakdowns','activity'] as Panel[])this.setPanel(panel,{loading:false,error:null,updatedAt:now});
  }
}
