import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {InputComponent, SelectComponent, SelectOption, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {PcwApiService} from '../../../../shared/domain/pcw-api.service';
import {searchDto} from '../../../../shared/domain/operational-date';
import {EQUIPMENT_CHOICES} from '../../../../store/entities/rental/rental.graphql';
import {RentalService} from '../../data/rental.service';
import {WorkLogService, businessTimestamp, darTime} from '../../data/work-log.service';
import {PcwAccessService} from '../../../../services/access.service';
import {WorkLogIncident} from '../../../../store/entities/work-log/work-log.model';

@Component({selector:'pcw-assignment-dialog',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[FormsModule,DialogComponent,ModalHeaderComponent,InputComponent,SelectComponent,TextareaComponent],
  templateUrl:'./assignment-dialog.component.html',styleUrl:'./assignment-dialog.component.scss'})
export class AssignmentDialogComponent {
  protected readonly rentals=inject(RentalService);
  private readonly api=inject(PcwApiService);
  private request=0;
  protected readonly search=signal('');
  protected readonly loading=signal(false);
  protected readonly saving=signal(false);
  protected readonly availabilityError=signal<string|null>(null);
  private readonly availability=signal<Record<string,boolean>>({});
  protected readonly work=inject(WorkLogService);
  protected readonly access=inject(PcwAccessService);
  readonly open=input(false);readonly incident=input<WorkLogIncident|null>(null);
  readonly close=output<void>();readonly saved=output<{assignmentUid:string;equipmentCode:string;revision:number}>();
  protected readonly equipmentUid=signal('');protected readonly date=signal(this.work.today);
  protected readonly time=signal(darTime());protected readonly reason=signal('');protected readonly error=signal<string|null>(null);
  protected readonly rental=computed(()=>this.rentals.get(this.incident()?.rentalUid || ''));
  protected readonly item=computed(()=>this.rental()?.items.find(row=>row.uid===this.incident()?.itemUid));
  protected readonly options=computed<SelectOption<string>[]>(()=>this.rentals.equipment().map(row=>({
    value:row.uid,label:`${row.name} · ${row.code}`,
    disabled:!!this.eligibility(row.uid),note:this.eligibility(row.uid) || undefined,
  })));
  constructor(){
    effect(()=>{
      const date=this.date(),time=this.time(),search=this.search();
      if(this.open())void this.loadAvailability(date,time,search);
      else {this.request++;this.loading.set(false);}
    });
  }
  private async loadAvailability(date:string,time:string,search:string):Promise<void>{
    const request=++this.request;
    this.loading.set(true);this.availabilityError.set(null);this.availability.set({});
    if(!date || !time){this.loading.set(false);return;}
    try{
      const [,result]=await Promise.all([
        this.rentals.searchEquipment(search),
        this.api.readPage<{equipmentUid:string;availableForAssignment:boolean}>(EQUIPMENT_CHOICES,'getEquipmentAvailabilityPageable',{
          from:businessTimestamp(date,time),searchDto:searchDto(1,100,'code'),filters:{search},
        }),
      ]);
      if(request===this.request)this.availability.set(Object.fromEntries(result.items.map(row=>[row.equipmentUid,row.availableForAssignment])));
    }catch(error){if(request===this.request)this.availabilityError.set((error as Error).message);}
    finally{if(request===this.request)this.loading.set(false);}
  }
  start(date?:string):void{this.search.set('');this.equipmentUid.set('');this.date.set(date || this.work.today);this.time.set(darTime());this.reason.set('');this.error.set(null);}
  protected eligibility(uid:string):string|null{
    const incident=this.incident(),item=this.item(),equipment=this.rentals.equipment().find(row=>row.uid===uid);
    if(!incident || !item || !equipment)return 'Unavailable';
    if(equipment.retired)return 'Retired';
    if(uid===item.equipmentUid || uid===incident.equipmentUid)return 'Original or affected machine';
    if(this.rental()?.items.some(row=>row.equipmentUid===uid))return 'Original item on this rental';
    const available=this.availability()[uid];
    if(available===undefined)return this.loading()?'Loading availability':'Search to load availability';
    if(!available)return 'Unavailable for the requested assignment';
    return null;
  }
  protected async submit():Promise<void>{
    if(this.saving() || this.loading())return;
    const incident=this.incident(),equipment=this.rentals.equipment().find(row=>row.uid===this.equipmentUid());
    if(!this.access.can('can_write_breakdowns')){this.error.set('You do not have permission to assign replacements.');return;}
    if(!incident || !equipment){this.error.set('Choose a replacement machine.');return;}
    if(this.eligibility(equipment.uid)){this.error.set(this.eligibility(equipment.uid));return;}
    if(!this.reason().trim()){this.error.set('Enter the reason for this replacement.');return;}
    this.saving.set(true);this.error.set(null);
    try{
      const assignment=await this.work.assignReplacement(incident.uid,equipment,businessTimestamp(this.date(),this.time()),
        this.reason(),this.access.displayName(),this.rentals.rows(),this.rentals.equipment());
      this.saved.emit({assignmentUid:assignment.uid,equipmentCode:equipment.name || equipment.code,revision:incident.version+1});
      this.close.emit();
    }catch(error){this.error.set((error as Error).message);}
    finally{this.saving.set(false);}
  }
}
