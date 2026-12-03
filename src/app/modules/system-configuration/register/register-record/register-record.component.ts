import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, FormGroup} from '@angular/forms';
import {MAT_DIALOG_DATA} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {StatusChipComponent} from '../../../../shared/components/status-chip/status-chip.component';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {RegisterDefinition, RegisterKey} from '../../../../shared/domain/registers';
import {businessTimestamp, darDate, darTime} from '../../../../shared/domain/operational-date';
import {EquipmentUnavailability} from '../../../../shared/domain/interfaces';
import {END_EQUIPMENT_UNAVAILABILITY, RECORD_EQUIPMENT_UNAVAILABILITY} from '../../../../store/entities/equipment/equipment.graphql';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {blankRecord, registerFieldValidators} from './register-fields';

type Row = Record<string, any>;
export interface RegisterRecordData {
  key: RegisterKey;
  definition: RegisterDefinition;
  /** The list row to open, or null to create. */
  row: Row | null;
  canManage: boolean;
  /** Called after every change that the list should show (save, archive, unavailability). */
  onChange: () => void;
}

/**
 * One register record in a side sheet: loads the current record, edits it, archives it and, for
 * equipment, records unavailability. Closing with unsaved changes asks first, whether by Escape,
 * the close button or leaving the page (the page's route guard asks this sheet).
 */
