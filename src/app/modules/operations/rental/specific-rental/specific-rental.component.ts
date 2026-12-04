import {currentHire, hireChain, HireLink} from '../../../../shared/helpers/hire-chain.helper';
import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatTabsModule} from '@angular/material/tabs';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {RentalActionsComponent} from '../actions/rental-actions.component';
import {RentalService} from '../../../../services/rental.service';
import {WorkLogService} from '../../../../services/work-log.service';
import {AccessService} from '../../../../services/access.service';
import {RentalDetailWorkLog, RentalPreviewItem} from '../../../../store/entities/rental/rental.model';

type DetailTab='equipment'|'work-logs'|'breakdowns'|'billing';
const TABS:DetailTab[]=['equipment','work-logs','breakdowns','billing'];
const PAGE_SIZE=5;

@Component({
  selector:'pcw-specific-rental',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[RouterLink,MatButtonModule,MatFormFieldModule,MatIconModule,MatInputModule,MatSelectModule,MatTabsModule,RentalActionsComponent],
  templateUrl:'./specific-rental.component.html',styleUrl:'./specific-rental.component.scss',
})
export class SpecificRentalComponent {
  protected readonly repository=inject(RentalService);
  protected readonly workLog=inject(WorkLogService);
  protected readonly access=inject(AccessService);
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly query=toSignal(this.route.queryParamMap,{initialValue:this.route.snapshot.queryParamMap});
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  protected readonly uid=computed(()=>this.params().get('id') || '');
  protected readonly row=computed(()=>this.repository.get(this.uid()));
  protected readonly detail=computed(()=>this.repository.detail(this.uid()));
  protected readonly view=computed<DetailTab>(()=>{
    const requested=this.query().get('view');return TABS.includes(requested as DetailTab)?requested as DetailTab:'equipment';
  });
  protected readonly selectedIncidentId=computed(()=>this.query().get('incident'));
  protected readonly selectedLogId=computed(()=>this.query().get('log'));
  protected readonly tabs=TABS.map(key=>({key,label:({equipment:'Equipment','work-logs':'Work Logs',breakdowns:'Breakdowns',billing:'Billing'} as Record<DetailTab,string>)[key]}));
  protected readonly notice=signal<string|null>(null);
  protected readonly backParams=this.returnParams();
  protected readonly logDate=signal('');
  protected readonly logItem=signal('');
  protected readonly logPage=signal(1);
  protected readonly breakdownPage=signal(1);
  protected readonly breakdownPages=computed(()=>Math.max(1,Math.ceil(this.repository.breakdownTotal()/8)));
  protected readonly logItemOptions=computed<SelectOption<string>[]>(()=>[
    {value:'',label:'All rental items'},...(this.row()?.items || []).map(item=>({value:item.uid,label:`${item.equipmentCode} · ${item.equipmentName}`})),
  ]);
  protected readonly filteredLogs=computed(()=>[...(this.detail()?.logs || [])].filter(log=>(!this.logDate() || log.workDate===this.logDate()) &&
    (!this.logItem() || log.itemUid===this.logItem())).sort((a,b)=>b.workDate.localeCompare(a.workDate)));
  protected readonly logPages=computed(()=>Math.max(1,Math.ceil(this.repository.logTotal()/PAGE_SIZE)));
  protected readonly visibleLogs=computed(()=>this.detail()?.logs || []);
  protected readonly completionIssues=computed(()=>this.repository.completionIssues(this.uid()));
  protected readonly rateCurrency=computed(()=>{const codes=new Set((this.row()?.items || []).map(item=>item.currency));return codes.size===1?[...codes][0]:null;});
  protected readonly rateTotal=computed(()=>{
    const items=this.row()?.items || [];
    return this.rateCurrency() && items.length && items.every(item=>item.agreedDailyRate!==null)
      ?items.reduce((sum,item)=>sum+(item.agreedDailyRate || 0),0):null;
  });
  protected readonly hasInterruptedWork=computed(()=>!!this.detail()?.logs.some(log=>log.mode==='INTERRUPTED'));

