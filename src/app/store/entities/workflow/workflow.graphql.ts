import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const WORKFLOW_ROW_FIELDS = `uid key name description status isSystem stepCount createdAt`;
export const WORKFLOW_DESIGN_FIELDS = `${WORKFLOW_ROW_FIELDS}
  steps { uid name order entityStatus slaHours transitions { uid action requiresComment toStepUid toStepName isTerminal roles { uid name } } }`;

export const WORKFLOWS_PAGE = gql`query WorkflowListComponent($searchDto: SearchDataDto!, $filtering: WorkflowFilterInput) {
  getWorkflowsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${WORKFLOW_ROW_FIELDS} } page { ${basePageableGraphqlField} }
  }
}`;
export const WORKFLOW_DETAIL = gql`query WorkflowDetail($uid: UUID!) {
  getWorkflow(uid: $uid) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const WORKFLOW_ACTION_CATALOG = gql`query WorkflowActionCatalog {
  getWorkflowActionCatalog { status code message dataList { action endsWorkflowAs } }
}`;
export const WORKFLOW_TEMPLATES = gql`query WorkflowTemplates {
  getWorkflowTemplates { status code message dataList {
    key name description area governs startsWhen workedBy onMissing notes isSystem stepCount installedUid installedStatus
  } }
}`;

export const CREATE_WORKFLOW = gql`mutation CreateWorkflow($input: WorkflowInput!) {
  createWorkflow(input: $input) { status code message data { uid } }
}`;
export const CREATE_WORKFLOW_FROM_TEMPLATE = gql`mutation CreateWorkflowFromTemplate($input: WorkflowFromTemplateInput!) {
  createWorkflowFromTemplate(input: $input) { status code message data { uid } }
}`;
export const UPDATE_WORKFLOW = gql`mutation UpdateWorkflow($input: WorkflowInput!) {
  updateWorkflow(input: $input) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const SAVE_WORKFLOW_DESIGN = gql`mutation SaveWorkflowDesign($input: SaveWorkflowDesignInput!) {
  saveWorkflowDesign(input: $input) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const PUBLISH_WORKFLOW = gql`mutation PublishWorkflow($uid: UUID!) {
  publishWorkflow(uid: $uid) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const REVERT_WORKFLOW_TO_DRAFT = gql`mutation RevertWorkflowToDraft($uid: UUID!) {
  revertWorkflowToDraft(uid: $uid) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const ARCHIVE_WORKFLOW = gql`mutation ArchiveWorkflow($uid: UUID!) {
  archiveWorkflow(uid: $uid) { status code message data { ${WORKFLOW_DESIGN_FIELDS} } }
}`;
export const DELETE_WORKFLOW = gql`mutation DeleteWorkflow($uid: UUID!) {
  deleteWorkflow(uid: $uid) { status code message }
}`;

export const WORKFLOW_ITEM_FIELDS = `uid createdAt entityUid entityType status dueAt closedAt workflowUid workflowKey workflowName currentStepUid currentStepName isOverdue`;
export const WORKFLOW_EVENT_FIELDS = `uid createdAt action fromStepName toStepName comment roleName actorName entityUid`;
export const WORKFLOW_ITEMS_PAGE = gql`query WorkflowItemsPage($searchDto: SearchDataDto!, $filtering: WorkflowItemFilterInput) {
  getWorkflowItemsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${WORKFLOW_ITEM_FIELDS} } page { ${basePageableGraphqlField} }
  }
}`;
export const WORKFLOW_EVENTS_PAGE = gql`query WorkflowEventsPage($searchDto: SearchDataDto!, $filtering: WorkflowEventFilterInput) {
  getWorkflowEventsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${WORKFLOW_EVENT_FIELDS} } page { ${basePageableGraphqlField} }
  }
}`;

/** Where one record stands in its workflow, what the signed-in person may do next, and what happened so far. */
export const ENTITY_WORKFLOW_STATE = gql`query EntityWorkflowState($entityUid: UUID!) {
  getEntityWorkflowState(entityUid: $entityUid) { status code message data {
    item { ${WORKFLOW_ITEM_FIELDS} }
    availableActions { action toStepName isTerminal requiresComment }
    history { ${WORKFLOW_EVENT_FIELDS} }
  } }
}`;
export const START_WORKFLOW = gql`mutation StartWorkflow($workflowKey: String!, $entityUid: UUID!, $entityType: String) {
  startWorkflow(workflowKey: $workflowKey, entityUid: $entityUid, entityType: $entityType) { status code message data { ${WORKFLOW_ITEM_FIELDS} } }
}`;
export const EXECUTE_WORKFLOW_ACTION = gql`mutation ExecuteWorkflowAction($entityUid: UUID!, $action: WorkflowActionChoices!, $comment: String) {
  executeWorkflowAction(entityUid: $entityUid, action: $action, comment: $comment) { status code message data { ${WORKFLOW_ITEM_FIELDS} } }
}`;
