/**
 * Workflow designs as the editor holds them, and the checks the backend makes, run here first so
 * the designer can show problems as they are made. The backend stays the authority: it repeats
 * every check on save (shape) and on publish (reachability, dead ends, a way to finish).
 */
/** Either opens the Workflows area: the designs, or the records moving through them. */
export const WORKFLOW_PERMISSIONS = ['can_view_workflows', 'can_view_workflow_executions'];

export type WorkflowAction = 'SUBMIT' | 'APPROVE' | 'VERIFY' | 'RECOMMEND' | 'FORWARD' | 'ACKNOWLEDGE' | 'REQUEST_CHANGES' | 'RETURN' | 'REJECT' | 'CANCEL';
export type WorkflowStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type ItemStatus = 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface Role { uid: string; name: string; }
export interface Transition {
  uid: string; action: WorkflowAction; requiresComment: boolean; toStepUid: string | null; toStepName: string | null; isTerminal: boolean; roles: Role[];
}
export interface Step { uid: string; name: string; order: number; entityStatus: string; slaHours: number | null; transitions: Transition[]; }
export interface Workflow {
  uid: string; key: string; name: string; description: string; status: WorkflowStatus; isSystem: boolean; stepCount: number; createdAt: string; steps?: Step[];
}
export interface WorkflowItem {
  uid: string; createdAt: string; entityUid: string; entityType: string; status: ItemStatus; dueAt: string | null; closedAt: string | null;
  workflowUid: string; workflowKey: string; workflowName: string; currentStepUid: string | null; currentStepName: string | null; isOverdue: boolean;
}
export interface WorkflowEvent {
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

// ── The editor's draft ─────────────────────────────────────────────────────
/** Steps are linked by a local id, so renaming a step never breaks the actions that lead to it. */
export interface DraftTransition { action: WorkflowAction; to: number | null; roles: string[]; requiresComment: boolean; }
export interface DraftStep { id: number; name: string; entityStatus: string; slaHours: string; transitions: DraftTransition[]; }

let nextId = 1;
export function newStepId(): number { return nextId++; }

export function toDraft(steps: Step[]): DraftStep[] {
  const ordered = [...steps].sort((a, b) => a.order - b.order);
  const ids = new Map(ordered.map(s => [s.uid, newStepId()]));
  return ordered.map(s => ({
    id: ids.get(s.uid)!, name: s.name, entityStatus: s.entityStatus ?? '', slaHours: s.slaHours ? String(s.slaHours) : '',
    transitions: s.transitions.map(t => ({action: t.action, to: t.toStepUid ? ids.get(t.toStepUid) ?? null : null,
      roles: t.roles.map(r => r.uid), requiresComment: t.requiresComment})),
  }));
}

/** The saveWorkflowDesign input: order follows the list, targets are step names. */
export function toSpec(steps: DraftStep[]): Array<Record<string, unknown>> {
  const names = new Map(steps.map(s => [s.id, s.name.trim()]));
  return steps.map((s, index) => ({
    name: s.name.trim(), order: index + 1, entityStatus: s.entityStatus.trim(), slaHours: s.slaHours.trim() ? Number(s.slaHours) : null,
    transitions: s.transitions.map(t => ({action: t.action, toStep: t.to === null ? null : names.get(t.to) ?? null, roles: t.roles, requiresComment: t.requiresComment})),
  }));
}

export interface DesignProblem { stepId: number | null; message: string; blocksSave: boolean; }

/** Problems in a draft: those that stop a save, then those that stop publishing. */
export function checkDesign(steps: DraftStep[], catalog: ActionCatalog): DesignProblem[] {
  const problems: DesignProblem[] = [];
  const save = (stepId: number | null, message: string) => problems.push({stepId, message, blocksSave: true});
  const publish = (stepId: number | null, message: string) => problems.push({stepId, message, blocksSave: false});
  if (!steps.length) { save(null, 'Add at least one step.'); return problems; }

  const seen = new Set<string>();
  for (const s of steps) {
    const name = s.name.trim();
    if (!name) save(s.id, 'Every step needs a name.');
    else if (seen.has(name.toLowerCase())) save(s.id, `Two steps are called “${name}”.`);
    seen.add(name.toLowerCase());
    if (s.slaHours.trim() && !(Number.isInteger(Number(s.slaHours)) && Number(s.slaHours) > 0)) save(s.id, `${name || 'A step'}: the time limit must be a whole number of hours.`);
    const actions = new Set<WorkflowAction>();
    for (const t of s.transitions) {
      if (actions.has(t.action)) save(s.id, `${name || 'A step'}: “${ACTION_LABELS[t.action]}” appears twice.`);
      actions.add(t.action);
      if (t.to === null && !catalog[t.action]) save(s.id, `${name || 'A step'}: “${ACTION_LABELS[t.action]}” can't end the workflow; choose the step it leads to.`);
      if (t.to !== null && !steps.some(other => other.id === t.to)) save(s.id, `${name || 'A step'}: “${ACTION_LABELS[t.action]}” leads to a step that was removed.`);
    }
  }

  const reachable = new Set([steps[0].id]); const frontier = [steps[0].id];
  while (frontier.length) {
    const step = steps.find(s => s.id === frontier.pop());
    for (const t of step?.transitions ?? []) if (t.to !== null && !reachable.has(t.to)) { reachable.add(t.to); frontier.push(t.to); }
  }
  for (const s of steps) {
    const name = s.name.trim() || 'A step';
    if (!reachable.has(s.id)) publish(s.id, `${name} can never be reached.`);
    if (!s.transitions.length) publish(s.id, `${name} has no actions, so work would stop there.`);
  }
  if (!steps.some(s => s.transitions.some(t => t.to === null && !!catalog[t.action]))) publish(null, 'No action ever finishes the workflow. Add a final Approve or Reject.');
  return problems;
}
