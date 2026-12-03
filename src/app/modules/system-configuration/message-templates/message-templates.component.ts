import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService, errorMessage} from '../../../services/api.service';
import {DialogService} from '../../../services/dialog.service';
import {NOTIFICATION_CATEGORIES, NOTIFICATION_TEMPLATES} from '../../../store/entities/system-configuration/messaging.graphql';
import {Channel, CHANNELS, MessageCategory, MessageTemplate, MessageTemplateFormData} from './message-template.model';
import {MessageTemplateFormComponent} from './message-template-form/message-template-form.component';

/** The wording of each kind of message, per channel. A saved template replaces the built-in wording. */
@Component({
  selector: 'pcw-message-templates-page',
  standalone: true,
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './message-templates.component.html',
  styleUrl: './message-templates.component.scss',
})
export class MessageTemplatesComponent {
  private readonly api = inject(ApiService);
  private readonly dialog = inject(DialogService);

  protected readonly templates = signal<MessageTemplate[]>([]);
  protected readonly categories = signal<MessageCategory[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filter = signal(''); protected readonly channel = signal<Channel | null>(null);
  protected readonly channelFilter: SelectOption<Channel | null>[] = [{value: null, label: 'Any'}, ...CHANNELS];

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Template'}, {key: 'kind', label: 'Kind of message'}, {key: 'channel', label: 'Channel'}, {key: 'state', label: '', type: 'chip'},
  ];
  protected readonly rows = computed(() => {
    const term = this.filter().trim().toLowerCase();
    return this.templates()
      .filter(t => !this.channel() || t.channel === this.channel())
      .filter(t => !term || `${t.name} ${t.categoryName} ${t.category} ${t.subject}`.toLowerCase().includes(term))
      .map(t => ({uid: t.uid, template: t, name: {text: t.name, sub: t.subject || undefined, strong: true}, kind: t.categoryName || t.category || '—',
        channel: CHANNELS.find(c => c.value === t.channel)?.label ?? t.channel, state: t.isActive ? null : {label: 'Not in use', tone: 'neutral'}}));
  });

  constructor() { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [templates, categories] = await Promise.all([this.api.list<MessageTemplate>(NOTIFICATION_TEMPLATES), this.api.list<MessageCategory>(NOTIFICATION_CATEGORIES)]);
      this.templates.set(templates); this.categories.set(categories); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async open(template: MessageTemplate | null): Promise<void> {
    const changed = await this.dialog.open<boolean, MessageTemplateFormData>({
      component: MessageTemplateFormComponent, data: {template, categories: this.categories()}, width: '640px',
    });
    if (changed) await this.load();
  }
}
