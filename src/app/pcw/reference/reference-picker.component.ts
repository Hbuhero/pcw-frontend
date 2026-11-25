import {ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges} from '@angular/core';
import {UntypedFormControl, UntypedFormGroup} from '@angular/forms';
import {debounceTime, distinctUntilChanged} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {SharedModule} from '../../shared/shared.module';
import {FieldConfig, FieldType} from '../../shared/components/dynamic-forms-components/field.interface';
import {CUSTOMER_API} from '../../store/entities/customer/customer.graphql';
import {EQUIPMENT_API} from '../../store/entities/equipment/equipment.graphql';
import {OPERATOR_API} from '../../store/entities/operator/operator.graphql';
import {ReferenceApi} from './reference-api.model';
import {ReferenceRow, ReferenceStoreService} from './reference-store.service';

export type ReferencePickerKind='customer'|'equipment'|'operator';
const SPECS:Record<ReferencePickerKind,ReferenceApi<unknown>>={customer:CUSTOMER_API,equipment:EQUIPMENT_API,operator:OPERATOR_API};

/** Reusable ID picker built on the older shared searchable select. Caller owns eligibility decisions. */
@Component({selector:'pcw-reference-picker',standalone:true,imports:[SharedModule],
  templateUrl:'./reference-picker.component.html',styleUrl:'./reference-picker.component.scss',changeDetection:ChangeDetectionStrategy.OnPush})
export class ReferencePickerComponent implements OnInit,OnChanges {
  @Input({required:true}) kind!:ReferencePickerKind;
  @Input() contextKey='';
  @Input() selectedUid:string|null=null;
  @Input() unavailableIds:string[]=[];
  @Input() required=false;
  @Output() selectedUidChange=new EventEmitter<string|null>();
  @Output() invalidated=new EventEmitter<string>();
  private readonly repository=inject(ReferenceStoreService);
  private readonly destroyRef=inject(DestroyRef);
  protected readonly loading=signal(false);protected readonly error=signal<string|null>(null);
  protected readonly options=signal<Array<{value:string;name:string;disabled:boolean}>>([]);
  protected readonly notice=signal<string|null>(null);
  protected readonly choiceForm=new UntypedFormGroup({choice:new UntypedFormControl(null)});
  protected readonly searchForm=new UntypedFormGroup({query:new UntypedFormControl('')});
  protected readonly searchField:FieldConfig={type:FieldType.input,key:'query',label:'Search records',inputType:'text',placeholder:'Search by name or code'};
  protected selectField:FieldConfig={type:FieldType.select,key:'choice',label:'Record',options:[],optionData:{value:[],loading:false}};
  private lastContext:string|undefined;
  private request=0;

  ngOnInit():void{
    this.updateField();
    this.choiceForm.get('choice')!.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value=>{
      this.notice.set(null);this.selectedUidChange.emit(value||null);
    });
    this.searchForm.get('query')!.valueChanges.pipe(debounceTime(300),distinctUntilChanged(),takeUntilDestroyed(this.destroyRef))
      .subscribe(value=>void this.load(String(value||'')));
    void this.load('');
  }
  ngOnChanges(changes:SimpleChanges):void{
    if(changes['kind']&&this.kind)this.updateField();
    if(changes['selectedUid']&&this.choiceForm.get('choice')!.value!==this.selectedUid)
      this.choiceForm.get('choice')!.setValue(this.selectedUid,{emitEvent:false});
    if(this.lastContext===undefined){this.lastContext=this.contextKey;return;}
    if(changes['contextKey']&&this.contextKey!==this.lastContext){
      this.lastContext=this.contextKey;this.clear('Context changed. Choose the record again.');void this.load(String(this.searchForm.get('query')!.value||''));
    }
    if(changes['unavailableIds']&&this.selectedUid&&this.unavailableIds.includes(this.selectedUid))
      this.clear('This record is no longer eligible. Choose another.');
  }
  private updateField():void{
    if(!this.kind)return;
    this.selectField={type:FieldType.select,key:'choice',label:this.kind[0].toUpperCase()+this.kind.slice(1),
      options:[],optionData:{value:this.options(),loading:false},required:this.required,searchFields:['name'],placeholder:`Choose ${this.kind}`};
  }
  protected async load(search:string):Promise<void>{
    if(!this.kind)return;const request=++this.request;this.loading.set(true);this.error.set(null);
    try{const rows=await this.repository.choices<ReferenceRow>(SPECS[this.kind],search);
      if(request!==this.request)return;
      const choices=rows.map(row=>({value:row.uid,name:String(row.name||row['code']||row.uid),disabled:this.unavailableIds.includes(row.uid)}));
      this.options.set(choices);this.selectField={...this.selectField,optionData:{value:choices,loading:false}};
      const selected=this.choiceForm.get('choice')!.value;
      if(selected&&choices.some(item=>item.value===selected&&item.disabled))this.clear('This record is no longer eligible. Choose another.');
    }catch(error){if(request===this.request)this.error.set((error as Error).message);}
    finally{if(request===this.request)this.loading.set(false);}
  }
  private clear(message:string):void{if(!this.choiceForm.get('choice')!.value)return;
    this.choiceForm.get('choice')!.setValue(null);this.notice.set(message);this.invalidated.emit(message);
  }
}
