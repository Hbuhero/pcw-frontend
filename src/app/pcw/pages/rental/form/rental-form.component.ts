import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormsModule, ReactiveFormsModule, FormControl, FormGroup, Validators} from '@angular/forms';
import {DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {InputComponent, SelectComponent, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {RentalService} from '../../../data/rental.service';
import {CreateRentalDraft, RentalCustomerChoice, RentalEquipmentChoice, RentalPaymentMode, RentalPeriodType} from '../../../../store/entities/rental/rental.model';

interface SelectedEquipment {uid:string;rateVersion:number;referenceDailyRate:number|null;reviewedRate:string|null;reviewedCurrency:string;}

@Component({
  selector:'pcw-rental-form',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,ReactiveFormsModule,DialogComponent,ModalHeaderComponent,InputComponent,SelectComponent,TextareaComponent],
  templateUrl:'./rental-form.component.html',styleUrl:'./rental-form.component.scss',
})
export class RentalFormComponent {
  protected readonly repository=inject(RentalService);
  readonly open=input(false);readonly busy=input(false);readonly error=input<string|null>(null);
  readonly customers=input<RentalCustomerChoice[]>([]);readonly equipment=input<RentalEquipmentChoice[]>([]);
  readonly customerOptions=computed(()=>this.customers().map(row=>({value:row.uid,label:row.name})));
  readonly cancel=output<void>();readonly submitted=output<CreateRentalDraft>();
  readonly customerCreated=output<{name:string;phone:string;email:string}>();
  readonly selected=signal<SelectedEquipment[]>([]);readonly candidateUid=signal('');
  readonly currencies=computed(()=>this.repository.currencies().map(row=>({value:row.code,label:row.code+' · '+row.name})));
  readonly currencyCode=signal('');
  readonly addingCustomer=signal(false);readonly customerName=signal('');readonly customerPhone=signal('');readonly customerEmail=signal('');
  readonly customerError=signal<string|null>(null);readonly selectionError=signal<string|null>(null);
  readonly attempted=signal(false);readonly tick=signal(0);
  private idempotencyKey=crypto.randomUUID();

  readonly form=new FormGroup({
    customerUid:new FormControl('',{nonNullable:true,validators:Validators.required}),
    siteName:new FormControl('',{nonNullable:true,validators:Validators.required}),
    siteAddress:new FormControl('',{nonNullable:true}),
    startDate:new FormControl('',{nonNullable:true,validators:Validators.required}),
    endDate:new FormControl('',{nonNullable:true}),
    paymentMode:new FormControl<RentalPaymentMode>('THROUGH_COMPANY',{nonNullable:true}),
    notes:new FormControl('',{nonNullable:true}),
  });
  /** Every rental is open-ended; the planned end date is an optional note. */
  readonly periodType=computed<RentalPeriodType>(()=>'OPEN_ENDED');
  readonly startDate=computed(()=>{this.tick();return this.form.controls.startDate.value;});
  readonly endDate=computed(()=>{this.tick();return this.form.controls.endDate.value;});
  readonly customerLabel=computed(()=>{this.tick();return this.customers().find(row=>row.uid===this.form.controls.customerUid.value)?.name || 'Choose a customer';});
  readonly siteLabel=computed(()=>{this.tick();return this.form.controls.siteName.value.trim() || 'Add a site name';});
  readonly paymentLabel=computed(()=>{this.tick();return this.form.controls.paymentMode.value==='PAID_ON_SITE'?'Paid on site':'Through company';});
  readonly choices=computed(()=>{
    this.tick();const type=this.periodType(),start=this.startDate(),end=null;
    return this.equipment().map(row=>({value:row.uid,label:`${row.code} · ${row.name}`,
      note:this.selected().some(item=>item.uid===row.uid)?'Already selected':this.repository.eligibility(row,type,start,end) || undefined,
      disabled:this.selected().some(item=>item.uid===row.uid)||!!this.repository.eligibility(row,type,start,end)}));
  });
  readonly referenceCurrency=computed(()=>{const codes=new Set(this.selected().map(row=>row.reviewedCurrency || this.currencyCode()));return codes.size===1?[...codes][0]:null;});
  readonly referenceTotal=computed(()=>{
    if(!this.selected().length || !this.referenceCurrency())return null;
    const rates=this.selected().map(row=>row.referenceDailyRate);
    return rates.some(rate=>rate===null)?null:rates.reduce<number>((total,rate)=>total+(rate || 0),0);
  });
  readonly missingRate=computed(()=>this.selected().some(row=>row.referenceDailyRate===null));
  readonly selectedRows=computed(()=>this.selected().map(row=>{
    const equipment=this.equipment().find(candidate=>candidate.uid===row.uid);
    const reason=equipment?this.repository.eligibility(equipment,this.periodType(),this.startDate(),null):'Equipment no longer listed';
    return {...row,equipment,reason,rateChanged:!!equipment && equipment.catalogueRate!==row.reviewedRate || !!equipment && equipment.currency!==row.reviewedCurrency};
  }));

  constructor(){
    // Hires run until the rental is ended, so a machine must be free from the start onward.
    effect(()=>{const start=this.startDate();if(start)void this.repository.checkAvailability(start,null);});
    effect(()=>{const currencies=this.repository.currencies();if(!this.currencyCode() && currencies.length)this.currencyCode.set(currencies[0].code);});
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(()=>{
      this.tick.update(value=>value+1);this.selectionError.set(null);
    });
  }
  isDirty():boolean{return this.form.dirty || this.selected().length>0 || !!this.customerName().trim();}
  selectCustomer(uid:string):void{
    this.form.controls.customerUid.setValue(uid);this.form.controls.customerUid.markAsDirty();
    this.addingCustomer.set(false);this.customerName.set('');this.customerPhone.set('');this.customerEmail.set('');this.customerError.set(null);
  }
  addCustomer():void{
    if(!this.customerPhone().trim()){this.customerError.set('Enter a customer phone.');return;}
    if(!this.customerName().trim()){this.customerError.set('Enter a customer name.');return;}
    if(this.customerEmail().trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.customerEmail().trim())){this.customerError.set('Enter a valid email address.');return;}
    this.customerCreated.emit({name:this.customerName().trim(),phone:this.customerPhone().trim(),email:this.customerEmail().trim()});
  }
  addEquipment():void{
    const uid=this.candidateUid(),option=this.choices().find(row=>row.value===uid),equipment=this.equipment().find(row=>row.uid===uid);
    if(!equipment || !option || option.disabled){this.selectionError.set(option?.note || 'Choose eligible equipment for this period.');return;}
    this.selected.update(rows=>[...rows,{uid,rateVersion:equipment.rateVersion,referenceDailyRate:equipment.referenceDailyRate,reviewedRate:equipment.catalogueRate ?? null,reviewedCurrency:equipment.currency}]);
    this.candidateUid.set('');this.selectionError.set(null);
  }
  removeEquipment(uid:string):void{this.selected.update(rows=>rows.filter(row=>row.uid!==uid));}
  reviewRate(uid:string):void{
    const equipment=this.equipment().find(row=>row.uid===uid);if(!equipment)return;
    this.selected.update(rows=>rows.map(row=>row.uid===uid?{...row,rateVersion:equipment.rateVersion,referenceDailyRate:equipment.referenceDailyRate,reviewedRate:equipment.catalogueRate ?? null,reviewedCurrency:equipment.currency}:row));
    this.selectionError.set(null);
  }
  money(value:number|null,currency?:string):string{return value===null?'Rate unavailable':`${currency || this.referenceCurrency() || ''} ${new Intl.NumberFormat('en-TZ',{maximumFractionDigits:2}).format(value)}`;}
  date(value:string):string{
    if(!value)return 'Not selected';const parsed=new Date(`${value}T12:00:00+03:00`);
    return Number.isNaN(parsed.getTime())?'Invalid date':new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric'}).format(parsed);
  }
  fieldError(name:'customerUid'|'siteName'|'startDate'|'endDate'):string|null{
    const control=this.form.controls[name];if(!this.attempted() && !control.touched)return null;
    if(!String(control.value ?? '').trim()){
      if(name==='endDate')return null;
      return ({customerUid:'Choose a customer.',siteName:'Enter a site name.',startDate:'Choose a start date.',endDate:'Choose an end date.'})[name];
    }
    if((name==='startDate'||name==='endDate') && !/^\d{4}-\d{2}-\d{2}$/.test(control.value))return 'Enter a valid date.';
    if(name==='endDate' && control.value<this.startDate())return 'End date cannot precede the start date.';
    return null;
  }
  submit():void{
    if(this.busy())return;
    this.attempted.set(true);this.form.markAllAsTouched();
    const fields=(['customerUid','siteName','startDate','endDate'] as const).map(name=>this.fieldError(name)).filter(Boolean);
    if(fields.length){this.focusInvalid();return;}
    if(!this.selected().length){this.selectionError.set('Add at least one equipment item.');this.focusInvalid();return;}
    const invalid=this.selectedRows().find(row=>row.reason || row.rateChanged);
    if(invalid){this.selectionError.set(invalid.reason || `${invalid.equipment?.code}: rate changed. Review the current rate.`);this.focusInvalid();return;}
    const value=this.form.getRawValue();
    this.submitted.emit({currencyCode:this.currencyCode(),customerUid:value.customerUid,siteName:value.siteName,siteAddress:value.siteAddress,
      periodType:'OPEN_ENDED',startDate:value.startDate,endDate:value.endDate || null,
      paymentMode:value.paymentMode,notes:value.notes,
      items:this.selected().map(row=>({equipmentUid:row.uid,rateVersion:0,reviewedDailyRate:row.reviewedRate,reviewedCurrencyCode:row.reviewedCurrency})),idempotencyKey:this.idempotencyKey});
  }
  private focusInvalid():void{requestAnimationFrame(()=>document.querySelector<HTMLElement>('.create-rental-dialog [aria-invalid="true"], .create-rental-dialog .equipment-error')?.focus());}
  reset():void{
    this.form.reset({customerUid:'',siteName:'',siteAddress:'',startDate:'',endDate:'',paymentMode:'THROUGH_COMPANY',notes:''});
    this.form.markAsPristine();this.form.markAsUntouched();this.selected.set([]);this.candidateUid.set('');
    this.addingCustomer.set(false);this.customerName.set('');this.customerPhone.set('');this.customerEmail.set('');
    this.customerError.set(null);this.selectionError.set(null);this.attempted.set(false);this.idempotencyKey=crypto.randomUUID();
  }
}
