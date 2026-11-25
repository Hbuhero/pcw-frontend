import {Component} from '@angular/core';
import {ComponentFixture,TestBed} from '@angular/core/testing';
import {FormControl,ReactiveFormsModule} from '@angular/forms';
import {DataTableComponent,DataRow} from './data/lists.components';
import {InputComponent,SelectComponent} from './forms/forms.components';
import {formatDecimal,formatDuration} from './core/presentation.components';
import {TabsComponent} from './navigation/tabs.component';
import {ButtonComponent} from './actions/actions.components';
import {DialogComponent} from './overlays/overlays.components';

describe('Decimal and duration presentation',()=>{
  it('preserves very large decimal strings without floating-point conversion',()=>expect(formatDecimal('900719925474099312345.67')).toBe('900,719,925,474,099,312,345.67'));
  it('pads precision and removes only zero fractional places',()=>{expect(formatDecimal('1250.5',2)).toBe('1,250.50');expect(formatDecimal('650000.00',0)).toBe('650,000');});
  it('never silently rounds nonzero excess precision',()=>expect(formatDecimal('123.45',0)).toBe('—'));
  it('handles unknown and malformed amounts',()=>{expect(formatDecimal(null)).toBe('—');expect(formatDecimal('NaN')).toBe('—');});
  it('formats actual minutes without billing conversion',()=>{expect(formatDuration(495)).toBe('8h 15m');expect(formatDuration(0)).toBe('0h 00m');expect(formatDuration(-1)).toBe('—');});
});

describe('Data-only table',()=>{
  let fixture:ComponentFixture<DataTableComponent<object>>; let component:DataTableComponent<object>;
  const rows:DataRow[]=[{uid:'one',name:'One',action:{label:'Open'}},{uid:'two',name:'Two',action:{label:'Open'}}];
  beforeEach(()=> {
    TestBed.configureTestingModule({imports:[DataTableComponent]});
    fixture=TestBed.createComponent(DataTableComponent); component=fixture.componentInstance;
    fixture.componentRef.setInput('columns',[{key:'name',label:'Name',sortable:true},{key:'action',label:'Action',type:'action'}]);
    fixture.componentRef.setInput('rows',rows); fixture.componentRef.setInput('clickable',true); fixture.componentRef.setInput('selectable',true); fixture.detectChanges();
  });
  it('uses semantic table and retains DOM identity after reorder',()=>{
    const first=fixture.nativeElement.querySelector('tbody tr');
    fixture.componentRef.setInput('rows',[rows[1],rows[0]]);fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('tbody tr')[1]).toBe(first);
  });
  it('emits toggled sort direction',()=>{
    const emitted:jasmine.Spy=jasmine.createSpy();component.sortChange.subscribe(emitted);
    component.toggleSort('name'); expect(emitted).toHaveBeenCalledWith({key:'name',direction:'asc'});
    fixture.componentRef.setInput('sort',{key:'name',direction:'asc'});component.toggleSort('name');
    expect(emitted).toHaveBeenCalledWith({key:'name',direction:'desc'});
  });
  it('selection never activates a row and preserves off-page IDs',()=>{
    const row=jasmine.createSpy(), selection=jasmine.createSpy();component.rowClick.subscribe(row);component.selectionChange.subscribe(selection);
    fixture.componentRef.setInput('selectedIds',['off-page']);fixture.detectChanges();
    fixture.nativeElement.querySelector('tbody input').click();fixture.detectChanges();
    expect(row).not.toHaveBeenCalled(); expect(selection).toHaveBeenCalledWith(['off-page','one']);
  });
  it('action emits once independently of row activation',()=>{
    const row=jasmine.createSpy(),action=jasmine.createSpy();component.rowClick.subscribe(row);component.rowAction.subscribe(action);
    fixture.nativeElement.querySelector('tbody button').click();
    expect(action).toHaveBeenCalledOnceWith({row:rows[0],key:'action'});expect(row).not.toHaveBeenCalled();
  });
  it('select-all affects only the supplied page',()=>{
    const selected=jasmine.createSpy();component.selectionChange.subscribe(selected);
    fixture.componentRef.setInput('selectedIds',['off-page','one']);component.selectAll(false);
    expect(selected).toHaveBeenCalledWith(['off-page']);
  });
  it('emits one-based paging and disables boundaries',()=>{
    fixture.componentRef.setInput('total',25);fixture.componentRef.setInput('pageSize',10);fixture.detectChanges();
    const buttons=fixture.nativeElement.querySelectorAll('.pagination button'); const page=jasmine.createSpy();component.pageChange.subscribe(page);
    expect(buttons[0].disabled).toBeTrue();buttons[1].click();expect(page).toHaveBeenCalledWith(2);
  });
  it('keeps controls inert during loading and renders reserved rows',()=>{
    fixture.componentRef.setInput('loading',true);fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table').getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelectorAll('.skeleton').length).toBe(4);
    expect(fixture.nativeElement.querySelector('thead input').disabled).toBeTrue();
  });
  it('requires stable identity, never an index',()=>expect(()=>component.identity({name:'No identity'})).toThrowError(/stable/));
  it('offers retry without transport calls',()=>{
    fixture.componentRef.setInput('error','Supplied error');fixture.detectChanges();const retry=jasmine.createSpy();component.retry.subscribe(retry);
    fixture.nativeElement.querySelector('.state button').click();expect(retry).toHaveBeenCalledTimes(1);
  });
});

