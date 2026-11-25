import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {ButtonComponent} from '../../shared/ui/actions/actions.components';
import {InputComponent, SelectComponent, SelectOption, TextareaComponent} from '../../shared/ui/forms/forms.components';
import {DrawerComponent, ConfirmService} from '../../shared/ui/overlays/overlays.components';
import {GlassCardComponent, StatusChipComponent} from '../../shared/ui/core/core.components';
import {EmptyDataComponent} from '../../shared/ui/feedback/feedback.components';
import {MoneyComponent, DurationComponent} from '../../shared/ui/core/presentation.components';
import {PcwApiService} from '../data/pcw-api.service';
import {PcwAccessService} from '../data/pcw-access.service';
import {BillingSummary, Operator, Rental, RentalItem, WorkDay, WorkShift, ShiftType} from '../interfaces';

const WORK_FIELDS = `uid rentalUid workDate notes version actualMinutes
  shifts { uid type workStatus rentalItemUid workDayUid workDate equipmentAssignmentUid equipmentUid equipmentCode operatorUid operatorName
    continuationOfUid causedByBreakdownUid groupExpectedMinutes groupRemainingMinutes actualMinutes expectedMinutes startedAt endedAt
    closureReason correctionReason voidedAt voidReason version createdAt updatedAt }
  fieldPaymentConfirmations { uid status operatorUid operatorName confirmedAt notes createdAt updatedAt }`;
const SHIFT_FIELDS = 'uid type actualMinutes workStatus version';
const RENTAL_FIELDS = `uid number customerName billingRevision operatorPaymentMode status currency version
  items { uid status version startDate equipmentAssignments { uid equipmentUid equipmentCode effectiveFrom effectiveUntil equipmentReleasedAt version }
    operatorAssignments { uid operatorUid operatorName effectiveFrom effectiveUntil } }`;
const BILLING_FIELDS = 'rentalUid currency subtotal billingRevision provisional warnings readyForCompletion unfinishedRootUids';
type WorkAction = 'record'|'add'|'update'|'move'|'void'|'close'|'notes'|'payment';
interface WorkDraft extends Record<string,string> {date:string;itemUid:string;assignmentUid:string;operatorUid:string;type:string;actualMinutes:string;expectedMinutes:string;continuationUid:string;relatedShiftUid:string;reason:string;notes:string;paymentStatus:string;}

