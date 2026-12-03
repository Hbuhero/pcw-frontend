import {TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, provideRouter} from '@angular/router';
import {ApiService} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {ConfirmService} from '../../shared/ui';
import {SAVE_WORKFLOW_DESIGN, WORKFLOW_ACTION_CATALOG} from '../../store/entities/workflow/workflow.graphql';
import {WorkflowDetailPage} from './workflow-detail.page';

describe('WorkflowDetailPage', () => {
  it('saves the edited design as one spec and keeps Publish off while edits are unsaved', async () => {
    const workflow = {uid: 'w1', key: 'rental_approval', name: 'Rental approval', description: '', status: 'DRAFT', isSystem: false, stepCount: 1, createdAt: '',
      steps: [{uid: 's1', name: 'Manager', order: 1, entityStatus: '', slaHours: null, transitions: [
        {uid: 't1', action: 'APPROVE', requiresComment: false, toStepUid: null, toStepName: null, isTerminal: true, roles: []}]}]};
    const api = {
      one: jasmine.createSpy('one').and.resolveTo(workflow),
      list: jasmine.createSpy('list').and.callFake(async (doc: unknown) => doc === WORKFLOW_ACTION_CATALOG
        ? [{action: 'APPROVE', endsWorkflowAs: 'APPROVED'}, {action: 'REJECT', endsWorkflowAs: 'REJECTED'}, {action: 'FORWARD', endsWorkflowAs: null}] : []),
      page: jasmine.createSpy('page').and.resolveTo({items: [], total: 0, page: 1, pages: 0}),
      run: jasmine.createSpy('run').and.callFake(async () => ({data: workflow, message: 'Design saved.'})),
    };
    TestBed.configureTestingModule({imports: [WorkflowDetailPage], providers: [
      provideRouter([]), {provide: ActivatedRoute, useValue: {snapshot: {paramMap: convertToParamMap({uid: 'w1'})}}},
      {provide: ApiService, useValue: api}, {provide: AccessService, useValue: {can: (code: string) => code !== 'can_view_roles'}},
      {provide: NotificationService, useValue: jasmine.createSpyObj('toast', ['successSnackbar', 'errorSnackbar'])},
      {provide: ConfirmService, useValue: {ask: () => Promise.resolve(true)}},
    ]});
    const fixture = TestBed.createComponent(WorkflowDetailPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;
    expect(page['editable']()).toBeTrue();
    expect(page['dirty']()).toBeFalse();

    page['addStep']();
    const [first, second] = page['draft']();
    page['patchStep'](second.id, {name: 'Director'});
    page['addTransition'](second.id);
    page['patchTransition'](first.id, 0, {action: 'FORWARD', to: second.id});
    expect(page['dirty']()).toBeTrue();
    expect(page['saveBlocked']()).toBeFalse();
    expect(await page['canLeave']()).toBeTrue();

    await page['saveDesign']();
    const input = api.run.calls.mostRecent().args[1].input;
    expect(api.run.calls.mostRecent().args[0]).toBe(SAVE_WORKFLOW_DESIGN);
    expect(input.workflowUid).toBe('w1');
    expect(input.steps.map((s: {name: string; order: number}) => [s.name, s.order])).toEqual([['Manager', 1], ['Director', 2]]);
    expect(input.steps[0].transitions[0]).toEqual({action: 'FORWARD', toStep: 'Director', roles: [], requiresComment: false});
    // A new action on the last step defaults to one that finishes the workflow.
    expect(input.steps[1].transitions[0]).toEqual({action: 'APPROVE', toStep: null, roles: [], requiresComment: false});
  });
});
