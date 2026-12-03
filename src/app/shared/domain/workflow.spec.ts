import {ActionCatalog, checkDesign, DraftStep, Step, toDraft, toSpec} from './workflow';

const catalog: ActionCatalog = {APPROVE: 'APPROVED', REJECT: 'REJECTED', CANCEL: 'CANCELLED', ACKNOWLEDGE: 'APPROVED', RETURN: null, FORWARD: null, SUBMIT: null};

describe('workflow design', () => {
  it('round-trips a saved design through the draft, keeping links when a step is renamed', () => {
    const steps: Step[] = [
      {uid: 's2', name: 'Manager', order: 2, entityStatus: 'IN_REVIEW', slaHours: 48, transitions: [
        {uid: 't2', action: 'APPROVE', requiresComment: false, toStepUid: null, toStepName: null, isTerminal: true, roles: [{uid: 'r1', name: 'Manager'}]},
        {uid: 't3', action: 'RETURN', requiresComment: true, toStepUid: 's1', toStepName: 'Clerk', isTerminal: false, roles: []}]},
      {uid: 's1', name: 'Clerk', order: 1, entityStatus: '', slaHours: null, transitions: [
        {uid: 't1', action: 'SUBMIT', requiresComment: false, toStepUid: 's2', toStepName: 'Manager', isTerminal: false, roles: []}]},
    ];
    const draft = toDraft(steps);
    expect(draft.map(s => s.name)).toEqual(['Clerk', 'Manager']);
    draft[1].name = 'Operations manager';
    expect(toSpec(draft)).toEqual([
      {name: 'Clerk', order: 1, entityStatus: '', slaHours: null, transitions: [{action: 'SUBMIT', toStep: 'Operations manager', roles: [], requiresComment: false}]},
      {name: 'Operations manager', order: 2, entityStatus: 'IN_REVIEW', slaHours: 48, transitions: [
        {action: 'APPROVE', toStep: null, roles: ['r1'], requiresComment: false}, {action: 'RETURN', toStep: 'Clerk', roles: [], requiresComment: true}]},
    ]);
    expect(checkDesign(draft, catalog)).toEqual([]);
  });

  it('separates what blocks saving from what only blocks publishing', () => {
    const draft: DraftStep[] = [
      {id: 1, name: 'Review', entityStatus: '', slaHours: '', transitions: [{action: 'FORWARD', to: null, roles: [], requiresComment: false}]},
      {id: 2, name: 'review', entityStatus: '', slaHours: 'two', transitions: []},
    ];
    const problems = checkDesign(draft, catalog);
    expect(problems.filter(p => p.blocksSave).map(p => p.message)).toEqual([
      '“Forward” can\'t end the workflow; choose the step it leads to.'.replace(/^/, 'Review: '),
      'Two steps are called “review”.', 'review: the time limit must be a whole number of hours.',
    ]);
    expect(problems.filter(p => !p.blocksSave).map(p => p.message)).toEqual([
      'review can never be reached.', 'review has no actions, so work would stop there.',
      'No action ever finishes the workflow. Add a final Approve or Reject.',
    ]);
  });
});
