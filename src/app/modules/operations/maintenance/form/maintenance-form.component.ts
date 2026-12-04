import {ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {SelectSearchComponent} from '../../../../shared/components/select-search/select-search.component';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {optionSearch} from '../../../../shared/helpers/option-search';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {AccessService} from '../../../../services/access.service';
import {MaintenanceTask, MaintenanceType} from '../../../../store/entities/maintenance/maintenance.model';
import {RentalService} from '../../../../services/rental.service';
import {WorkLogService} from '../../../../services/work-log.service';
import {darDate} from '../../../../shared/helpers/operational-date.helper';
import {MaintenanceService} from '../../../../services/maintenance.service';

/** Revise `task`, or schedule a new one, optionally for a machine and breakdown (from a breakdown page). */
export interface MaintenanceFormData { task?: MaintenanceTask | null; preset?: {equipmentUid?: string; incidentUid?: string}; }

export const MAINTENANCE_TYPES: SelectOption<MaintenanceType>[] = [
  {value: 'INSPECTION', label: 'Inspection'}, {value: 'SERVICE', label: 'Service'}, {value: 'REPAIR', label: 'Repair'}, {value: 'OTHER', label: 'Other'},
];

/**
 * Schedule or revise a maintenance task. Saves itself and closes with the saved task.
 *
 * The breakdowns that can be linked depend on the chosen machine, so they reload when the machine
 * (or the breakdown search) changes; picking another machine clears the link.
 */
@Component({
  selector: 'pcw-maintenance-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, SelectSearchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './maintenance-form.component.html',
  styleUrl: './maintenance-form.component.scss',
})
export class MaintenanceFormComponent implements DialogCloseGuard {
  private readonly data = inject<MaintenanceFormData | null>(MAT_DIALOG_DATA, {optional: true}) ?? {};
  private readonly ref = inject(MatDialogRef<MaintenanceFormComponent, MaintenanceTask>);
  private readonly dialog = inject(DialogService);
  protected readonly rentals = inject(RentalService);
  private readonly work = inject(WorkLogService);
  private readonly maintenance = inject(MaintenanceService);
  protected readonly access = inject(AccessService);

  protected readonly editing = this.data.task ?? null;
  protected readonly types = MAINTENANCE_TYPES;
  protected readonly today = darDate();
  protected readonly canSeeBreakdowns = this.access.can('can_view_breakdowns');
  /** A breakdown this person can't see stays linked, so the machine it belongs to can't change either. */
  protected readonly lockedToIncident = !!this.editing?.incidentUid && !this.canSeeBreakdowns;
  private readonly idempotencyKey = crypto.randomUUID();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    equipmentUid: [{value: this.editing?.equipmentUid ?? this.data.preset?.equipmentUid ?? '', disabled: this.lockedToIncident},
      [Validators.required, (c: AbstractControl) => this.activeMachine(c)]],
    type: [this.editing?.type ?? 'SERVICE' as MaintenanceType, Validators.required],
    dueDate: [this.editing?.dueDate ?? darDate(), [Validators.required, (c: AbstractControl) => this.dueDateRule(c)]],
    title: [this.editing?.title ?? '', [AppValidators.requiredText, Validators.minLength(4)]],
    assigneeUid: [this.editing?.assigneeUid ?? ''],
    incidentUid: [this.editing?.incidentUid ?? (this.canSeeBreakdowns ? this.data.preset?.incidentUid ?? '' : ''),
      (c: AbstractControl) => this.linkableIncident(c)],
    currencyCode: [this.editing?.costCurrency || this.rentals.currencies()[0]?.code || '', Validators.required],
    notes: [this.editing?.notes ?? ''],
  });
  private readonly value = toSignal(this.form.valueChanges, {initialValue: this.form.getRawValue()});
  // Read from the control: a disabled control is missing from valueChanges.
  private readonly equipmentUid = computed(() => { this.value(); return this.form.controls.equipmentUid.value; });
  private readonly incidentUid = computed(() => this.value().incidentUid ?? '');
  private readonly incidentTerm = signal('');
  private contextRequest = 0;
  protected readonly contextLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly selectedEquipment = computed(() => this.rentals.equipment().find(row => row.uid === this.equipmentUid()));
  protected readonly selectedIncident = computed(() => this.canSeeBreakdowns ? this.work.incidents().find(row => row.uid === this.incidentUid()) : undefined);

  protected readonly equipment = optionSearch<string>(() => this.rentals.equipment().map(row => ({
    value: row.uid, label: `${row.code} · ${row.name}`, disabled: !!row.retired, note: row.retired ? 'Retired' : undefined,
  })), {selected: () => this.equipmentUid(), remote: term => this.rentals.searchEquipment(term)});
  protected readonly assignees = optionSearch<string>(() => [{value: '', label: 'Unassigned'},
    ...this.maintenance.assignees().map(row => ({value: row.uid, label: row.name}))],
  {selected: () => this.value().assigneeUid, remote: term => this.maintenance.searchAssignees(term)});
  protected readonly incidents = optionSearch<string>(() => [{value: '', label: 'No linked breakdown'},
    ...this.work.incidents().filter(row => row.equipmentUid === this.equipmentUid())
      .map(row => ({value: row.uid, label: `${row.title || row.uid} · ${row.equipmentName || row.equipmentCode} · ${row.repairStatus.replace('_', ' ')}`}))],
  {selected: () => this.incidentUid(), remote: term => this.incidentTerm.set(term)});

  constructor() {
    this.form.controls.equipmentUid.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.incidentUid.setValue(''));
    effect(() => {
      const equipmentUid = this.equipmentUid(), incidentUid = this.incidentUid(), term = this.incidentTerm();
      untracked(() => void this.loadContext(equipmentUid, incidentUid, term));
    });
    // Equipment and breakdown answers arrive after the form is built; re-check the picks against them.
    effect(() => {
      this.rentals.equipment(); this.work.incidents();
      untracked(() => {
        this.form.controls.equipmentUid.updateValueAndValidity({emitEvent: false});
        this.form.controls.incidentUid.updateValueAndValidity({emitEvent: false});
      });
    });
    effect(() => {
      const list = this.rentals.currencies();
      if (!this.form.controls.currencyCode.value && list.length) untracked(() => this.form.controls.currencyCode.setValue(list[0].code));
    });
  }

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    if (!this.form.dirty) return true;
    return this.dialog.confirmation({
      title: this.editing ? 'Discard maintenance revision?' : 'Discard maintenance draft?',
      message: this.editing ? 'Unsaved changes to this task will be lost.' : 'Unsaved schedule details will be lost.',
      confirmLabel: 'Discard', tone: 'amber',
    });
  };

  private async loadContext(equipmentUid: string, incidentUid: string, search: string): Promise<void> {
    const request = ++this.contextRequest;
    if (!equipmentUid) { this.contextLoading.set(false); return; }
    this.contextLoading.set(true);
    try {
      await this.rentals.loadEquipmentChoice(equipmentUid);
      if (!this.canSeeBreakdowns) return;
      const incidents = await this.work.loadIncidents({equipmentUid, ...(search ? {search} : {})});
      if (incidents === null) throw new Error(this.work.error() || 'Could not load equipment breakdowns.');
      if (incidentUid && !incidents.items.some(row => row.uid === incidentUid)) await this.work.loadIncident(incidentUid);
    } catch (error) {
      if (request === this.contextRequest) this.serverError.set((error as Error).message);
    } finally {
      if (request === this.contextRequest) this.contextLoading.set(false);
    }
  }

  private activeMachine(c: AbstractControl): ValidationErrors | null {
    if (!c.value || !this.rentals) return null;
    const row = this.rentals.equipment().find(e => e.uid === c.value);
    if (!row) return null; // not loaded yet; the server has the last word
    return row.retired ? {server: 'Choose an active physical machine'} : null;
  }

  /** Today or later; a revision may keep the date it already has, even once overdue. */
  private dueDateRule(c: AbstractControl): ValidationErrors | null {
    const v = String(c.value || '');
    if (!v) return null;
    return v < darDate() && v !== this.editing?.dueDate ? {pastDate: true} : null;
  }

  private linkableIncident(c: AbstractControl): ValidationErrors | null {
    const uid = c.value as string;
    if (!uid || !this.form) return null;
    if (!this.canSeeBreakdowns) return uid === this.editing?.incidentUid ? null : {server: 'Choose an accessible breakdown affecting this machine'};
    const row = this.work.incidents().find(r => r.uid === uid);
    if (!row) return null;
    return row.equipmentUid === this.form.controls.equipmentUid.value ? null : {server: 'Choose a breakdown affecting this machine'};
  }

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || this.contextLoading() || !readyToSubmit(this.form, formEl)) return;
    if (!this.access.can('can_manage_maintenance')) return;
    const v = this.form.getRawValue();
    const draft = {
      currencyCode: v.currencyCode, equipmentUid: v.equipmentUid, type: v.type, title: v.title.trim(), dueDate: v.dueDate,
      assigneeUid: v.assigneeUid || null, notes: v.notes.trim(), incidentUid: v.incidentUid || null, idempotencyKey: this.idempotencyKey,
    };
    this.saving.set(true); this.serverError.set(null);
    try {
      const task = this.editing
        ? await this.maintenance.revise(this.editing.uid, draft, this.editing.version, this.access.displayName())
        : await this.maintenance.schedule(draft, this.access.displayName());
      this.ref.close(task);
    } catch (e) {
      this.serverError.set((e as Error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
