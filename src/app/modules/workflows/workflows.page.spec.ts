import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {ApiService} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {CREATE_WORKFLOW} from '../../store/entities/workflow/workflow.graphql';
import {WorkflowsPage} from './workflows.page';

describe('WorkflowsPage', () => {
  it('checks the key before creating, then opens the new workflow to design it', async () => {
    const api = {
      page: jasmine.createSpy('page').and.resolveTo({items: [], total: 0, page: 1, pages: 0}),
      list: jasmine.createSpy('list').and.resolveTo([]),
      save: jasmine.createSpy('save').and.resolveTo({uid: 'w9'}),
    };
    TestBed.configureTestingModule({imports: [WorkflowsPage], providers: [
      provideRouter([]), {provide: ApiService, useValue: api}, {provide: AccessService, useValue: {can: () => true}},
      {provide: NotificationService, useValue: jasmine.createSpyObj('toast', ['successSnackbar', 'errorSnackbar'])},
    ]});
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(WorkflowsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;

    page['startCreate']();
    Object.assign(page['create'].form, {name: 'Rental approval', key: 'Rental Approval'});
    await page['submit']();
    expect(api.save).not.toHaveBeenCalled();
    expect(page['keyError']()).toContain('lower-case');

    page['create'].form.key = 'rental_approval';
    await page['submit']();
    expect(api.save).toHaveBeenCalledWith(CREATE_WORKFLOW, {input: {key: 'rental_approval', name: 'Rental approval', description: ''}});
    expect(navigate).toHaveBeenCalledWith(['/admin/workflows/designs', 'w9']);
  });
});
