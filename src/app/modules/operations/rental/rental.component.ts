import {ChangeDetectionStrategy, Component, DestroyRef, ViewChild, computed, effect, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatMenuModule} from '@angular/material/menu';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {InputComponent, SearchFieldComponent, SelectComponent, SelectOption} from '../../../shared/ui/forms/forms.components';
import {TabsComponent} from '../../../shared/ui/navigation/tabs.component';
import {ConfirmService} from '../../../shared/ui/overlays/overlays.components';
import {PcwAccessService} from '../../../services/access.service';
import {RentalPreviewError, RentalService} from '../data/rental.service';
import {CreateRentalDraft, RentalPreview, RentalPeriodType} from '../../../store/entities/rental/rental.model';
import {RentalFormComponent} from './form/rental-form.component';

type RentalTab='all'|'active'|'completed';
interface Filters {tab:RentalTab;search:string;customer:string;type:string;from:string;to:string;page:number;}
const initial:Filters={tab:'all',search:'',customer:'',type:'',from:'',to:'',page:1};
const PAGE_SIZE=6;

@Component({
  selector:'pcw-rental-register',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,RouterLink,MatMenuModule,ButtonComponent,InputComponent,SearchFieldComponent,SelectComponent,TabsComponent,RentalFormComponent],
  templateUrl:'./rental.component.html',styleUrl:'./rental.component.scss',
})
export class RentalComponent {
  protected readonly Math=Math;
  protected readonly access=inject(PcwAccessService);
  protected readonly repository=inject(RentalService);
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly confirm=inject(ConfirmService);
  private readonly destroyRef=inject(DestroyRef);
  @ViewChild(RentalFormComponent) private editor?:RentalFormComponent;
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  protected readonly filters=signal<Filters>({...initial});
  protected readonly createOpen=signal(false);protected readonly creating=signal(false);protected readonly createError=signal<string|null>(null);
  protected readonly notice=signal<string|null>(null);protected readonly loadError=this.repository.error;
  protected readonly loading=this.repository.loading;
  protected readonly tabs=[{key:'all',label:'All rentals'},{key:'active',label:'Active'},{key:'completed',label:'Ended'}];
  protected readonly customerOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'All customers'},...this.repository.customers().map(row=>({value:row.uid,label:row.name}))]);
  protected readonly rows=this.repository.pageRows;
  protected readonly metrics=this.repository.summary;
  protected readonly filtered=this.repository.pageRows;
  protected readonly pageCount=computed(()=>Math.max(1,Math.ceil(this.repository.total()/PAGE_SIZE)));
  protected readonly currentPage=computed(()=>Math.min(this.filters().page,this.pageCount()));
  protected readonly pageRows=this.repository.pageRows;
  protected readonly hasFilters=computed(()=>{const f=this.filters();return !!(f.search||f.customer||f.type||f.from||f.to||f.tab!=='all');});
  private searchTimer:ReturnType<typeof setTimeout>|null=null;

  constructor(){
    void this.repository.ensureLoaded();
    effect(()=>{void this.repository.loadPage(this.filters());});
    const params=this.route.snapshot.queryParamMap;
    const requestedTab=params.get('tab') || params.get('status')?.toLowerCase();
    this.filters.set({tab:requestedTab==='active'||requestedTab==='completed'?requestedTab:'all',
      search:params.get('search')||'',customer:params.get('customer')||'',type:params.get('type')||'',
      from:params.get('from')||'',to:params.get('to')||'',page:Math.max(1,Number(params.get('page'))||1)});
    const open=params.get('open');
    if(open)queueMicrotask(()=>void this.router.navigate([this.prefix+'/rentals',open],{queryParams:this.urlParams()}));
    this.destroyRef.onDestroy(()=>{if(this.searchTimer)clearTimeout(this.searchTimer);});
  }
  protected setTab(value:string):void{if(value==='all'||value==='active'||value==='completed')this.update({tab:value,page:1});}
  protected setSearch(value:string):void{
    this.filters.update(f=>({...f,search:value,page:1}));
    if(this.searchTimer)clearTimeout(this.searchTimer);
    this.searchTimer=setTimeout(()=>this.syncUrl(),300);
  }
  protected setCustomer(value:string):void{this.update({customer:value,page:1});}
  protected setFrom(value:string):void{this.update({from:value,page:1});}
  protected setTo(value:string):void{this.update({to:value,page:1});}
  protected setPage(page:number):void{this.update({page:Math.max(1,Math.min(page,this.pageCount()))});}
  protected reset():void{this.filters.set({...initial});this.syncUrl();}
  private update(part:Partial<Filters>):void{this.filters.update(f=>({...f,...part}));this.syncUrl();}
  private syncUrl():void{void this.router.navigate([],{relativeTo:this.route,queryParams:{...this.urlParams(),status:null,open:null},replaceUrl:true});}
  protected urlParams():Record<string,string|number|null>{const f=this.filters();return {tab:f.tab==='all'?null:f.tab,search:f.search||null,
    customer:f.customer||null,type:f.type||null,from:f.from||null,to:f.to||null,page:f.page===1?null:f.page};}
  protected detailParams(view:'work-logs'|'billing'):Record<string,string|number|null>{return {...this.urlParams(),view};}
  protected date(value:string|null):string{
    if(!value)return 'Ongoing';const parsed=new Date(`${value}T12:00:00+03:00`);
    return Number.isNaN(parsed.getTime())?'Unavailable':new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric'}).format(parsed);
  }
  protected equipmentSummary(row:RentalPreview):string{
    const names=row.items.slice(0,2).map(item=>item.equipmentCode).join(', ');
    return row.items.length>2?`${names} +${row.items.length-2}`:names || 'No equipment';
  }
  protected typeLabel(_type:RentalPeriodType):string{return 'Open-ended';}
  protected workState(row:RentalPreview):string{
    if(row.workLogState==='UNKNOWN')return 'Unavailable';
    if(row.workLogState==='NOT_DUE')return 'Not due';
    if(row.missingEquipmentLogs)return `${row.missingEquipmentLogs} ${row.missingEquipmentLogs===1?'equipment log':'equipment logs'} due`;
    return 'Up to date';
  }
  protected refresh():void{void this.repository.loadPage(this.filters());}
  protected beginCreate():void{this.createError.set(null);this.createOpen.set(true);}
  protected async closeCreate():Promise<void>{
    if(this.creating())return;
    if(this.editor?.isDirty() && !await this.confirm.ask({title:'Discard rental draft?',message:'Your site, dates and equipment selections will be lost.',confirmLabel:'Discard draft'}))return;
    this.createOpen.set(false);this.editor?.reset();this.createError.set(null);
  }
  protected async addCustomer(value:{name:string;phone:string;email:string}):Promise<void>{
    try{const customer=await this.repository.addCustomer(value);this.editor?.selectCustomer(customer.uid);}
    catch(error){this.createError.set((error as Error).message);}
  }
  protected async create(value:CreateRentalDraft):Promise<void>{
    if(this.creating())return;this.creating.set(true);this.createError.set(null);
    try{const row=await this.repository.create(value);this.createOpen.set(false);this.editor?.reset();
      void this.router.navigate([this.prefix+'/rentals',row.uid],{queryParams:this.urlParams()});}
    catch(error){this.createError.set((error as Error).message);}
    finally{this.creating.set(false);}
  }
  protected copyReference(reference:string):void{
    if(!navigator.clipboard){this.notice.set('Clipboard is unavailable in this browser.');return;}
    void navigator.clipboard.writeText(reference).then(()=>this.notice.set(`${reference} copied.`))
      .catch(()=>this.notice.set('Could not copy the reference.'));
  }
  protected async exportCsv():Promise<void>{
    if(!this.access.can('can_view_rentals'))return;
    const fields=['Reference','Customer','Site','Type','Start','End','Equipment','Status','Work log state'];
    const quote=(value:unknown)=>`"${String(value ?? '').replaceAll('"','""')}"`;
    let records:RentalPreview[];try{records=await this.repository.exportRows(this.filters());}catch(error){this.notice.set((error as Error).message);return;}
    const rows=records.map(row=>[row.reference,row.customerName,row.siteName,this.typeLabel(row.periodType),row.startDate,row.endDate||'',
      row.items.map(item=>item.equipmentCode).join('; '),row.status,this.workState(row)]);
    const csv=[fields,...rows].map(row=>row.map(quote).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='rentals.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
}
