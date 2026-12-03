import {Component, computed, inject, input, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent} from '../../../../shared/ui/actions/actions.components';
import {InputComponent, TextareaComponent} from '../../../../shared/ui/forms/forms.components';
import {DialogComponent, ModalHeaderComponent} from '../../../../shared/ui/overlays/overlays.components';
import {RentalPreview} from '../../../../store/entities/rental/rental.model';
import {SelectComponent} from '../../../../shared/ui/forms/forms.components';
import {hireChain} from '../../../../shared/domain/hire-chain';
import {RentalService} from '../../data/rental.service';
import {AssignmentResponse} from '../../data/work-log.service';
import {PcwAccessService} from '../../../../services/access.service';
import {darDate,darTime} from '../../../../shared/domain/operational-date';

export type RentalAction='EXTEND'|'CANCEL'|'END'|'RELEASE'|'RETURN';
export interface RentalActionItem {action:RentalAction;label:string;tone?:'danger';}

@Component({selector:'pcw-rental-actions',host:{'[class.dialogs-only]':'!showButtons()'},standalone:true,imports:[FormsModule,ButtonComponent,InputComponent,SelectComponent,TextareaComponent,DialogComponent,ModalHeaderComponent],
  templateUrl:'./rental-actions.component.html',styles:[`:host{display:block;margin:16px 0}.actions,.footer{display:flex;gap:12px;flex-wrap:wrap}.body{padding:24px;display:grid;gap:16px}.error{color:var(--color-danger,#a32626)}.footer{justify-content:flex-end}:host(.dialogs-only){display:contents}`]})
export class RentalActionsComponent {
  readonly rental=input<RentalPreview|null>(null);
  /** False when a host (e.g. the work log's menu) lists the actions itself and only needs the dialogs. */
  readonly showButtons=input(true);readonly assignments=input<AssignmentResponse[]>([]);readonly changed=output<void>();
  protected readonly access=inject(PcwAccessService);private readonly service=inject(RentalService);
  protected readonly action=signal<RentalAction|null>(null);protected readonly busy=signal(false);protected readonly error=signal<string|null>(null);
  protected readonly date=signal(darDate());protected readonly time=signal(darTime());protected readonly reason=signal('');protected readonly assignmentUid=signal('');
  /** Machines working an item today or later, whose hire can be cut short. */
  protected readonly releaseChoices=computed(()=>(this.rental()?.items || []).flatMap(item=>hireChain(item,darDate())
    .filter(link=>!link.endDate || link.endDate>=darDate()).map(link=>({value:link.uid,label:`${link.equipmentName} · ${link.equipmentCode} · from ${link.startDate}`}))));
  /** Items with no machine on hire from today, because their machine was released. */
  protected readonly returnChoices=computed(()=>(this.rental()?.items || []).filter(item=>!(item.hirePeriods || []).some(row=>!row.endDate || row.endDate>=darDate()))
    .map(item=>({value:item.uid,label:`${item.equipmentName} · ${item.equipmentCode}`})));
  /** The actions the current user can take on this rental now, in display order. */
  readonly available=computed<RentalActionItem[]>(()=>{
    const record=this.rental();
    if(!record || record.status!=='ACTIVE' || !this.access.can('can_manage_rentals'))return [];
    return [
      {action:'EXTEND',label:record.endDate?'Change planned end date':'Set planned end date'},
      ...(this.releaseChoices().length?[{action:'RELEASE' as const,label:'Release a machine'}]:[]),
      ...(this.returnChoices().length?[{action:'RETURN' as const,label:'Return a machine'}]:[]),
      {action:'END',label:'End rental'},
      {action:'CANCEL',label:'Cancel rental',tone:'danger'},
    ];
  });
  open(action:RentalAction):void{this.action.set(action);this.error.set(null);this.reason.set('');this.assignmentUid.set('');this.date.set(action==='EXTEND'?this.rental()?.endDate || '':darDate());this.time.set(darTime());}
  protected async submit():Promise<void>{
    const rental=this.rental();if(!rental||this.busy())return;this.busy.set(true);this.error.set(null);
    try{
      if(this.action()==='EXTEND')await this.service.extend(rental.uid,this.date() || null,this.reason());
      else if(this.action()==='CANCEL')await this.service.cancel(rental.uid,this.reason());
      else if(this.action()==='RELEASE'){if(!this.assignmentUid())throw new Error('Choose the machine to release.');await this.service.release(rental.uid,this.assignmentUid(),this.date(),this.reason());}
      else if(this.action()==='RETURN'){if(!this.assignmentUid())throw new Error('Choose the item to return.');await this.service.returnItem(rental.uid,this.assignmentUid(),this.date(),this.reason());}
      else await this.service.end(rental.uid,this.date(),this.reason());
      this.action.set(null);this.changed.emit();
    }catch(error){this.error.set((error as Error).message);}finally{this.busy.set(false);}
  }
}
