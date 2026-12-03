import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {TEST_EMAIL_CONFIGURATION, UPDATE_EMAIL_CONFIGURATION} from '../../../store/entities/system-configuration/messaging.graphql';
import {EmailServersPage} from './email-servers.page';

describe('EmailServersPage', () => {
  const server = {uid: 's1', name: 'Office 365', host: 'smtp.office365.com', port: 587, username: 'noreply@pcw.co.tz', useTls: true, useSsl: false,
    verifyTls: true, fromEmail: 'noreply@pcw.co.tz', fromName: 'Portico', isDefault: true, hasPassword: true};

  function setup() {
    const api = {list: jasmine.createSpy('list').and.resolveTo([server]), run: jasmine.createSpy('run').and.resolveTo({data: server, message: 'Done.'})};
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [EmailServersPage], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast},
      {provide: AccessService, useValue: {can: () => true, profile: () => ({email: 'admin@pcw.co.tz'})}},
    ]});
    const fixture = TestBed.createComponent(EmailServersPage);
    return {api, toast, fixture, page: fixture.componentInstance as unknown as Record<string, any>};
  }

  it('keeps the saved password when the field is left blank, and sends the encryption as one choice', async () => {
    const {api, fixture, page} = setup();
    await fixture.whenStable();
    page['open'](server);
    page['edit'].form.security = 'ssl'; page['edit'].form.port = '465';
    await page['save']();
    const input = api.run.calls.mostRecent().args[1].input;
    expect(api.run.calls.mostRecent().args[0]).toBe(UPDATE_EMAIL_CONFIGURATION);
    expect(input).toEqual(jasmine.objectContaining({uid: 's1', port: 465, useTls: false, useSsl: true}));
    expect('password' in input).toBeFalse();
  });

  it('does not save without a from address, and sends a test to the signed-in person by default', async () => {
    const {api, fixture, page} = setup();
    await fixture.whenStable();
    page['edit'].start();
    Object.assign(page['edit'].form, {name: 'Relay', host: 'relay.local'});
    await page['save']();
    expect(api.run).not.toHaveBeenCalled();
    expect(page['fromError']()).toBe('Enter an email address.');

    page['startTest'](server);
    await page['sendTest']();
    expect(api.run).toHaveBeenCalledWith(TEST_EMAIL_CONFIGURATION, {uid: 's1', email: 'admin@pcw.co.tz'});
  });
});
