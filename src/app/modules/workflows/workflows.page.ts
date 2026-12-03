import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {
  ButtonComponent, ChoiceOption, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, RadioGroupComponent,
  SearchFieldComponent, SelectComponent, SelectOption, TextareaComponent,
} from '../../shared/ui';
import {ApiService} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {editor} from '../../shared/components/admin/editor';
import {pagedList} from '../../shared/components/admin/paged-list';
import {
  CREATE_WORKFLOW, CREATE_WORKFLOW_FROM_TEMPLATE, WORKFLOW_TEMPLATES, WORKFLOWS_PAGE,
} from '../../store/entities/workflow/workflow.graphql';
import {STATUS_TONES, Workflow, WorkflowStatus} from '../../shared/domain/workflow';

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
  template: `
    <p class="intro">A workflow is the route a record takes to approval: who acts at each step and what each action leads to. Only a workflow that is in use governs new records.</p>
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Name or key" width="100%" [ngModel]="list.search()" (ngModelChange)="list.setSearch($event)"/>
        <ea-select label="State" placeholder="Any" [options]="statusOptions" [ngModel]="status()" (ngModelChange)="setStatus($event)"/>
        @if (canCreate()) { <ea-button size="md" icon="plus" (pressed)="startCreate()">New workflow</ea-button> }
      </div>
      <ea-data-table label="Workflows" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="open($any($event))"
        [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()"
        [total]="list.total()" [page]="list.page()" [pageSize]="list.size()" (pageChange)="list.setPage($event)"
        [sort]="list.sort()" (sortChange)="list.setSort($event)" emptyTitle="No workflows yet"/>
    </section>

    <ea-dialog [open]="create.open()" [width]="560" ariaLabel="New workflow" (close)="create.close()">
      <ea-modal-header title="New workflow" sub="You design its steps on the next screen. It stays a draft until you publish it." (close)="create.close()"/>
      <form class="dialog-body" (ngSubmit)="submit()" novalidate>
        @if (templates().length) {
          <ea-radio-group label="Start from" name="source" [options]="sources" [ngModel]="create.form.source" (ngModelChange)="setSource($event)"/>
        }
        @if (create.form.source === 'template') {
          <ea-select label="Template" name="template" [options]="templateOptions()" [ngModel]="create.form.templateKey" (ngModelChange)="pickTemplate($event)"
            [hint]="templateHint()" [error]="create.tried() && !create.form.templateKey ? 'Choose a template.' : null"/>
        }
        <ea-input label="Name" name="name" [required]="true" [(ngModel)]="create.form.name" [error]="create.tried() && !create.form.name.trim() ? 'Enter a name.' : null"/>
        <ea-input label="Key" name="key" [required]="true" placeholder="rental_approval" [(ngModel)]="create.form.key"
          hint="How the system refers to it. Lower case, no spaces; can't change once published." [error]="keyError()"/>
        <ea-textarea label="What it is for" name="description" [rows]="3" [(ngModel)]="create.form.description"/>
        @if (create.error()) { <p class="server-error" role="alert">{{ create.error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="create.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="create.saving()">Create</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `.dialog-body { display:grid; gap:16px; padding:0 24px 24px; }`],
})
export class WorkflowsPage {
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
