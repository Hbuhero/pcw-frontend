import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {ButtonComponent} from '../../shared/ui/actions/actions.components';
import {InputComponent, SearchFieldComponent, SelectComponent, SelectOption, TextareaComponent} from '../../shared/ui/forms/forms.components';
import {DataTableComponent, DataColumn} from '../../shared/ui/data/lists.components';
import {DrawerComponent, ConfirmService} from '../../shared/ui/overlays/overlays.components';
import {GlassCardComponent, StatusChipComponent} from '../../shared/ui/core/core.components';
import {EmptyDataComponent} from '../../shared/ui/feedback/feedback.components';
import {MoneyComponent} from '../../shared/ui/core/presentation.components';
import {PcwApiService} from '../data/pcw-api.service';
import {PcwAccessService} from '../data/pcw-access.service';
import {BreakdownIncident, Equipment, Operator, Rental, RepairRecord, WorkShift} from '../interfaces';

const INCIDENT_FIELDS = `uid repairStatus equipmentUid equipmentCode equipmentName equipmentAssignmentUid rentalUid rentalItemUid
  affectedShiftUid replacementAssignmentUid operatorUid unavailablePeriodUid occurredAt description requiredRepairs
  repairCompletedAt returnedToSiteAt readyForWorkAt capturedActualMinutes capturedExpectedMinutes correctionReason version
  repairs { uid description performedAt cost currency reference correctionReason version }`;
const LIST_FIELDS = 'uid repairStatus equipmentCode equipmentName rentalUid occurredAt description readyForWorkAt version';
type IncidentAction = 'report'|'correct'|'repair'|'correctRepair'|'completed'|'returned'|'ready';
interface IncidentDraft extends Record<string,string> {equipmentUid:string;rentalUid:string;rentalItemUid:string;equipmentAssignmentUid:string;operatorUid:string;occurredAt:string;performedAt:string;description:string;requiredRepairs:string;capturedActualMinutes:string;capturedExpectedMinutes:string;cost:string;currency:string;reference:string;reason:string;}

