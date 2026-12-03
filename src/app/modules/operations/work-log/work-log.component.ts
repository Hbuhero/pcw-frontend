import {ChangeDetectionStrategy, Component, DestroyRef, HostListener, computed, inject, signal, viewChild} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {CheckboxComponent, InputComponent, RadioGroupComponent, SelectComponent, SelectOption, TextareaComponent} from '../../../shared/ui/forms/forms.components';
import {ConfirmService, DialogComponent, ModalHeaderComponent} from '../../../shared/ui/overlays/overlays.components';
import {AccessService} from '../../../services/access.service';
import {ApiError} from '../../../services/api.service';
import {RentalService} from '../data/rental.service';
import {RentalPreview} from '../../../store/entities/rental/rental.model';
import {RentalActionsComponent} from '../rental/actions/rental-actions.component';
import {darDate} from '../../../shared/domain/operational-date';
import {
  BILLABLE, EquipmentChoice, MARK_CYCLE, MONTHS, RentalChoice, SheetDraft, SheetLine, SheetUnit, Worksheet,
  addDays, dayLabel, draftSize, emptyDraft, extraKey, longDate, markKey, monthEnd, monthStart, parseIso, remarkKey, validIso,
} from '../../../shared/domain/worksheet.model';
import {
  GridCell, SheetColumn, effective, extraHourRate, isOffHire, money, monthModel, offHireLabel, rateText, siteAt, tripDescription, unitLabel,
} from '../../../shared/domain/worksheet-calc';
import {WorksheetCommand, WorksheetService} from '../data/worksheet.service';
import {WorksheetExportComponent} from './worksheet-export/worksheet-export.component';

type DialogKind = 'machine' | 'replace' | 'offHire' | 'backOnHire' | 'trip' | 'remark' | 'extRate' | 'extDay' | 'site' | 'save' | 'export';
type Pending = {kind: 'export'} | {kind: 'print'} | {kind: 'rental'; uid: string} | null;
interface DialogState {kind: DialogKind; title: string; sub?: string; line?: SheetLine; unit?: SheetUnit; date?: string; itemUid?: string | null; pending?: Pending;}
interface DialogForm {
  equipmentUid: string | null; dailyRate: string; startDate: string; lastDay: string; backDay: string;
  tripCount: string; price: string; origin: string; destination: string; text: string; rate: string;
  hours: string; dayPrice: string; siteChoice: string | null; newSite: string;
  exportKind: 'report' | 'invoice'; withPrices: boolean; range: 'month' | 'rental' | 'custom'; from: string; to: string;
}
interface MenuState {column: SheetColumn; top: number; left: number;}
interface MenuAction {label: string; tone?: 'danger'; run: () => void;}
interface RentalMenuState {top: number; left: number;}

const NEW_SITE = '__new__';
const blankForm = (): DialogForm => ({
  equipmentUid: null, dailyRate: '', startDate: '', lastDay: '', backDay: '', tripCount: '1', price: '', origin: '', destination: '',
  text: '', rate: '', hours: '', dayPrice: '', siteChoice: NEW_SITE, newSite: '',
  exportKind: 'report', withPrices: true, range: 'month', from: '', to: '',
});

/**
 * The monthly work sheet: one rental, one month, every machine a column, every day a row.
 *
 * Grid taps and typed hours are kept as a draft and saved together ("Save changes"), so
 * marking a month is instant; anything entered in a dialog is saved when the dialog is
 * confirmed. Every write carries the sheet's revision, so two people editing the same
 * rental cannot silently overwrite each other — the second is asked to reload, and the
 * draft survives the reload.
 */
