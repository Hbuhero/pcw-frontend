import {Component, inject} from '@angular/core';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {GraphqlService} from '../../../services/graphql.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {WORKFLOW_EVENTS_PAGE, WORKFLOW_ITEMS_PAGE} from '../../../store/entities/workflow/workflow.graphql';
import {
  fetchWorkflows, ITEM_STATUS_OPTIONS, WORKFLOW_ACTION_OPTIONS, WorkflowEventMapFunc, WorkflowItemMapFunc,
} from '../../../store/entities/workflow/workflow.model';

type ActivityView = 'items' | 'events';

/** What is moving through the workflows: records waiting or overdue, and every action taken. */
@Component({
  selector: 'workflow-activity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './workflow-activity.component.html',
  styleUrl: './workflow-activity.component.scss',
})
export class WorkflowActivityComponent {
  private readonly graphqlService = inject(GraphqlService);

  title = 'Workflow Activity';
  view: ActivityView = 'items';
  views: {key: ActivityView; label: string}[] = [{key: 'items', label: 'Records'}, {key: 'events', label: 'History'}];
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  searchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'createdAt', sortDirection: 'DESC'}};
  private readonly workflowFilter: TableFilter = {
    key: 'workflowUid', label: 'Workflow', allLabel: 'Any',
    options: fetchWorkflows(this.graphqlService).pipe(map(list => list.map(w => ({value: w.uid, name: w.name})))),
  };

  itemQuery = WORKFLOW_ITEMS_PAGE;
  itemEntity = StoreItemEntity.workflowItem;
  itemMapFunction = WorkflowItemMapFunc;
  // keys match the backend `WorkflowItemFilterInput`
  itemFilters: TableFilter[] = [
    this.workflowFilter,
    {key: 'status', label: 'State', allLabel: 'Any', options: ITEM_STATUS_OPTIONS},
    {key: 'overdue', label: 'Due', allLabel: 'Any', options: [{value: true, name: 'Overdue only'}]},
  ];
  itemColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'entityType', title: 'Record', sortableColumn: 'entityType'},
    {keyword: 'workflowName', title: 'Workflow'},
    {keyword: 'createdAt', title: 'Started', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modStep', title: 'Now At'},
    {keyword: 'dueAt', title: 'Due', type: TableColumnType.date, sortableColumn: 'dueAt'},
    {keyword: 'modStatus', title: 'State', sortableColumn: 'status'},
  ];

  eventQuery = WORKFLOW_EVENTS_PAGE;
  eventEntity = StoreItemEntity.workflowEvent;
  eventMapFunction = WorkflowEventMapFunc;
  // keys match the backend `WorkflowEventFilterInput`
  eventFilters: TableFilter[] = [this.workflowFilter, {key: 'action', label: 'Action', allLabel: 'Any', options: WORKFLOW_ACTION_OPTIONS}];
  eventColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modBy', title: 'By'},
    {keyword: 'roleName', title: 'As'},
    {keyword: 'modAction', title: 'Action', sortableColumn: 'action'},
    {keyword: 'modMove', title: 'Step'},
    {keyword: 'modComment', title: 'Comment'},
  ];
}
