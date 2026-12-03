import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent,
  SearchFieldComponent, SelectComponent, SelectOption, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
import {
  CREATE_NOTIFICATION_TEMPLATE, DELETE_NOTIFICATION_TEMPLATE, NOTIFICATION_CATEGORIES, NOTIFICATION_TEMPLATES, UPDATE_NOTIFICATION_TEMPLATE,
} from '../../../store/entities/system-configuration/messaging.graphql';

type Channel = 'EMAIL' | 'SMS' | 'INAPP';
interface MessageTemplate { uid: string; name: string; category: string; categoryName: string | null; channel: Channel; subject: string; body: string; isActive: boolean; }
interface Category { code: string; name: string; description: string; mandatory: boolean; sensitive: boolean; }
export const CHANNELS: SelectOption<Channel>[] = [{value: 'EMAIL', label: 'Email'}, {value: 'SMS', label: 'Text message'}, {value: 'INAPP', label: 'In the app'}];
const blank = () => ({name: '', category: '', channel: 'EMAIL' as Channel, subject: '', body: '', isActive: true});

/** The wording of each kind of message, per channel. A saved template replaces the built-in wording. */
@Component({
  selector: 'pcw-message-templates-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent,
    SearchFieldComponent, SelectComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './message-templates.component.html',
  styleUrl: './message-templates.component.scss',
})
export class MessageTemplatesComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly templates = signal<MessageTemplate[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly deleting = signal(false);
  protected readonly filter = signal(''); protected readonly channel = signal<Channel | null>(null);
  protected readonly edit = editor(blank);
  protected readonly channels = CHANNELS;
  protected readonly channelFilter: SelectOption<Channel | null>[] = [{value: null, label: 'Any'}, ...CHANNELS];
  protected readonly categoryOptions = computed<SelectOption<string>[]>(() => this.categories().map(c => ({value: c.code, label: c.name})));

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Template', flex: 2}, {key: 'kind', label: 'Kind of message', flex: 2}, {key: 'channel', label: 'Channel'}, {key: 'state', label: '', type: 'chip'},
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
      const [templates, categories] = await Promise.all([this.api.list<MessageTemplate>(NOTIFICATION_TEMPLATES), this.api.list<Category>(NOTIFICATION_CATEGORIES)]);
      this.templates.set(templates); this.categories.set(categories); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected categoryHint(): string | null { return this.categories().find(c => c.code === this.edit.form.category)?.description || null; }
  protected open(t: MessageTemplate): void {
    this.edit.start(t.uid, {name: t.name, category: t.category, channel: t.channel, subject: t.subject, body: t.body, isActive: t.isActive});
  }

  protected async save(): Promise<void> {
    const f = this.edit.form; const uid = this.edit.uid();
    const saved = await this.edit.submit(!!f.name.trim() && !!f.category && !!f.body.trim(), () => this.api.run(
      uid ? UPDATE_NOTIFICATION_TEMPLATE : CREATE_NOTIFICATION_TEMPLATE, {input: {
        ...(uid ? {uid} : {}), name: f.name.trim(), category: f.category, channel: f.channel,
        subject: f.channel === 'SMS' ? '' : f.subject.trim(), body: f.body, isActive: f.isActive,
      }}));
    if (saved) { this.toast.successSnackbar('Template saved.'); await this.load(); }
  }

  protected async remove(): Promise<void> {
    const uid = this.edit.uid(); if (!uid) return;
    if (!await this.confirm.ask({title: `Delete ${this.edit.form.name}?`, message: 'Messages of this kind go back to the built-in wording.', tone: 'rose', confirmLabel: 'Delete'})) return;
    this.deleting.set(true);
    try { const {message} = await this.api.run(DELETE_NOTIFICATION_TEMPLATE, {uid}); this.toast.successSnackbar(message); this.edit.close(); await this.load(); }
    catch (e) { this.edit.error.set(errorMessage(e)); } finally { this.deleting.set(false); }
  }
}
