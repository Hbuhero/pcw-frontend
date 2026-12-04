import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MONTHS, Worksheet} from '../../../../store/entities/worksheet/worksheet.model';
import {Effective, invoice, money, reportModel} from '../../../../shared/helpers/worksheet-calc.helper';

/**
 * The printable report and invoice (A4 portrait). It renders inside the page; printing adds
 * `ws-print` to <body>, and the global print rules hide the app chrome around it.
 */
@Component({
  selector: 'pcw-worksheet-export',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './worksheet-export.component.html',
  styleUrl: './worksheet-export.component.scss',
})
export class WorksheetExportComponent {
  readonly kind = input.required<'report' | 'invoice'>();
  readonly sheet = input.required<Worksheet>();
  readonly eff = input.required<Effective>();
  readonly year = input.required<number>();
  readonly month = input.required<number>();
  readonly withPrices = input(true);
  readonly invoiceSheet = input<Worksheet | null>(null);
  readonly invoiceEff = input<Effective | null>(null);
  readonly invoicePeriod = input<{from: string; to: string; label: string}>({from: '', to: '', label: ''});
  readonly withPricesChange = output<boolean>();
  readonly back = output<void>();
  readonly print = output<void>();

  protected readonly money = money;
  protected readonly title = computed(() => this.kind() === 'invoice' ? 'Invoice' : 'Equipment work report');
  protected readonly period = computed(() => this.kind() === 'invoice' ? this.invoicePeriod().label : `${MONTHS[this.month()]} ${this.year()}`);
  protected readonly report = computed(() => this.kind() === 'report'
    ? reportModel(this.sheet(), this.eff(), this.year(), this.month(), this.withPrices()) : null);
  protected readonly bill = computed(() => {
    const sheet = this.invoiceSheet(), eff = this.invoiceEff(), period = this.invoicePeriod();
    return this.kind() === 'invoice' && sheet && eff ? invoice(sheet, eff, period.from, period.to) : null;
  });
  protected readonly subtotal = computed(() => {
    return this.bill()?.subtotal ?? this.report()?.subtotal ?? 0;
  });
  protected readonly vat = computed(() => this.subtotal() * this.sheet().vatPercent / 100);
  /** Date column, one column per rental line, the lowbed, and the trip remarks. */
  protected readonly reportGrid = computed(() => `56px repeat(${this.sheet().lines.length + 1}, minmax(0, 1fr)) 170px`);
}
