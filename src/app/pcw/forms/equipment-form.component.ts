import {ChangeDetectionStrategy,Component,computed,effect,input,output,signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {AbstractControl,FormControl,FormGroup,ReactiveFormsModule,Validators} from '@angular/forms';
import {InputComponent,SelectComponent,TextareaComponent} from '../../shared/ui/forms/forms.components';
import {ButtonComponent} from '../../shared/ui/actions/actions.components';
import {ValidationSummaryComponent,ValidationIssue,focusFirstInvalid,focusFormField} from '../../shared/ui/forms/validation-summary.component';
import {Currency,EquipmentInput} from '../interfaces';
import {EquipmentDraft} from '../../store/entities/equipment/equipment.model';

/** Register form composition. The host supplies state and handles the emitted intent. */
@Component({
  selector:'pcw-equipment-form',standalone:true,
  imports:[ReactiveFormsModule,InputComponent,SelectComponent,TextareaComponent,ButtonComponent,ValidationSummaryComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <form #nativeForm [formGroup]="form" (ngSubmit)="submit(nativeForm)" novalidate [attr.aria-busy]="busy()">
      <p class="hint">Fields marked * are required.</p>
      @if(issues().length) { <pcw-validation-summary [issues]="issues()" (focusField)="focus(nativeForm,$event)"/> }
      @if(serverError()) { <p class="server-error" role="alert">{{ serverError() }}</p> }
      @if(readonly()) { <p class="hint">View access · Fields cannot be edited.</p> }
      <div class="fields">
        <ea-input data-field="code" label="Equipment code" formControlName="code" [required]="true" [readonly]="readonly()" [error]="error('code')"/>
        <ea-input data-field="name" label="Equipment name" formControlName="name" [required]="true" [readonly]="readonly()" [error]="error('name')"/>
        <ea-input data-field="dailyRate" label="Daily rate" formControlName="dailyRate" type="text" [required]="true" hint="Enter the exact amount using the selected currency’s precision."
          [readonly]="readonly()" [error]="error('dailyRate')"/>
        <ea-select data-field="currency" label="Currency" formControlName="currency" [options]="currencyOptions()"
          [searchable]="true" [required]="true" [loading]="currenciesLoading()" placeholder="Choose a currency"
          [readonly]="readonly() || currenciesLoading()" [error]="error('currency')"/>
      </div>
      <ea-textarea label="Description (optional)" formControlName="description" [readonly]="readonly()"/>
      @if(!readonly()) { <div class="actions">
        <ea-button type="submit" [busy]="busy()" [disabled]="currenciesLoading() || saveDisabled()">{{ submitLabel() }}</ea-button>
        @if(showCancel()) { <ea-button variant="secondary" [disabled]="busy()" (pressed)="cancelled.emit()">Cancel</ea-button> }
      </div> }
    </form>
  `,
  styles:[`
    :host { display:block; max-width:960px; } form { display:grid; gap:24px; } .fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
    .hint { color:var(--color-text-secondary); margin:0; } .server-error { color:var(--color-danger); margin:0; }
    .actions { display:flex; gap:8px; } @media(max-width:767px) { .fields { grid-template-columns:minmax(0,1fr); } }
  `],
})
export class EquipmentFormComponent {
  readonly initialValue=input<EquipmentInput | null>(null); readonly readonly=input(false); readonly busy=input(false);
  readonly currencies=input<Currency[]>([]); readonly currenciesLoading=input(false); readonly showCancel=input(false);
  readonly saveDisabled=input(false);
  readonly cancelled=output<void>();
  readonly serverError=input<string | null>(null); readonly submitLabel=input('Prepare equipment payload');
  readonly submitted=output<EquipmentDraft>(); readonly attempted=signal(false);
  readonly form=new FormGroup({
    code:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/\S/),Validators.maxLength(60)]}),
    name:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/\S/),Validators.maxLength(200)]}),
    dailyRate:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/^\d{1,16}(\.\d{1,2})?$/)]}),
    currency:new FormControl<Currency | null>(null,{validators:[Validators.required,control=>control.value && !control.value.active ? {inactive:true} : null]}),
    description:new FormControl('',{nonNullable:true}),
  });
  readonly currencyOptions=computed(()=>this.currencies().filter(currency=>currency.active || currency.code===this.initialValue()?.currency)
    .map(currency=>({value:currency,label:`${currency.code} — ${currency.name}`,note:currency.active?undefined:'Inactive',disabled:!currency.active})));
  constructor() {
    this.form.controls.dailyRate.addValidators(control=>{
      const precision=this.form.controls.currency.value?.decimalPlaces;
      const fraction=String(control.value).trim().split('.')[1] || '';
      return precision !== undefined && /[1-9]/.test(fraction.slice(precision)) ? {currencyPrecision:true} : null;
    });
    this.form.controls.currency.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(()=>this.form.controls.dailyRate.updateValueAndValidity({emitEvent:false}));
    effect(()=>this.busy() ? this.form.disable({emitEvent:false}) : this.form.enable({emitEvent:false}));
    effect(()=>{
      const value=this.initialValue();
      this.form.reset({code:value?.code || '',name:value?.name || '',dailyRate:value?.dailyRate || '',currency:null,description:value?.description || ''});
      this.attempted.set(false);
    });
    effect(()=>{
      const currencies=this.currencies();
      const initialCurrency=this.initialValue()?.currency;
      const control=this.form.controls.currency;
      const code=control.dirty ? control.value?.code : initialCurrency;
      control.setValue(currencies.find(currency=>currency.code===code) || null,{emitEvent:false});
      this.form.controls.dailyRate.updateValueAndValidity({emitEvent:false});
    });
  }
  isDirty():boolean { return this.form.dirty; }
  error(key:keyof typeof this.form.controls):string | null {
    const control:AbstractControl=this.form.controls[key]; if(!control.invalid || !(control.touched || this.attempted()))return null;
    if (control.hasError('currencyPrecision')) return `Use at most ${this.form.controls.currency.value?.decimalPlaces} decimal places for this currency.`;
    return key==='dailyRate'?'Enter a nonnegative rate with up to sixteen whole-number digits and two decimal places.':key==='currency'?'Select an active currency from the catalogue.':'Enter a valid equipment '+key+'.';
  }
  issues():ValidationIssue[] {
    return (Object.keys(this.form.controls) as Array<keyof typeof this.form.controls>).flatMap(key=>{const message=this.error(key); return message?[{key,message}]:[];});
  }
  focus=focusFormField;
  submit(nativeForm:HTMLElement):void {
    if(this.readonly() || this.busy() || this.currenciesLoading() || this.saveDisabled())return;
    this.attempted.set(true); this.form.markAllAsTouched();
    if(this.form.invalid) { focusFirstInvalid(nativeForm); return; }
    const value=this.form.getRawValue();
    this.submitted.emit({...value,currency:value.currency!,code:value.code.trim(),name:value.name.trim(),dailyRate:value.dailyRate.trim(),description:value.description.trim()});
  }
}
