import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ChipGroupComponent, ChoiceOption, ConfirmService, CounterCardComponent, DataColumn, DataTableComponent,
  DialogComponent, InputComponent, ModalHeaderComponent, RadioGroupComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
import {fileSize} from '../../../shared/helpers/format';
import {
  ALLOWED_FILE_EXTENSIONS, ATTACHMENT_DEFINITIONS, ATTACHMENT_STATS, DELETE_ATTACHMENT_DEFINITION, SAVE_ATTACHMENT_DEFINITION,
} from '../../../store/entities/system-configuration/files.graphql';

type Kind = 'Document' | 'Image';
interface Localized { en: string | null; sw: string | null; }
interface Definition { uid: string; code: string; kind: Kind; maxSizeMb: number | null; isActive: boolean; name: Localized; description: Localized; allowedExtensions: string[]; }
interface Extension { kind: Kind; extension: string; label: string; mime: string; }
interface Stats {
  definitionsTotal: number; definitionsActive: number; definitionsInUse: number; filesTotal: number; filesImages: number; filesDocuments: number; storageBytes: number;
}
const blank = () => ({nameEn: '', nameSw: '', descriptionEn: '', descriptionSw: '', kind: 'Document' as Kind, allowedExtensions: [] as string[],
  maxSizeMb: '', isActive: true});

/**
 * The kinds of document people may attach (a CV, a delivery note, an equipment photo), each with the
 * file types and size it accepts, and what is stored so far.
 */
@Component({
  selector: 'pcw-attachment-rules-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, ChipGroupComponent, CounterCardComponent, DataTableComponent, DialogComponent,
    InputComponent, ModalHeaderComponent, RadioGroupComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attachment-rules.component.html',
  styleUrl: './attachment-rules.component.scss',
})
export class AttachmentRulesComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  protected readonly fileSize = fileSize;

  protected readonly definitions = signal<Definition[]>([]);
  protected readonly extensions = signal<Extension[]>([]);
  protected readonly stats = signal<Stats | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly deleting = signal(false);
  protected readonly edit = editor(blank);
  protected readonly canManage = computed(() => this.access.can('can_manage_attachment_settings'));
  protected readonly kinds: ChoiceOption<Kind>[] = [{value: 'Document', label: 'Document', note: 'PDF, Word, spreadsheets'}, {value: 'Image', label: 'Image', note: 'Photos and scans'}];
  /** Re-read on every change detection pass, so it follows the kind picked in the open form. */
  protected extensionOptions(): ChoiceOption<string>[] {
    return this.extensions().filter(e => e.kind === this.edit.form.kind).map(e => ({value: e.extension, label: e.label || e.extension}));
  }

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Document type', flex: 2}, {key: 'kind', label: 'Kind'}, {key: 'types', label: 'File types', flex: 2},
    {key: 'size', label: 'Largest', align: 'right'}, {key: 'state', label: '', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.definitions().map(d => ({
    uid: d.uid, definition: d, name: {text: d.name.en || d.code, sub: d.description.en || undefined, strong: true}, kind: d.kind,
    types: d.allowedExtensions.length ? d.allowedExtensions.map(e => e.toUpperCase()).join(', ') : 'Any', size: d.maxSizeMb ? `${d.maxSizeMb} MB` : 'System limit',
    state: d.isActive ? null : {label: 'Off', tone: 'neutral'},
  })));

  constructor() { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [definitions, extensions, stats] = await Promise.all([
        this.api.list<Definition>(ATTACHMENT_DEFINITIONS), this.api.list<Extension>(ALLOWED_FILE_EXTENSIONS), this.api.one<Stats>(ATTACHMENT_STATS),
      ]);
      this.definitions.set(definitions); this.extensions.set(extensions); this.stats.set(stats); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected setKind(kind: Kind): void {
    // Types of the other kind are dropped: the backend would reject them.
    const allowed = new Set(this.extensions().filter(e => e.kind === kind).map(e => e.extension));
    this.edit.form = {...this.edit.form, kind, allowedExtensions: this.edit.form.allowedExtensions.filter(e => allowed.has(e))};
  }
  protected sizeError(): string | null {
    const raw = String(this.edit.form.maxSizeMb ?? '').trim();
    return this.edit.tried() && raw !== '' && !(Number.isInteger(Number(raw)) && Number(raw) > 0) ? 'Enter a whole number of megabytes, or leave it blank.' : null;
  }

  protected open(d: Definition): void {
    if (!this.canManage()) return;
    this.edit.start(d.uid, {nameEn: d.name.en ?? '', nameSw: d.name.sw ?? '', descriptionEn: d.description.en ?? '', descriptionSw: d.description.sw ?? '',
      kind: d.kind, allowedExtensions: [...d.allowedExtensions], maxSizeMb: d.maxSizeMb ? String(d.maxSizeMb) : '', isActive: d.isActive});
  }

  protected async save(): Promise<void> {
    const f = this.edit.form; const uid = this.edit.uid();
    const size = String(f.maxSizeMb ?? '').trim();
    const saved = await this.edit.submit(!!f.nameEn.trim() && !this.sizeError(), () => this.api.run(SAVE_ATTACHMENT_DEFINITION, {input: {
      ...(uid ? {uid} : {}), name: {en: f.nameEn.trim(), sw: f.nameSw.trim()}, description: {en: f.descriptionEn.trim(), sw: f.descriptionSw.trim()},
      kind: f.kind, allowedExtensions: f.allowedExtensions, maxSizeMb: size ? Number(size) : 0, isActive: f.isActive,
    }}));
    if (saved) { this.toast.successSnackbar('Document type saved.'); await this.load(); }
  }

  protected async remove(): Promise<void> {
    const uid = this.edit.uid(); if (!uid) return;
    if (!await this.confirm.ask({title: `Delete ${this.edit.form.nameEn}?`, tone: 'rose', confirmLabel: 'Delete',
      message: 'Only a type with no files can be deleted. One that has files can be turned off instead.'})) return;
    this.deleting.set(true);
    try { const {message} = await this.api.run(DELETE_ATTACHMENT_DEFINITION, {uid}); this.toast.successSnackbar(message); this.edit.close(); await this.load(); }
    catch (e) { this.edit.error.set(errorMessage(e)); } finally { this.deleting.set(false); }
  }
}
