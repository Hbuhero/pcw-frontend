import {Component, EventEmitter, inject, Input, OnInit, Output, signal, ViewChild} from '@angular/core';
import {ReferenceRow} from '../../../../shared/components/reference/reference-store.service';
import {EquipmentFormComponent} from '../../../../shared/domain/forms/equipment-form/equipment-form.component';
import {EquipmentDraft} from '../../../../store/entities/equipment/equipment.model';
import {Currency} from '../../../../shared/domain/interfaces';
import {CurrencyCatalogueService} from '../../../../shared/domain/currency-catalogue.service';
import {AccessService} from '../../../../services/access.service';
import {ButtonComponent} from '../../../../shared/ui/actions/actions.components';

@Component({
  selector: 'pcw-equipment-catalogue-form',
  standalone: true,
  imports: [EquipmentFormComponent, ButtonComponent],
  templateUrl: './equipment-form.component.html',
  styleUrl: './equipment-form.component.scss'
})
export class EquipmentCatalogueFormComponent implements OnInit {
  @Input() record: ReferenceRow | null = null;
  @Input() busy = false;
  @Input() readOnly = false;
  @Input() error: string | null = null;
  @Output() save = new EventEmitter<Record<string, unknown>>();
  @Output() cancel = new EventEmitter<void>();
  @ViewChild(EquipmentFormComponent) private editor?: EquipmentFormComponent;
  private readonly catalogue = inject(CurrencyCatalogueService);
  private readonly access = inject(AccessService);
  protected readonly currencies = signal<Currency[]>([]);
  protected readonly currenciesLoading = signal(true);
  protected readonly currencyError = signal<string | null>(null);

  ngOnInit(): void {
    void this.loadCurrencies();
  }

  protected async loadCurrencies(): Promise<void> {
    this.currenciesLoading.set(true);
    this.currencyError.set(null);

    try {
      await this.access.ensureLoaded();
      if (!this.access.can('can_view_currencies')) {
        throw new Error('Currency view access is required to select an equipment currency.');
      }
      this.currencies.set(await this.catalogue.list());
    } catch (error) {
      this.currencyError.set((error as Error).message);
    } finally {
      this.currenciesLoading.set(false);
    }
  }

  protected submit(value: EquipmentDraft): void {
    if (!this.currencyError()) this.save.emit({...value});
  }

  isDirty(): boolean {
    return this.editor?.isDirty() || false;
  }
}
