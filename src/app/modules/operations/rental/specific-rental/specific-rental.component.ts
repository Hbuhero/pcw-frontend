import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatTabsModule} from '@angular/material/tabs';
import {BackButtonComponent} from '../../../../shared/components/back-button/back-button.component';
import {currentHire, hireChain, HireLink} from '../../../../shared/helpers/hire-chain.helper';
import {AuthService} from '../../../../services/auth.service';
import {RentalService} from '../../../../services/rental.service';
import {RentalPreviewItem} from '../../../../store/entities/rental/rental.model';
import {RentalActionButtonsComponent} from '../rental-action-buttons/rental-action-buttons.component';
import {RentalActionItem} from '../../../../shared/helpers/rental-actions.helper';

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
  protected readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly query = toSignal(this.route.queryParamMap, {initialValue: this.route.snapshot.queryParamMap});
  private readonly params = toSignal(this.route.paramMap, {initialValue: this.route.snapshot.paramMap});
  protected readonly uid = computed(() => this.params().get('id') || '');
  protected readonly row = computed(() => this.repository.get(this.uid()));
  protected readonly detail = computed(() => this.repository.detail(this.uid()));
  protected readonly view = computed<DetailTab>(() => {
    const requested = this.query().get('view') as DetailTab;
    return TABS.includes(requested) ? requested : 'equipment';
  });
  protected readonly tabs = TABS.map((key) => ({key, label: TAB_LABELS[key]}));
  protected readonly backParams = this.returnParams();
  /** Which rows have their hire history open; `hirePeriods` is already in the cache, so this is a render toggle today — a later server split can gate the fetch here. */
  private readonly expandedItems = signal<ReadonlySet<string>>(new Set());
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
      if (this.auth.hasPermission('can_view_rentals')) void this.repository.loadOne(uid).catch(() => {});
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
    void this.router.navigate(['/work-logs'], {queryParams: {rental: this.uid(), log: 1}});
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

  protected isExpanded(uid: string): boolean { return this.expandedItems().has(uid); }

  protected toggleItem(uid: string): void {
    const next = new Set(this.expandedItems());
    next.has(uid) ? next.delete(uid) : next.add(uid);
    this.expandedItems.set(next);
  }

  /** The rental actions shown in the overflow menu: everything the host offers except releasing a machine. */
  protected menuItems(host: RentalActionButtonsComponent): RentalActionItem[] {
    return host.available().filter((item) => item.action !== 'RELEASE');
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
