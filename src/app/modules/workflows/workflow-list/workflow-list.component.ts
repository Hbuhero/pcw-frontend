import {Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {WORKFLOWS_PAGE} from '../../../store/entities/workflow/workflow.graphql';
import {Workflow, WORKFLOW_STATUS_OPTIONS, WorkflowMapFunc, WorkflowSearch} from '../../../store/entities/workflow/workflow.model';
import {NewWorkflowComponent} from './new-workflow/new-workflow.component';

/** Every workflow design: what it is for, whether it is in use, and how many steps it has. */
@Component({
  selector: 'workflow-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './workflow-list.component.html',
  styleUrl: './workflow-list.component.scss',
})
export class WorkflowListComponent {
  private readonly router = inject(Router);
  private readonly settingsService = inject(SettingsService);

  title = 'Workflows';
  addPermission = ['can_create_workflow'];
  query = WORKFLOWS_PAGE;
  mapFunction = WorkflowMapFunc;
  searchFields = WorkflowSearch;
  searchDto: SearchDataDtoInput = {
    pageableParam: {...initializedPageableParameter, sortBy: 'name', sortDirection: 'ASC'},
    searchCombinationType: SearchCombinationType.OR,
  };
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.workflow;

  // keys match the backend `WorkflowFilterInput` (getWorkflowsPageable)
  filters: TableFilter[] = [{key: 'status', label: 'State', allLabel: 'Any', options: WORKFLOW_STATUS_OPTIONS}];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'name', title: 'Workflow', sortableColumn: 'name'},
    {keyword: 'description', title: 'What It Is For'},
    {keyword: 'key', title: 'Key', sortableColumn: 'key'},
    {keyword: 'modSteps', title: 'Steps'},
    {keyword: 'modStatus', title: 'State', sortableColumn: 'status'},
  ];

  onAdd(): void {
    this.settingsService.openDialogModal({component: NewWorkflowComponent, width: '600px'});
  }

  onView(workflow: Workflow): void {
    void this.router.navigate(['/admin/workflows/designs', workflow.uid]);
  }
}
