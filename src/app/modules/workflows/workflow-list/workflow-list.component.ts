import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {Router} from '@angular/router';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {WORKFLOWS_PAGE} from '../../../store/entities/workflow/workflow.graphql';
import {STATUS_TONES, Workflow, WorkflowStatus} from '../../../shared/domain/workflow';
import {NewWorkflowComponent} from './new-workflow/new-workflow.component';

/** Every workflow design: what it is for, whether it is in use, and how many steps it has. */
@Component({
  selector: 'pcw-workflows-page',
  standalone: true,
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workflow-list.component.html',
  styleUrl: './workflow-list.component.scss',
})
export class WorkflowListComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly status = signal<WorkflowStatus | null>(null);
  protected readonly list = pagedList(request => this.api.page<Workflow>(WORKFLOWS_PAGE, request, {filtering: this.status() ? {status: this.status()} : {}}),
    {sort: {key: 'name', direction: 'asc'}});
  protected readonly statusOptions: SelectOption<WorkflowStatus | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(STATUS_TONES) as WorkflowStatus[]).map(s => ({value: s, label: STATUS_TONES[s].label}))];
  protected readonly canCreate = computed(() => this.access.can('can_create_workflow'));

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Workflow', sortable: true}, {key: 'key', label: 'Key'}, {key: 'steps', label: 'Steps', align: 'right'},
    {key: 'status', label: 'State', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.list.rows().map(w => ({
    uid: w.uid, name: {text: w.name, sub: w.description || undefined, strong: true}, key: w.key, steps: w.stepCount ?? 0,
    status: STATUS_TONES[w.status] ?? {label: w.status, tone: 'neutral'},
  })));

  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/workflows/designs', row.uid]); }
  protected setStatus(status: WorkflowStatus | null): void { this.status.set(status); void this.list.refresh(); }

  protected async create(): Promise<void> {
    const uid = await this.dialog.open<string>({component: NewWorkflowComponent, width: '560px'});
    if (!uid) return;
    this.toast.successSnackbar('Workflow created. Now design its steps.');
    void this.router.navigate(['/admin/workflows/designs', uid]);
  }
}