@Component({
  selector: 'pcw-register-record',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register-record.component.html',
  styleUrl: './register-record.component.scss',
})
export class RegisterRecordComponent implements DialogCloseGuard {
  private readonly data = inject<RegisterRecordData>(MAT_DIALOG_DATA);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);

  protected readonly key = this.data.key;
  protected readonly definition = this.data.definition;
  protected readonly canManage = this.data.canManage;
  protected readonly creating = signal(!this.data.row);
  protected readonly record = signal<Row | null>(this.data.row);
  protected readonly loading = signal(!!this.data.row);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveMessage = signal<string | null>(null);
  protected readonly openPeriodUid = signal<string | null>(null);

  protected readonly form = new FormGroup<Record<string, FormControl<unknown>>>(Object.fromEntries(this.definition.fields.map(field =>
    [field.key, new FormControl<unknown>('', {validators: registerFieldValidators(this.key, field)})])));
  protected readonly unavailable = new FormGroup({
    reason: new FormControl('', {nonNullable: true, validators: AppValidators.requiredText}),
    at: new FormControl(`${darDate()}T${darTime()}`, {nonNullable: true, validators: AppValidators.requiredText}),
  });
  private snapshot = '';

  constructor() {
    if (this.data.row) void this.load(); else this.fill(blankRecord(this.definition.fields));
  }

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    if (!this.canManage || !this.dirty()) return true;
    return this.dialog.confirmation({title: 'Discard unsaved changes?', message: 'Your changes to this record will be lost.', confirmLabel: 'Discard', tone: 'amber'});
  };

  protected title(): string {
    if (this.creating()) return `Add ${this.definition.singular}`;
    const row = this.record();
    return row?.['name'] || row?.['code'] || this.definition.singular;
  }
  protected inactive(): boolean {
    const row = this.record();
    return !!row && (!!row['archivedAt'] || row['active'] === false || row['isActive'] === false);
  }
  protected inputType(kind: string | undefined): string { return kind === 'email' ? 'email' : kind === 'number' ? 'number' : 'text'; }

  protected async load(): Promise<void> {
    const uid = this.data.row?.['uid'] ?? this.record()?.['uid'];
    this.loading.set(true); this.loadError.set(null);
    try {
      const current = await this.api.one<Row>(this.definition.documents.detail, {uid});
      this.record.set(current); this.fill(current);
    } catch (e) { this.loadError.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async save(formEl: HTMLElement): Promise<void> {
    if (!this.canManage || this.saving() || this.loading() || this.loadError()) return;
    this.saveError.set(null); this.saveMessage.set(null);
    if (!readyToSubmit(this.form, formEl)) return;
    const raw = this.form.getRawValue();
    const input: Record<string, unknown> = {};
    for (const field of this.definition.fields) {
      if (!this.creating() && field.immutable && this.key !== 'currencies') continue;
      const value = String(raw[field.key] ?? '').trim();
      // An emptied optional number is sent as null, so it clears.
      input[field.key] = field.kind === 'number' ? (value === '' ? null : Number(value)) : value;
    }
    if (this.key === 'currencies') input['code'] = String(input['code']).toUpperCase();
    this.saving.set(true);
    try {
      const row = await this.api.save<Row>(this.definition.documents.save, {input: this.creating() ? input : {...input, uid: this.record()!['uid']}});
      this.cache(row); this.record.set(row); this.creating.set(false); this.fill(row);
      this.saveMessage.set('Changes saved.');
      this.data.onChange();
    } catch (e) { this.saveError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async archive(): Promise<void> {
    const row = this.record();
    if (!row || !this.canManage || this.saving() || this.loading() || this.loadError()) return;
    if (this.dirty() && !await this.dialog.confirmation({title: 'Discard unsaved changes?', message: 'Your changes to this record will be lost.', confirmLabel: 'Discard', tone: 'amber'})) return;
    if (!await this.dialog.confirmation({title: `${this.definition.archiveVerb} ${this.definition.singular}?`,
      message: 'The record will remain in history but will no longer appear in active choices.', confirmLabel: this.definition.archiveVerb})) return;
    this.saving.set(true); this.saveError.set(null); this.saveMessage.set(null);
    try {
      const docs = this.definition.documents;
      const changed = await this.api.save<Row>(docs.archive, docs.archiveBy === 'input' ? {input: {uid: row['uid'], active: false}} : {uid: row['uid']});
      this.cache(changed); this.record.set(changed); this.fill(changed);
      this.saveMessage.set('Record is now inactive. Historical references are preserved.');
      this.data.onChange();
    } catch (e) { this.saveError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async recordUnavailable(): Promise<void> {
    const uid = this.record()?.['uid'];
    if (!uid || this.saving()) return;
    this.unavailable.markAllAsTouched();
    if (this.unavailable.invalid) return;
    const {reason, at} = this.unavailable.getRawValue();
    this.saving.set(true); this.saveError.set(null); this.saveMessage.set(null);
    try {
      const period = await this.api.save<EquipmentUnavailability>(RECORD_EQUIPMENT_UNAVAILABILITY,
        {input: {equipmentUid: uid, startedAt: businessTimestamp(at.slice(0, 10), at.slice(11)), reason: reason.trim()}});
      this.openPeriodUid.set(period.uid);
      this.saveMessage.set('Unavailability recorded. The machine is unavailable for assignment.');
      this.data.onChange();
    } catch (e) { this.saveError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async endUnavailable(): Promise<void> {
    const uid = this.openPeriodUid();
    if (!uid || this.saving()) return;
    const reason = this.unavailable.controls.reason;
    reason.markAsTouched();
    if (reason.invalid) return;
    this.saving.set(true); this.saveError.set(null); this.saveMessage.set(null);
    try {
      await this.api.run(END_EQUIPMENT_UNAVAILABILITY, {uid, endedAt: new Date().toISOString(), reason: reason.value.trim()});
      this.openPeriodUid.set(null);
      this.saveMessage.set('Unavailability ended. Check the availability register for current possession.');
      this.data.onChange();
    } catch (e) { this.saveError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  private fill(row: Row): void {
    this.form.reset(Object.fromEntries(this.definition.fields.map(f => [f.key, row[f.key] ?? ''])));
    for (const field of this.definition.fields) {
      const control = this.form.controls[field.key];
      const locked = !this.canManage || (!!field.immutable && !this.creating());
      if (locked) control.disable({emitEvent: false}); else control.enable({emitEvent: false});
    }
    this.snapshot = JSON.stringify(this.form.getRawValue());
  }

  private dirty(): boolean { return JSON.stringify(this.form.getRawValue()) !== this.snapshot; }

  private cache(row: Row): void {
    if (this.key !== 'currencies') return;
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity: StoreItemEntity.currency, storeItem: {...row, id: row['uid']}}));
  }
}
