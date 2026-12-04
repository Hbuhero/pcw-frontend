import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal, viewChild} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatButtonModule} from '@angular/material/button';
import {Store} from '@ngrx/store';
import {Actions} from '@ngrx/effects';
import {ModalHeaderComponent} from '../../../../shared/components/modal-header/modal-header.component';
import {EquipmentFormComponent} from '../../../../shared/domain/forms/equipment-form/equipment-form.component';
import {CurrencyCatalogueService} from '../../../../shared/domain/currency-catalogue.service';
import {Currency, EquipmentInput} from '../../../../shared/domain/interfaces';
import {DialogCloseGuard} from '../../../../shared/helpers/dialog-close';
import {DialogService} from '../../../../services/dialog.service';
import {AccessService} from '../../../../services/access.service';
import {AppState} from '../../../../store';
import {isFailure, settled, StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {newRequestRef, StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {SAVE_EQUIPMENT} from '../../../../store/entities/registers/registers.graphql';
import {EquipmentDraft} from '../../../../store/entities/equipment/equipment.model';

export interface EquipmentAddData { record?: Record<string, unknown> & {uid: string}; }

function currencyCode(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : (value as Currency | null)?.code || null;
}

/** The EquipmentInput for a record and the changes to it; the list and detail pages archive through it too. */
export function equipmentInput(value: Record<string, unknown> | Partial<EquipmentDraft>, changes: Record<string, unknown> = {}): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const text = (key: string) => String(v[key] ?? '').trim();
  return {
    code: text('code'), name: text('name'), description: text('description'),
    dailyRate: v['dailyRate'] === null || v['dailyRate'] === '' || v['dailyRate'] === undefined ? null : text('dailyRate'),
    currency: currencyCode(v['currency']), ...changes,
  };
}

/**
 * Create or edit equipment. The record is optional: passing one opens an edit, omitting it creates.
 * Closing with unsaved input asks first. The save goes through the store (StoreItemEffects): the dialog
 * closes on its own request's outcome, and a failure is toasted by the effect while the form stays open.
 */
@Component({
  selector: 'equipment-add',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, ModalHeaderComponent, EquipmentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './equipment-add.component.html',
  styleUrl: './equipment-add.component.scss',
})
export class EquipmentAddComponent implements DialogCloseGuard, OnInit {
  protected readonly data = inject<EquipmentAddData>(MAT_DIALOG_DATA, {optional: true}) ?? {};
  private readonly ref = inject(MatDialogRef<EquipmentAddComponent, boolean>);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);
  private readonly actions$ = inject(Actions);
  private readonly destroyRef = inject(DestroyRef);
  private readonly access = inject(AccessService);
  private readonly catalogue = inject(CurrencyCatalogueService);
  private readonly editor = viewChild(EquipmentFormComponent);
  protected readonly initialValue = (this.data.record ?? null) as EquipmentInput | null;
  protected readonly currencies = signal<Currency[]>([]);
  protected readonly currenciesLoading = signal(true);
  protected readonly currencyError = signal<string | null>(null);
  protected readonly saving = signal(false);

  ngOnInit(): void { void this.loadCurrencies(); }

  protected async loadCurrencies(): Promise<void> {
    this.currenciesLoading.set(true); this.currencyError.set(null);
    try {
      await this.access.ensureLoaded();
      if (!this.access.can('can_view_currencies')) throw new Error('Currency view access is required to select an equipment currency.');
      this.currencies.set(await this.catalogue.list());
    } catch (error) { this.currencyError.set((error as Error).message); }
    finally { this.currenciesLoading.set(false); }
  }

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    return !this.editor()?.isDirty() || this.dialog.confirmation({
      title: this.data.record ? 'Discard changes?' : 'Discard new equipment?',
      message: 'Your unsaved details will be lost.', confirmLabel: 'Discard', tone: 'amber'});
  };

  protected async close(): Promise<void> { if (await this.canClose()) this.ref.close(); }

  protected save(draft: EquipmentDraft): void {
    if (this.saving() || this.currencyError()) return;
    this.saving.set(true);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(outcome => {
      this.saving.set(false);
      if (!isFailure(outcome)) this.ref.close(true);
    });
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.equipment, mutation: SAVE_EQUIPMENT, isInput: true,
      input: equipmentInput(draft, this.data.record ? {uid: this.data.record.uid} : {}),
    }));
  }
}
