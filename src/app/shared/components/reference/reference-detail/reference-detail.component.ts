import {ChangeDetectionStrategy, Component, inject, Input, OnInit, signal, ViewChild} from '@angular/core';
import {Location} from '@angular/common';
import {SharedModule} from '../../../shared.module';
import {DialogService} from '../../../../services/dialog.service';
import {AccessService} from '../../../../services/access.service';
import {ReferenceApi} from '../reference-api.model';
import {ReferenceRow, ReferenceStoreService} from '../reference-store.service';
import {CustomerFormComponent} from '../../../../modules/management/customer/form/customer-form.component';
import {EquipmentCatalogueFormComponent} from '../../../../modules/management/equipment/form/equipment-form.component';
import {OperatorFormComponent} from '../../../../modules/management/operator/form/operator-form.component';

@Component({selector:'pcw-reference-detail',standalone:true,
  imports:[SharedModule,CustomerFormComponent,EquipmentCatalogueFormComponent,OperatorFormComponent],
  templateUrl:'./reference-detail.component.html',styleUrl:'./reference-detail.component.scss',changeDetection:ChangeDetectionStrategy.OnPush})
export class ReferenceDetailComponent implements OnInit {
  @Input({required:true}) spec!:ReferenceApi<unknown>;
  @Input({required:true}) uid!:string;
  @ViewChild(CustomerFormComponent) private customerForm?:CustomerFormComponent;
  @ViewChild(EquipmentCatalogueFormComponent) private equipmentForm?:EquipmentCatalogueFormComponent;
  @ViewChild(OperatorFormComponent) private operatorForm?:OperatorFormComponent;
  private readonly repository=inject(ReferenceStoreService);
  private readonly location=inject(Location);
  private readonly dialog=inject(DialogService);
  protected readonly access=inject(AccessService);
  protected readonly row=signal<ReferenceRow|null>(null);
  protected readonly loading=signal(true); protected readonly error=signal<string|null>(null);
  protected readonly editing=signal(false); protected readonly saving=signal(false);
  protected readonly formError=signal<string|null>(null);
  ngOnInit():void{void this.init();}
  private async init():Promise<void>{await this.access.ensureLoaded();if(this.canView())await this.load();else this.loading.set(false);}
  protected canView():boolean{return this.access.can(this.spec.definition.viewPermission);}
  protected canManage():boolean{return this.access.can(this.spec.definition.managePermission);}
  protected inactive():boolean{const row=this.row();return !!(row?.['archivedAt']||row?.['deactivatedAt']||row?.['active']===false);}
  protected async load():Promise<void>{this.loading.set(true);this.error.set(null);
    try{this.row.set(await this.repository.one<ReferenceRow>(this.spec,this.uid));}
    catch(error){this.error.set((error as Error).message);}finally{this.loading.set(false);}
  }
  protected back():void{this.location.back();}
  protected beginEdit():void{if(this.canManage()){this.formError.set(null);this.editing.set(true);}}
  protected async closeEdit():Promise<void>{
    const dirty=this.customerForm?.isDirty()||this.equipmentForm?.isDirty()||this.operatorForm?.isDirty();
    if(dirty&&!await this.dialog.confirmation({title:'Discard changes?',message:'Your unsaved details will be lost.',confirmLabel:'Discard'}))return;
    this.editing.set(false);this.formError.set(null);
  }
  protected async save(value:Record<string,unknown>):Promise<void>{
    if(!this.canManage()||this.saving())return;this.saving.set(true);this.formError.set(null);
    try{const result=await this.repository.save<ReferenceRow>(this.spec,value,this.uid);this.row.set(result);this.editing.set(false);}
    catch(error){this.formError.set((error as Error).message);}finally{this.saving.set(false);}
  }
  protected async archive():Promise<void>{
    if(!this.canManage()||this.saving()||this.inactive())return;
    const approved=await this.dialog.confirmation({title:`${this.spec.definition.archiveVerb} ${this.spec.definition.singular}?`,
      message:'Existing rentals and work history must keep their references. The server will reject an unsafe change.',confirmLabel:this.spec.definition.archiveVerb});
    if(!approved)return;
    this.saving.set(true);this.formError.set(null);
    try{this.row.set(await this.repository.archive<ReferenceRow>(this.spec,this.uid));}
    catch(error){this.formError.set((error as Error).message);}finally{this.saving.set(false);}
  }
  protected display(value:unknown):string{return value===null||value===undefined||value===''?'—':String(value);}
}
