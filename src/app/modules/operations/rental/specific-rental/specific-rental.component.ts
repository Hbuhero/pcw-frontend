import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatTabsModule} from '@angular/material/tabs';
import {BackButtonComponent} from '../../../../shared/components/back-button/back-button.component';
import {currentHire, hireChain, HireLink} from '../../../../shared/helpers/hire-chain.helper';
import {AccessService} from '../../../../services/access.service';
import {RentalService} from '../../../../services/rental.service';
import {RentalPreviewItem} from '../../../../store/entities/rental/rental.model';
import {RentalActionButtonsComponent} from '../rental-action-buttons/rental-action-buttons.component';

type DetailTab = 'equipment' | 'billing';
const TABS: DetailTab[] = ['equipment', 'billing'];
const TAB_LABELS: Record<DetailTab, string> = {equipment: 'Equipment', billing: 'Billing'};

/** One rental: the agreement, its machines and their hire history, with the actions on an active rental. */
@Component({
  selector: 'specific-rental',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTabsModule, RentalActionButtonsComponent, BackButtonComponent],
  templateUrl: './specific-rental.component.html',
  styleUrl: './specific-rental.component.scss',
})
export class SpecificRentalComponent {
  protected readonly repository = inject(RentalService);
  protected readonly access = inject(AccessService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly query = toSignal(this.route.queryParamMap, {initialValue: this.route.snapshot.queryParamMap});
  private readonly params = toSignal(this.route.paramMap, {initialValue: this.route.snapshot.paramMap});
  protected readonly prefix = this.router.url.startsWith('/development/') ? '/development' : '';
  protected readonly uid = computed(() => this.params().get('id') || '');
  protected readonly row = computed(() => this.repository.get(this.uid()));
  protected readonly detail = computed(() => this.repository.detail(this.uid()));
  protected readonly view = computed<DetailTab>(() => {
    const requested = this.query().get('view') as DetailTab;
    return TABS.includes(requested) ? requested : 'equipment';
  });
  protected readonly tabs = TABS.map((key) => ({key, label: TAB_LABELS[key]}));
  protected readonly notice = signal<string | null>(null);
  protected readonly backParams = this.returnParams();
  protected readonly completionIssues = computed(() => this.repository.completionIssues(this.uid()));
  protected readonly rateCurrency = computed(() => {
    const codes = new Set((this.row()?.items || []).map((item) => item.currency));
    return codes.size === 1 ? [...codes][0] : null;
  });
  protected readonly rateTotal = computed(() => {
    const items = this.row()?.items || [];
    return this.rateCurrency() && items.length && items.every((item) => item.agreedDailyRate !== null)
      ? items.reduce((sum, item) => sum + (item.agreedDailyRate || 0), 0)
      : null;
  });

  constructor() {
    void this.repository.ensureLoaded();
    effect(() => {
      const uid = this.uid();
      if (this.access.can('can_view_rentals')) void this.repository.loadOne(uid).catch(() => {});
    });
  }

  protected reload(): void {
    void this.repository.loadOne(this.uid()).catch(() => {});
  }

  protected setView(key: string): void {
    if (!TABS.includes(key as DetailTab)) return;
    void this.router.navigate([], {relativeTo: this.route, queryParams: {view: key === 'equipment' ? null : key}, queryParamsHandling: 'merge'});
  }

  protected showWork(): void {
    void this.router.navigate([this.prefix + '/work-logs'], {queryParams: {rental: this.uid(), log: 1}});
  }

  protected date(value: string | null): string {
    if (!value) return 'Ongoing';
    const parsed = new Date(value.includes('T') ? value : `${value}T12:00:00+03:00`);
    return Number.isNaN(parsed.getTime())
      ? 'Unavailable'
      : new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Dar_es_Salaam', day: 'numeric', month: 'short', year: 'numeric'}).format(parsed);
  }

  protected money(value: number | null, currency?: string): string {
    return value === null
      ? 'Rate unavailable'
      : `${currency || this.rateCurrency() || ''} ${new Intl.NumberFormat('en-TZ', {maximumFractionDigits: 2}).format(value)}`;
  }

  protected itemRate(item: RentalPreviewItem): string {
    return this.money(item.agreedDailyRate, item.currency);
  }

  protected currentEquipment(item: RentalPreviewItem) {
    return currentHire(item, this.repository.today);
  }

  /** Every machine that worked the item, oldest first; shown once an item has been replaced. */
  protected chain(item: RentalPreviewItem): HireLink[] {
    return hireChain(item, this.repository.today);
  }

  protected async copyReference(): Promise<void> {
    const reference = this.row()?.reference;
    if (!reference) return;
    if (!navigator.clipboard) {
      this.notice.set('Clipboard is unavailable in this browser.');
      return;
    }
    try {
      await navigator.clipboard.writeText(reference);
      this.notice.set(`${reference} copied.`);
    } catch {
      this.notice.set('Could not copy the reference.');
    }
  }

  private returnParams(): Record<string, string> {
    const params: Record<string, string> = {};
    for (const key of ['tab', 'search', 'customer', 'type', 'from', 'to', 'page']) {
      const value = this.route.snapshot.queryParamMap.get(key);
      if (value) params[key] = value;
    }
    return params;
  }
}
