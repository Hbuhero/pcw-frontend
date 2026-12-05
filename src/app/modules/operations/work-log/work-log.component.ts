import {ChangeDetectionStrategy, Component, DestroyRef, HostListener, computed, inject, signal, viewChild} from '@angular/core';
import {ComponentType} from '@angular/cdk/portal';
import {ReactiveFormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {SelectSearchComponent} from '../../../shared/components/select-search/select-search.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {optionSearch} from '../../../shared/helpers/option-search';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {OperationError} from '../../../services/graphql-envelope';
import {RentalService} from '../../../services/rental.service';
import {RentalPreview} from '../../../store/entities/rental/rental.model';
import {RentalActionButtonsComponent} from '../rental/rental-action-buttons/rental-action-buttons.component';
import {darDate} from '../../../shared/helpers/operational-date.helper';
import {
  BILLABLE, MARK_CYCLE, MONTHS, RentalChoice, SheetDraft, SheetLine, SheetUnit, Worksheet,
  dayLabel, draftSize, emptyDraft, extraKey, longDate, markKey, monthEnd, monthStart, parseIso, remarkKey, validIso,
} from '../../../store/entities/worksheet/worksheet.model';
import {
  GridCell, SheetColumn, effective, extraHourRate, isOffHire, money, monthModel, offHireLabel, rateText, siteAt, tripDescription, unitLabel,
} from '../../../shared/helpers/worksheet-calc.helper';
import {WorksheetCommand, WorksheetService} from '../../../services/worksheet.service';
import {WorksheetExportComponent} from './worksheet-export/worksheet-export.component';
import {WorksheetDialogData, WorksheetDialogResult} from './dialogs/worksheet-dialog';
import {MachineDialogComponent, MachineDialogData} from './dialogs/machine-dialog/machine-dialog.component';
import {OffHireDialogComponent, OffHireDialogData} from './dialogs/off-hire-dialog/off-hire-dialog.component';
import {TripDialogComponent, TripDialogData} from './dialogs/trip-dialog/trip-dialog.component';
import {RemarkDialogComponent, RemarkDialogData} from './dialogs/remark-dialog/remark-dialog.component';
import {ExtraHoursDialogComponent, ExtraHoursDialogData} from './dialogs/extra-hours-dialog/extra-hours-dialog.component';
import {SiteMoveDialogComponent, SiteMoveDialogData} from './dialogs/site-move-dialog/site-move-dialog.component';
import {ExportDialogComponent, ExportDialogData, ExportRequest} from './dialogs/export-dialog/export-dialog.component';

interface MenuState {column: SheetColumn; top: number; left: number;}
interface MenuAction {label: string; tone?: 'danger'; run: () => void;}
interface RentalMenuState {top: number; left: number;}
/** The fields every work-sheet dialog gets from the page; each dialog's own data adds the rest. */
type OwnData<D extends WorksheetDialogData> = Omit<D, 'sheet' | 'minDate'>;

/**
 * The monthly work sheet: one rental, one month, every machine a column, every day a row.
 *
 * Grid taps and typed hours are kept as a draft and saved together ("Save changes"), so
 * marking a month is instant; each dialog (./dialogs) validates its own form and saves its one
 * command when confirmed. Every write carries the sheet's revision, so two people editing the same
 * rental cannot silently overwrite each other — the second is asked to reload, and the
 * draft survives the reload.
 */
@Component({
  selector: 'pcw-work-log-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule, SelectSearchComponent,
    WorksheetExportComponent, RentalActionButtonsComponent],
  templateUrl: './work-log.component.html',
  styleUrl: './work-log.component.scss',
})
export class WorkLogComponent {
  private readonly api = inject(WorksheetService);
  private readonly access = inject(AccessService);
  private readonly dialog = inject(DialogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly rentalApi = inject(RentalService);
  private readonly rentalActions = viewChild(RentalActionButtonsComponent);
  private readonly monthFromUrl: boolean;

  protected readonly money = money;
  protected readonly rateText = rateText;
  protected readonly unitLabel = unitLabel;
  protected readonly offHireLabel = offHireLabel;
  protected readonly dayLabel = dayLabel;
  protected readonly tripDescription = tripDescription;

  protected readonly today = darDate();
  /** Dialog entries are for the current month onward, as on paper. */
  protected readonly minDate = this.today.slice(0, 8) + '01';
  protected readonly canEdit = computed(() => this.access.can('can_write_workdays'));
  protected readonly canPrice = computed(() => this.canEdit() && this.access.can('can_manage_rentals'));

  protected readonly rentals = signal<RentalChoice[]>([]);
  protected readonly rentalUid = signal('');
  protected readonly year = signal(parseIso(this.today).y);
  protected readonly month = signal(parseIso(this.today).m);
  protected readonly sheet = signal<Worksheet | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly draft = signal<SheetDraft>(emptyDraft());
  protected readonly saving = signal(false);
  protected readonly notice = signal<string | null>(null);
  protected readonly legendOpen = signal(false);

  protected readonly menu = signal<MenuState | null>(null);
  /** The rental behind the sheet, for the hamburger menu's rental actions (managers only). */
  protected readonly rental = signal<RentalPreview | null>(null);
  protected readonly canViewRental = computed(() => this.access.can('can_view_rentals'));
  protected readonly rentalMenu = signal<RentalMenuState | null>(null);
  protected readonly rentalLink = computed(() => [(this.router.url.startsWith('/development/') ? '/development' : '') + '/rentals', this.rentalUid()]);
  /** Sheet shortcuts first, then the rental's own lifecycle actions. */
  protected readonly sheetMenuActions = computed<MenuAction[]>(() => {
    const sheet = this.sheet();
    if (!sheet) return [];
    const active = this.canEdit() && sheet.status === 'ACTIVE';
    return [
      ...(active && this.canPrice() ? [{label: 'Add machine', run: () => this.openMachine()}] : []),
      ...(active ? [{label: 'Log lowbed trip', run: () => this.openTrip()}] : []),
      {label: 'Export', run: () => this.openExport()},
      {label: 'Go to rental start', run: () => this.goToStart()},
      ...(this.canEdit() ? [{label: 'Clear month', tone: 'danger' as const, run: () => void this.clearMonth()}] : []),
    ];
  });
  protected readonly rentalMenuActions = computed<MenuAction[]>(() => (this.rentalActions()?.available() || [])
    .map(item => ({label: item.label, tone: item.tone, run: () => this.rentalActions()!.open(item.action)})));

  protected readonly view = signal<'sheet' | 'report' | 'invoice'>('sheet');
  protected readonly reportPrices = signal(true);
  protected readonly invoiceSheet = signal<Worksheet | null>(null);
  protected readonly invoiceRange = signal<{from: string; to: string; label: string}>({from: '', to: '', label: ''});

  protected readonly unsaved = computed(() => draftSize(this.draft()));
  protected readonly monthLabel = computed(() => `${MONTHS[this.month()]} ${this.year()}`);
  protected readonly eff = computed(() => { const sheet = this.sheet(); return sheet ? effective(sheet, this.draft()) : null; });
  protected readonly model = computed(() => {
    const sheet = this.sheet(), eff = this.eff();
    return sheet && eff ? monthModel(sheet, eff, this.year(), this.month()) : null;
  });
  protected readonly invoiceEff = computed(() => { const sheet = this.invoiceSheet(); return sheet ? effective(sheet, this.draft()) : null; });
  protected readonly gridColumns = computed(() => {
    const model = this.model();
    if (!model) return '';
    return 'var(--ws-date) ' + model.columns.map(column => column.kind === 'ext' ? 'var(--ws-ext)'
      : column.kind === 'tripRemark' ? 'minmax(260px, 1.6fr)' : column.kind === 'trip' ? 'minmax(118px, 1fr)' : 'minmax(var(--ws-unit), 1fr)').join(' ');
  });
  /** The grid is at least as wide as its columns' minimums, and fills the space beyond that. */
  protected readonly gridMinWidth = computed(() => {
    const columns = this.model()?.columns || [];
    const units = columns.filter(column => column.kind === 'unit').length, ext = columns.filter(column => column.kind === 'ext').length;
    return `calc(var(--ws-date) + ${units} * var(--ws-unit) + ${ext} * var(--ws-ext) + 378px)`;
  });
  protected readonly canGoBack = computed(() => {
    const sheet = this.sheet();
    return !sheet || monthStart(this.year(), this.month()) > sheet.startDate.slice(0, 8) + '01';
  });
  protected readonly rentalOptions = computed<SelectOption<string>[]>(() => this.rentals().map(row => ({
    value: row.uid, label: row.title || row.reference, note: row.status === 'ENDED' ? 'Ended' : undefined,
  })));
  /** The picker lists the first page of rentals; typing asks the server for more. */
  protected readonly rentalSearch = optionSearch(() => this.rentalOptions(), {selected: () => this.rentalUid(), remote: term => this.loadRentals(term)});
  protected readonly menuActions = computed<MenuAction[]>(() => {
    const menu = this.menu();
    return menu ? this.actionsFor(menu.column) : [];
  });
  protected readonly vatLabel = computed(() => `VAT ${this.sheet()?.vatPercent ?? 18}%`);

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    const month = params.get('month');
    this.monthFromUrl = !!month && /^\d{4}-\d{2}$/.test(month);
    if (month && this.monthFromUrl) { this.year.set(Number(month.slice(0, 4))); this.month.set(Number(month.slice(5)) - 1); }
    void this.loadRentals('', params.get('rental'));
    const unload = (event: BeforeUnloadEvent) => { if (this.unsaved()) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', unload);
    inject(DestroyRef).onDestroy(() => { window.removeEventListener('beforeunload', unload); document.body.classList.remove('ws-print'); });
  }

  /** Route guard: leaving with unsaved grid edits asks first. */
  async canLeave(): Promise<boolean> {
    if (!this.unsaved()) return true;
    return this.dialog.confirmation({title: 'Leave without saving?', message: `${this.unsaved()} unsaved change(s) on the work sheet will be lost.`,
      tone: 'rose', confirmLabel: 'Leave without saving', cancelLabel: 'Stay'});
  }

  // ── Loading ───────────────────────────────────────────────────────────────

  protected async loadRentals(search = '', preferred: string | null = null): Promise<void> {
    try {
      const rows = await this.api.rentals(search);
      const current = this.rentals().find(row => row.uid === this.rentalUid());
      this.rentals.set(current && !rows.some(row => row.uid === current.uid) ? [current, ...rows] : rows);
      if (!this.rentalUid()) {
        const pick = rows.find(row => row.uid === preferred) || rows.find(row => row.status === 'ACTIVE') || rows[0];
        if (pick) {
          this.rentalUid.set(pick.uid);
          // A shared link keeps its month; otherwise the calendar opens on the rental's start.
          if (!this.monthFromUrl) this.showStartMonth(pick.startDate);
          await this.reload();
        }
      }
    } catch (error) { this.loadError.set((error as Error).message); }
  }

  protected async reload(): Promise<void> {
    const uid = this.rentalUid();
    if (!uid) return;
    this.loading.set(true); this.loadError.set(null);
    try {
      const sheet = await this.api.load(uid, monthStart(this.year(), this.month()), monthEnd(this.year(), this.month()));
      if (uid !== this.rentalUid()) return;
      this.sheet.set(sheet);
      this.draft.set(this.prune(sheet, this.draft()));
      this.syncUrl();
      void this.loadRental(uid);
    } catch (error) { this.loadError.set((error as Error).message); }
    finally { this.loading.set(false); }
  }

  private async loadRental(uid: string): Promise<void> {
    if (!this.access.can('can_manage_rentals')) return;
    try { const row = await this.rentalApi.fetch(uid); if (uid === this.rentalUid()) this.rental.set(row); }
    catch { if (uid === this.rentalUid()) this.rental.set(null); }
  }

  /** After a rental action: the sheet, the rental and the picker's statuses may all have changed. */
  protected async rentalChanged(): Promise<void> {
    await Promise.all([this.reload(), this.loadRentals()]);
  }

  private showStartMonth(startDate: string): void {
    if (!validIso(startDate)) return;
    const {y, m} = parseIso(startDate);
    this.year.set(y); this.month.set(m);
  }

  /** Drop draft cells a reload made impossible (off hire now, or the machine was removed). */
  private prune(sheet: Worksheet, draft: SheetDraft): SheetDraft {
    const units = new Set(sheet.lines.flatMap(line => line.units.map(unit => `${line.itemUid}|${unit.equipmentUid}`)));
    const items = new Set(sheet.lines.map(line => line.itemUid));
    const keep = <T>(record: Record<string, T>, test: (parts: string[]) => boolean) =>
      Object.fromEntries(Object.entries(record).filter(([key]) => test(key.split('|'))));
    return {
      marks: keep(draft.marks, ([item, unit, date]) => units.has(`${item}|${unit}`) && !isOffHire(sheet, item, date)),
      extra: keep(draft.extra, ([item, date]) => items.has(item) && !isOffHire(sheet, item, date)),
      rates: keep(draft.rates, ([item]) => items.has(item)),
    };
  }

  private syncUrl(): void {
    const month = `${this.year()}-${String(this.month() + 1).padStart(2, '0')}`;
    void this.router.navigate([], {relativeTo: this.route, replaceUrl: true,
      queryParams: {rental: this.rentalUid() || null, month: month === this.today.slice(0, 7) ? null : month}});
  }

  protected async chooseRental(uid: string | null): Promise<void> {
    if (!uid || uid === this.rentalUid()) return;
    if (this.unsaved() && !await this.saveFirst('Save this work sheet before opening another rental.', 'Discard and switch')) return;
    await this.switchRental(uid);
  }

  private async switchRental(uid: string): Promise<void> {
    this.draft.set(emptyDraft()); this.sheet.set(null); this.rental.set(null); this.rentalUid.set(uid); this.view.set('sheet');
    this.showStartMonth(this.rentals().find(row => row.uid === uid)?.startDate || '');
    await this.reload();
  }

  protected shiftMonth(step: number): void {
    if (step < 0 && !this.canGoBack()) return;
    const index = this.year() * 12 + this.month() + step;
    this.year.set(Math.floor(index / 12)); this.month.set(index % 12);
    void this.reload();
  }

  protected goToStart(): void {
    const sheet = this.sheet();
    if (!sheet) return;
    this.showStartMonth(sheet.startDate); void this.reload();
  }

  protected thisMonth(): void {
    const {y, m} = parseIso(this.today);
    this.year.set(y); this.month.set(m); void this.reload();
  }

  // ── Grid edits (draft) ────────────────────────────────────────────────────

  private setMark(key: string, mark: SheetDraft['marks'][string]): void {
    const sheet = this.sheet()!;
    const [itemUid, equipmentUid, workDate] = key.split('|');
    const saved = sheet.marks.find(row => row.itemUid === itemUid && row.equipmentUid === equipmentUid && row.workDate === workDate);
    const same = (saved?.mark ?? null) === mark.mark && (mark.mark !== 'HOURLY' || (saved?.hours ?? null) === mark.hours);
    this.draft.update(draft => {
      const marks = {...draft.marks};
      if (same) delete marks[key]; else marks[key] = mark;
      return {...draft, marks};
    });
  }

  private setExtra(key: string, hours: number | null): void {
    const sheet = this.sheet()!;
    const [itemUid, workDate] = key.split('|');
    const saved = sheet.extraHours.find(row => row.itemUid === itemUid && row.workDate === workDate)?.hours ?? null;
    this.draft.update(draft => {
      const extra = {...draft.extra};
      if ((saved || null) === (hours || null)) delete extra[key]; else extra[key] = hours;
      return {...draft, extra};
    });
  }

  /** Tap a day: not worked → full → half → breakdown → hourly → not worked. */
  protected pick(cell: GridCell): void {
    if (!this.canEdit() || cell.kind !== 'mark') return;
    const line = cell.column.line!, unit = cell.column.unit!;
    const next = MARK_CYCLE[(MARK_CYCLE.indexOf(cell.mark) + 1) % MARK_CYCLE.length];
    this.setMark(markKey(line.itemUid, unit.equipmentUid, cell.date), {mark: next, hours: null});
    const eff = this.eff()!;
    if (next && BILLABLE.has(next)) {
      // A line bills one machine a day: this mark replaces another machine's billable mark.
      for (const other of line.units) {
        if (other.equipmentUid === unit.equipmentUid) continue;
        const key = markKey(line.itemUid, other.equipmentUid, cell.date);
        const value = eff.marks.get(key);
        if (value && BILLABLE.has(value.mark)) this.setMark(key, {mark: null, hours: null});
      }
    }
    if (next === 'HOURLY' && eff.extra.has(extraKey(line.itemUid, cell.date))) this.setExtra(extraKey(line.itemUid, cell.date), null);
  }

  protected setHourly(cell: GridCell, raw: string): void {
    if (!this.canEdit()) return;
    const hours = raw === '' ? null : Number(raw);
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 8)) return;
    this.setMark(markKey(cell.column.line!.itemUid, cell.column.unit!.equipmentUid, cell.date), {mark: 'HOURLY', hours});
  }

  protected setExtraHours(cell: GridCell, input: HTMLInputElement): void {
    if (!this.canEdit()) return;
    const raw = input.value;
    const hours = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(hours) || hours < 0 || hours > 16 || (hours * 2) % 1) { input.value = cell.extHours ? String(cell.extHours) : ''; return; }
    this.setExtra(extraKey(cell.column.line!.itemUid, cell.date), hours || null);
  }

  protected setRate(line: SheetLine, raw: string): void {
    if (!this.canPrice()) return;
    const rate = Number(raw);
    if (raw === '' || !Number.isFinite(rate) || rate < 0) return;
    this.draft.update(draft => {
      const rates = {...draft.rates};
      if (rate === line.dailyRate) delete rates[line.itemUid]; else rates[line.itemUid] = rate;
      return {...draft, rates};
    });
  }

  protected rateFor(line: SheetLine): number | null { return this.eff()?.rates.get(line.itemUid) ?? null; }

  protected discard(): void { this.draft.set(emptyDraft()); }

  protected async save(): Promise<boolean> {
    const sheet = this.sheet();
    if (!sheet || !this.unsaved() || this.saving()) return !this.unsaved();
    this.saving.set(true);
    try {
      await this.api.saveCells(sheet, this.draft());
      const fresh = await this.api.load(sheet.rentalUid, sheet.dateFrom, sheet.dateTo);
      this.sheet.set(fresh); this.draft.set(emptyDraft());
      this.flash('Work sheet saved.');
      return true;
    } catch (error) {
      await this.failed(error, 'Your unsaved grid changes are kept; save again after reloading.');
      return false;
    } finally { this.saving.set(false); }
  }

  /** A stale revision reloads the saved sheet under the draft; anything else is shown. */
  private async failed(error: unknown, staleHint: string): Promise<void> {
    if (error instanceof OperationError && error.code === WorksheetService.STALE) {
      await this.dialog.notify({title: 'Someone else changed this work sheet', message: `The latest version will be loaded. ${staleHint}`, tone: 'amber'});
      await this.reload();
      return;
    }
    await this.dialog.notify({title: 'Could not save', message: (error as Error).message, tone: 'rose'});
  }

  private flash(text: string): void {
    this.notice.set(text);
    setTimeout(() => { if (this.notice() === text) this.notice.set(null); }, 4000);
  }

  // ── Dialogs ───────────────────────────────────────────────────────────────

  /**
   * Asked before leaving the grid with unsaved edits: save them, go on without them, or stay.
   * Resolves true when the caller should go on.
   */
  private async saveFirst(message: string, skipLabel: string): Promise<boolean> {
    const n = this.unsaved();
    const choice = await this.dialog.choose<'skip'>({title: 'Save changes?', tone: 'amber', icon: 'save',
      message: `${message} ${n} ${n === 1 ? 'change' : 'changes'} on the grid ${n === 1 ? 'is' : 'are'} not saved yet.`,
      buttons: [{title: 'Cancel', value: false}, {title: skipLabel, value: 'skip'}, {title: 'Save changes', value: true}]});
    if (choice === true) return this.save();
    return choice === 'skip';
  }

  /** Open a work-sheet dialog for this sheet; on success reload and say what changed. */
  private async openSheetDialog<D extends WorksheetDialogData>(component: ComponentType<unknown>, data: OwnData<D>, width = '560px'): Promise<void> {
    const sheet = this.sheet();
    if (!sheet) return;
    this.menu.set(null); this.rentalMenu.set(null);
    const result = await this.dialog.open<WorksheetDialogResult, D>({component, width, data: {...data, sheet, minDate: this.minDate} as D});
    if (!result) return;
    if ('stale' in result) { await this.failed(result.stale, 'Then try again.'); return; }
    await this.reload();
    this.flash(result.done);
  }

  protected openMachine(): void {
    void this.openSheetDialog<MachineDialogData>(MachineDialogComponent, {mode: 'add', startDate: this.dialogStart(),
      title: 'Add a machine to this rental', sub: 'The machine gets its own rental line and daily rate.'}, '600px');
  }

  protected openReplace(line: SheetLine, unit: SheetUnit): void {
    void this.openSheetDialog<MachineDialogData>(MachineDialogComponent, {mode: 'replace', line, startDate: this.dialogStart(),
      title: `Add a replacement for ${unitLabel(unit)}`,
      sub: `It joins the same rental line and is billed at ${this.rateFor(line) === null ? 'the agreed' : 'TZS ' + money(this.rateFor(line)!)} a day.`}, '600px');
  }

  protected openOffHire(line: SheetLine): void {
    void this.openSheetDialog<OffHireDialogData>(OffHireDialogComponent, {mode: 'return', line, lastDay: this.dialogStart(),
      title: `Record a return for ${unitLabel(line)}`,
      sub: 'Days between the two dates are off hire and are not billed. Leave the second date empty if the machine has not come back yet.'});
  }

  protected openBackOnHire(line: SheetLine): void {
    const open = this.sheet()!.offHires.find(row => row.itemUid === line.itemUid && !row.endDate);
    void this.openSheetDialog<OffHireDialogData>(OffHireDialogComponent, {mode: 'back', line, backDay: this.today,
      title: `${unitLabel(line)} back on hire`, sub: `Off hire since ${open ? dayLabel(open.startDate) : '—'}. Choose the day it is back on site.`}, '480px');
  }

  protected openTrip(date?: string): void {
    void this.openSheetDialog<TripDialogData>(TripDialogComponent, {tripDate: date && date >= this.minDate ? date : this.dialogStart(),
      title: 'Log a lowbed trip', sub: 'Record the equipment, route, number of trips, and price per trip.'}, '600px');
  }

  protected openRemark(cell: GridCell): void {
    if (!this.canEdit()) return;
    const itemUid = cell.column.line?.itemUid ?? null;
    const text = this.eff()!.remarks.get(remarkKey(itemUid, cell.date)) || '';
    void this.openSheetDialog<RemarkDialogData>(RemarkDialogComponent, {itemUid, date: cell.date, text,
      title: text ? 'Edit day remark' : 'Add day remark', sub: `${cell.column.line ? cell.column.line.name : 'Lowbed'} · ${longDate(cell.date)}`}, '480px');
  }

  protected openExtRate(line: SheetLine): void {
    void this.openSheetDialog<ExtraHoursDialogData>(ExtraHoursDialogComponent, {mode: 'rate', line,
      rate: line.extraHourRate === null ? '' : String(line.extraHourRate), title: `Extra-hour price for ${unitLabel(line)}`,
      sub: `Default: TZS ${rateText((this.rateFor(line) || 0) / 8)} per hour (daily rate ÷ 8). Enter a custom hourly price for this line, or leave it empty to use the default. Day charges still take priority.`}, '480px');
  }

  protected openExtDay(cell: GridCell): void {
    if (!this.canEdit() || cell.kind !== 'ext') return;
    if (this.unsaved()) {
      void this.dialog.notify({title: 'Save the grid first', message: 'Save your changes, then set this day\'s extra-hours charge.', tone: 'amber'});
      return;
    }
    const line = cell.column.line!;
    const saved = this.sheet()!.extraHours.find(row => row.itemUid === line.itemUid && row.workDate === cell.date);
    void this.openSheetDialog<ExtraHoursDialogData>(ExtraHoursDialogComponent, {mode: 'day', line, date: cell.date,
      hours: saved ? String(saved.hours) : '', dayPrice: saved?.dayPrice == null ? '' : String(saved.dayPrice),
      title: `Extra hours on ${dayLabel(cell.date)}`,
      sub: `${unitLabel(line)} · enter the extra hours and one total charge for them. Leave the charge empty to use TZS ${rateText(extraHourRate(line, this.rateFor(line) || 0))} per hour.`}, '520px');
  }

  protected extKey(event: KeyboardEvent, cell: GridCell): void {
    if (event.altKey && event.key === 'Enter') { event.preventDefault(); this.openExtDay(cell); }
  }

  protected openSite(line: SheetLine, unit: SheetUnit): void {
    const first = monthStart(this.year(), this.month());
    void this.openSheetDialog<SiteMoveDialogData>(SiteMoveDialogComponent, {line, unit, movedOn: first < unit.startDate ? unit.startDate : first,
      title: `Change site for ${unitLabel(unit)}`, sub: 'Choose the day the equipment moved. Its work mark for that day stays as entered.'});
  }

  protected async openExport(): Promise<void> {
    this.menu.set(null); this.rentalMenu.set(null);
    const request = await this.dialog.open<ExportRequest, ExportDialogData>({component: ExportDialogComponent, width: '520px',
      data: {monthLabel: this.monthLabel(), withPrices: this.reportPrices(), from: monthStart(this.year(), this.month()), to: monthEnd(this.year(), this.month())}});
    if (!request) return;
    this.reportPrices.set(request.withPrices);
    this.exportRequest = request;
    if (this.unsaved() && !await this.saveFirst('Save the work sheet before exporting, so the export matches what is stored.', 'Export without saving')) return;
    await this.showExport();
  }

  /** A dialog's default date: today in the current month, else the 1st of the shown month (never earlier than this month). */
  private dialogStart(): string {
    const first = monthStart(this.year(), this.month());
    return first <= this.today ? this.today : first;
  }

  private exportRequest: ExportRequest = {kind: 'report', withPrices: true, range: 'month', from: '', to: ''};

  private async showExport(): Promise<void> {
    const request = this.exportRequest, sheet = this.sheet();
    if (!sheet) return;
    if (request.kind === 'invoice') {
      let from = monthStart(this.year(), this.month()), to = monthEnd(this.year(), this.month());
      if (request.range === 'rental') { from = sheet.startDate; to = sheet.endedOn || [sheet.plannedEndDate || '', this.today, to].sort().at(-1)!; }
      if (request.range === 'custom') { from = request.from; to = request.to; }
      try {
        this.invoiceSheet.set(from === sheet.dateFrom && to === sheet.dateTo ? sheet : await this.api.load(sheet.rentalUid, from, to));
      } catch (error) { await this.dialog.notify({title: 'Could not prepare the invoice', message: (error as Error).message, tone: 'rose'}); return; }
      const {y: fy} = parseIso(from), {y: ty} = parseIso(to);
      this.invoiceRange.set({from, to, label: request.range === 'month' ? this.monthLabel() : `${dayLabel(from)} ${fy} – ${dayLabel(to)} ${ty}`});
    }
    this.view.set(request.kind);
    window.scrollTo?.(0, 0);
  }

  protected backToSheet(): void { this.view.set('sheet'); document.body.classList.remove('ws-print'); }

  protected print(): void {
    document.body.classList.add('ws-print');
    const done = () => { document.body.classList.remove('ws-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }

  // ── Column menus and line actions ─────────────────────────────────────────

  protected openMenu(column: SheetColumn, event: MouseEvent): void {
    const actions = this.actionsFor(column);
    if (!actions.length) return;
    if (this.menu()?.column.key === column.key) { this.menu.set(null); return; }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const height = actions.length * 40 + 8, width = 200;
    let top = rect.bottom + 4;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 4);
    this.menu.set({column, top, left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))});
  }

  protected toggleRentalMenu(event: MouseEvent): void {
    if (this.rentalMenu()) { this.rentalMenu.set(null); return; }
    this.menu.set(null);
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect(), width = 240;
    this.rentalMenu.set({top: rect.bottom + 4, left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))});
  }

  @HostListener('window:keydown.escape') protected closeMenu(): void { this.menu.set(null); this.rentalMenu.set(null); }
  @HostListener('window:resize') protected onResize(): void { this.menu.set(null); this.rentalMenu.set(null); }

  private actionsFor(column: SheetColumn): MenuAction[] {
    if (!this.canEdit() || this.sheet()?.status !== 'ACTIVE') return [];
    const line = column.line;
    if (!line) return [];
    if (column.kind === 'ext') return this.canPrice() ? [{label: line.extraHourRate === null ? 'Set extra-hour price' : 'Edit extra-hour price', run: () => this.openExtRate(line)}] : [];
    const unit = column.unit!;
    const actions: MenuAction[] = [];
    const offToday = isOffHire(this.sheet()!, line.itemUid, this.today);
    if (unit.active) {
      actions.push({label: 'Change site', run: () => this.openSite(line, unit)});
      if (this.canPrice()) actions.push({label: 'Replacement', run: () => this.openReplace(line, unit)});
    } else if (unit.startDate <= this.today && !offToday) {
      if (this.canPrice()) actions.push({label: 'Make active', run: () => void this.machineCommand('activateWorksheetMachine', line, unit, `${unitLabel(unit)} is working ${line.name} again.`)});
      if (!unit.returnedOn) actions.push({label: 'Mark returned', run: () => void this.machineCommand('markWorksheetMachineReturned', line, unit, `${unitLabel(unit)} marked returned.`)});
    }
    if (!unit.own && this.canPrice()) actions.push({label: 'Remove equipment', tone: 'danger', run: () => void this.removeUnit(line, unit)});
    return actions;
  }

  protected runAction(action: MenuAction): void { this.menu.set(null); this.rentalMenu.set(null); action.run(); }

  private async machineCommand(field: 'activateWorksheetMachine' | 'markWorksheetMachineReturned', line: SheetLine, unit: SheetUnit, done: string): Promise<void> {
    await this.direct({field, input: {itemUid: line.itemUid, equipmentUid: unit.equipmentUid}}, done);
  }

  private async removeUnit(line: SheetLine, unit: SheetUnit): Promise<void> {
    const ok = await this.dialog.confirmation({title: `Remove ${unitLabel(unit)}?`, tone: 'rose', confirmLabel: 'Remove equipment',
      message: `Its marks and site moves on ${line.name} are deleted, and the machine it replaced continues the line.`});
    if (ok) await this.direct({field: 'removeWorksheetMachine', input: {itemUid: line.itemUid, equipmentUid: unit.equipmentUid}}, `${unitLabel(unit)} removed.`);
  }

  protected async deleteOffHire(line: SheetLine, uid: string, label: string): Promise<void> {
    const ok = await this.dialog.confirmation({title: 'Delete this off-hire record?', message: `${label} for ${line.name}. Those days become ordinary days again.`, tone: 'rose', confirmLabel: 'Delete record'});
    if (ok) await this.direct({field: 'deleteWorksheetOffHire', input: {uid}}, 'Off-hire record deleted.');
  }

  protected async deleteTrip(uid: string, date: string): Promise<void> {
    const ok = await this.dialog.confirmation({title: `Delete the trip on ${dayLabel(date)}?`, tone: 'rose', confirmLabel: 'Delete trip'});
    if (ok) await this.direct({field: 'deleteWorksheetTrip', input: {uid}}, 'Trip deleted.');
  }

  protected async clearMonth(): Promise<void> {
    const ok = await this.dialog.confirmation({title: `Clear ${this.monthLabel()}?`, tone: 'rose', confirmLabel: 'Clear month',
      message: 'Deletes this month\'s day marks, extra hours, remarks, site moves and lowbed trips for this rental. Off-hire records and machines stay.'});
    if (!ok) return;
    const from = monthStart(this.year(), this.month()), to = monthEnd(this.year(), this.month());
    // Unsaved edits for the month go too; other months' edits stay.
    this.draft.update(draft => ({
      ...draft,
      marks: Object.fromEntries(Object.entries(draft.marks).filter(([key]) => { const date = key.split('|')[2]; return date < from || date > to; })),
      extra: Object.fromEntries(Object.entries(draft.extra).filter(([key]) => { const date = key.split('|')[1]; return date < from || date > to; })),
    }));
    await this.direct({field: 'clearWorksheetMonth', input: {year: this.year(), month: this.month() + 1}}, `${this.monthLabel()} cleared.`);
  }

  private async direct(command: WorksheetCommand, done: string): Promise<void> {
    const sheet = this.sheet();
    if (!sheet) return;
    try { await this.api.run(sheet, command); await this.reload(); this.flash(done); }
    catch (error) { await this.failed(error, 'Then try again.'); }
  }

  protected async printFromPreview(): Promise<void> {
    if (this.unsaved() && !await this.saveFirst('Save the work sheet before printing.', 'Print without saving')) return;
    this.print();
  }

  // ── Template helpers ──────────────────────────────────────────────────────

  protected unitSite(line: SheetLine, unit: SheetUnit): string {
    const site = siteAt(this.sheet()!, line.itemUid, unit.equipmentUid, monthEnd(this.year(), this.month()));
    return site ? `Site: ${site}` : 'Site: not set';
  }
  protected offHires(line: SheetLine) { return this.sheet()!.offHires.filter(row => row.itemUid === line.itemUid).sort((a, b) => a.startDate.localeCompare(b.startDate)); }
  protected role(unit: SheetUnit, index: number): string { return unit.own ? 'Original' : `Replacement ${index}`; }
  protected trackCell = (_: number, cell: GridCell) => cell.key;
}
