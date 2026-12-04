/**
 * The workflow designer's draft and the checks the backend makes, run here first so the designer can
 * show problems as they are made. The backend stays the authority: it repeats every check on save
 * (shape) and on publish (reachability, dead ends, a way to finish).
 */
import {ACTION_LABELS, ActionCatalog, Step, WorkflowAction} from '../../store/entities/workflow/workflow.model';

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
