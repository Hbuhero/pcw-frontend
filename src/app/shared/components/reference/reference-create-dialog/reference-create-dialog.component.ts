import {ChangeDetectionStrategy, Component, inject, signal, viewChild} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {ModalHeaderComponent} from '../../modal-header/modal-header.component';
import {DialogCloseGuard} from '../../../helpers/dialog-close';
import {DialogService} from '../../../../services/dialog.service';
import {ReferenceApi} from '../reference-api.model';
import {ReferenceStoreService} from '../reference-store.service';
import {CustomerFormComponent} from '../../../../modules/management/customer/form/customer-form.component';
import {EquipmentCatalogueFormComponent} from '../../../../modules/management/equipment/form/equipment-form.component';
import {OperatorFormComponent} from '../../../../modules/management/operator/form/operator-form.component';

export interface ReferenceCreateData { spec: ReferenceApi<unknown>; }

/**
 * Add a customer, equipment or operator record. Hosts the entity's own form (which brings its own
 * Save/Cancel), saves through the reference store and closes with true. Closing with unsaved input asks first.
 */
@Component({
  selector: 'pcw-reference-create-dialog',
  standalone: true,
  imports: [MatDialogModule, ModalHeaderComponent, CustomerFormComponent, EquipmentCatalogueFormComponent, OperatorFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-header [title]="'Add ' + data.spec.definition.singular"/>
    <mat-dialog-content>
      @switch (data.spec.entity) {
        @case ('customer') { <pcw-customer-form [busy]="saving()" [error]="error()" (save)="save($event)" (cancel)="close()"/> }
        @case ('equipment') { <pcw-equipment-catalogue-form [busy]="saving()" [error]="error()" (save)="save($event)" (cancel)="close()"/> }
        @case ('operator') { <pcw-operator-form [busy]="saving()" [error]="error()" (save)="save($event)" (cancel)="close()"/> }
      }
    </mat-dialog-content>
  `,
})
export class ReferenceCreateDialogComponent implements DialogCloseGuard {
  protected readonly data = inject<ReferenceCreateData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ReferenceCreateDialogComponent, boolean>);
  private readonly dialog = inject(DialogService);
  private readonly repository = inject(ReferenceStoreService);
  private readonly customer = viewChild(CustomerFormComponent);
  private readonly equipment = viewChild(EquipmentCatalogueFormComponent);
  private readonly operator = viewChild(OperatorFormComponent);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    const dirty = this.customer()?.isDirty() || this.equipment()?.isDirty() || this.operator()?.isDirty();
    return !dirty || this.dialog.confirmation({title: 'Discard new record?', message: 'Your unsaved details will be lost.', confirmLabel: 'Discard', tone: 'amber'});
  };

  protected async close(): Promise<void> { if (await this.canClose()) this.ref.close(); }

  protected async save(value: Record<string, unknown>): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true); this.error.set(null);
    try { await this.repository.save(this.data.spec, value); this.saving.set(false); this.ref.close(true); }
    catch (e) { this.error.set((e as Error).message); this.saving.set(false); }
  }
}