@Component({
  selector:'pcw-work-log',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DatePipe,RouterLink,ButtonComponent,InputComponent,SelectComponent,TextareaComponent,DrawerComponent,
    GlassCardComponent,StatusChipComponent,EmptyDataComponent,MoneyComponent,DurationComponent],
  template:`
    <div class="intro"><div><p>Work is recorded against a rental, its billed item, and the machine and operator that actually worked.</p>
      <small>Choose an active rental to see its days and shifts.</small></div>
      @if(rental()) { <a routerLink="/rentals" [queryParams]="{open:rental()!.uid}">View rental →</a> }
    </div>
    <div class="selector"><ea-select label="Rental" [options]="rentalOptions()" [searchable]="true" [ngModel]="rentalUid()" (ngModelChange)="chooseRental($event)" (searchChange)="loadRentals($event)"/>
      <ea-button variant="secondary" (pressed)="loadRentals()">Refresh rentals</ea-button></div>
    @if(error()) { <div class="error" role="alert">{{ error() }} <ea-button variant="ghost" (pressed)="refresh()">Retry</ea-button></div> }
    @if(loading()) { <p role="status" class="notice">Loading work records…</p> }
    @if(rental();as current) {
      <div class="summary"><ea-glass-card><span>Rental</span><strong>{{ current.number }}</strong><small>{{ current.customerName }}</small></ea-glass-card>
        <ea-glass-card><span>Recorded days</span><strong>{{ days().length }}</strong><small>Choose a day to review its contributions</small></ea-glass-card>
        <ea-glass-card><span>Provisional charges</span><strong><pcw-money [value]="billing()?.subtotal || null" [currency]="billing()?.currency || current.currency"/></strong><small>Calculated by the backend · revision {{ current.billingRevision }}</small></ea-glass-card></div>
      @if(current.status === 'ACTIVE' && access.can('can_write_workdays')) { <ea-button icon="plus" (pressed)="openAction('record')">Record work day</ea-button> }
      <div class="workspace"><div class="day-list"><h2>Work days</h2>
        @for(day of days();track day.uid) { <button type="button" class="day" [class.active]="day.uid===selectedDay()?.uid" (click)="selectDay(day)">
          <strong>{{ day.workDate | date:'EEE, d MMM y' }}</strong><span><pcw-duration [minutes]="day.actualMinutes"/> · {{ day.shifts?.length || 0 }} shifts</span>
        </button> } @empty { @if(!loading()) { <ea-empty-data title="No work recorded" body="Record the first day after work begins on this rental."/> } }
      </div>
      <section class="day-detail">
        @if(selectedDay();as day) { <div class="detail-head"><div><p class="eyebrow">WORK DAY / {{ day.workDate }}</p><h2>{{ day.workDate | date:'fullDate' }}</h2><p>{{ day.notes || 'No notes for this day.' }}</p></div>
          @if(current.status === 'ACTIVE' && access.can('can_write_workdays')) { <div class="actions"><ea-button variant="secondary" (pressed)="openAction('notes')">Edit notes</ea-button>
            <ea-button (pressed)="openAction('add')">Add shift</ea-button></div> }
        </div>
        @for(shift of day.shifts || [];track shift?.uid) { @if(shift) { <ea-glass-card class="shift"><div class="shift-top"><div><strong>{{ shift.type }} · {{ shift.equipmentCode }}</strong>
          <small>{{ shift.operatorName }} · <pcw-duration [minutes]="shift.actualMinutes"/></small></div>
          <ea-status-chip [tone]="shift.voidedAt ? 'neutral' : shift.workStatus === 'INTERRUPTED' ? 'amber' : 'accent'">{{ shift.voidedAt ? 'Voided' : shift.workStatus }}</ea-status-chip></div>
          @if(shift.continuationOfUid) { <p class="muted">Continuation of group {{ shift.continuationOfUid.slice(0,8) }}</p> }
          @if(shift.groupRemainingMinutes !== null) { <p class="muted">{{ shift.groupRemainingMinutes }} minutes remaining in group</p> }
          @if(current.status === 'ACTIVE' && !shift.voidedAt && access.can('can_write_workdays')) { <div class="shift-actions"><ea-button variant="ghost" (pressed)="openAction('update',shift)">Correct</ea-button>
            <ea-button variant="ghost" (pressed)="openAction('move',shift)">Move date</ea-button>
            @if(shift.workStatus !== 'CLOSED' && !shift.continuationOfUid && shift.type !== 'EXTENSION') { <ea-button variant="ghost" (pressed)="openAction('close',shift)">Close group</ea-button> }
            <ea-button variant="ghost" (pressed)="openAction('void',shift)">Void</ea-button>
            @if(access.can('can_write_breakdowns')) { <a routerLink="/breakdowns" [queryParams]="{shift:shift.uid,rental:current.uid}">Report breakdown →</a> }
          </div> }
        </ea-glass-card> } } @empty { <ea-empty-data title="No shifts on this day" body="Add a shift to capture the equipment and operator contribution."/> }
        @if(current.operatorPaymentMode === 'FIELD_DIRECT') { <div class="payment"><h3>Field operator payment</h3><p>Confirmation is informational; no cash movement is created.</p>
          @for(payment of day.fieldPaymentConfirmations || [];track payment?.uid) { @if(payment) { <p>{{ payment.operatorName }} · {{ payment.status }} · {{ payment.notes }}</p> } }
          @if(current.status === 'ACTIVE' && access.can('can_confirm_field_operator_payment')) { <ea-button variant="secondary" (pressed)="openAction('payment')">Update confirmation</ea-button> }
        </div> }
        } @else { <ea-empty-data title="Choose a work day" body="Select a date on the left to review and correct its shifts."/> }
      </section></div>
    } @else if(!loading()) { <ea-empty-data title="Choose a rental" body="Work records and provisional billing belong to one rental at a time."/> }
    @if(message()) { <p class="success" role="status">{{ message() }}</p> }
    <ea-drawer [open]="actionVisible()" [title]="actionTitle()" [sub]="rental()?.number || ''" [width]="560" (close)="closeAction()">
      <div class="drawer-body">
        @if(actionError()) { <p class="error" role="alert">{{ actionError() }}</p> }
        @if(action()==='record') { <ea-input type="date" label="Work date" [(ngModel)]="draft.date"/> }
        @if(action()==='record' || action()==='add' || action()==='update') {
          <ea-select label="Rental item" [options]="itemOptions()" [(ngModel)]="draft.itemUid" (ngModelChange)="itemChanged()"/>
          <ea-select label="Equipment assignment" [options]="assignmentOptions()" [(ngModel)]="draft.assignmentUid"/>
          <ea-select label="Operator" [options]="operatorOptions()" [(ngModel)]="draft.operatorUid"/>
          <ea-select label="Shift type" [options]="shiftTypes" [(ngModel)]="draft.type"/>
          <ea-input type="number" label="Actual minutes" [(ngModel)]="draft.actualMinutes"/>
          @if(draft.type !== 'EXTENSION' && !draft.continuationUid) { <ea-input type="number" label="Expected minutes (1–480)" [(ngModel)]="draft.expectedMinutes"/> }
          @if(draft.type !== 'EXTENSION') { <ea-select label="Continuation of group (optional)" [options]="rootOptions()" [(ngModel)]="draft.continuationUid"/> }
          @if(draft.type === 'EXTENSION') { <ea-select label="Related shift (optional)" [options]="shiftOptions()" [(ngModel)]="draft.relatedShiftUid"/> }
          @if(action()==='update') { <ea-textarea label="Correction reason" [(ngModel)]="draft.reason"/> }
        }
        @if(action()==='move') { <ea-input type="date" label="New work date" [(ngModel)]="draft.date"/><ea-textarea label="Reason" [(ngModel)]="draft.reason"/> }
        @if(action()==='void') { <ea-textarea label="Reason for voiding" [(ngModel)]="draft.reason"/> }
        @if(action()==='close') { <ea-textarea label="Closure reason" [(ngModel)]="draft.reason"/> }
        @if(action()==='record' || action()==='notes') { <ea-textarea label="Day notes" [(ngModel)]="draft.notes"/> }
        @if(action()==='payment') { <ea-select label="Operator" [options]="operatorOptions()" [(ngModel)]="draft.operatorUid"/>
          <ea-select label="Payment status" [options]="paymentStatuses" [(ngModel)]="draft.paymentStatus"/>
          <ea-textarea label="Confirmation notes" [(ngModel)]="draft.notes"/> }
        <div class="drawer-actions"><ea-button [busy]="saving()" (pressed)="saveAction()">{{ actionTitle() }}</ea-button>
          <ea-button variant="secondary" [disabled]="saving()" (pressed)="closeAction()">Close</ea-button></div>
      </div>
    </ea-drawer>
  `,
  styles:[`
    :host{display:block;min-width:0}.intro{display:flex;justify-content:space-between;align-items:end;gap:16px;margin-bottom:22px}.intro p{margin:0 0 4px;color:var(--color-text-secondary)}.intro small,.muted{color:var(--color-text-secondary);font-size:12px}.intro a,.shift-actions a{color:var(--color-accent);font-size:13px;font-weight:600;text-decoration:none}
    .selector{display:flex;align-items:end;gap:12px;margin-bottom:22px}.selector ea-select{width:min(100%,430px)}.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:24px}.summary ea-glass-card{display:grid;gap:8px;padding:18px}.summary span,.summary small{font-size:12px;color:var(--color-text-secondary)}.summary strong{font-size:23px;letter-spacing:-.02em}
    .workspace{display:grid;grid-template-columns:250px minmax(0,1fr);gap:20px;align-items:start;margin-top:24px}.day-list,.day-detail{min-width:0}.day-list h2{font-size:15px;margin:0 0 12px}.day{display:grid;width:100%;text-align:left;gap:4px;padding:15px;border:1px solid var(--color-border);background:var(--color-surface);color:var(--color-text);font:inherit;cursor:pointer}.day+.day{border-top:0}.day.active{border-left:3px solid var(--color-accent);background:var(--color-accent-soft)}.day span{color:var(--color-text-secondary);font-size:12px}
    .detail-head{display:flex;justify-content:space-between;gap:16px;margin-bottom:18px}.detail-head h2{font-size:21px;margin:0}.detail-head p{margin:4px 0 0;color:var(--color-text-secondary)}.detail-head .eyebrow{font-size:11px;letter-spacing:.12em;color:var(--color-accent)}.actions,.shift-actions,.drawer-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .shift{display:block;padding:18px;margin-bottom:10px}.shift-top{display:flex;justify-content:space-between;gap:12px}.shift-top small{display:block;margin-top:5px;color:var(--color-text-secondary)}.shift-actions{margin-top:14px;border-top:1px solid var(--color-border);padding-top:10px}.payment{margin-top:24px;padding:20px;border:1px solid var(--color-border);border-radius:12px}.payment h3{margin:0;font-size:16px}.payment p{color:var(--color-text-secondary);font-size:13px}
    .drawer-body{padding:24px;display:grid;gap:16px}.error{color:var(--color-danger);margin:16px 0}.success{color:var(--color-success);margin:16px 0}.notice{color:var(--color-text-secondary)}
    .intro a,.shift-actions a,.detail-head .eyebrow{color:var(--color-accent-ink)}
    @media(max-width:900px){.summary{grid-template-columns:1fr 1fr}.workspace{grid-template-columns:1fr}.day-list{display:flex;overflow:auto;gap:8px}.day-list h2{display:none}.day{min-width:190px;border:1px solid var(--color-border)!important;border-radius:8px}}
    @media(max-width:650px){.summary{grid-template-columns:1fr}.intro,.detail-head{align-items:start;flex-direction:column}.selector{align-items:stretch;flex-direction:column}.selector ea-select{width:100%}.drawer-body{padding:16px}}
  `],
})
export class WorkLogPage {
  protected readonly access=inject(PcwAccessService);private readonly api=inject(PcwApiService);private readonly route=inject(ActivatedRoute);
  private readonly confirm=inject(ConfirmService);
  protected readonly rentalChoices=signal<Rental[]>([]);protected readonly rentalUid=signal('');protected readonly rental=signal<Rental|null>(null);
  protected readonly days=signal<WorkDay[]>([]);protected readonly selectedDay=signal<WorkDay|null>(null);protected readonly billing=signal<BillingSummary|null>(null);
  protected readonly operators=signal<Operator[]>([]);protected readonly loading=signal(false);protected readonly error=signal<string|null>(null);protected readonly message=signal<string|null>(null);
  protected readonly actionVisible=signal(false);protected readonly action=signal<WorkAction|null>(null);protected readonly actionShift=signal<WorkShift|null>(null);
  protected readonly actionError=signal<string|null>(null);protected readonly saving=signal(false);
  protected draft={} as WorkDraft;
  protected readonly rentalOptions=computed(()=>this.rentalChoices().map(row=>({value:row.uid,label:`${row.number} · ${row.customerName}`})));
  protected readonly operatorOptions=computed(()=>{
    const choices=new Map(this.operators().map(row=>[row.uid,row.name]));
    for(const item of this.rental()?.items || [])for(const assignment of item?.operatorAssignments || []){
      if(assignment?.operatorUid)choices.set(assignment.operatorUid,assignment.operatorName || 'Assigned operator');
    }
    return [...choices].map(([value,label])=>({value,label}));
  });
  protected readonly itemOptions=computed(()=>this.rental()?.items?.filter((item):item is RentalItem=>!!item && item.status==='ACTIVE').map((item,i)=>({value:item.uid,label:`Item ${i+1} · ${item.equipmentAssignments?.at(-1)?.equipmentCode || 'Equipment'}`})) || []);
  protected readonly shiftTypes:SelectOption<ShiftType>[]=[{value:'DAY',label:'Day'},{value:'NIGHT',label:'Night'},{value:'EXTENSION',label:'Extension'}];
  protected readonly paymentStatuses:SelectOption<string>[]=[{value:'UNKNOWN',label:'Unknown'},{value:'UNPAID',label:'Unpaid'},{value:'PARTIALLY_PAID',label:'Partially paid'},{value:'PAID',label:'Paid'}];
  constructor(){void this.init();}
  private async init():Promise<void>{await this.access.ensureLoaded();await this.loadRentals();const uid=this.route.snapshot.queryParamMap.get('rental');if(uid)await this.chooseRental(uid);}
  protected async loadRentals(term=''):Promise<void>{if(!this.access.can('can_view_rentals'))return;
    try{const result=await this.api.page<Rental>('rentalsPageable','RentalFilterInput','uid number customerName',{size:100,filtering:{search:term}});
      const current=this.rental();this.rentalChoices.set(current && !result.items.some(row=>row.uid===current.uid)?[current,...result.items]:result.items);}
    catch(error){this.error.set((error as Error).message);}}
  protected async chooseRental(uid:string):Promise<void>{this.rentalUid.set(uid);this.selectedDay.set(null);await this.refresh();}
  protected async refresh():Promise<void>{const uid=this.rentalUid();if(!uid)return;this.loading.set(true);this.error.set(null);
    try{const [rental,days,operators]=await Promise.all([
      this.api.one<Rental>('rental',RENTAL_FIELDS,uid),
      this.api.listFor<WorkDay>('workDays','rentalUid',uid,WORK_FIELDS),
      this.access.can('can_view_operators') ? this.api.page<Operator>('operatorsPageable','OperatorFilterInput','uid name',{size:500}) : Promise.resolve({items:[] as Operator[]}),
    ]);
      this.rental.set(rental);this.days.set(days);this.operators.set(operators.items);
      if(!this.rentalChoices().some(row=>row.uid===rental.uid))this.rentalChoices.update(rows=>[rental,...rows]);
      const selected=this.selectedDay()?.uid;this.selectedDay.set(days.find(day=>day.uid===selected) || days[0] || null);
      this.billing.set(await this.api.queryFor<BillingSummary>('billingPreview','rentalUid','UUID',BILLING_FIELDS,uid));
    }catch(error){this.error.set((error as Error).message);}finally{this.loading.set(false);}}
  protected selectDay(day:WorkDay):void{this.selectedDay.set(day);}
  protected assignmentOptions():SelectOption<string>[] {const item=this.rental()?.items?.find(row=>row?.uid===this.draft['itemUid']);
    return (item?.equipmentAssignments || []).filter((row):row is NonNullable<typeof row>=>!!row).map(row=>({value:row.uid,label:`${row.equipmentCode} · ${row.effectiveUntil?'Past assignment':'Current assignment'}`}));}
  protected itemChanged():void{const item=this.rental()?.items?.find(row=>row?.uid===this.draft['itemUid']);
    this.draft['assignmentUid']=(item?.equipmentAssignments || []).filter(row=>!!row && !row.effectiveUntil).at(-1)?.uid || '';
    this.draft['operatorUid']=(item?.operatorAssignments || []).filter(row=>!!row && !row.effectiveUntil).at(-1)?.operatorUid || '';}
  protected rootOptions():SelectOption<string>[] {return [{value:'',label:'New group'},...this.days().flatMap(day=>(day.shifts || []).filter((shift):shift is WorkShift=>!!shift && shift.rentalItemUid===this.draft['itemUid'] && !shift.continuationOfUid && shift.type!=='EXTENSION' && !shift.voidedAt)
    .map(shift=>({value:shift.uid,label:`${day.workDate} · ${shift.type} · ${shift.equipmentCode}`})))];}
  protected shiftOptions():SelectOption<string>[] {return [{value:'',label:'No related shift'},...this.days().flatMap(day=>(day.shifts || []).filter((shift):shift is WorkShift=>!!shift && shift.rentalItemUid===this.draft['itemUid'] && !shift.voidedAt)
    .map(shift=>({value:shift.uid,label:`${day.workDate} · ${shift.type} · ${shift.equipmentCode}`})))];}
  protected actionTitle():string{return ({record:'Record work day',add:'Add shift',update:'Correct shift',move:'Move shift',void:'Void shift',close:'Close shift group',notes:'Update day notes',payment:'Confirm field payment'} as Record<WorkAction,string>)[this.action()!] || 'Work action';}
  protected openAction(action:WorkAction,shift:WorkShift|null=null):void{this.action.set(action);this.actionShift.set(shift);this.actionError.set(null);
    const itemUid=shift?.rentalItemUid || this.itemOptions()[0]?.value || '';
    const now=new Date(),today=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    this.draft={date:action==='record'?today:this.selectedDay()?.workDate || today,
      itemUid,assignmentUid:shift?.equipmentAssignmentUid || '',operatorUid:shift?.operatorUid || '',type:shift?.type || 'DAY',
      actualMinutes:String(shift?.actualMinutes ?? ''),expectedMinutes:String(shift?.expectedMinutes ?? ''),
      continuationUid:shift?.continuationOfUid || '',relatedShiftUid:'',reason:'',notes:this.selectedDay()?.notes || '',paymentStatus:'UNKNOWN'};
    if(!shift)this.itemChanged();this.actionVisible.set(true);}
  protected async closeAction():Promise<void>{if(this.saving())return;
    if(this.draft['reason'] || this.draft['actualMinutes']){const leave=await this.confirm.ask({title:'Close this work action?',message:'Unsubmitted entries will be lost.',confirmLabel:'Close'});if(!leave)return;}
    this.actionVisible.set(false);}
  private validate():string|null{const a=this.action(),d=this.draft;
    if(a==='record' && !d['date'])return 'Choose a work date.';
    if(['record','add','update'].includes(a || '')){
      if(!d['itemUid'] || !d['assignmentUid'] || !d['operatorUid'])return 'Choose an item, its equipment assignment, and an operator.';
      if(!/^\d+$/.test(d['actualMinutes']) || Number(d['actualMinutes'])<0)return 'Actual minutes must be a nonnegative whole number.';
      if(d['type']!=='EXTENSION' && !d['continuationUid'] && (!/^\d+$/.test(d['expectedMinutes']) || Number(d['expectedMinutes'])<1 || Number(d['expectedMinutes'])>480))return 'Expected minutes must be 1–480 for a root day or night shift.';
    }
    if(['move','void','close'].includes(a || '') && !d['reason']?.trim())return 'Enter a reason.';
    if(a==='update' && !d['reason']?.trim())return 'Enter a correction reason.';
    if(a==='payment' && !d['operatorUid'])return 'Choose the operator whose payment was confirmed.';
    return null;}
  protected async saveAction():Promise<void>{const rental=this.rental(),day=this.selectedDay(),shift=this.actionShift(),a=this.action();if(!rental || !a || this.saving())return;
    const invalid=this.validate();if(invalid){this.actionError.set(invalid);return;}const d=this.draft,rev=rental.billingRevision;
    const shiftInput:Record<string,unknown>={rentalItemUid:d['itemUid'],equipmentAssignmentUid:d['assignmentUid'],operatorUid:d['operatorUid'],type:d['type'],actualMinutes:Number(d['actualMinutes'])};
    if(d['type']!=='EXTENSION'){if(d['continuationUid'])shiftInput['continuationOfUid']=d['continuationUid'];else shiftInput['expectedMinutes']=Number(d['expectedMinutes']);}
    if(d['type']==='EXTENSION' && d['relatedShiftUid'])shiftInput['relatedShiftUid']=d['relatedShiftUid'];
    this.saving.set(true);this.actionError.set(null);
    try{switch(a){
      case 'record':await this.api.command('recordWorkDay','RecordWorkDayInput',{rentalUid:rental.uid,workDate:d['date'],notes:d['notes'],expectedBillingRevision:rev,shifts:[shiftInput]},'uid');break;
      case 'add':await this.api.command('addWorkShift','AddWorkShiftInput',{...shiftInput,workDayUid:day!.uid,expectedBillingRevision:rev},SHIFT_FIELDS);break;
      case 'update':await this.api.command('updateWorkShift','UpdateWorkShiftInput',{...shiftInput,uid:shift!.uid,expectedVersion:shift!.version,expectedBillingRevision:rev,reason:d['reason']},SHIFT_FIELDS);break;
      case 'move':await this.api.command('moveWorkShift','MoveWorkShiftInput',{uid:shift!.uid,expectedVersion:shift!.version,expectedBillingRevision:rev,targetWorkDate:d['date'],reason:d['reason']},SHIFT_FIELDS);break;
      case 'void':await this.api.command('voidWorkShift','ShiftCommandInput',{uid:shift!.uid,expectedVersion:shift!.version,expectedBillingRevision:rev,reason:d['reason']},SHIFT_FIELDS);break;
      case 'close':await this.api.command('closeShiftGroup','CloseShiftGroupInput',{uid:shift!.uid,expectedVersion:shift!.version,expectedBillingRevision:rev,closureReason:d['reason']},SHIFT_FIELDS);break;
      case 'notes':await this.api.commandArgs('updateWorkDay','$uid: UUID!, $expectedVersion: Int!, $expectedBillingRevision: Int!, $notes: String',
        'uid: $uid, expectedVersion: $expectedVersion, expectedBillingRevision: $expectedBillingRevision, notes: $notes',
        {uid:day!.uid,expectedVersion:day!.version,expectedBillingRevision:rev,notes:d['notes']},'uid');break;
      case 'payment':await this.api.command('confirmFieldOperatorPayment','ConfirmFieldOperatorPaymentInput',
        {workDayUid:day!.uid,operatorUid:d['operatorUid'],status:d['paymentStatus'],notes:d['notes']},'uid');break;
    }
      this.actionVisible.set(false);await this.refresh();this.message.set(`${this.actionTitle()} saved. Billing and work status have been refreshed.`);
    }catch(error){this.actionError.set((error as Error).message);}finally{this.saving.set(false);}}
}