@Component({
  selector:'pcw-breakdowns-page',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DatePipe,RouterLink,ButtonComponent,InputComponent,SearchFieldComponent,SelectComponent,TextareaComponent,
    DataTableComponent,DrawerComponent,GlassCardComponent,StatusChipComponent,EmptyDataComponent,MoneyComponent],
  template:`
    <div class="intro"><p>Track an equipment incident from reporting through repair, return and readiness. Readiness clears the related downtime when no other incidents block it.</p>
      @if(access.can('can_write_breakdowns')) { <ea-button icon="plus" (pressed)="openAction('report')">Report breakdown</ea-button> }</div>
    <div class="toolbar"><ea-search-field label="Search incidents" placeholder="Equipment code or description" [ngModel]="search()" (ngModelChange)="searchChanged($event)"/>
      <ea-select label="Repair status" [options]="statusOptions" [ngModel]="status()" (ngModelChange)="setStatus($event)"/></div>
    <ea-data-table label="Breakdowns" [columns]="columns" [rows]="tableRows()" [mobileCards]="true" [clickable]="true"
      cardTitleKey="equipmentCode" cardMetaKey="description" [loading]="loading()" [error]="listError()" (retry)="load()"
      [page]="page()" [pageSize]="15" [total]="total()" (pageChange)="setPage($event)" (rowClick)="openIncident($event.uid)"
      emptyTitle="No incidents found" emptyBody="Adjust the filter or report an equipment breakdown."/>
    @if(message()) { <p class="success" role="status">{{ message() }}</p> }
    @if(detailError()) { <p class="error" role="alert">{{ detailError() }} <ea-button variant="ghost" (pressed)="reloadIncident()">Retry</ea-button></p> }
    @if(detailLoading()) { <p class="muted" role="status">Loading incident and repair history…</p> }
    @if(selected();as incident) { <section class="detail" id="incident-detail"><div class="detail-head"><div><p class="eyebrow">EQUIPMENT INCIDENT / {{ incident.equipmentCode }}</p>
      <h2>{{ incident.equipmentName }}</h2><p>Reported {{ incident.occurredAt | date:'medium' }}</p></div>
      <ea-status-chip [tone]="incident.readyForWorkAt ? 'accent' : incident.repairStatus === 'REPAIRED' ? 'neutral' : 'amber'">{{ incident.readyForWorkAt ? 'Ready for work' : incident.repairStatus }}</ea-status-chip></div>
      <div class="milestones"><ea-glass-card><small>01 / REPORTED</small><strong>{{ incident.occurredAt | date:'medium' }}</strong></ea-glass-card>
        <ea-glass-card><small>02 / REPAIR COMPLETE</small><strong>{{ incident.repairCompletedAt ? (incident.repairCompletedAt | date:'medium') : 'Pending' }}</strong></ea-glass-card>
        <ea-glass-card><small>03 / RETURNED TO SITE</small><strong>{{ incident.returnedToSiteAt ? (incident.returnedToSiteAt | date:'medium') : 'Pending' }}</strong></ea-glass-card>
        <ea-glass-card><small>04 / READY FOR WORK</small><strong>{{ incident.readyForWorkAt ? (incident.readyForWorkAt | date:'medium') : 'Pending' }}</strong></ea-glass-card></div>
      <div class="detail-grid"><div class="story"><ea-glass-card><h3>Incident</h3><p>{{ incident.description }}</p>
        <h4>Required repairs</h4><p>{{ incident.requiredRepairs || 'Not specified.' }}</p>
        @if(incident.affectedShiftUid) { <p class="muted">Affected work shift {{ incident.affectedShiftUid.slice(0,8) }} · Captured {{ incident.capturedActualMinutes }} / {{ incident.capturedExpectedMinutes }} minutes.</p> }
        @if(incident.rentalUid && access.can('can_view_rentals')) { <a routerLink="/rentals" [queryParams]="{open:incident.rentalUid}">Open rental and replacement history →</a> }
      </ea-glass-card>
      <h3>Repair history</h3>
      @for(repair of incident.repairs || [];track repair?.uid) { @if(repair) { <ea-glass-card class="repair"><div><strong>{{ repair.description }}</strong>
        <small>{{ repair.performedAt | date:'medium' }} · {{ repair.reference || 'No reference' }}</small></div>
        <pcw-money [value]="repair.cost" [currency]="repair.currency"/>
        @if(!incident.readyForWorkAt && access.can('can_write_breakdowns')) { <ea-button variant="ghost" (pressed)="openAction('correctRepair',repair)">Correct</ea-button> }
      </ea-glass-card> } } @empty { <ea-empty-data title="No repair activity yet" body="Record parts, labour or other repair work as it happens."/> }
      </div><aside class="next"><ea-glass-card><h3>Next action</h3>
        @if(incident.readyForWorkAt) { <p>Equipment is marked ready. This incident is now read-only.</p> }
        @else if(incident.repairStatus !== 'REPAIRED') { <p>Record repair activity, then mark repair complete.</p> }
        @else if(!incident.returnedToSiteAt) { <p>Repair is complete. Record the machine's physical return to site.</p> }
        @else { <p>Confirm equipment is ready for work. Its downtime will close if no other incident blocks it.</p> }
        @if(!incident.readyForWorkAt && access.can('can_write_breakdowns')) { <div class="actions">
          <ea-button variant="secondary" (pressed)="openAction('correct')">Correct incident</ea-button>
          <ea-button variant="secondary" (pressed)="openAction('repair')">Record repair</ea-button>
          @if(incident.repairStatus !== 'REPAIRED') { <ea-button (pressed)="openAction('completed')">Mark repair complete</ea-button> }
          @if(!incident.returnedToSiteAt) { <ea-button variant="secondary" (pressed)="openAction('returned')">Record return</ea-button> }
          @if(incident.repairStatus === 'REPAIRED' && incident.returnedToSiteAt) { <ea-button (pressed)="openAction('ready')">Mark ready</ea-button> }
        </div> }
      </ea-glass-card></aside></div>
    </section> }
    <ea-drawer [open]="actionVisible()" [title]="actionTitle()" [sub]="selected()?.equipmentCode || 'Equipment incident'" [width]="540" (close)="closeAction()">
      <div class="drawer-body">@if(actionError()) { <p class="error" role="alert">{{ actionError() }} <ea-button variant="ghost" (pressed)="reloadIncident()">Reload record</ea-button></p> }
        @if(action()==='report') { <ea-select label="Equipment" [options]="equipmentOptions()" [searchable]="true" [readonly]="!!shiftContext()" [(ngModel)]="draft.equipmentUid" (searchChange)="searchEquipment($event)"/>
          <ea-input type="datetime-local" label="Occurred at" [(ngModel)]="draft.occurredAt"/>
          @if(shiftContext()) { <p class="hint">This report will interrupt the selected work shift and update its captured minutes.</p>
            <ea-input type="number" label="Captured actual minutes" [(ngModel)]="draft.capturedActualMinutes"/>
            <ea-input type="number" label="Captured expected minutes" [(ngModel)]="draft.capturedExpectedMinutes"/> }
          @else { <ea-select label="Rental (optional)" [options]="rentalOptions()" [searchable]="true" [(ngModel)]="draft.rentalUid" (ngModelChange)="rentalChanged()" (searchChange)="searchRentals($event)"/>
            @if(draft.rentalUid) { <ea-select label="Rental item" [options]="itemOptions()" [(ngModel)]="draft.rentalItemUid" (ngModelChange)="itemChanged()"/>
              <ea-select label="Equipment assignment" [options]="assignmentOptions()" [(ngModel)]="draft.equipmentAssignmentUid" (ngModelChange)="assignmentChanged()"/>
              <ea-select label="Operator" [options]="operatorOptions()" [(ngModel)]="draft.operatorUid"/> } }
          <ea-textarea label="What happened?" [(ngModel)]="draft.description"/>
          <ea-textarea label="Required repairs" [(ngModel)]="draft.requiredRepairs"/> }
        @if(action()==='correct') { <ea-textarea label="Incident description" [(ngModel)]="draft.description"/>
          <ea-textarea label="Required repairs" [(ngModel)]="draft.requiredRepairs"/>
          <ea-textarea label="Reason for correction" [(ngModel)]="draft.reason"/> }
        @if(action()==='repair' || action()==='correctRepair') { <ea-textarea label="Repair work" [(ngModel)]="draft.description"/>
          <ea-input type="datetime-local" label="Performed at" [(ngModel)]="draft.performedAt"/>
          <ea-input type="number" label="Cost" [(ngModel)]="draft.cost"/>
          <ea-input label="Currency" [(ngModel)]="draft.currency"/>
          <ea-input label="Reference" [(ngModel)]="draft.reference"/>
          @if(action()==='correctRepair') { <ea-textarea label="Reason for correction" [(ngModel)]="draft.reason"/> } }
        @if(action()==='completed' || action()==='returned' || action()==='ready') { <p class="hint">This records the current time. The event cannot be undone from this screen.</p> }
        <div class="drawer-actions"><ea-button [busy]="saving()" (pressed)="saveAction()">{{ actionTitle() }}</ea-button>
          <ea-button variant="secondary" [disabled]="saving()" (pressed)="closeAction()">Close</ea-button></div>
      </div>
    </ea-drawer>
  `,
  styles:[`
    :host{display:block;min-width:0}.intro,.toolbar,.detail-head{display:flex;align-items:end;justify-content:space-between;gap:16px}.intro{margin-bottom:20px}.intro p{margin:0;max-width:70ch;color:var(--color-text-secondary);line-height:1.5}.toolbar{justify-content:flex-start;flex-wrap:wrap;margin-bottom:18px}.toolbar ea-search-field{flex:1;max-width:380px}.toolbar ea-select{width:190px}
    .detail{margin-top:34px;border-top:1px solid var(--color-border);padding-top:26px}.detail-head h2{font-size:23px;margin:4px 0}.detail-head p{margin:0;color:var(--color-text-secondary);font-size:13px}.eyebrow{font-size:11px!important;color:var(--color-accent)!important;letter-spacing:.12em;font-weight:700}.milestones{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:22px 0}.milestones ea-glass-card{display:grid;gap:8px;padding:16px}.milestones small{color:var(--color-text-secondary);letter-spacing:.07em;font-size:10px}.milestones strong{font-size:13px}
    .detail-grid{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:20px;align-items:start}.story,.next{min-width:0}.story>ea-glass-card,.next ea-glass-card{display:block;padding:20px}.story h3,.next h3{font-size:17px;margin:0 0 12px}.story h4{font-size:13px;margin:18px 0 4px}.story p,.next p{font-size:13px;line-height:1.55;color:var(--color-text-secondary)}.story a{font-size:13px;color:var(--color-accent);font-weight:600;text-decoration:none}.story>h3{margin:24px 0 10px}.repair{display:flex!important;align-items:center;justify-content:space-between;gap:12px;margin-bottom:9px}.repair small{display:block;color:var(--color-text-secondary);font-size:12px;margin-top:5px}.actions{display:grid;gap:8px}.drawer-body{display:grid;gap:15px;padding:24px}.drawer-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.muted,.hint{color:var(--color-text-secondary);font-size:13px}.error{color:var(--color-danger);margin:14px 0}.success{color:var(--color-success);margin:14px 0}
    .eyebrow,.story a{color:var(--color-accent-ink)!important}
    @media(max-width:1000px){.milestones{grid-template-columns:repeat(2,minmax(0,1fr))}.detail-grid{grid-template-columns:1fr}.actions{display:flex;flex-wrap:wrap}}@media(max-width:650px){.intro,.detail-head{align-items:start;flex-direction:column}.toolbar ea-search-field,.toolbar ea-select{width:100%;max-width:none}.milestones{grid-template-columns:1fr 1fr}.drawer-body{padding:16px}.repair{flex-wrap:wrap}}
  `],
})
export class BreakdownsPage {
  protected readonly access=inject(PcwAccessService);private readonly api=inject(PcwApiService);private readonly route=inject(ActivatedRoute);private readonly confirm=inject(ConfirmService);
  protected readonly incidents=signal<BreakdownIncident[]>([]);protected readonly tableRows=computed(()=>this.incidents().map(row=>({...row,repairStatus:{label:row.readyForWorkAt?'READY':row.repairStatus || 'OPEN',tone:row.readyForWorkAt?'accent':row.repairStatus==='REPAIRED'?'neutral':'amber'}})));
  protected readonly columns:DataColumn[]=[{key:'equipmentCode',label:'Equipment'},{key:'description',label:'Incident'},{key:'occurredAt',label:'Occurred'},{key:'repairStatus',label:'Status',type:'chip'}];
  protected readonly statusOptions:SelectOption<string>[]=[{value:'',label:'All statuses'},{value:'OPEN',label:'Open'},{value:'UNDER_REPAIR',label:'Under repair'},{value:'REPAIRED',label:'Repaired'}];
  protected readonly page=signal(1);protected readonly total=signal(0);protected readonly search=signal('');protected readonly status=signal('');
  protected readonly loading=signal(false);protected readonly listError=signal<string|null>(null);protected readonly detailLoading=signal(false);protected readonly detailError=signal<string|null>(null);
  protected readonly selected=signal<BreakdownIncident|null>(null);protected readonly message=signal<string|null>(null);
  protected readonly action=signal<IncidentAction|null>(null);protected readonly actionVisible=signal(false);protected readonly actionError=signal<string|null>(null);protected readonly saving=signal(false);
  protected readonly equipment=signal<Equipment[]>([]);protected readonly rentals=signal<Rental[]>([]);protected readonly operators=signal<Operator[]>([]);protected readonly relatedRental=signal<Rental|null>(null);
  protected readonly equipmentOptions=computed(()=>{
    const rows=this.equipment().map(row=>({value:row.uid,label:`${row.code} · ${row.name}`}));
    const shift=this.shiftContext();
    if(shift?.equipmentUid && !rows.some(row=>row.value===shift.equipmentUid))rows.unshift({value:shift.equipmentUid,label:shift.equipmentCode || 'Affected equipment'});
    return rows;
  });
  protected readonly rentalOptions=computed(()=>[{value:'',label:'No rental'},...this.rentals().map(row=>({value:row.uid,label:row.number}))]);
  protected readonly operatorOptions=computed(()=>[{value:'',label:'None'},...this.operators().map(row=>({value:row.uid,label:row.name}))]);
  protected readonly shiftContext=signal<WorkShift|null>(null);protected readonly contextRental=signal<Rental|null>(null);
  protected draft={} as IncidentDraft;private selectedRepair:RepairRecord|null=null;
  private searchTimer:ReturnType<typeof setTimeout>|null=null;
  private equipmentSearchTimer:ReturnType<typeof setTimeout>|null=null;
  private rentalSearchTimer:ReturnType<typeof setTimeout>|null=null;
  constructor(){void this.init();}
  private async init():Promise<void>{await this.access.ensureLoaded();await this.load();const uid=this.route.snapshot.queryParamMap.get('open');if(uid)await this.openIncident(uid);
    const shiftUid=this.route.snapshot.queryParamMap.get('shift'),rentalUid=this.route.snapshot.queryParamMap.get('rental');
    if(shiftUid && rentalUid && this.access.can('can_write_breakdowns') && this.access.can('can_write_workdays')){
      try{const [rental,shift]=await Promise.all([this.api.one<Rental>('rental','uid number billingRevision items { uid equipmentAssignments { uid equipmentUid equipmentCode effectiveUntil } }',rentalUid),
        this.api.one<WorkShift>('workShift','uid rentalItemUid equipmentAssignmentUid equipmentUid equipmentCode operatorUid actualMinutes expectedMinutes groupExpectedMinutes workDate startedAt endedAt version workDayUid',shiftUid)]);
        this.contextRental.set(rental);this.shiftContext.set(shift);this.openAction('report');}
      catch(error){this.detailError.set((error as Error).message);}}
  }
  protected async load():Promise<void>{this.loading.set(true);this.listError.set(null);
    try{const result=await this.api.page<BreakdownIncident>('breakdownsPageable','BreakdownFilterInput',LIST_FIELDS,{page:this.page(),filtering:{repairStatus:this.status() || undefined},sortBy:'occurredAt',
      search:this.search(),searchFields:['equipment__code','description']});
      this.incidents.set(result.items);this.total.set(result.total);}
    catch(error){this.listError.set((error as Error).message);}finally{this.loading.set(false);}}
  protected searchChanged(value:string):void{this.search.set(value);this.page.set(1);if(this.searchTimer)clearTimeout(this.searchTimer);this.searchTimer=setTimeout(()=>void this.load(),300);}
  protected setStatus(value:string):void{this.status.set(value);this.page.set(1);void this.load();}
  protected setPage(value:number):void{this.page.set(value);void this.load();}
  protected async openIncident(uid:string):Promise<void>{this.detailLoading.set(true);this.detailError.set(null);
    try{this.selected.set(await this.api.one<BreakdownIncident>('breakdown',INCIDENT_FIELDS,uid));}
    catch(error){this.detailError.set((error as Error).message);}finally{this.detailLoading.set(false);}}
  protected async reloadIncident():Promise<void>{if(this.selected())await this.openIncident(this.selected()!.uid);}
  protected itemOptions():SelectOption<string>[] {return [{value:'',label:'Select item'},...(this.relatedRental()?.items || []).filter(row=>!!row).map((row,i)=>({value:row!.uid,label:`Item ${i+1}`}))];}
  protected assignmentOptions():SelectOption<string>[] {const item=this.relatedRental()?.items?.find(row=>row?.uid===this.draft['rentalItemUid']);return [{value:'',label:'Select assignment'},...(item?.equipmentAssignments || []).filter(row=>!!row).map(row=>({value:row!.uid,label:row!.equipmentCode}))];}
  protected async rentalChanged():Promise<void>{this.relatedRental.set(null);this.draft['rentalItemUid']='';this.draft['equipmentAssignmentUid']='';if(!this.draft['rentalUid'])return;
    try{this.relatedRental.set(await this.api.one<Rental>('rental','uid number billingRevision items { uid equipmentAssignments { uid equipmentUid equipmentCode effectiveUntil } }',this.draft['rentalUid']));}
    catch(error){this.actionError.set((error as Error).message);}}
  protected itemChanged():void{this.draft['equipmentAssignmentUid']='';}
  protected assignmentChanged():void{const item=this.relatedRental()?.items?.find(row=>row?.uid===this.draft['rentalItemUid']);
    const assignment=item?.equipmentAssignments?.find(row=>row?.uid===this.draft['equipmentAssignmentUid']);
    if(assignment?.equipmentUid)this.draft['equipmentUid']=assignment.equipmentUid;}
  protected searchEquipment(term:string):void{if(this.equipmentSearchTimer)clearTimeout(this.equipmentSearchTimer);
    this.equipmentSearchTimer=setTimeout(()=>void this.api.page<Equipment>('equipmentsPageable','EquipmentFilterInput','uid code name',
      {size:100,filtering:{search:term}}).then(result=>this.equipment.set(result.items)).catch(error=>this.actionError.set((error as Error).message)),250);}
  protected searchRentals(term:string):void{if(this.rentalSearchTimer)clearTimeout(this.rentalSearchTimer);
    this.rentalSearchTimer=setTimeout(()=>void this.api.page<Rental>('activeRentalsPageable','RentalFilterInput','uid number',
      {size:100,filtering:{search:term}}).then(result=>this.rentals.set(result.items)).catch(error=>this.actionError.set((error as Error).message)),250);}
  protected actionTitle():string{return ({report:'Report breakdown',correct:'Correct incident',repair:'Record repair',correctRepair:'Correct repair',completed:'Mark repair complete',returned:'Record return to site',ready:'Mark ready for work'} as Record<IncidentAction,string>)[this.action()!] || 'Incident action';}
  protected openAction(action:IncidentAction,repair:RepairRecord|null=null):void{this.action.set(action);this.selectedRepair=repair;this.actionError.set(null);
    const incident=this.selected(),shift=this.shiftContext(),rental=this.contextRental();
    this.draft={equipmentUid:shift?.equipmentUid || incident?.equipmentUid || '',rentalUid:rental?.uid || '',rentalItemUid:shift?.rentalItemUid || '',equipmentAssignmentUid:shift?.equipmentAssignmentUid || '',operatorUid:shift?.operatorUid || '',
      occurredAt:this.localDateTime(shift?.endedAt || (shift?.workDate ? `${shift.workDate}T12:00:00` : null)),performedAt:this.localDateTime(repair?.performedAt),description:repair?.description || (action==='correct'?incident?.description:'') || '',requiredRepairs:incident?.requiredRepairs || '',
      capturedActualMinutes:String(shift?.actualMinutes ?? ''),capturedExpectedMinutes:String(shift?.groupExpectedMinutes ?? shift?.expectedMinutes ?? ''),cost:repair?.cost || '',currency:repair?.currency || '',reference:repair?.reference || '',reason:''};
    if(rental)this.relatedRental.set(rental);this.actionVisible.set(true);if(action==='report')void this.loadChoices();}
  private localDateTime(value?:string|null):string {const date=value?new Date(value):new Date();return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  private async loadChoices():Promise<void>{try{const requests:Promise<unknown>[]=[this.api.page<Equipment>('equipmentsPageable','EquipmentFilterInput','uid code name',{size:100}).then(row=>this.equipment.set(row.items))];
    if(this.access.can('can_view_rentals'))requests.push(this.api.page<Rental>('activeRentalsPageable','RentalFilterInput','uid number',{size:100}).then(row=>this.rentals.set(row.items)));
    if(this.access.can('can_view_operators'))requests.push(this.api.page<Operator>('operatorsPageable','OperatorFilterInput','uid name',{size:100}).then(row=>this.operators.set(row.items)));
    await Promise.all(requests);}catch(error){this.actionError.set((error as Error).message);}}
  protected async closeAction():Promise<void>{if(this.saving())return;if(this.draft['reason'] || this.draft['description']){
      const leave=await this.confirm.ask({title:'Close this incident action?',message:'Unsubmitted changes will be lost.',confirmLabel:'Close'});if(!leave)return;}
    this.actionVisible.set(false);}
  private validate():string|null{const a=this.action(),d=this.draft;
    if(a==='report' && (!d['equipmentUid'] || !d['occurredAt'] || !d['description']?.trim()))return 'Choose equipment, an incident time, and describe what happened.';
    if(a==='report' && d['rentalUid'] && !d['rentalItemUid'])return 'Choose the rental item affected by this incident.';
    if(a==='report' && this.shiftContext() && (!/^\d+$/.test(d['capturedActualMinutes']) || Number(d['capturedActualMinutes'])>480 || !/^\d+$/.test(d['capturedExpectedMinutes']) || Number(d['capturedExpectedMinutes'])<1 || Number(d['capturedExpectedMinutes'])>480))return 'Captured actual minutes must be 0–480 and expected minutes 1–480.';
    if((a==='correct' || a==='correctRepair') && !d['reason']?.trim())return 'Explain why this record is being corrected.';
    if((a==='repair' || a==='correctRepair') && (!d['description']?.trim() || !d['performedAt'] || !d['cost'] || Number(d['cost'])<0))return 'Enter repair work, time, and a nonnegative cost.';
    return null;}
  protected async saveAction():Promise<void>{const a=this.action(),incident=this.selected(),d=this.draft;if(!a || this.saving())return;const invalid=this.validate();if(invalid){this.actionError.set(invalid);return;}
    this.saving.set(true);this.actionError.set(null);let uid=incident?.uid || '';
    try{switch(a){
      case 'report':{const input:Record<string,unknown>={equipmentUid:d['equipmentUid'],occurredAt:new Date(d['occurredAt']).toISOString(),description:d['description'].trim(),requiredRepairs:d['requiredRepairs']};
        if(this.shiftContext()){const shift=this.shiftContext()!,rental=this.contextRental()!;Object.assign(input,{affectedShiftUid:shift.uid,equipmentAssignmentUid:shift.equipmentAssignmentUid,
          rentalItemUid:shift.rentalItemUid,operatorUid:shift.operatorUid,capturedActualMinutes:Number(d['capturedActualMinutes']),capturedExpectedMinutes:Number(d['capturedExpectedMinutes']),
          expectedBillingRevision:rental.billingRevision,expectedShiftVersion:shift.version});
          const row=await this.api.command<BreakdownIncident>('reportBreakdownOnWorkShift','ReportWorkBreakdownInput',input,'uid');uid=row.uid;
        }else{if(d['equipmentAssignmentUid'])input['equipmentAssignmentUid']=d['equipmentAssignmentUid'];if(d['rentalItemUid'])input['rentalItemUid']=d['rentalItemUid'];if(d['operatorUid'])input['operatorUid']=d['operatorUid'];
          const row=await this.api.command<BreakdownIncident>('reportBreakdown','ReportBreakdownInput',input,'uid');uid=row.uid;}break;}
      case 'correct':{const input:Record<string,unknown>={uid:incident!.uid,expectedVersion:incident!.version,reason:d['reason'],description:d['description'],requiredRepairs:d['requiredRepairs']};
        if(incident!.rentalUid){const rental=await this.api.one<Rental>('rental','uid billingRevision',incident!.rentalUid);input['expectedBillingRevision']=rental.billingRevision;}
        await this.api.command('correctBreakdown','CorrectBreakdownInput',input,'uid');break;}
      case 'repair':await this.api.command('recordRepair','RecordRepairInput',{incidentUid:incident!.uid,expectedVersion:incident!.version,description:d['description'],performedAt:new Date(d['performedAt']).toISOString(),cost:d['cost'],currency:d['currency'] || undefined,reference:d['reference']},'uid');break;
      case 'correctRepair':await this.api.command('correctRepairRecord','CorrectRepairRecordInput',{uid:this.selectedRepair!.uid,expectedVersion:this.selectedRepair!.version,reason:d['reason'],description:d['description'],performedAt:new Date(d['performedAt']).toISOString(),cost:d['cost'],currency:d['currency'],reference:d['reference']},'uid');break;
      case 'completed':await this.api.command('markRepairCompleted','MarkMilestoneInput',{incidentUid:incident!.uid,expectedVersion:incident!.version},'uid');break;
      case 'returned':await this.api.command('markEquipmentReturnedToSite','MarkMilestoneInput',{incidentUid:incident!.uid,expectedVersion:incident!.version},'uid');break;
      case 'ready':await this.api.command('markEquipmentReady','MarkMilestoneInput',{incidentUid:incident!.uid,expectedVersion:incident!.version},'uid');break;
    }
      this.actionVisible.set(false);this.shiftContext.set(null);this.contextRental.set(null);await Promise.all([this.load(),this.openIncident(uid)]);
      this.message.set(`${this.actionTitle()} saved. Incident status and repair history have been refreshed.`);
    }catch(error){this.actionError.set((error as Error).message);}finally{this.saving.set(false);}}
}
