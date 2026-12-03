import {TestBed} from '@angular/core/testing';
import {EquipmentFormComponent} from './equipment-form.component';
import {RentalItemsFormComponent} from './rental-items-form.component';
import {PREVIEW_CURRENCIES,PREVIEW_EQUIPMENT,PREVIEW_CUSTOMERS,PREVIEW_OPERATORS} from '../../../modules/development/component-fixtures';

describe('Equipment form intent',()=>{
  it('validates without losing entered values and emits only valid typed data',()=>{
    const fixture=TestBed.createComponent(EquipmentFormComponent);fixture.componentRef.setInput('currencies',PREVIEW_CURRENCIES);fixture.detectChanges();const component=fixture.componentInstance;
    const submit=jasmine.createSpy();component.submitted.subscribe(submit);component.form.controls.code.setValue('EXC-014');
    component.submit(fixture.nativeElement.querySelector('form'));expect(submit).not.toHaveBeenCalled();expect(component.form.controls.code.value).toBe('EXC-014');
    component.form.setValue({code:' EXC-014 ',name:' Excavator ',dailyRate:'1234567890.12',currency:PREVIEW_CURRENCIES[0],description:''});
    component.submit(fixture.nativeElement.querySelector('form'));
    expect(submit).toHaveBeenCalledOnceWith({code:'EXC-014',name:'Excavator',dailyRate:'1234567890.12',currency:PREVIEW_CURRENCIES[0],description:''});
  });
  it('readonly and busy states do not emit write intents',()=>{
    const fixture=TestBed.createComponent(EquipmentFormComponent);fixture.detectChanges();const submit=jasmine.createSpy();fixture.componentInstance.submitted.subscribe(submit);
    fixture.componentRef.setInput('readonly',true);fixture.detectChanges();fixture.componentInstance.submit(fixture.nativeElement.querySelector('form'));
    expect(fixture.nativeElement.querySelector('button[type=submit]')).toBeNull();expect(submit).not.toHaveBeenCalled();
    fixture.componentRef.setInput('readonly',false);fixture.componentRef.setInput('busy',true);fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input').disabled).toBeTrue();expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBeTrue();
  });
  it('focuses the first invalid field after validation',async()=>{
    const fixture=TestBed.createComponent(EquipmentFormComponent);fixture.detectChanges();document.body.appendChild(fixture.nativeElement);
    fixture.componentInstance.submit(fixture.nativeElement.querySelector('form'));fixture.detectChanges();
    await new Promise(resolve=>requestAnimationFrame(resolve));
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('input'));
  });
});
describe('Multi-item form identity and payload',()=>{
  function setup() {
    const fixture=TestBed.createComponent(RentalItemsFormComponent);
    fixture.componentRef.setInput('customers',PREVIEW_CUSTOMERS);fixture.componentRef.setInput('operators',PREVIEW_OPERATORS);
    fixture.componentRef.setInput('equipmentChoices',PREVIEW_EQUIPMENT);fixture.detectChanges();return fixture;
  }
  it('keeps stable row/error identity and values when an earlier item is removed',()=>{
    const fixture=setup(), component=fixture.componentInstance;component.addItem();
    const [first,second]=component.draftItems();second.form.controls.equipmentUid.setValue('demo-equipment-02');component.removeItem(first.key);
    expect(component.draftItems()[0]).toBe(second);expect(component.draftItems()[0].key).toBe(second.key);expect(second.form.controls.equipmentUid.value).toBe('demo-equipment-02');
  });
  it('emits create input without copied rate or persistence claim',()=>{
    const fixture=setup(),component=fixture.componentInstance,submit=jasmine.createSpy();component.submitted.subscribe(submit);
    component.form.patchValue({customerUid:'demo-customer-01',startDate:'2026-10-11',operatorPaymentMode:'OFFICE_COLLECTION',notes:'preview'});
    component.draftItems()[0].form.setValue({equipmentUid:'demo-equipment-01',operatorUid:'demo-operator-01',startDate:''});
    component.submit(fixture.nativeElement.querySelector('form'));
    expect(submit).toHaveBeenCalledOnceWith({customerUid:'demo-customer-01',startDate:'2026-10-11',operatorPaymentMode:'OFFICE_COLLECTION',notes:'preview',items:[{equipmentUid:'demo-equipment-01',operatorUid:'demo-operator-01'}]});
  });
  it('blocks duplicate and supplied-unavailable equipment while retaining values',()=>{
    const fixture=setup(),component=fixture.componentInstance,submit=jasmine.createSpy();component.submitted.subscribe(submit);
    fixture.componentRef.setInput('unavailableEquipment',{'demo-equipment-03':'Under repair'});
    component.form.patchValue({customerUid:'demo-customer-01',startDate:'2026-10-11'});
    component.draftItems()[0].form.setValue({equipmentUid:'demo-equipment-03',operatorUid:'demo-operator-01',startDate:''});
    component.submit(fixture.nativeElement.querySelector('form'));expect(submit).not.toHaveBeenCalled();expect(component.draftItems()[0].form.controls.equipmentUid.value).toBe('demo-equipment-03');
    component.draftItems()[0].form.controls.equipmentUid.setValue('demo-equipment-01');component.addItem();
    component.draftItems()[1].form.setValue({equipmentUid:'demo-equipment-01',operatorUid:'demo-operator-02',startDate:''});
    component.submit(fixture.nativeElement.querySelector('form'));expect(submit).not.toHaveBeenCalled();expect(component.issues().some(issue=>issue.message.includes('already selected'))).toBeTrue();
  });
  it('rejects invalid business dates and a date preceding the rental',()=>{
    const fixture=setup(),component=fixture.componentInstance;component.form.controls.startDate.setValue('2026-02-30');expect(component.form.controls.startDate.invalid).toBeTrue();
    component.form.controls.startDate.setValue('2026-10-11');component.draftItems()[0].form.controls.startDate.setValue('2026-10-10');component.attempted.set(true);
    expect(component.itemError(component.draftItems()[0],'startDate')).toContain('precede');
  });
  it('never allows an empty item list to produce a payload',()=>{
    const fixture=setup(),component=fixture.componentInstance,submit=jasmine.createSpy();component.submitted.subscribe(submit);
    component.form.patchValue({customerUid:'demo-customer-01',startDate:'2026-10-11'});component.removeItem(component.draftItems()[0].key);
    component.submit(fixture.nativeElement.querySelector('form'));expect(submit).not.toHaveBeenCalled();expect(component.issues().some(issue=>issue.key==='items')).toBeTrue();
  });
});
