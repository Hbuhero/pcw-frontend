import {Injectable, computed, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../store';
import {StoreItemActions} from '../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../store/entities/store-item/store-item.selectors';
import {CreateRentalDraft, RentalCustomerChoice, RentalDetailPreview, RentalEquipmentChoice, RentalPreview, RentalPreviewItem} from '../../store/entities/rental/rental.model';
import {WorkLogPreviewService} from './work-log-preview.service';

export class RentalPreviewError extends Error {
  constructor(message:string,readonly equipmentUid:string|null=null){super(message);}
}

const dateInDar=(offset=0):string=>{
  const date=new Date(Date.now()+offset*86400000);
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const part=(type:string)=>parts.find(row=>row.type===type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const previewCustomers:RentalCustomerChoice[]=[
  {uid:'customer-kilimanjaro',name:'Kilimanjaro Civil Engineering',phone:'+255 754 221 084',email:'projects@kilimanjaro.example'},
  {uid:'customer-mwanza',name:'Mwanza Urban Development Authority',phone:'+255 765 380 121',email:'works@mwanza.example'},
  {uid:'customer-nyota',name:'Nyota Infrastructure Group',phone:'+255 716 050 483',email:'admin@nyota.example'},
  {uid:'customer-bahari',name:'Bahari Roads & Civil Works',phone:'+255 784 216 040',email:'ops@bahari.example'},
  {uid:'customer-kagera',name:'Kagera Water Agency',phone:'+255 744 984 602',email:'projects@kagera.example'},
];

const previewEquipment:RentalEquipmentChoice[]=[
  {uid:'eq-ex014',code:'EX-014',name:'CAT 320 Excavator',referenceDailyRate:680000,currency:'TZS',rateVersion:3,committedPeriods:[{start:dateInDar(-18),end:null}]},
  {uid:'eq-bh003',code:'BH-003',name:'JCB 3CX Backhoe',referenceDailyRate:440000,currency:'TZS',rateVersion:2,committedPeriods:[{start:dateInDar(-18),end:null}]},
  {uid:'eq-wl006',code:'WL-006',name:'Komatsu WA200 Wheel Loader',referenceDailyRate:560000,currency:'TZS',rateVersion:4,committedPeriods:[{start:dateInDar(-4),end:null}]},
  {uid:'eq-rl011',code:'RL-011',name:'Bomag BW211 Roller',referenceDailyRate:390000,currency:'TZS',rateVersion:1,committedPeriods:[{start:dateInDar(-2),end:dateInDar(7)}]},
  {uid:'eq-ex022',code:'EX-022',name:'Hitachi ZX210 Excavator',referenceDailyRate:650000,currency:'TZS',rateVersion:2,committedPeriods:[{start:dateInDar(-1),end:null}]},
  {uid:'eq-tp030',code:'TP-030',name:'Volvo A25G Articulated Hauler',referenceDailyRate:610000,currency:'TZS',rateVersion:1},
  {uid:'eq-gd018',code:'GD-018',name:'John Deere 670G Grader',referenceDailyRate:590000,currency:'TZS',rateVersion:2},
  {uid:'eq-gr004',code:'GR-004',name:'CAT 140 Motor Grader',referenceDailyRate:720000,currency:'TZS',rateVersion:1,committedPeriods:[{start:dateInDar(-2),end:dateInDar(7)}]},
  {uid:'eq-cr008',code:'CR-008',name:'Grove RT540 Crane',referenceDailyRate:null,currency:'TZS',rateVersion:1,committedPeriods:[{start:dateInDar(-3),end:dateInDar(2)}]},
  {uid:'eq-tr017',code:'TR-017',name:'JCB 3CX Backhoe',referenceDailyRate:440000,currency:'TZS',rateVersion:2,committedPeriods:[{start:dateInDar(-7),end:dateInDar(5)}]},
  {uid:'eq-tr021',code:'TR-021',name:'MAN TGS Tipper',referenceDailyRate:null,currency:'TZS',rateVersion:1},
  {uid:'eq-dz002',code:'DZ-002',name:'Komatsu D65 Dozer',referenceDailyRate:780000,currency:'TZS',rateVersion:2,retired:true},
];

function item(uid:string):RentalPreviewItem {
  const equipment=previewEquipment.find(row=>row.uid===uid)!;
  return {uid:`item-${uid}`,equipmentUid:uid,equipmentCode:equipment.code,equipmentName:equipment.name,
    agreedDailyRate:equipment.referenceDailyRate,currency:equipment.currency,rateVersion:equipment.rateVersion};
}

function fixtures():RentalPreview[]{
  const rows:Omit<RentalPreview,'id'|'uid'|'createdAt'|'updatedAt'|'version'>[]=[
    {reference:'PCW-2026-048',customerUid:'customer-kilimanjaro',customerName:'Kilimanjaro Civil Engineering',siteName:'Nyerere Road interchange',siteAddress:'Dar es Salaam',periodType:'OPEN_ENDED',startDate:dateInDar(-18),endDate:null,status:'ACTIVE',paymentMode:'THROUGH_COMPANY',notes:'Gate access via eastern entrance.',items:[item('eq-ex014'),item('eq-bh003')],workLogState:'PARTIAL',missingEquipmentLogs:1},
    {reference:'PCW-2026-047',customerUid:'customer-mwanza',customerName:'Mwanza Urban Development Authority',siteName:'Ilemela drainage works',siteAddress:'Mwanza',periodType:'FIXED',startDate:dateInDar(-7),endDate:dateInDar(5),status:'ACTIVE',paymentMode:'PAID_ON_SITE',notes:'',items:[item('eq-tr017')],workLogState:'MISSING',missingEquipmentLogs:1},
    {reference:'PCW-2026-046',customerUid:'customer-nyota',customerName:'Nyota Infrastructure Group',siteName:'Mkuranga logistics yard',siteAddress:'Pwani',periodType:'OPEN_ENDED',startDate:dateInDar(-4),endDate:null,status:'ACTIVE',paymentMode:'THROUGH_COMPANY',notes:'',items:[item('eq-wl006')],workLogState:'COMPLETE',missingEquipmentLogs:0},
    {reference:'PCW-2026-045',customerUid:'customer-bahari',customerName:'Bahari Roads & Civil Works',siteName:'Bagamoyo coastal route',siteAddress:'Bagamoyo',periodType:'FIXED',startDate:dateInDar(-2),endDate:dateInDar(7),status:'ACTIVE',paymentMode:'THROUGH_COMPANY',notes:'',items:[item('eq-gr004'),item('eq-rl011')],workLogState:'COMPLETE',missingEquipmentLogs:0},
    {reference:'PCW-2026-044',customerUid:'customer-kagera',customerName:'Kagera Water Agency',siteName:'Bukoba pump station',siteAddress:'Kagera',periodType:'FIXED',startDate:dateInDar(-3),endDate:dateInDar(2),status:'ACTIVE',paymentMode:'PAID_ON_SITE',notes:'',items:[item('eq-cr008')],workLogState:'MISSING',missingEquipmentLogs:1},
    {reference:'PCW-2026-043',customerUid:'customer-nyota',customerName:'Nyota Infrastructure Group',siteName:'Kibaha earthworks',siteAddress:'Pwani',periodType:'FIXED',startDate:dateInDar(-20),endDate:dateInDar(-2),status:'COMPLETED',paymentMode:'THROUGH_COMPANY',notes:'',items:[item('eq-ex022')],workLogState:'COMPLETE',missingEquipmentLogs:0},
    {reference:'PCW-2026-042',customerUid:'customer-bahari',customerName:'Bahari Roads & Civil Works',siteName:'Morogoro bypass',siteAddress:'Morogoro',periodType:'FIXED',startDate:dateInDar(-26),endDate:dateInDar(-8),status:'COMPLETED',paymentMode:'PAID_ON_SITE',notes:'',items:[item('eq-rl011')],workLogState:'COMPLETE',missingEquipmentLogs:0},
    {reference:'PCW-2026-041',customerUid:'customer-kilimanjaro',customerName:'Kilimanjaro Civil Engineering',siteName:'Kigamboni access road',siteAddress:'Dar es Salaam',periodType:'FIXED',startDate:dateInDar(-38),endDate:dateInDar(-19),status:'COMPLETED',paymentMode:'THROUGH_COMPANY',notes:'',items:[item('eq-gr004')],workLogState:'COMPLETE',missingEquipmentLogs:0},
  ];
  return rows.map((row,index)=>({...row,id:`preview-rental-${index+1}`,uid:`preview-rental-${index+1}`,
    createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),version:1}));
}

function detailFixtures(row:RentalPreview):RentalDetailPreview {
  const empty:RentalDetailPreview={logs:[],breakdowns:[],replacements:[],billingRevision:row.version,invoiceCount:0,billingReady:null,futureEntryCount:0};
  const first=row.items[0];if(!first)return empty;
  const standard=(item:RentalPreviewItem,offset:number,operator:string):RentalDetailPreview['logs'][number]=>({
    uid:`preview-log-${row.uid}-${item.uid}-${offset}`,itemUid:item.uid,workDate:dateInDar(offset),plannedDate:dateInDar(offset),
    originalEquipmentCode:item.equipmentCode,actualEquipmentCode:item.equipmentCode,operatorName:operator,category:'DAY',
    actualMinutes:480,expectedMinutes:480,extensionMinutes:0,mode:'NORMAL',continuationOfUid:null,
    correctedAt:null,correctionActor:null,correctionReason:null,
  });
  if(row.uid==='preview-rental-1'){
    const root={...standard(first,-2,'Joseph M.'),uid:'preview-log-048-root',actualMinutes:165,mode:'INTERRUPTED' as const};
    const continuation={...standard(first,-1,'Amina K.'),uid:'preview-log-048-continuation',plannedDate:dateInDar(-2),
      actualEquipmentCode:'EX-022',actualMinutes:315,mode:'CONTINUATION' as const,continuationOfUid:root.uid,
      correctedAt:`${dateInDar(-1)}T15:20:00+03:00`,correctionActor:'Operations lead',correctionReason:'Corrected actual machine after replacement handover.'};
    return {...empty,logs:[continuation,root,standard(row.items[1],-1,'Moses T.')],billingRevision:3,
      replacements:[{uid:'preview-replacement-048',itemUid:first.uid,originalCode:first.equipmentCode,currentCode:'EX-022',
        currentName:'Hitachi ZX210 Excavator',startedAt:dateInDar(-1),endedAt:null,breakdownUid:'preview-breakdown-048'}],
      breakdowns:[{uid:'preview-breakdown-048',itemUid:first.uid,equipmentCode:first.equipmentCode,occurredAt:`${dateInDar(-2)}T11:45:00+03:00`,
        description:'Hydraulic line failure halted planned excavation.',repairStatus:'UNDER_REPAIR',expectedMinutes:480,
        remainingMinutes:0,replacementCode:'EX-022',replacementUid:'preview-replacement-048',replacementActive:true}]};
  }
  if(row.uid==='preview-rental-2' || row.uid==='preview-rental-5')return empty;
  const offset=row.status==='COMPLETED' && row.endDate
    ?Math.round((Date.parse(row.endDate)-Date.parse(dateInDar()))/86400000)
    :row.uid==='preview-rental-3'?-1:0;
  return {...empty,logs:row.items.map((item,index)=>standard(item,offset,index%2?'Rehema K.':'Daniel P.')),
    billingRevision:row.status==='COMPLETED'?2:1};
}

/** Frontend-only adapter. Replace reads and writes here when the planned rental API exists. */
@Injectable({providedIn:'root'})
export class RentalPreviewService {
  private readonly store=inject(Store<AppState>);
  private readonly workLog=inject(WorkLogPreviewService);
  private readonly source=toSignal(this.store.select(selectStoreItems(StoreItemEntity.rental)),{initialValue:[]});
  readonly rows=computed(()=>(this.source() || []) as RentalPreview[]);
  readonly customers=signal<RentalCustomerChoice[]>([...previewCustomers]);
  readonly equipment=signal<RentalEquipmentChoice[]>([...previewEquipment]);
  readonly today=dateInDar();
  private seeded=false;
  private readonly completed=new Map<string,string>();

  ensureSeeded():void{
    if(this.seeded)return;
    this.seeded=true;
    const seed=this.rows().length?this.rows():fixtures();
    if(!this.rows().length)this.store.dispatch(StoreItemActions.loadStoreItems({entity:StoreItemEntity.rental,storeItems:seed}));
    this.workLog.ensureSeeded(seed);
  }
  get(uid:string):RentalPreview|undefined{return this.rows().find(row=>row.uid===uid);}
  wasDeleted(uid:string):boolean{return uid==='preview-rental-removed';}
  detail(uid:string):RentalDetailPreview|null{
    const row=this.get(uid);if(!row)return null;
    const preview=detailFixtures(row);
    const logs=this.workLog.rows().filter(log=>log.rentalUid===uid).map(log=>({
      uid:log.uid,itemUid:log.itemUid,workDate:log.workDate,
      plannedDate:this.workLog.rows().find(root=>root.uid===log.rootUid)?.workDate || log.workDate,
      originalEquipmentCode:log.originalEquipmentCode,actualEquipmentCode:log.actualEquipmentCode,
      operatorName:log.operatorName,category:log.category,actualMinutes:log.actualMinutes,expectedMinutes:0,
      extensionMinutes:log.extensionMinutes,mode:log.mode==='BREAKDOWN'?'INTERRUPTED' as const:log.mode==='RESUME'?'CONTINUATION' as const:'NORMAL' as const,
      continuationOfUid:log.rootUid,correctedAt:log.correctedAt,correctionActor:log.correctionActor,correctionReason:log.correctionReason,
    }));
    const incidents=this.workLog.incidents().filter(incident=>incident.rentalUid===uid);
    return {...preview,logs,
      breakdowns:incidents.map(incident=>({uid:incident.uid,itemUid:incident.itemUid,equipmentCode:incident.equipmentCode,
        occurredAt:incident.occurredAt,description:incident.description,repairStatus:incident.repairStatus,
        expectedMinutes:null,remainingMinutes:null,replacementCode:incident.replacementEquipmentCode,
        replacementUid:incident.replacementEquipmentUid,replacementActive:!!incident.replacementEquipmentUid && !incident.replacementEndedAt})),
      replacements:incidents.flatMap(incident=>incident.assignments.map(assignment=>({
        uid:assignment.uid,itemUid:incident.itemUid,originalCode:assignment.originalEquipmentCode,
        currentCode:assignment.equipmentCode,currentName:this.equipment().find(row=>row.uid===assignment.equipmentUid)?.name || 'Replacement equipment',
        startedAt:assignment.effectiveFrom,endedAt:assignment.effectiveUntil,breakdownUid:incident.uid,
      })))};
  }
  completionIssues(uid:string):string[]{
    const row=this.get(uid),detail=this.detail(uid);
    if(!row || !detail)return ['Rental is unavailable.'];
    if(row.status!=='ACTIVE')return ['Only an active rental can be completed.'];
    const issues:string[]=[];
    if(row.missingEquipmentLogs)issues.push(`${row.missingEquipmentLogs} equipment log${row.missingEquipmentLogs===1?' is':'s are'} still due.`);
    if(this.workLog.incidents().some(incident=>incident.rentalUid===uid && !incident.expectedComplete))issues.push('Expected work remains unfinished after an interruption.');
    if(detail.replacements.some(replacement=>!replacement.endedAt))issues.push('An equipment replacement is still active.');
    if(detail.futureEntryCount)issues.push('Future-dated work entries need review.');
    if(detail.billingReady!==true)issues.push('Billing readiness cannot be verified until the rental API is connected.');
    return issues;
  }
  addCustomer(value:{name:string;phone:string;email:string}):RentalCustomerChoice{
    const customer={uid:`preview-customer-${crypto.randomUUID()}`,name:value.name.trim(),phone:value.phone.trim(),email:value.email.trim()};
    if(!customer.name)throw new RentalPreviewError('Enter a customer name.');
    this.customers.update(rows=>[customer,...rows]);return customer;
  }
  eligibility(equipment:RentalEquipmentChoice,type:'OPEN_ENDED'|'FIXED',start:string,end:string|null):string|null{
    if(equipment.retired)return 'Retired equipment';
    if(!start)return 'Choose a start date to check eligibility';
    if(type==='FIXED' && !end)return 'Choose an end date to check eligibility';
    if((equipment.committedPeriods || []).some(period=>start<=(period.end || '9999-12-31') && period.start<=(end || '9999-12-31')))
      return 'Committed during this period';
    return null;
  }
  create(draft:CreateRentalDraft):RentalPreview{
    const previous=this.completed.get(draft.idempotencyKey);
    if(previous)return this.get(previous)!;
    const customer=this.customers().find(row=>row.uid===draft.customerUid);
    if(!customer)throw new RentalPreviewError('Choose an available customer.');
    if(!draft.siteName.trim() || !draft.startDate)throw new RentalPreviewError('Site and start date are required.');
    if(draft.periodType==='FIXED' && (!draft.endDate || draft.endDate<draft.startDate))throw new RentalPreviewError('End date must be on or after the start date.');
    if(!draft.items.length)throw new RentalPreviewError('Add at least one equipment item.');
    const ids=new Set<string>();
    const items=draft.items.map((selected,index)=>{
      if(ids.has(selected.equipmentUid))throw new RentalPreviewError('The same equipment cannot be added twice.',selected.equipmentUid);
      ids.add(selected.equipmentUid);
      const equipment=this.equipment().find(row=>row.uid===selected.equipmentUid);
      if(!equipment)throw new RentalPreviewError('A selected equipment item is no longer available.',selected.equipmentUid);
      const unavailable=this.eligibility(equipment,draft.periodType,draft.startDate,draft.endDate);
      if(unavailable)throw new RentalPreviewError(`${equipment.code}: ${unavailable}.`,equipment.uid);
      if(equipment.rateVersion!==selected.rateVersion)throw new RentalPreviewError(`${equipment.code}: rate reference changed. Review its current rate before saving.`,equipment.uid);
      return {uid:`preview-item-${index+1}-${crypto.randomUUID()}`,equipmentUid:equipment.uid,equipmentCode:equipment.code,
        equipmentName:equipment.name,agreedDailyRate:equipment.referenceDailyRate,currency:equipment.currency,rateVersion:equipment.rateVersion};
    });
    const nextNumber=Math.max(48,...this.rows().map(row=>Number(row.reference.split('-').at(-1)) || 0))+1;
    const uid=`preview-rental-${crypto.randomUUID()}`;
    const row:RentalPreview={id:uid,uid,reference:`PCW-${this.today.slice(0,4)}-${String(nextNumber).padStart(3,'0')}`,
      customerUid:customer.uid,customerName:customer.name,siteName:draft.siteName.trim(),siteAddress:draft.siteAddress.trim(),
      periodType:draft.periodType,startDate:draft.startDate,endDate:draft.periodType==='FIXED'?draft.endDate:null,
      status:'ACTIVE',paymentMode:draft.paymentMode,notes:draft.notes.trim(),items,
      workLogState:draft.startDate>this.today?'NOT_DUE':'MISSING',missingEquipmentLogs:draft.startDate>this.today?0:items.length,
      createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),version:1};
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.rental,storeItem:row}));
    this.equipment.update(rows=>rows.map(equipment=>ids.has(equipment.uid)
      ?{...equipment,committedPeriods:[...(equipment.committedPeriods || []),{start:row.startDate,end:row.endDate}]}
      :equipment));
    this.completed.set(draft.idempotencyKey,uid);
    return row;
  }
  complete(uid:string):void{
    const row=this.get(uid);
    if(!row || row.status!=='ACTIVE')return;
    const issues=this.completionIssues(uid);if(issues.length)throw new RentalPreviewError(issues.join(' '));
    const updated:RentalPreview={...row,status:'COMPLETED',updatedAt:new Date().toISOString(),version:row.version+1};
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity:StoreItemEntity.rental,
      storeItem:updated}));
    if(row.periodType==='OPEN_ENDED')this.equipment.update(rows=>rows.map(equipment=>row.items.some(item=>item.equipmentUid===equipment.uid)
      ?{...equipment,committedPeriods:(equipment.committedPeriods || []).map(period=>period.start===row.startDate && period.end===null
        ?{...period,end:this.today}:period)}:equipment));
  }
}
