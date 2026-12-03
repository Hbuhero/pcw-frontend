import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {EXECUTE_WORKFLOW_ACTION} from '../../../store/entities/workflow/workflow.graphql';
import {WorkflowPanelComponent} from './workflow-panel.component';

describe('WorkflowPanelComponent', () => {
  const state = {
    item: {uid: 'i1', entityUid: 'r1', status: 'IN_PROGRESS', workflowName: 'Rental approval', currentStepName: 'Manager', isOverdue: false, dueAt: null},
    availableActions: [
      {action: 'APPROVE', toStepName: null, isTerminal: true, requiresComment: false},
      {action: 'FORWARD', toStepName: 'Director', isTerminal: false, requiresComment: false},
      {action: 'REJECT', toStepName: null, isTerminal: true, requiresComment: true},
    ],
    history: [],
  };

  function setup() {
    const api = {get: jasmine.createSpy('get').and.resolveTo(state), run: jasmine.createSpy('run').and.resolveTo({data: state.item, message: 'Done.'})};
    TestBed.configureTestingModule({imports: [WorkflowPanelComponent], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: jasmine.createSpyObj('toast', ['successSnackbar', 'errorSnackbar'])},
    ]});
    const fixture = TestBed.createComponent(WorkflowPanelComponent);
    fixture.componentRef.setInput('entityUid', 'r1');
    fixture.detectChanges();
    return {api, fixture, panel: fixture.componentInstance as unknown as Record<string, any>};
  }

  it('shows only the actions the backend offers, runs a plain move at once, and asks before finishing', async () => {
    const {api, fixture, panel} = setup();
    await fixture.whenStable(); fixture.detectChanges();
    const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.actions ea-button')).map(b => b.textContent?.trim());
    expect(buttons).toEqual(['Approve', 'Forward', 'Reject']);

    panel['choose'](state.availableActions[1]);
    await fixture.whenStable();
    expect(api.run).toHaveBeenCalledWith(EXECUTE_WORKFLOW_ACTION, {entityUid: 'r1', action: 'FORWARD', comment: null});

    panel['choose'](state.availableActions[0]);
    expect(panel['pending']()?.action).toBe('APPROVE');
    expect(api.run).toHaveBeenCalledTimes(1);
  });

  it('does not reject without the comment the step requires', async () => {
    const {api, fixture, panel} = setup();
    await fixture.whenStable();
    panel['choose'](state.availableActions[2]);
    await panel['confirmPending']();
    expect(api.run).not.toHaveBeenCalled();

    panel['comment'] = 'Rates are wrong for night shifts.';
    await panel['confirmPending']();
    expect(api.run).toHaveBeenCalledWith(EXECUTE_WORKFLOW_ACTION, {entityUid: 'r1', action: 'REJECT', comment: 'Rates are wrong for night shifts.'});
    expect(panel['pending']()).toBeNull();
  });
});
