import {ChangeDetectionStrategy,Component,effect,input,output,signal} from '@angular/core';
import {AbstractControl,FormArray,FormControl,FormGroup,ReactiveFormsModule,Validators} from '@angular/forms';
import {InputComponent,SelectComponent,SelectOption,TextareaComponent} from '../../shared/ui/forms/forms.components';
import {ButtonComponent} from '../../shared/ui/actions/actions.components';
import {MoneyComponent} from '../../shared/ui/core/presentation.components';
import {ValidationSummaryComponent,ValidationIssue,focusFirstInvalid,focusFormField} from '../../shared/ui/forms/validation-summary.component';
import {CreateRentalInput,Equipment,OperatorPaymentMode} from '../interfaces';
interface ItemControls { equipmentUid:FormControl<string>; operatorUid:FormControl<string>; startDate:FormControl<string>; }
interface DraftItem { key:string; form:FormGroup<ItemControls>; }
const dateValidator=(control:AbstractControl)=>{
  const value=String(control.value || '');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return {date:true};
  const parsed=new Date(value+'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10)===value ? null : {date:true};
};

/** Phase-0 composition, not a persisted rental screen. Choices and rates are supplied by the host. */
@Component({
  selector:'pcw-rental-items-form',standalone:true,
  imports:[ReactiveFormsModule,InputComponent,SelectComponent,TextareaComponent,ButtonComponent,MoneyComponent,ValidationSummaryComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <form #nativeForm [formGroup]="form" (ngSubmit)="submit(nativeForm)" novalidate [attr.aria-busy]="busy()">
      <p class="hint">Fields marked * are required.</p>
      @if(issues().length) { <pcw-validation-summary [issues]="issues()" (focusField)="focus(nativeForm,$event)"/> }
      @if(serverError()) { <p class="error" role="alert">{{ serverError() }}</p> }
      @if(readonly()) { <p class="hint">View access · Operational actions are omitted.</p> }
      <div class="fields">
        <ea-select data-field="customerUid" label="Customer" formControlName="customerUid" [options]="customers()" [searchable]="true" [required]="true"
          [readonly]="readonly()" [error]="headerError('customerUid')" (searchChange)="customerSearch.emit($event)"/>
        <ea-input data-field="startDate" label="Rental start date" type="date" formControlName="startDate" [required]="true"
          [readonly]="readonly()" [error]="headerError('startDate')"/>
        <ea-select data-field="operatorPaymentMode" label="Operator payment arrangement" formControlName="operatorPaymentMode" [options]="paymentModes"
          [readonly]="readonly()" [required]="true"/>
      </div>
      <section data-field="items"><h2>Equipment items</h2><p class="hint">Rates are supplied metadata, not negotiated amounts. Each item keeps its own operator and start date.</p>
        @for(item of draftItems();track item.key;let i=$index) {
          <div class="item" [formGroup]="item.form">
            <div class="item-heading"><h3>Item {{ i + 1 }}</h3>
              @if(!readonly()) { <ea-button variant="ghost" [disabled]="busy()" (pressed)="removeItem(item.key)">Remove item {{ i+1 }}</ea-button> }
            </div>
            <div class="fields">
              <ea-select [attr.data-field]="item.key + '-equipmentUid'" label="Equipment" formControlName="equipmentUid"
                [options]="equipmentOptions(item)" [searchable]="true" [required]="true" [readonly]="readonly()"
                [error]="itemError(item,'equipmentUid')" (searchChange)="equipmentSearch.emit($event)"/>
              <div class="rate"><span>Daily rate (read-only)</span><pcw-money [value]="equipment(item.form.controls.equipmentUid.value)?.dailyRate ?? null"
                [currency]="equipment(item.form.controls.equipmentUid.value)?.currency || ''"/></div>
              <ea-select [attr.data-field]="item.key + '-operatorUid'" label="Operator" formControlName="operatorUid" [options]="operators()" [required]="true"
                [readonly]="readonly()" [error]="itemError(item,'operatorUid')"/>
              <ea-input [attr.data-field]="item.key + '-startDate'" label="Item start date (optional)" type="date" formControlName="startDate" hint="Leave empty to use the rental start date."
                [readonly]="readonly()" [error]="itemError(item,'startDate')"/>
            </div>
          </div>
        } @empty { <p [class.error]="attempted()">Add at least one equipment item.</p> }
        @if(!readonly()) { <ea-button variant="secondary" [disabled]="busy()" (pressed)="addItem()">Add equipment item</ea-button> }
      </section>
      <ea-textarea label="Notes (optional)" formControlName="notes" [readonly]="readonly()"/>
      @if(!readonly()) { <ea-button type="submit" [busy]="busy()">{{ submitLabel() }}</ea-button> }
    </form>
  `,
  styles:[`
    :host { display:block; max-width:960px; } form { display:grid; gap:24px; } .fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
    h2 { font-size:18px; line-height:26px; font-weight:600; margin:0; } h3 { font-size:16px; line-height:24px; font-weight:600; margin:0; }
    .hint { color:var(--color-text-secondary); margin:8px 0 16px; font-size:14px; } .error { color:var(--color-danger); }
    .item { border-top:1px solid var(--color-border); padding:16px 0 24px; } .item-heading { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-bottom:16px; }
    .rate { display:flex; flex-direction:column; gap:8px; font-size:14px; font-weight:500; } pcw-money { font-size:16px; font-weight:400; padding:12px 0; }
    @media(max-width:767px) { .fields { grid-template-columns:minmax(0,1fr); } }
  `],
})
export class RentalItemsFormComponent {
  readonly customers=input<SelectOption<string>[]>([]); readonly operators=input<SelectOption<string>[]>([]);
  readonly equipmentChoices=input<Equipment[]>([]); readonly unavailableEquipment=input<Record<string,string>>({});
  readonly readonly=input(false); readonly busy=input(false); readonly serverError=input<string | null>(null);
  readonly submitLabel=input('Prepare rental payload'); readonly submitted=output<CreateRentalInput>();
  readonly customerSearch=output<string>(); readonly equipmentSearch=output<string>();
  readonly attempted=signal(false); readonly draftItems=signal<DraftItem[]>([]); private nextKey=0;
  readonly paymentModes:SelectOption<OperatorPaymentMode>[]=[{value:'FIELD_DIRECT',label:'Customer pays in field'},{value:'OFFICE_COLLECTION',label:'Company collects'}];
  readonly form=new FormGroup({
    customerUid:new FormControl('',{nonNullable:true,validators:Validators.required}),
    startDate:new FormControl('',{nonNullable:true,validators:[Validators.required,dateValidator]}),
    operatorPaymentMode:new FormControl<OperatorPaymentMode>('FIELD_DIRECT',{nonNullable:true,validators:Validators.required}),
    notes:new FormControl('',{nonNullable:true}),
    items:new FormArray<FormGroup<ItemControls>>([],{validators:Validators.minLength(1)}),
  });
  constructor() { this.addItem(); this.form.markAsPristine(); effect(()=>this.busy() ? this.form.disable({emitEvent:false}) : this.form.enable({emitEvent:false})); }
  isDirty():boolean { return this.form.dirty; }
  reset():void {
    this.form.controls.items.clear({emitEvent:false});
    this.draftItems.set([]);
    this.form.reset({customerUid:'',startDate:'',operatorPaymentMode:'FIELD_DIRECT',notes:''},{emitEvent:false});
    this.addItem(true);
    this.attempted.set(false);
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }
  addItem(force=false):void {
    if(!force && (this.readonly() || this.busy()))return;
    const item:DraftItem={key:'draft-item-'+(++this.nextKey),form:new FormGroup({
      equipmentUid:new FormControl('',{nonNullable:true,validators:Validators.required}),
      operatorUid:new FormControl('',{nonNullable:true,validators:Validators.required}),
      startDate:new FormControl('',{nonNullable:true,validators:control=>control.value?dateValidator(control):null}),
    })};
    this.form.controls.items.push(item.form); this.draftItems.update(items=>[...items,item]); this.form.markAsDirty();
  }
  removeItem(key:string):void {
    if(this.readonly() || this.busy())return;
    const index=this.draftItems().findIndex(item=>item.key===key); if(index<0)return;
    this.form.controls.items.removeAt(index); this.draftItems.update(items=>items.filter(item=>item.key!==key)); this.form.markAsDirty();
  }
  equipment(uid:string):Equipment | undefined { return this.equipmentChoices().find(item=>item.uid===uid); }
  equipmentOptions(item:DraftItem):SelectOption<string>[] {
    const used=this.draftItems().filter(other=>other.key!==item.key).map(other=>other.form.controls.equipmentUid.value);
    return this.equipmentChoices().map(equipment=>{
      const reason=this.unavailableEquipment()[equipment.uid] || (used.includes(equipment.uid)?'Already selected':'');
      return {value:equipment.uid,label:equipment.code+' · '+equipment.name,note:reason,disabled:!!reason};
    });
  }
  headerError(key:'customerUid' | 'startDate'):string | null {
    const control=this.form.controls[key]; if(!control.invalid || !(control.touched || this.attempted()))return null;
    return key==='startDate'?'Enter a valid rental start date.':'Choose a customer.';
  }
  itemError(item:DraftItem,key:keyof ItemControls):string | null {
    const control=item.form.controls[key];
    if(!(control.touched || this.attempted()))return null;
    if(control.invalid)return key==='equipmentUid'?'Choose equipment.':key==='operatorUid'?'Choose an operator.':'Enter a valid item start date.';
    if(key==='equipmentUid' && this.equipmentOptions(item).find(option=>option.value===control.value)?.disabled)return 'Choose available equipment that is not already selected.';
    if(key==='startDate' && control.value && control.value < this.form.controls.startDate.value)return 'Item start date cannot precede the rental start date.';
    return null;
  }
  issues():ValidationIssue[] {
    if(!this.attempted())return [];
    const issues:ValidationIssue[]=[];
    for(const key of ['customerUid','startDate'] as const) { const message=this.headerError(key); if(message)issues.push({key,message}); }
    if(!this.customers().some(option=>option.value===this.form.controls.customerUid.value && !option.disabled) && !issues.some(issue=>issue.key==='customerUid'))issues.push({key:'customerUid',message:'Choose a supplied, available customer.'});
    for(const item of this.draftItems())for(const key of ['equipmentUid','operatorUid','startDate'] as const) {
      let message=this.itemError(item,key);
      if(!message && key==='equipmentUid' && !this.equipment(item.form.controls.equipmentUid.value))message='Choose supplied equipment.';
      if(!message && key==='operatorUid' && !this.operators().some(option=>option.value===item.form.controls.operatorUid.value && !option.disabled))message='Choose a supplied, available operator.';
      if(message)issues.push({key:item.key+'-'+key,message});
    }
    if(!this.draftItems().length)issues.push({key:'items',message:'Add at least one equipment item.'});
    return issues;
  }
  focus=focusFormField;
  submit(nativeForm:HTMLElement):void {
    if(this.readonly() || this.busy())return;
    this.attempted.set(true); this.form.markAllAsTouched();
    if(this.form.invalid || this.issues().length) {
      focusFirstInvalid(nativeForm); const first=this.issues()[0]; if(first)requestAnimationFrame(()=>this.focus(nativeForm,first.key)); return;
    }
    const value=this.form.getRawValue();
    this.submitted.emit({customerUid:value.customerUid,startDate:value.startDate,operatorPaymentMode:value.operatorPaymentMode,
      notes:value.notes.trim(),items:value.items.map(item=>({equipmentUid:item.equipmentUid,operatorUid:item.operatorUid,...(item.startDate?{startDate:item.startDate}:{})}))});
  }
}
