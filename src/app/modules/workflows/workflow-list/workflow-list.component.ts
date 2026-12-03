import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {
  ButtonComponent, ChoiceOption, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, RadioGroupComponent,
  SearchFieldComponent, SelectComponent, SelectOption, TextareaComponent,
} from '../../../shared/ui';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {
  CREATE_WORKFLOW, CREATE_WORKFLOW_FROM_TEMPLATE, WORKFLOW_TEMPLATES, WORKFLOWS_PAGE,
} from '../../../store/entities/workflow/workflow.graphql';
import {STATUS_TONES, Workflow, WorkflowStatus} from '../../../shared/domain/workflow';

interface Template {
  key: string; name: string; description: string; area: string; governs: string; startsWhen: string; workedBy: string; stepCount: number;
  installedUid: string | null; installedStatus: WorkflowStatus | null;
}
const KEY = /^[a-z][a-z0-9_.-]*$/;
const blank = () => ({source: 'blank' as 'blank' | 'template', templateKey: null as string | null, key: '', name: '', description: ''});

/** Every workflow design: what it is for, whether it is in use, and how many steps it has. */
@Component({
  selector: 'pcw-workflows-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, RadioGroupComponent,
    SearchFieldComponent, SelectComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workflow-list.component.html',
  styleUrl: './workflow-list.component.scss',
})
export class WorkflowListComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);

  protected readonly status = signal<WorkflowStatus | null>(null);
  protected readonly list = pagedList(request => this.api.page<Workflow>(WORKFLOWS_PAGE, request, {filtering: this.status() ? {status: this.status()} : {}}),
    {sort: {key: 'name', direction: 'asc'}});
  protected readonly statusOptions: SelectOption<WorkflowStatus | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(STATUS_TONES) as WorkflowStatus[]).map(s => ({value: s, label: STATUS_TONES[s].label}))];
  protected readonly canCreate = computed(() => this.access.can('can_create_workflow'));

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Workflow', flex: 3, sortable: true}, {key: 'key', label: 'Key', flex: 2}, {key: 'steps', label: 'Steps', align: 'right'},
    {key: 'status', label: 'State', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.list.rows().map(w => ({
    uid: w.uid, name: {text: w.name, sub: w.description || undefined, strong: true}, key: w.key, steps: w.stepCount ?? 0,
    status: STATUS_TONES[w.status] ?? {label: w.status, tone: 'neutral'},
  })));

  protected readonly templates = signal<Template[]>([]);
  protected readonly sources: ChoiceOption<'blank' | 'template'>[] = [
    {value: 'blank', label: 'An empty design'}, {value: 'template', label: 'A template', note: 'A design an app ships with'},
  ];
  protected readonly templateOptions = computed<SelectOption<string>[]>(() => this.templates().map(t => ({
    value: t.key, label: t.installedUid ? `${t.name} (already installed)` : t.name,
  })));
  protected readonly create = editor(blank);

  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/workflows/designs', row.uid]); }
  protected setStatus(status: WorkflowStatus | null): void { this.status.set(status); void this.list.refresh(); }

  protected startCreate(): void {
    this.create.start();
    if (!this.templates().length) this.api.list<Template>(WORKFLOW_TEMPLATES).then(list => this.templates.set(list), () => undefined);
  }
  protected setSource(source: 'blank' | 'template'): void { this.create.form = {...this.create.form, source}; }
  protected pickTemplate(key: string): void {
    const t = this.templates().find(x => x.key === key);
    const f = this.create.form;
    this.create.form = {...f, templateKey: key, name: f.name || t?.name || '', key: f.key || (t && !t.installedUid ? t.key : ''), description: f.description || t?.description || ''};
  }
  protected templateHint(): string | null {
    const t = this.templates().find(x => x.key === this.create.form.templateKey);
    return t ? [t.governs, t.workedBy ? `Worked by ${t.workedBy}.` : '', `${t.stepCount} steps.`].filter(Boolean).join(' ') : null;
  }
  protected keyError(): string | null {
    const key = this.create.form.key.trim();
    if (!this.create.tried()) return null;
    return !key ? 'Enter a key.' : KEY.test(key) ? null : 'Use lower-case letters, digits, _ . or -, starting with a letter.';
  }

  protected async submit(): Promise<void> {
    const f = this.create.form;
    const fromTemplate = f.source === 'template';
    let uid = '';
    const valid = !!f.name.trim() && KEY.test(f.key.trim()) && (!fromTemplate || !!f.templateKey);
    const saved = await this.create.submit(valid, async () => {
      const input = {key: f.key.trim(), name: f.name.trim(), description: f.description.trim()};
      const created = fromTemplate
        ? await this.api.save<{uid: string}>(CREATE_WORKFLOW_FROM_TEMPLATE, {input: {...input, templateKey: f.templateKey}})
        : await this.api.save<{uid: string}>(CREATE_WORKFLOW, {input});
      uid = created.uid;
    });
    if (saved) { this.toast.successSnackbar('Workflow created. Now design its steps.'); void this.router.navigate(['/admin/workflows/designs', uid]); }
  }
}
