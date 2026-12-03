import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ChipGroupComponent, ChoiceOption, ConfirmService, CounterCardComponent, DataColumn, DataTableComponent,
  DialogComponent, InputComponent, ModalHeaderComponent, RadioGroupComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {editor} from '../../../shared/components/admin/editor';
import {fileSize} from '../../../shared/helpers/format';
import {CONFIG_STYLES} from '../config.styles';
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
  template: `
    @if (stats(); as s) {
      <div class="stats">
        <ea-counter-card label="Document types in use" [value]="s.definitionsActive" [sub]="s.definitionsTotal + ' set up, ' + s.definitionsInUse + ' with files'"/>
        <ea-counter-card label="Files stored" [value]="s.filesTotal" [sub]="s.filesDocuments + ' documents, ' + s.filesImages + ' images'"/>
        <ea-counter-card label="Storage used" [value]="fileSize(s.storageBytes)"/>
      </div>
    }
    <section class="card stack">
      <header>
        <div><h2>Document types</h2><p>What people are asked to attach, and what each accepts.</p></div>
        @if (canManage()) { <ea-button size="md" icon="plus" (pressed)="edit.start()">Add document type</ea-button> }
      </header>
      <ea-data-table label="Document types" [columns]="columns" [rows]="rows()" [clickable]="canManage()" (rowClick)="open($any($event).definition)"
        [loading]="loading()" [error]="error()" (retry)="load()" [pageSize]="200" emptyTitle="No document types yet"/>
    </section>

    <ea-dialog [open]="edit.open()" [width]="620" [ariaLabel]="edit.uid() ? 'Edit document type' : 'Add document type'" (close)="edit.close()">
      <ea-modal-header [title]="edit.uid() ? 'Edit document type' : 'Add document type'" (close)="edit.close()"/>
      <form class="dialog-body" (ngSubmit)="save()" novalidate>
        <div class="grid-2">
          <ea-input label="Name (English)" name="nameEn" placeholder="Delivery note" [required]="true" [(ngModel)]="edit.form.nameEn"
            [error]="edit.tried() && !edit.form.nameEn.trim() ? 'Enter a name.' : null"/>
          <ea-input label="Name (Swahili)" name="nameSw" [(ngModel)]="edit.form.nameSw"/>
        </div>
        <div class="grid-2">
          <ea-textarea label="Guidance (English)" name="descriptionEn" [rows]="2" [maxLength]="600" [(ngModel)]="edit.form.descriptionEn"/>
          <ea-textarea label="Guidance (Swahili)" name="descriptionSw" [rows]="2" [maxLength]="600" [(ngModel)]="edit.form.descriptionSw"/>
        </div>
        <ea-radio-group label="Kind" name="kind" [options]="kinds" [ngModel]="edit.form.kind" (ngModelChange)="setKind($event)"/>
        <div>
          <p class="label">File types</p>
          <ea-chip-group name="allowedExtensions" [multiple]="true" [options]="extensionOptions()" [(ngModel)]="edit.form.allowedExtensions"/>
          <p class="small muted">None picked accepts every {{ edit.form.kind === 'Image' ? 'image' : 'document' }} type listed.</p>
        </div>
        <ea-input label="Largest file (MB)" name="maxSizeMb" type="number" [min]="1" [(ngModel)]="edit.form.maxSizeMb"
          hint="Blank uses the system limit." [error]="sizeError()"/>
        <ea-checkbox name="isActive" label="People can attach this" [(ngModel)]="edit.form.isActive"/>
        @if (edit.error()) { <p class="server-error" role="alert">{{ edit.error() }}</p> }
        <div class="actions">
          @if (edit.uid()) { <ea-button class="left" variant="ghost" size="md" icon="trash" [busy]="deleting()" (pressed)="remove()">Delete</ea-button> }
          <ea-button variant="secondary" size="md" (pressed)="edit.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="edit.saving()">Save</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, CONFIG_STYLES, `.label { margin:0 0 8px; font-weight:500; font-size:14px; } .small { margin:8px 0 0; } .actions .left { margin-right:auto; }`],
})
export class AttachmentRulesPage {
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
