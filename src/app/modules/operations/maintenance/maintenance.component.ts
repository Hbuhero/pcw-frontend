import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatMenuModule} from '@angular/material/menu';
import {MatSelectModule} from '@angular/material/select';
import {MatTabsModule} from '@angular/material/tabs';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectSearchComponent} from '../../../shared/components/select-search/select-search.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {optionSearch} from '../../../shared/helpers/option-search';
import {DialogService} from '../../../services/dialog.service';
import {RentalService} from '../data/rental.service';
import {MaintenanceService} from '../data/maintenance.service';
import {AccessService} from '../../../services/access.service';
import {MaintenanceTask} from '../../../store/entities/maintenance/maintenance.model';
import {MaintenanceFormComponent, MaintenanceFormData} from './form/maintenance-form.component';
import {darDate} from '../data/work-log.service';

type Tab='upcoming'|'in-progress'|'completed'|'cancelled';
const pageSize=8;
const plusDays=(value:string,days:number)=>{const date=new Date(`${value}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};

@Component({selector:'pcw-maintenance-register',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[ReactiveFormsModule,RouterLink,MatButtonModule,MatFormFieldModule,MatIconModule,MatInputModule,MatMenuModule,MatSelectModule,MatTabsModule,SearchFieldComponent,SelectSearchComponent],
  templateUrl:'./maintenance.component.html',styleUrl:'./maintenance.component.scss'})
export class MaintenanceComponent {
  protected readonly Math=Math;
  protected readonly maintenance=inject(MaintenanceService);
  protected readonly rentals=inject(RentalService);
  protected readonly access=inject(AccessService);
  private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);private readonly dialog=inject(DialogService);
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  protected readonly tab=signal<Tab>('upcoming');protected readonly search=signal('');protected readonly equipment=signal('');
  protected readonly type=signal('');protected readonly dueDate=signal('');protected readonly page=signal(1);
  protected readonly notice=signal<string|null>(null);
  protected readonly tabs=[{key:'upcoming',label:'Upcoming'},{key:'in-progress',label:'In progress'},
    {key:'completed',label:'Completed'},{key:'cancelled',label:'Cancelled'}];
  protected readonly equipmentOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'All equipment'},
    ...this.rentals.equipment().map(row=>({value:row.uid,label:`${row.code} · ${row.name}`}))]);
  protected readonly equipmentSearch=optionSearch(()=>this.equipmentOptions(),{selected:()=>this.equipment(),remote:term=>this.rentals.searchEquipment(term)});
  protected readonly hasFilters=computed(()=>!!(this.search() || this.equipment() || this.type() || this.dueDate()));
  protected readonly typeOptions:SelectOption<string>[]=[{value:'',label:'All task types'},
    {value:'INSPECTION',label:'Inspection'},{value:'SERVICE',label:'Service'},{value:'REPAIR',label:'Repair'},{value:'OTHER',label:'Other'}];
  protected readonly metrics=this.maintenance.summary;
  protected readonly filtered=this.maintenance.pageRows;
  protected readonly pageCount=computed(()=>Math.max(1,Math.ceil(this.maintenance.total()/pageSize)));
  protected readonly currentPage=computed(()=>Math.min(this.page(),this.pageCount()));
  protected readonly visible=this.maintenance.pageRows;
  constructor(){void this.maintenance.ensureLoaded();void this.rentals.ensureLoaded();
    effect(()=>{void this.maintenance.loadPage(this.serverFilters(),this.page());});const params=this.route.snapshot.queryParamMap;
    const equipment=params.get('equipment')||'',incident=params.get('breakdown')||'';
    if(params.get('schedule')==='1' && this.canManage())queueMicrotask(()=>this.openForm({equipmentUid:equipment,
      incidentUid:this.access.can('can_view_breakdowns')?incident:''}));
  }
  protected reload():void{void this.maintenance.loadPage(this.serverFilters(),this.page());}
  protected canView():boolean{return this.access.can('can_view_maintenance');}
  protected canManage():boolean{return this.access.can('can_manage_maintenance');}
  private serverFilters():Record<string,unknown>{return {status:({'upcoming':'SCHEDULED','in-progress':'IN_PROGRESS',completed:'COMPLETED',cancelled:'CANCELLED'})[this.tab()],
    ...(this.search()?{search:this.search()}:{}),...(this.equipment()?{equipmentUid:this.equipment()}:{}),...(this.type()?{taskType:this.type()}:{}),...(this.dueDate()?{dueDate:this.dueDate()}:{}),};}
  protected setTab(value:string):void{if(['upcoming','in-progress','completed','cancelled'].includes(value)){this.tab.set(value as Tab);this.page.set(1);}}
  protected setFilter(name:'search'|'equipment'|'type'|'dueDate',value:string|null):void{this[name].set(value||'');this.page.set(1);}
  protected resetFilters():void{this.search.set('');this.equipment.set('');this.type.set('');this.dueDate.set('');this.page.set(1);}
  protected status(row:MaintenanceTask):string{return row.status==='SCHEDULED' && row.dueDate<darDate()?'Overdue':row.status.replace('_',' ').toLowerCase();}
  protected shortDate(value:string):string{return new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric'})
    .format(new Date(`${value}T12:00:00+03:00`));}
  protected async openForm(preset:{equipmentUid?:string;incidentUid?:string}={}):Promise<void>{
    if(!this.canManage())return;
    const task=await this.dialog.open<MaintenanceTask,MaintenanceFormData>({component:MaintenanceFormComponent,data:{preset},width:'780px'});
    if(!task)return;
    this.notice.set(`${task.reference} scheduled.`);
    this.tab.set('upcoming');this.page.set(1);await this.maintenance.loadPage(this.serverFilters(),1);
  }
  protected async start(row:MaintenanceTask):Promise<void>{if(!this.canManage())return;
    if(!await this.dialog.confirmation({title:`Start ${row.reference}?`,message:'Starting creates a maintenance downtime block for this machine. Rental work remains separate.',confirmLabel:'Start task'}))return;
    try{await this.maintenance.start(row.uid,row.version,this.access.displayName());this.notice.set(`${row.reference} is in progress.`);this.tab.set('in-progress');this.page.set(1);}
    catch(error){this.notice.set((error as Error).message);}
  }
}
