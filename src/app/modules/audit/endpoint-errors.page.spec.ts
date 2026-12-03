import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {RESOLVE_SIMILAR_ENDPOINT_ERRORS} from '../../store/entities/audit/audit.graphql';
import {EndpointErrorsPage} from './endpoint-errors.page';

describe('EndpointErrorsPage', () => {
  it('lists open errors first and resolves every error like the selected one with the note', async () => {
    const log = {uid: 'e1', errorType: 'KeyError', errorMessage: "'rate'", operationName: 'createUpdateRental', isResolved: false, createdAt: '2026-12-01T10:00:00Z'};
    const api = {
      page: jasmine.createSpy('page').and.resolveTo({items: [log], total: 1, page: 1, pages: 1}),
      run: jasmine.createSpy('run').and.resolveTo({data: {resolved: 4}, message: 'Resolved 4 errors.'}),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [EndpointErrorsPage], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast},
      {provide: AccessService, useValue: {can: () => true}},
    ]});
    const fixture = TestBed.createComponent(EndpointErrorsPage);
    await fixture.whenStable();
    expect(api.page.calls.first().args[2]).toEqual({filtering: {isResolved: false}});

    const page = fixture.componentInstance as unknown as {open(l: unknown): void; note: {set(v: string): void}; resolve(l: unknown, similar: boolean): Promise<void>};
    page.open(log); page.note.set('Fixed in 1.4.2');
    await page.resolve(log, true);
    expect(api.run).toHaveBeenCalledWith(RESOLVE_SIMILAR_ENDPOINT_ERRORS, {uid: 'e1', note: 'Fixed in 1.4.2'});
    expect(toast.successSnackbar).toHaveBeenCalledWith('Resolved 4 errors.');
    expect(api.page).toHaveBeenCalledTimes(2);
  });
});