@Component({
  standalone:true,imports:[ReactiveFormsModule,InputComponent,SelectComponent],
  template:`<ea-input label="Code" [formControl]="code"/><ea-select label="Equipment" [formControl]="equipment"
    [options]="options" [searchable]="true" (searchChange)="search=$event"/>`,
})
class FieldsHost {
  code=new FormControl('EXC-001',{nonNullable:true});equipment=new FormControl('one',{nonNullable:true});search='';
  options=[{value:'one',label:'One'},{value:'two',label:'Two',disabled:true}];
}
describe('Compatible form controls',()=>{
  let fixture:ComponentFixture<FieldsHost>;
  beforeEach(()=>{TestBed.configureTestingModule({imports:[FieldsHost]});fixture=TestBed.createComponent(FieldsHost);fixture.detectChanges();});
  it('binds a visible label to the input and accepts reactive values',()=>{
    const input=fixture.nativeElement.querySelector('ea-input input');
    expect(input.value).toBe('EXC-001');expect(fixture.nativeElement.querySelector('ea-input label').htmlFor).toBe(input.id);
    input.value='EXC-002';input.dispatchEvent(new Event('input'));expect(fixture.componentInstance.code.value).toBe('EXC-002');
  });
  it('propagates form disabled state and touch',()=>{
    fixture.componentInstance.code.disable();fixture.detectChanges();const input=fixture.nativeElement.querySelector('ea-input input');expect(input.disabled).toBeTrue();
    fixture.componentInstance.code.enable();fixture.detectChanges();input.dispatchEvent(new Event('blur'));expect(fixture.componentInstance.code.touched).toBeTrue();
  });
  it('emits entity search without changing selected value',()=>{
    const search=fixture.nativeElement.querySelector('ea-select input');search.value='Two';search.dispatchEvent(new Event('input'));fixture.detectChanges();
    expect(fixture.componentInstance.search).toBe('Two');expect(fixture.componentInstance.equipment.value).toBe('one');
    expect(fixture.nativeElement.querySelector('ea-select select').value).toBe('0');
  });
  it('disabled choices cannot be selected programmatically through the control',()=>{
    const select=fixture.nativeElement.querySelector('select');select.value='1';select.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.equipment.value).toBe('one');
  });
});
describe('Interaction primitives',()=>{
  it('busy buttons retain content and block duplicate activation',()=>{
    const fixture=TestBed.createComponent(ButtonComponent);const pressed=jasmine.createSpy();fixture.componentInstance.pressed.subscribe(pressed);
    fixture.componentRef.setInput('busy',true);fixture.detectChanges();const button=fixture.nativeElement.querySelector('button');button.click();
    expect(button.disabled).toBeTrue();expect(button.getAttribute('aria-busy')).toBe('true');expect(pressed).not.toHaveBeenCalled();
  });
  it('tabs use roving focus and skip disabled tabs',()=>{
    const fixture=TestBed.createComponent(TabsComponent);fixture.componentRef.setInput('active','one');
    fixture.componentRef.setInput('options',[{key:'one',label:'One'},{key:'two',label:'Two',disabled:true},{key:'three',label:'Three'}]);fixture.detectChanges();
    const active=jasmine.createSpy();fixture.componentInstance.activeChange.subscribe(active);
    fixture.nativeElement.querySelector('button').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    expect(active).toHaveBeenCalledWith('three');
  });
  it('dialogs have an accessible name and close intent on Escape',()=>{
    const fixture=TestBed.createComponent(DialogComponent);fixture.componentRef.setInput('open',true);fixture.componentRef.setInput('ariaLabel','Review consequence');fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=dialog]').getAttribute('aria-label')).toBe('Review consequence');
    const close=jasmine.createSpy();fixture.componentInstance.close.subscribe(close);window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));expect(close).toHaveBeenCalled();
  });
  it('returns focus to the opener when a dialog closes',async()=>{
    const opener=document.createElement('button');opener.textContent='Open preview';document.body.appendChild(opener);opener.focus();
    const fixture=TestBed.createComponent(DialogComponent);
    fixture.componentRef.setInput('open',true);fixture.detectChanges();
    fixture.componentRef.setInput('open',false);fixture.detectChanges();
    await Promise.resolve();
    expect(document.activeElement).toBe(opener);
    fixture.destroy();opener.remove();
  });
});
