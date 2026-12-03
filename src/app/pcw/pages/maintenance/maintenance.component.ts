import {ChangeDetectionStrategy, Component, ViewChild, computed, effect, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatMenuModule} from '@angular/material/menu';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {InputComponent, SearchFieldComponent, SelectComponent, SelectOption} from '../../../shared/ui/forms/forms.components';
import {TabsComponent} from '../../../shared/ui/navigation/tabs.component';
import {ConfirmService} from '../../../shared/ui/overlays/overlays.components';
import {RentalService} from '../../data/rental.service';
import {MaintenancePreviewError, MaintenanceService} from '../../data/maintenance.service';
import {PcwAccessService} from '../../data/pcw-access.service';
import {MaintenanceDraft, MaintenanceTask, MaintenanceType} from '../../../store/entities/maintenance/maintenance.model';
import {MaintenanceFormComponent} from './form/maintenance-form.component';
import {darDate} from '../../data/work-log.service';

type Tab='upcoming'|'in-progress'|'completed'|'cancelled';
const pageSize=8;
const plusDays=(value:string,days:number)=>{const date=new Date(`${value}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};

@Component({selector:'pcw-maintenance-register',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,RouterLink,MatMenuModule,ButtonComponent,InputComponent,SearchFieldComponent,SelectComponent,TabsComponent,MaintenanceFormComponent],
  templateUrl:'./maintenance.component.html',styleUrl:'./maintenance.component.scss'})
export class MaintenanceComponent {
  protected readonly Math=Math;
  protected readonly maintenance=inject(MaintenanceService);
  protected readonly rentals=inject(RentalService);
  protected readonly access=inject(PcwAccessService);
  private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);private readonly confirm=inject(ConfirmService);
  @ViewChild(MaintenanceFormComponent) private editor?:MaintenanceFormComponent;
  protected readonly prefix=this.router.url.startsWith('/development/')?'/development':'';
  protected readonly tab=signal<Tab>('upcoming');protected readonly search=signal('');protected readonly equipment=signal('');
  protected readonly type=signal('');protected readonly dueDate=signal('');protected readonly page=signal(1);
  protected readonly formOpen=signal(false);protected readonly busy=signal(false);protected readonly formError=signal<string|null>(null);
  protected readonly notice=signal<string|null>(null);
  protected readonly tabs=[{key:'upcoming',label:'Upcoming'},{key:'in-progress',label:'In progress'},
    {key:'completed',label:'Completed'},{key:'cancelled',label:'Cancelled'}];
  protected readonly equipmentOptions=computed<SelectOption<string>[]>(()=>[{value:'',label:'All equipment'},
    ...this.rentals.equipment().map(row=>({value:row.uid,label:`${row.code} · ${row.name}`}))]);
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
  protected openForm(preset:{equipmentUid?:string;incidentUid?:string}={}):void{
    if(!this.canManage())return;this.editor?.start(null,preset);this.formError.set(null);this.formOpen.set(true);
  }
  protected async closeForm():Promise<void>{if(this.busy())return;
    if(this.editor?.isDirty() && !await this.confirm.ask({title:'Discard maintenance draft?',message:'Unsaved schedule details will be lost.',confirmLabel:'Discard draft'}))return;
    this.formOpen.set(false);this.formError.set(null);
  }
  protected async save(value:{draft:MaintenanceDraft;version:number|null;uid:string|null}):Promise<void>{
    if(!this.canManage()||this.busy())return;this.busy.set(true);this.formError.set(null);
    try{const task=await (value.uid?this.maintenance.revise(value.uid,value.draft,value.version!,this.access.displayName()):
      this.maintenance.schedule(value.draft,this.access.displayName()));
      this.formOpen.set(false);this.notice.set(`${task.reference} scheduled.`);
      this.tab.set('upcoming');this.page.set(1);await this.maintenance.loadPage(this.serverFilters(),1);
    }catch(error){this.formError.set((error as Error).message);}
    finally{this.busy.set(false);}
  }
  protected async start(row:MaintenanceTask):Promise<void>{if(!this.canManage())return;
    if(!await this.confirm.ask({title:`Start ${row.reference}?`,message:'Starting creates a maintenance downtime block for this machine. Rental work remains separate.',confirmLabel:'Start task'}))return;
    try{await this.maintenance.start(row.uid,row.version,this.access.displayName());this.notice.set(`${row.reference} is in progress.`);this.tab.set('in-progress');this.page.set(1);}
    catch(error){this.notice.set((error as Error).message);}
  }
}
