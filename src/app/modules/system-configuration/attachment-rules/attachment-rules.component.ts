import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {CounterCardComponent} from '../../../shared/components/counter-card/counter-card.component';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {fileSize} from '../../../shared/helpers/format';
import {ALLOWED_FILE_EXTENSIONS, ATTACHMENT_DEFINITIONS, ATTACHMENT_STATS} from '../../../store/entities/system-configuration/files.graphql';
import {AttachmentDefinition, AttachmentRuleFormData, AttachmentStats, FileExtension} from './attachment-rule.model';
import {AttachmentRuleFormComponent} from './attachment-rule-form/attachment-rule-form.component';

/**
 * The kinds of document people may attach (a CV, a delivery note, an equipment photo), each with the
 * file types and size it accepts, and what is stored so far.
 */
@Component({
  selector: 'pcw-attachment-rules-page',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, CounterCardComponent, DataTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attachment-rules.component.html',
  styleUrl: './attachment-rules.component.scss',
})
export class AttachmentRulesComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly dialog = inject(DialogService);
  protected readonly fileSize = fileSize;

  protected readonly definitions = signal<AttachmentDefinition[]>([]);
  private readonly extensions = signal<FileExtension[]>([]);
  protected readonly stats = signal<AttachmentStats | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly canManage = computed(() => this.access.can('can_manage_attachment_settings'));

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Document type'}, {key: 'kind', label: 'Kind'}, {key: 'types', label: 'File types'},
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
        this.api.list<AttachmentDefinition>(ATTACHMENT_DEFINITIONS), this.api.list<FileExtension>(ALLOWED_FILE_EXTENSIONS),
        this.api.one<AttachmentStats>(ATTACHMENT_STATS),
      ]);
      this.definitions.set(definitions); this.extensions.set(extensions); this.stats.set(stats); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async open(definition: AttachmentDefinition | null): Promise<void> {
    if (!this.canManage()) return;
    const changed = await this.dialog.open<boolean, AttachmentRuleFormData>({
      component: AttachmentRuleFormComponent, data: {definition, extensions: this.extensions()}, width: '620px',
    });
    if (changed) await this.load();
  }
}
