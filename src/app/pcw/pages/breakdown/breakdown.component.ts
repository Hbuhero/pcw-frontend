import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {MatMenuModule} from '@angular/material/menu';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {InputComponent, SearchFieldComponent, SelectComponent, SelectOption} from '../../../shared/ui/forms/forms.components';
import {RentalService} from '../../data/rental.service';
import {WorkLogService} from '../../data/work-log.service';
import {PcwAccessService} from '../../data/pcw-access.service';
import {WorkLogIncident} from '../../../store/entities/work-log/work-log.model';

@Component({selector:'pcw-breakdown-register',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,RouterLink,MatMenuModule,ButtonComponent,InputComponent,SearchFieldComponent,SelectComponent],
  templateUrl:'./breakdown.component.html',styleUrl:'./breakdown.component.scss'})
export class BreakdownComponent {
  protected readonly Math=Math;
  protected readonly rentals=inject(RentalService);
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(PcwAccessService);
  private readonly router=inject(Router);
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  protected readonly search=signal('');protected readonly equipment=signal('');protected readonly rental=signal('');
  protected readonly repair=signal('');protected readonly date=signal('');protected readonly replacement=signal('');
  protected readonly page=signal(1);protected readonly pageSize=8;
  protected readonly equipmentOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'All equipment'},
    ...this.rentals.equipment().map(row=>({value:row.uid,label:`${row.code} · ${row.name}`}))]);
  protected readonly rentalOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'All rentals'},
    ...this.rentals.rows().map(row=>({value:row.uid,label:row.reference}))]);
  protected readonly repairOptions:SelectOption<string>[]=[{value:'',label:'All repair states'},
    {value:'OPEN',label:'Open'},{value:'UNDER_REPAIR',label:'Under repair'},{value:'REPAIRED',label:'Repaired'}];
  protected readonly replacementOptions:SelectOption<string>[]=[{value:'',label:'Any replacement'},
    {value:'active',label:'Active'},{value:'history',label:'History only'},{value:'none',label:'None'}];
  protected readonly sorted=this.work.incidentPageRows;
  protected readonly metrics=this.work.incidentSummary;
  protected readonly filtered=this.work.incidentPageRows;
  protected readonly pageCount=computed(()=>Math.max(1,Math.ceil(this.work.incidentTotal()/this.pageSize)));
  protected readonly currentPage=computed(()=>Math.min(this.page(),this.pageCount()));
  protected readonly visible=this.work.incidentPageRows;
  constructor(){void this.rentals.ensureLoaded();void this.rentals.loadPickerRentals();effect(()=>{void this.work.loadIncidents({
    ...(this.search()?{search:this.search()}:{}),...(this.equipment()?{equipmentUid:this.equipment()}:{}),
    ...(this.rental()?{rentalUid:this.rental()}:{}),...(this.repair()?{repairStatus:this.repair()}:{}),
    ...(this.date()?{occurredDate:this.date()}:{}),...(this.replacement()?{replacement:this.replacement()}:{}),
  },this.page());});}
  protected reload():void{void this.work.loadIncidents({...(this.search()?{search:this.search()}:{}),...(this.equipment()?{equipmentUid:this.equipment()}:{}),...(this.rental()?{rentalUid:this.rental()}:{}),...(this.repair()?{repairStatus:this.repair()}:{}),...(this.date()?{occurredDate:this.date()}:{}),...(this.replacement()?{replacement:this.replacement()}:{})},this.page());}
  protected setFilter(field:'search'|'equipment'|'rental'|'repair'|'date'|'replacement',value:string|null):void{
    this[field].set(value || '');this.page.set(1);
  }
  protected reset():void{this.search.set('');this.equipment.set('');this.rental.set('');this.repair.set('');this.date.set('');this.replacement.set('');this.page.set(1);}
  protected active(row:WorkLogIncident):string{return row.assignments.find(assignment=>!assignment.effectiveUntil)?.equipmentCode || 'None';}
  protected rentalFor(row:WorkLogIncident){return this.rentals.get(row.rentalUid);}
  protected dateTime(value:string):string{return new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));}
  protected goRecord():void{void this.router.navigate([this.prefix+'/work-logs'],{queryParams:{log:1,mode:'BREAKDOWN'}});}
}