@Component({
  selector: 'pcw-work-log-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonComponent, InputComponent, SelectComponent, TextareaComponent, CheckboxComponent, RadioGroupComponent,
    DialogComponent, ModalHeaderComponent, WorksheetExportComponent, RentalActionsComponent, RouterLink],
  templateUrl: './work-log.component.html',
  styleUrl: './work-log.component.scss',
})
export class WorkLogComponent {
  private readonly api = inject(WorksheetService);
  private readonly access = inject(AccessService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly rentalApi = inject(RentalService);
  private readonly rentalActions = viewChild(RentalActionsComponent);
  private readonly monthFromUrl: boolean;

  protected readonly money = money;
  protected readonly rateText = rateText;
  protected readonly unitLabel = unitLabel;
  protected readonly offHireLabel = offHireLabel;
  protected readonly dayLabel = dayLabel;
  protected readonly tripDescription = tripDescription;
  protected readonly NEW_SITE = NEW_SITE;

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

  protected readonly dialog = signal<DialogState | null>(null);
  protected readonly dialogBusy = signal(false);
  protected readonly dialogError = signal<string | null>(null);
  protected form: DialogForm = blankForm();
  protected readonly equipment = signal<EquipmentChoice[]>([]);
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
  protected readonly equipmentOptions = computed<SelectOption<string>[]>(() => this.equipment().map(row => ({
    value: row.uid, label: `${row.code} — ${row.name}`, note: row.dailyRate === null ? undefined : `${row.currency || 'TZS'} ${money(row.dailyRate)}/day`,
  })));
  /** Every machine on the rental, for the lowbed dialog, with its state on the line. */
  protected readonly tripEquipmentOptions = computed<SelectOption<string>[]>(() => (this.sheet()?.lines || []).flatMap(line => line.units.map(unit => ({
    value: unit.equipmentUid, label: unitLabel(unit), note: unit.active ? 'Active' : unit.returnedOn ? 'Returned' : 'Inactive',
  }))));
  protected readonly siteOptions = computed<SelectOption<string>[]>(() => [
    {value: NEW_SITE, label: 'Create new site'}, ...(this.sheet()?.sites || []).map(site => ({value: site, label: site})),
  ]);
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
    return this.confirm.ask({title: 'Leave without saving?', message: `${this.unsaved()} unsaved change(s) on the work sheet will be lost.`,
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
    if (this.unsaved()) { this.openDialog('save', {title: 'Save changes?', sub: 'Save this work sheet before opening another rental.', pending: {kind: 'rental', uid}}); return; }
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
    if (error instanceof ApiError && error.code === WorksheetService.STALE) {
      await this.confirm.notify({title: 'Someone else changed this work sheet', message: `The latest version will be loaded. ${staleHint}`, tone: 'amber'});
      await this.reload();
      return;
    }
    await this.confirm.notify({title: 'Could not save', message: (error as Error).message, tone: 'rose'});
  }

  private flash(text: string): void {
    this.notice.set(text);
    setTimeout(() => { if (this.notice() === text) this.notice.set(null); }, 4000);
  }

  // ── Dialogs ───────────────────────────────────────────────────────────────

  private openDialog(kind: DialogKind, state: Omit<DialogState, 'kind'>, form: Partial<DialogForm> = {}): void {
    this.menu.set(null);
    this.form = {...blankForm(), ...form};
    this.dialogError.set(null);
    this.dialog.set({kind, ...state});
  }

  protected closeDialog(): void { if (!this.dialogBusy()) this.dialog.set(null); }

  protected async searchEquipment(search: string): Promise<void> {
    try { this.equipment.set(await this.api.equipment(search)); } catch (error) { this.dialogError.set((error as Error).message); }
  }

  protected openMachine(): void {
    this.openDialog('machine', {title: 'Add a machine to this rental', sub: 'The machine gets its own rental line and daily rate.'},
      {startDate: this.dialogStart()});
    void this.searchEquipment('');
  }

  protected equipmentPicked(uid: string | null): void {
    this.form.equipmentUid = uid;
    const choice = this.equipment().find(row => row.uid === uid);
    if (this.dialog()?.kind === 'machine' && choice?.dailyRate != null && !this.form.dailyRate) this.form.dailyRate = String(choice.dailyRate);
  }

  protected openReplace(line: SheetLine, unit: SheetUnit): void {
    this.openDialog('replace', {title: `Add a replacement for ${unitLabel(unit)}`, line, unit,
      sub: `It joins the same rental line and is billed at ${this.rateFor(line) === null ? 'the agreed' : 'TZS ' + money(this.rateFor(line)!)} a day.`},
    {startDate: this.dialogStart()});
    void this.searchEquipment('');
  }

  protected openOffHire(line: SheetLine): void {
    this.openDialog('offHire', {title: `Record a return for ${unitLabel(line)}`, line,
      sub: 'Days between the two dates are off hire and are not billed. Leave the second date empty if the machine has not come back yet.'},
    {lastDay: this.dialogStart()});
  }

  protected openBackOnHire(line: SheetLine): void {
    const open = this.sheet()!.offHires.find(row => row.itemUid === line.itemUid && !row.endDate);
    this.openDialog('backOnHire', {title: `${unitLabel(line)} back on hire`, line,
      sub: `Off hire since ${open ? dayLabel(open.startDate) : '—'}. Choose the day it is back on site.`}, {backDay: this.today});
  }

  protected openTrip(date?: string): void {
    this.openDialog('trip', {title: 'Log a lowbed trip', sub: 'Record the equipment, route, number of trips, and price per trip.'},
      {startDate: date && date >= this.minDate ? date : this.dialogStart()});
  }

  protected openRemark(cell: GridCell): void {
    if (!this.canEdit()) return;
    const itemUid = cell.column.line?.itemUid ?? null;
    const text = this.eff()!.remarks.get(remarkKey(itemUid, cell.date)) || '';
    this.openDialog('remark', {title: text ? 'Edit day remark' : 'Add day remark', itemUid, date: cell.date,
      sub: `${cell.column.line ? cell.column.line.name : 'Lowbed'} · ${longDate(cell.date)}`}, {text});
  }

  protected openExtRate(line: SheetLine): void {
    this.openDialog('extRate', {title: `Extra-hour price for ${unitLabel(line)}`, line,
      sub: `Default: TZS ${rateText((this.rateFor(line) || 0) / 8)} per hour (daily rate ÷ 8). Enter a custom hourly price for this line, or leave it empty to use the default. Day charges still take priority.`},
    {rate: line.extraHourRate === null ? '' : String(line.extraHourRate)});
  }

  protected openExtDay(cell: GridCell): void {
    if (!this.canEdit() || cell.kind !== 'ext') return;
    if (this.unsaved()) {
      void this.confirm.notify({title: 'Save the grid first', message: 'Save your changes, then set this day\'s extra-hours charge.', tone: 'amber'});
      return;
    }
    const line = cell.column.line!;
    const saved = this.sheet()!.extraHours.find(row => row.itemUid === line.itemUid && row.workDate === cell.date);
    this.openDialog('extDay', {title: `Extra hours on ${dayLabel(cell.date)}`, line, date: cell.date,
      sub: `${unitLabel(line)} · enter the extra hours and one total charge for them. Leave the charge empty to use TZS ${rateText(extraHourRate(line, this.rateFor(line) || 0))} per hour.`},
    {hours: saved ? String(saved.hours) : '', dayPrice: saved?.dayPrice == null ? '' : String(saved.dayPrice)});
  }

  protected extKey(event: KeyboardEvent, cell: GridCell): void {
    if (event.altKey && event.key === 'Enter') { event.preventDefault(); this.openExtDay(cell); }
  }

  protected openSite(line: SheetLine, unit: SheetUnit): void {
    this.openDialog('site', {title: `Change site for ${unitLabel(unit)}`, line, unit,
      sub: 'Choose the day the equipment moved. Its work mark for that day stays as entered.'},
    {startDate: monthStart(this.year(), this.month()) < unit.startDate ? unit.startDate : monthStart(this.year(), this.month())});
  }

  protected openExport(): void {
    this.openDialog('export', {title: 'Export', sub: 'A printable monthly report or an invoice. In the print window, choose Save as PDF.'},
      {withPrices: this.reportPrices(), from: monthStart(this.year(), this.month()), to: monthEnd(this.year(), this.month())});
  }

  /** A dialog's default date: today in the current month, else the 1st of the shown month (never earlier than this month). */
  private dialogStart(): string {
    const first = monthStart(this.year(), this.month());
    return first <= this.today ? this.today : first;
  }

  private fail(message: string): void { this.dialogError.set(message); }

  private async command(command: WorksheetCommand, done: string): Promise<void> {
    const sheet = this.sheet();
    if (!sheet) return;
    this.dialogBusy.set(true); this.dialogError.set(null);
    try {
      await this.api.run(sheet, command);
      this.dialogBusy.set(false); this.dialog.set(null);
      await this.reload();
      this.flash(done);
    } catch (error) {
      this.dialogBusy.set(false);
      if (error instanceof ApiError && error.code === WorksheetService.STALE) { this.dialog.set(null); await this.failed(error, 'Then try again.'); }
      else this.fail((error as Error).message);
    }
  }

  protected async confirmDialog(): Promise<void> {
    const state = this.dialog(), form = this.form;
    if (!state || this.dialogBusy()) return;
    const decimal = (value: string) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
    switch (state.kind) {
      case 'machine': {
        if (!form.equipmentUid) return this.fail('Choose the equipment to add.');
        if (form.dailyRate.trim() && !decimal(form.dailyRate)) return this.fail('Enter a valid daily rate of 0 or more.');
        if (!validIso(form.startDate) || form.startDate < this.minDate) return this.fail('Choose a start date in the current month or later.');
        return this.command({field: 'addWorksheetMachine', input: {equipmentUid: form.equipmentUid, dailyRate: form.dailyRate.trim() || null, startDate: form.startDate}}, 'Machine added to the rental.');
      }
      case 'replace': {
        if (!form.equipmentUid) return this.fail('Choose the replacement equipment.');
        if (!validIso(form.startDate) || form.startDate < this.minDate) return this.fail('Choose a start date in the current month or later.');
        return this.command({field: 'replaceWorksheetMachine', input: {itemUid: state.line!.itemUid, equipmentUid: form.equipmentUid, startDate: form.startDate}}, 'Replacement added.');
      }
      case 'offHire': {
        if (!validIso(form.lastDay) || form.lastDay < this.minDate) return this.fail('Choose a last day in the current month or later.');
        if (form.backDay && !validIso(form.backDay)) return this.fail('Choose a valid back-on-site date.');
        if (form.backDay && addDays(form.backDay, -1) < addDays(form.lastDay, 1)) return this.fail('Back on site must be at least two days after the last day on site.');
        return this.command({field: 'recordWorksheetOffHire', input: {itemUid: state.line!.itemUid, lastDayOnSite: form.lastDay, backOnSite: form.backDay || null}}, 'Return recorded.');
      }
      case 'backOnHire':
        if (!validIso(form.backDay) || form.backDay < this.minDate) return this.fail('Choose a back-on-site date in the current month or later.');
        return this.command({field: 'recordWorksheetBackOnHire', input: {itemUid: state.line!.itemUid, backOnSite: form.backDay}}, 'Back on hire recorded.');
      case 'trip': {
        const count = Number(form.tripCount);
        if (!validIso(form.startDate) || form.startDate < this.minDate) return this.fail('Choose a trip date in the current month or later.');
        if (!form.equipmentUid) return this.fail('Select rental equipment to ship.');
        if (!Number.isSafeInteger(count) || count < 1) return this.fail('Enter a whole number of trips greater than zero.');
        if (!decimal(form.price)) return this.fail('Enter a price per trip of 0 or more.');
        if (!form.origin.trim() || !form.destination.trim()) return this.fail('Enter both the origin and destination.');
        return this.command({field: 'logWorksheetTrip', input: {tripDate: form.startDate, equipmentUid: form.equipmentUid, tripCount: count,
          pricePerTrip: form.price.trim(), origin: form.origin.trim(), destination: form.destination.trim()}}, 'Lowbed trip saved.');
      }
      case 'remark':
        return this.command({field: 'setWorksheetRemark', input: {itemUid: state.itemUid ?? null, workDate: state.date!, text: form.text.trim()}},
          form.text.trim() ? 'Remark saved.' : 'Remark removed.');
      case 'extRate':
        if (form.rate.trim() && !decimal(form.rate)) return this.fail('Enter an hourly price of 0 or more.');
        return this.command({field: 'setWorksheetExtraHourRate', input: {itemUid: state.line!.itemUid, rate: form.rate.trim() || null}}, 'Extra-hour price saved.');
      case 'extDay': {
        const hours = Number(form.hours);
        if (!form.hours.trim() || !Number.isFinite(hours) || hours <= 0 || hours > 16 || (hours * 2) % 1) return this.fail('Enter extra hours from 0.5 to 16 in half-hour steps.');
        if (form.dayPrice.trim() && !decimal(form.dayPrice)) return this.fail('Enter a total charge for this day of 0 or more.');
        return this.command({field: 'setWorksheetExtraHoursDay', input: {itemUid: state.line!.itemUid, workDate: state.date!, hours: form.hours.trim(), dayPrice: form.dayPrice.trim() || null}}, 'Day price saved.');
      }
      case 'site': {
        const name = form.siteChoice === NEW_SITE ? form.newSite.trim() : form.siteChoice || '';
        if (!validIso(form.startDate)) return this.fail('Choose a valid move date.');
        if (!name) return this.fail('Enter a site name.');
        return this.command({field: 'moveWorksheetSite', input: {itemUid: state.line!.itemUid, equipmentUid: state.unit!.equipmentUid, movedOn: form.startDate, siteName: name}}, 'Site change saved.');
      }
      case 'export': return this.startExport();
      case 'save': return this.saveThenContinue(true);
    }
  }

  protected async saveThenContinue(saveFirst: boolean): Promise<void> {
    const pending = this.dialog()?.pending ?? null;
    if (saveFirst) {
      this.dialogBusy.set(true);
      const ok = await this.save();
      this.dialogBusy.set(false);
      if (!ok) return;
    }
    this.dialog.set(null);
    if (pending?.kind === 'rental') { if (!saveFirst) this.draft.set(emptyDraft()); await this.switchRental(pending.uid); }
    if (pending?.kind === 'export') await this.showExport();
    if (pending?.kind === 'print') this.print();
  }

  private async startExport(): Promise<void> {
    const form = this.form;
    if (form.exportKind === 'invoice' && form.range === 'custom' && (!validIso(form.from) || !validIso(form.to) || form.from > form.to)) {
      return this.fail('Choose valid custom dates with From on or before To.');
    }
    this.reportPrices.set(form.withPrices);
    this.exportRequest = {kind: form.exportKind, range: form.range, from: form.from, to: form.to};
    if (this.unsaved()) { this.openDialog('save', {title: 'Save changes?', sub: 'Save the work sheet before exporting, so the export matches what is stored.', pending: {kind: 'export'}}); return; }
    this.dialog.set(null);
    await this.showExport();
  }

  private exportRequest: {kind: 'report' | 'invoice'; range: DialogForm['range']; from: string; to: string} = {kind: 'report', range: 'month', from: '', to: ''};

  private async showExport(): Promise<void> {
    const request = this.exportRequest, sheet = this.sheet();
    if (!sheet) return;
    if (request.kind === 'invoice') {
      let from = monthStart(this.year(), this.month()), to = monthEnd(this.year(), this.month());
      if (request.range === 'rental') { from = sheet.startDate; to = sheet.endedOn || [sheet.plannedEndDate || '', this.today, to].sort().at(-1)!; }
      if (request.range === 'custom') { from = request.from; to = request.to; }
      try {
        this.invoiceSheet.set(from === sheet.dateFrom && to === sheet.dateTo ? sheet : await this.api.load(sheet.rentalUid, from, to));
      } catch (error) { await this.confirm.notify({title: 'Could not prepare the invoice', message: (error as Error).message, tone: 'rose'}); return; }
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
    const ok = await this.confirm.ask({title: `Remove ${unitLabel(unit)}?`, tone: 'rose', confirmLabel: 'Remove equipment',
      message: `Its marks and site moves on ${line.name} are deleted, and the machine it replaced continues the line.`});
    if (ok) await this.direct({field: 'removeWorksheetMachine', input: {itemUid: line.itemUid, equipmentUid: unit.equipmentUid}}, `${unitLabel(unit)} removed.`);
  }

  protected async deleteOffHire(line: SheetLine, uid: string, label: string): Promise<void> {
    const ok = await this.confirm.ask({title: 'Delete this off-hire record?', message: `${label} for ${line.name}. Those days become ordinary days again.`, tone: 'rose', confirmLabel: 'Delete record'});
    if (ok) await this.direct({field: 'deleteWorksheetOffHire', input: {uid}}, 'Off-hire record deleted.');
  }

  protected async deleteTrip(uid: string, date: string): Promise<void> {
    const ok = await this.confirm.ask({title: `Delete the trip on ${dayLabel(date)}?`, tone: 'rose', confirmLabel: 'Delete trip'});
    if (ok) await this.direct({field: 'deleteWorksheetTrip', input: {uid}}, 'Trip deleted.');
  }

  protected async clearMonth(): Promise<void> {
    const ok = await this.confirm.ask({title: `Clear ${this.monthLabel()}?`, tone: 'rose', confirmLabel: 'Clear month',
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

  protected printFromPreview(): void {
    if (this.unsaved()) { this.openDialog('save', {title: 'Save changes?', sub: 'Save the work sheet before printing.', pending: {kind: 'print'}}); return; }
    this.print();
  }

  // ── Template helpers ──────────────────────────────────────────────────────

  protected unitSite(line: SheetLine, unit: SheetUnit): string {
    const site = siteAt(this.sheet()!, line.itemUid, unit.equipmentUid, monthEnd(this.year(), this.month()));
    return site ? `Site: ${site}` : 'Site: not set';
  }
  protected offHires(line: SheetLine) { return this.sheet()!.offHires.filter(row => row.itemUid === line.itemUid).sort((a, b) => a.startDate.localeCompare(b.startDate)); }
  protected role(unit: SheetUnit, index: number): string { return unit.own ? 'Original' : `Replacement ${index}`; }
  protected tripTotal(): string {
    const count = Number(this.form.tripCount), price = Number(this.form.price);
    return Number.isFinite(count) && Number.isFinite(price) && count > 0 && this.form.price !== '' ? `TZS ${money(count * price)}` : '—';
  }
  protected trackCell = (_: number, cell: GridCell) => cell.key;
}
