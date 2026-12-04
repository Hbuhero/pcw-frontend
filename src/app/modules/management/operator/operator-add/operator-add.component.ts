import {ChangeDetectionStrategy, Component, DestroyRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {UntypedFormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {Actions} from '@ngrx/effects';
import {SharedModule} from '../../../../shared/shared.module';
import {ModalHeaderComponent} from '../../../../shared/components/modal-header/modal-header.component';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {DialogCloseGuard} from '../../../../shared/helpers/dialog-close';
import {DialogService} from '../../../../services/dialog.service';
import {AppState} from '../../../../store';
import {isFailure, settled, StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {newRequestRef, StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {SAVE_OPERATOR} from '../../../../store/entities/registers/registers.graphql';

export interface OperatorAddData { record?: Record<string, unknown> & {uid: string}; }

/** The OperatorInput for a record and the changes to it; the list and detail pages deactivate through it too. */
export function operatorInput(value: Record<string, unknown>, changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {name: String(value['name'] ?? '').trim(), phone: String(value['phone'] ?? '').trim(), ...changes};
}

const required = {name: 'required', message: 'This field is required.', validator: Validators.required};

const FIELDS: FieldConfig[] = [
  {type: FieldType.input, inputType: 'text', key: 'name', label: 'Operator name', validations: [required], required: true, rowClass: 'col-span-12 md:col-span-6'},
  {type: FieldType.input, inputType: 'text', key: 'phone', label: 'Phone', rowClass: 'col-span-12 md:col-span-6'},
  {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
];

/**
 * Create or edit an operator. The record is optional: passing one opens an edit, omitting it creates.
 * Closing with unsaved input asks first. The save goes through the store (StoreItemEffects): the dialog
 * closes on its own request's outcome, and a failure is toasted by the effect while the form stays open.
 */
@Component({
  selector: 'operator-add',
  standalone: true,
  imports: [MatDialogModule, ModalHeaderComponent, SharedModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './operator-add.component.html',
})
export class OperatorAddComponent implements DialogCloseGuard {
  protected readonly data = inject<OperatorAddData>(MAT_DIALOG_DATA, {optional: true}) ?? {};
  private readonly ref = inject(MatDialogRef<OperatorAddComponent, boolean>);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);
  private readonly actions$ = inject(Actions);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly fields = FIELDS;
  protected readonly form: UntypedFormGroup = inject(DynamicFormService).createControl(FIELDS, this.data.record ?? {});
  protected readonly saving = signal(false);

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    return !this.form.dirty || this.dialog.confirmation({
      title: this.data.record ? 'Discard changes?' : 'Discard new operator?',
      message: 'Your unsaved details will be lost.', confirmLabel: 'Discard', tone: 'amber'});
  };

  protected async close(): Promise<void> { if (await this.canClose()) this.ref.close(); }

  protected save(value: Record<string, unknown> | undefined): void {
    if (!value || this.saving()) return;
    this.saving.set(true);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(outcome => {
      this.saving.set(false);
      if (!isFailure(outcome)) this.ref.close(true);
    });
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.operator, mutation: SAVE_OPERATOR, isInput: true,
      input: operatorInput(value, this.data.record ? {uid: this.data.record.uid} : {}),
    }));
  }
}
