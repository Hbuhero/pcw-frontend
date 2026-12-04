import {ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {SelectSearchComponent} from '../../../../shared/components/select-search/select-search.component';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {optionSearch} from '../../../../shared/helpers/option-search';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {queryPage} from '../../../../services/graphql-envelope';
import {AccessService} from '../../../../services/access.service';
import {EQUIPMENT_CHOICES} from '../../../../store/entities/rental/rental.graphql';
import {WorkLogIncident} from '../../../../store/entities/work-log/work-log.model';
import {RentalService} from '../../../../services/rental.service';
import {WorkLogService} from '../../../../services/work-log.service';
import {businessTimestamp, darTime} from '../../../../shared/helpers/operational-date.helper';

export interface AssignmentSaved { assignmentUid: string; equipmentCode: string; revision: number; }

/**
 * Assign a substitute machine to a broken-down rental item. Data is the incident; closes with
 * {@link AssignmentSaved} once saved.
 *
 * Whether a machine can stand in depends on the effective date and time, so availability is
 * reloaded whenever they (or the search term) change, and the chosen machine is re-validated
 * against the fresh answer instead of only being checked on submit.
 */
@Component({
  selector: 'pcw-assignment-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, SelectSearchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assignment-dialog.component.html',
  styleUrl: './assignment-dialog.component.scss',
})
export class AssignmentDialogComponent implements DialogCloseGuard {
  protected readonly incident = inject<WorkLogIncident>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<AssignmentDialogComponent, AssignmentSaved>);
  protected readonly rentals = inject(RentalService);
  private readonly graphql = inject(GraphqlService);
  private readonly work = inject(WorkLogService);
  private readonly access = inject(AccessService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    equipmentUid: ['', [Validators.required, c => { const why = this.eligibility(String(c.value ?? '')); return why ? {eligible: why} : null; }]],
    date: [this.work.today, Validators.required],
    time: [darTime(), Validators.required],
    reason: ['', AppValidators.requiredText],
  });
  private readonly value = toSignal(this.form.valueChanges, {initialValue: this.form.getRawValue()});
  // Separate computeds so typing the reason doesn't refetch: a computed only notifies when its string changes.
  private readonly date = computed(() => this.value().date ?? '');
  private readonly time = computed(() => this.value().time ?? '');
  private readonly term = signal('');
  private request = 0;
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly availabilityError = signal<string | null>(null);
  protected readonly serverError = signal<string | null>(null);
  private readonly availability = signal<Record<string, boolean>>({});

  protected readonly rental = computed(() => this.rentals.get(this.incident.rentalUid));
  protected readonly item = computed(() => this.rental()?.items.find(row => row.uid === this.incident.itemUid));
  private readonly options = computed<SelectOption<string>[]>(() => this.rentals.equipment().map(row => ({
    value: row.uid, label: `${row.name} · ${row.code}`,
    disabled: !!this.eligibility(row.uid), note: this.eligibility(row.uid) || undefined,
  })));
  protected readonly equipment = optionSearch(() => this.options(), {
    selected: () => this.form.controls.equipmentUid.value, remote: term => this.term.set(term),
  });

  constructor() {
    effect(() => {
      const date = this.date(), time = this.time(), term = this.term();
      untracked(() => void this.loadAvailability(date, time, term));
    });
    // A new availability answer can make the chosen machine ineligible (or eligible again).
    effect(() => {
      this.availability(); this.loading();
      untracked(() => this.form.controls.equipmentUid.updateValueAndValidity({emitEvent: false}));
    });
  }

  canClose = (): boolean => !this.saving();

  private async loadAvailability(date: string, time: string, search: string): Promise<void> {
    const request = ++this.request;
    this.loading.set(true); this.availabilityError.set(null); this.availability.set({});
    if (!date || !time) { this.loading.set(false); return; }
    try {
      const [, result] = await Promise.all([
        this.rentals.searchEquipment(search),
        queryPage<{equipmentUid: string; availableForAssignment: boolean}>(this.graphql,EQUIPMENT_CHOICES,
          {page: 1, size: 100, sortBy: 'code'}, {from: businessTimestamp(date, time), filtering: {search}}),
      ]);
      if (request === this.request) this.availability.set(Object.fromEntries(result.items.map(row => [row.equipmentUid, row.availableForAssignment])));
    } catch (error) {
      if (request === this.request) this.availabilityError.set((error as Error).message);
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  /** Why a machine can't stand in, or null when it can. */
  protected eligibility(uid: string): string | null {
    if (!uid) return null;
    const item = this.item(), equipment = this.rentals.equipment().find(row => row.uid === uid);
    if (!item || !equipment) return 'Unavailable';
    if (equipment.retired) return 'Retired';
    if (uid === item.equipmentUid || uid === this.incident.equipmentUid) return 'Original or affected machine';
    if (this.rental()?.items.some(row => row.equipmentUid === uid)) return 'Original item on this rental';
    const available = this.availability()[uid];
    if (available === undefined) return this.loading() ? 'Loading availability' : 'Search to load availability';
    if (!available) return 'Unavailable for the requested assignment';
    return null;
  }

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || this.loading() || !readyToSubmit(this.form, formEl)) return;
    if (!this.access.can('can_write_breakdowns')) { this.serverError.set('You do not have permission to assign replacements.'); return; }
    const {equipmentUid, date, time, reason} = this.form.getRawValue();
    const equipment = this.rentals.equipment().find(row => row.uid === equipmentUid);
    if (!equipment) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const assignment = await this.work.assignReplacement(this.incident.uid, equipment, businessTimestamp(date, time),
        reason, this.access.displayName(), this.rentals.rows(), this.rentals.equipment());
      this.ref.close({assignmentUid: assignment.uid, equipmentCode: equipment.name || equipment.code, revision: this.incident.version + 1});
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
