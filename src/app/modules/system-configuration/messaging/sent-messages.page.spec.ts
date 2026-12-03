import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {RESEND_NOTIFICATION} from '../../../store/entities/system-configuration/messaging.graphql';
import {SentMessagesPage} from './sent-messages.page';

describe('SentMessagesPage', () => {
  it('filters by result and resends a failed message', async () => {
    const failed = {uid: 'n1', createdAt: '2026-12-01T08:00:00Z', channel: 'SMS', status: 'FAILED', subject: '', title: 'Rental approved', phoneTo: '255700000000',
      message: 'Rental R-12 approved.', attempts: 3, isRedacted: false};
    const api = {
      page: jasmine.createSpy('page').and.resolveTo({items: [failed], total: 1, page: 1, pages: 1}),
      run: jasmine.createSpy('run').and.resolveTo({data: null, message: 'Message queued again.'}),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [SentMessagesPage], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast}, {provide: AccessService, useValue: {can: () => true}},
    ]});
    const fixture = TestBed.createComponent(SentMessagesPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;

    page['set'](page['status'], 'FAILED');
    await fixture.whenStable();
    expect(api.page.calls.mostRecent().args[2]).toEqual({filtering: {status: 'FAILED'}});

    await page['resend'](failed);
    expect(api.run).toHaveBeenCalledWith(RESEND_NOTIFICATION, {uid: 'n1'});
    expect(toast.successSnackbar).toHaveBeenCalledWith('Message queued again.');
  });
});
