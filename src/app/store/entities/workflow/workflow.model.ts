import {Observable} from 'rxjs';
import {map, shareReplay} from 'rxjs/operators';
import {GraphqlService} from '../../../services/graphql.service';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';
import {initializedPageableParameter, SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {WORKFLOWS_PAGE} from './workflow.graphql';

/** Either opens the Workflows area: the designs, or the records moving through them. */
export const WORKFLOW_PERMISSIONS = ['can_view_workflows', 'can_view_workflow_executions'];

export type WorkflowAction = 'SUBMIT' | 'APPROVE' | 'VERIFY' | 'RECOMMEND' | 'FORWARD' | 'ACKNOWLEDGE' | 'REQUEST_CHANGES' | 'RETURN' | 'REJECT' | 'CANCEL';
export type WorkflowStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type ItemStatus = 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface WorkflowRole { uid: string; name: string; }
export interface Transition {
  uid: string; action: WorkflowAction; requiresComment: boolean; toStepUid: string | null; toStepName: string | null; isTerminal: boolean; roles: WorkflowRole[];
}
export interface Step { uid: string; name: string; order: number; entityStatus: string; slaHours: number | null; transitions: Transition[]; }
export interface Workflow {
  id?: string;
  uid: string; key: string; name: string; description: string; status: WorkflowStatus; isSystem: boolean; stepCount: number; createdAt: string; steps?: Step[];
}
export interface WorkflowItem {
  id?: string;
  uid: string; createdAt: string; entityUid: string; entityType: string; status: ItemStatus; dueAt: string | null; closedAt: string | null;
  workflowUid: string; workflowKey: string; workflowName: string; currentStepUid: string | null; currentStepName: string | null; isOverdue: boolean;
}
export interface WorkflowEvent {
  id?: string;
  uid: string; createdAt: string; action: WorkflowAction; fromStepName: string; toStepName: string; comment: string; roleName: string;
  actorName: string | null; entityUid: string;
}

/** Action → the result it ends the workflow with, or null when it only moves between steps. */
export type ActionCatalog = Partial<Record<WorkflowAction, ItemStatus | null>>;

export const ACTION_LABELS: Record<WorkflowAction, string> = {
  SUBMIT: 'Submit', APPROVE: 'Approve', VERIFY: 'Verify', RECOMMEND: 'Recommend', FORWARD: 'Forward', ACKNOWLEDGE: 'Acknowledge',
  REQUEST_CHANGES: 'Request changes', RETURN: 'Return', REJECT: 'Reject', CANCEL: 'Cancel',
};
export const STATUS_TONES: Record<WorkflowStatus, {label: string; tone: string}> = {
  DRAFT: {label: 'Draft', tone: 'amber'}, PUBLISHED: {label: 'In use', tone: 'green'}, ARCHIVED: {label: 'Archived', tone: 'neutral'},
};
export const ITEM_TONES: Record<ItemStatus, {label: string; tone: string}> = {
  IN_PROGRESS: {label: 'In progress', tone: 'accent'}, APPROVED: {label: 'Approved', tone: 'green'}, REJECTED: {label: 'Rejected', tone: 'rose'},
  CANCELLED: {label: 'Cancelled', tone: 'neutral'},
};

export interface WorkflowTemplate {
  key: string; name: string; description: string; area: string; governs: string; startsWhen: string; workedBy: string; stepCount: number;
  installedUid: string | null; installedStatus: WorkflowStatus | null;
}

export const WORKFLOW_KEY = /^[a-z][a-z0-9_.-]*$/;

export const WORKFLOW_STATUS_OPTIONS: Option[] = (Object.keys(STATUS_TONES) as WorkflowStatus[]).map(s => ({value: s, name: STATUS_TONES[s].label}));
export const ITEM_STATUS_OPTIONS: Option[] = (Object.keys(ITEM_TONES) as ItemStatus[]).map(s => ({value: s, name: ITEM_TONES[s].label}));
export const WORKFLOW_ACTION_OPTIONS: Option[] = (Object.keys(ACTION_LABELS) as WorkflowAction[]).map(a => ({value: a, name: ACTION_LABELS[a]}));

/** An item's state, with an overdue one still in progress called out. */
export const itemTone = (item: WorkflowItem): {label: string; tone: string} =>
  item?.isOverdue && item?.status === 'IN_PROGRESS' ? {label: 'Overdue', tone: 'rose'} : ITEM_TONES[item?.status] ?? {label: item?.status, tone: 'neutral'};

export const WorkflowSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
  {fieldName: 'key', searchType: SearchOperationType.Like},
];

export const WorkflowMapFunc = (workflow: Workflow) => ({
  ...workflow,
  id: workflow?.id ?? workflow?.uid,
  modStatus: STATUS_TONES[workflow?.status]?.label ?? workflow?.status,
  modSteps: workflow?.stepCount ?? 0,
});

export const WorkflowItemMapFunc = (item: WorkflowItem) => ({
  ...item,
  id: item?.id ?? item?.uid,
  modStep: item?.currentStepName || '—',
  modStatus: itemTone(item).label,
});

export const WorkflowEventMapFunc = (event: WorkflowEvent) => ({
  ...event,
  id: event?.id ?? event?.uid,
  modBy: event?.actorName || 'The system',
  modAction: ACTION_LABELS[event?.action] ?? event?.action,
  modMove: `${event?.fromStepName || 'Start'} → ${event?.toStepName || 'finished'}`,
  modComment: event?.comment || '—',
});

/** Every workflow design, for pickers: one page of 500 (the backend's largest). */
export function fetchWorkflows(graphql: GraphqlService): Observable<Workflow[]> {
  return graphql.queryObservable({
    query: WORKFLOWS_PAGE,
    variables: {searchDto: {pageableParam: {...initializedPageableParameter, itemsPerPage: 500, sortBy: 'name', sortDirection: 'ASC'}}},
  }).pipe(
    map(({data}: any) => (data?.getWorkflowsPageable?.content ?? []) as Workflow[]),
    shareReplay(1),
  );
}
