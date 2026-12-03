import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, Input, OnInit, signal, ViewChild} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngrx/store';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {SharedModule} from '../../../shared.module';
import {TableConfiguration} from '../../paginated-table/paginated-data-table/paginated-table-configuration.model';
import {FieldConfig, FieldType} from '../../dynamic-forms-components/field.interface';
import {selectStoreItems} from '../../../../store/entities/store-item/store-item.selectors';
import {AppState} from '../../../../store';
import {AccessService} from '../../../../services/access.service';
import {ReferenceApi} from '../reference-api.model';
import {ReferenceRow, ReferenceStoreService} from '../reference-store.service';
import {ConfirmService} from '../../../ui/overlays/overlays.components';
import {CustomerFormComponent} from '../../../../modules/management/customer/form/customer-form.component';
import {EquipmentCatalogueFormComponent} from '../../../../modules/management/equipment/form/equipment-form.component';
import {OperatorFormComponent} from '../../../../modules/management/operator/form/operator-form.component';

@Component({selector:'pcw-reference-workspace',standalone:true,
  imports:[SharedModule,CustomerFormComponent,EquipmentCatalogueFormComponent,OperatorFormComponent],
  templateUrl:'./reference-workspace.component.html',styleUrl:'./reference-workspace.component.scss',changeDetection:ChangeDetectionStrategy.OnPush})
export class ReferenceWorkspaceComponent implements OnInit {
  @Input({required:true}) spec!:ReferenceApi<unknown>;
  @ViewChild(CustomerFormComponent) private customerForm?:CustomerFormComponent;
  @ViewChild(EquipmentCatalogueFormComponent) private equipmentForm?:EquipmentCatalogueFormComponent;
  @ViewChild(OperatorFormComponent) private operatorForm?:OperatorFormComponent;
  private readonly repository=inject(ReferenceStoreService);
  private readonly store=inject(Store<AppState>);
  private readonly route=inject(ActivatedRoute);
  private readonly router=inject(Router);
  private readonly destroyRef=inject(DestroyRef);
  private readonly confirm=inject(ConfirmService);
  protected readonly access=inject(AccessService);
  protected readonly rows=signal<ReferenceRow[]>([]);
  protected readonly displayRows=computed(()=>this.rows().map(row=>({...row,
    phone:row['phone']||'—',email:row['email']||'—',
    state:row['archivedAt']||row['active']===false||row['deactivatedAt']?'Inactive':'Active'})));
  protected readonly loading=signal(false); protected readonly error=signal<string|null>(null);
  protected readonly page=signal(1); protected readonly total=signal(0);
  protected readonly search=signal(''); protected readonly includeInactive=signal(false);
  protected readonly editing=signal(false); protected readonly saving=signal(false); protected readonly formError=signal<string|null>(null);
  protected table!:TableConfiguration;
  protected filterFields:FieldConfig[]=[];
  private timer:ReturnType<typeof setTimeout>|null=null;
  private request=0;

  ngOnInit():void {
    this.table={tableColumns:this.columns(),tableCaption:this.spec.definition.title,allowPagination:true,useRowClick:true,
      actionIcons:{edit:true,delete:true,more:true},deleting:{},active:{},showSearch:true,showBorder:true,showNumbers:false,useMultiViews:false,
      empty_msg:`No ${this.spec.definition.title.toLowerCase()} yet`};
    this.store.select(selectStoreItems(this.spec.entity)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(items=>this.rows.set(items||[]));
    const params=this.route.snapshot.queryParamMap;
    this.search.set(params.get('search')||''); this.includeInactive.set(params.get('inactive')==='true');
    this.page.set(Math.max(1,Number(params.get('page'))||1));
    this.filterFields=[{type:FieldType.checkbox,key:'includeInactive',label:'Include inactive records',value:this.includeInactive()}];
    void this.init();
  }
  private async init():Promise<void>{await this.access.ensureLoaded();if(this.canView())await this.load();}
  protected canView():boolean{return this.access.can(this.spec.definition.viewPermission);}
  protected canManage():boolean{return this.access.can(this.spec.definition.managePermission);}
  private columns():TableConfiguration['tableColumns']{
    const cols=this.spec.definition.columns.map(col=>({name:col.key,label:col.label,align:col.align}));
    return [...cols,{name:'state',label:'State',type:'status',statusTone:(row:ReferenceRow)=>row['state']==='Archived'||row['state']==='Inactive'?'neutral':'green'}];
  }
  protected async load():Promise<void>{
    if(!this.canView())return;
    const current=++this.request;this.loading.set(true);this.error.set(null);
    try {const result=await this.repository.page<ReferenceRow>(this.spec,{page:this.page(),search:this.search(),includeInactive:this.includeInactive()});
      if(current!==this.request)return;this.repository.replacePage(this.spec,result.items);this.total.set(result.total);this.page.set(result.page);
    }catch(error){if(current===this.request)this.error.set((error as Error).message);}
    finally{if(current===this.request)this.loading.set(false);}
  }
  private syncUrl():void{void this.router.navigate([],{relativeTo:this.route,queryParams:{search:this.search()||null,inactive:this.includeInactive()?'true':null,page:this.page()===1?null:this.page()},queryParamsHandling:'merge',replaceUrl:true});}
  protected searchChanged(value:string):void{this.search.set(value);this.page.set(1);this.syncUrl();if(this.timer)clearTimeout(this.timer);this.timer=setTimeout(()=>void this.load(),300);}
  protected filtersChanged(value:Record<string,unknown>):void{
    const inactive=!!value?.['includeInactive'];
    if(inactive===this.includeInactive())return;
    this.includeInactive.set(inactive);this.page.set(1);this.syncUrl();void this.load();
  }
  protected pageChanged(value:number):void{this.page.set(value);this.syncUrl();void this.load();}
  protected open(row:ReferenceRow):void{void this.router.navigate([row.uid],{relativeTo:this.route});}
  protected edit(row:ReferenceRow):void{void this.router.navigate([row.uid],{relativeTo:this.route,queryParams:{edit:'true'},queryParamsHandling:'merge'});}
  protected async remove(row:ReferenceRow):Promise<void>{
    if(!this.canManage())return;
    const ok=await this.confirm.ask({title:`Archive ${this.spec.definition.singular.toLowerCase()}?`,
      message:`${row['name']||'This record'} will be hidden from pickers but kept for history.`,
      tone:'rose',confirmLabel:'Archive'});
    if(!ok)return;
    try{await this.repository.archive(this.spec,row.uid);await this.load();}
    catch(error){void this.confirm.notify({title:'Could not archive',message:(error as Error).message,tone:'rose'});}
  }
  protected create():void{if(!this.canManage())return;this.formError.set(null);this.editing.set(true);}
  protected async close():Promise<void>{
    const dirty=this.customerForm?.isDirty()||this.equipmentForm?.isDirty()||this.operatorForm?.isDirty();
    if(dirty && !await this.confirm.ask({title:'Discard new record?',message:'Your unsaved details will be lost.',confirmLabel:'Discard'}))return;
    this.editing.set(false);this.formError.set(null);
  }
  protected async save(value:Record<string,unknown>):Promise<void>{
    if(!this.canManage()||this.saving())return;
    this.saving.set(true);this.formError.set(null);
    try{await this.repository.save(this.spec,value);this.editing.set(false);this.page.set(1);this.syncUrl();await this.load();}
    catch(error){this.formError.set((error as Error).message);}finally{this.saving.set(false);}
  }
}