  constructor(){void this.repository.ensureLoaded();effect(()=>{const uid=this.uid(),page=this.logPage(),date=this.logDate(),item=this.logItem(),selected=this.selectedLogId(),breakdownPage=this.breakdownPage();
    if(selected && page!==1){this.logPage.set(1);return;}
    if(this.access.can('can_view_rentals'))void this.repository.loadOne(uid,page,{...(date?{workDate:date}:{}),...(item?{itemUid:item}:{}),...(selected?{uid:selected}:{})},breakdownPage).catch(()=>{});
  });}
  protected reload():void{void this.repository.loadOne(this.uid(),this.logPage(),{
    ...(this.logDate()?{workDate:this.logDate()}:{}),...(this.logItem()?{itemUid:this.logItem()}:{}),...(this.selectedLogId()?{uid:this.selectedLogId()}:{}),
  },this.breakdownPage()).catch(()=>{});}
  protected hasMoreAssignments(itemUid:string):boolean{
    return (this.workLog.assignmentPages()[itemUid]?.total || 0)>this.workLog.assignments().filter(row=>row.itemUid===itemUid).length;
  }
  protected async moreAssignments(itemUid:string):Promise<void>{
    try{await this.workLog.loadMoreAssignments(itemUid);this.reload();}
    catch(error){this.notice.set((error as Error).message);}
  }
  protected setView(key:string):void{
    if(!TABS.includes(key as DetailTab))return;
    void this.router.navigate([],{relativeTo:this.route,queryParams:{view:key==='equipment'?null:key,incident:null},queryParamsHandling:'merge'});
  }
  protected showWork():void{
    void this.router.navigate([this.prefix+'/work-logs'],{queryParams:{rental:this.uid(),log:1}});
  }
  protected setLogDate(value:string):void{this.logDate.set(value);this.logPage.set(1);void this.router.navigate([],{relativeTo:this.route,queryParams:{log:null},queryParamsHandling:'merge'});}
  protected setLogItem(value:string|null):void{this.logItem.set(value || '');this.logPage.set(1);void this.router.navigate([],{relativeTo:this.route,queryParams:{log:null},queryParamsHandling:'merge'});}
  protected setLogPage(value:number):void{this.logPage.set(Math.max(1,Math.min(value,this.logPages())));}
  protected resetLogFilters():void{this.logDate.set('');this.logItem.set('');this.logPage.set(1);void this.router.navigate([],{relativeTo:this.route,queryParams:{log:null},queryParamsHandling:'merge'});}
  protected date(value:string|null):string{
    if(!value)return 'Ongoing';
    const parsed=new Date(value.includes('T')?value:`${value}T12:00:00+03:00`);
    return Number.isNaN(parsed.getTime())?'Unavailable':new Intl.DateTimeFormat('en-GB',{
      timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',
    }).format(parsed);
  }
  protected dateTime(value:string):string{
    const parsed=new Date(value);
    return Number.isNaN(parsed.getTime())?'Unavailable':new Intl.DateTimeFormat('en-GB',{
      timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',
    }).format(parsed);
  }
  protected minutes(value:number):string{return `${Math.floor(value/60)}h ${String(value%60).padStart(2,'0')}m`;}
  protected money(value:number|null,currency?:string):string{return value===null?'Rate unavailable':`${currency || this.rateCurrency() || ''} ${new Intl.NumberFormat('en-TZ',{maximumFractionDigits:2}).format(value)}`;}
  protected itemRate(item:RentalPreviewItem):string{return this.money(item.agreedDailyRate,item.currency);}
  protected currentEquipment(item:RentalPreviewItem){return currentHire(item,this.repository.today);}
  /** Every machine that worked the item, oldest first; shown once an item has been replaced. */
  protected chain(item:RentalPreviewItem):HireLink[]{return hireChain(item,this.repository.today);}
  protected replacementFor(itemUid:string){return this.detail()?.replacements.find(row=>row.itemUid===itemUid && row.current);}
  protected lastLog(itemUid:string):RentalDetailWorkLog|undefined{
    return [...(this.detail()?.logs || [])].filter(log=>log.itemUid===itemUid).sort((a,b)=>b.workDate.localeCompare(a.workDate))[0];
  }
  protected itemLabel(uid:string):string{return this.row()?.items.find(item=>item.uid===uid)?.equipmentName || 'Original item';}
  protected async copyReference():Promise<void>{
    const reference=this.row()?.reference;if(!reference)return;
    if(!navigator.clipboard){this.notice.set('Clipboard is unavailable in this browser.');return;}
    try{await navigator.clipboard.writeText(reference);this.notice.set(`${reference} copied.`);}
    catch{this.notice.set('Could not copy the reference.');}
  }
  private returnParams():Record<string,string>{
    const params:Record<string,string>={};
    for(const key of ['tab','search','customer','type','from','to','page']){
      const value=this.route.snapshot.queryParamMap.get(key);if(value)params[key]=value;
    }
    return params;
  }
}
