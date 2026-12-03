import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ConfirmService} from '../../../shared/ui';
import {PULL_LDAP_USERS, UPDATE_LDAP_CONFIG} from '../../../store/entities/system-configuration/directory.graphql';
import {CompanyDirectoryPage} from './company-directory.page';

describe('CompanyDirectoryPage', () => {
  it('clears the default role explicitly, and imports people after confirming', async () => {
    const directory = {uid: 'd1', name: 'Head office', ldapUrl: 'ldaps://dc1.pcw.local', bindDn: 'CN=svc', searchBase: 'OU=Staff', emailAttribute: 'mail',
      emailDomain: 'pcw.co.tz', isActive: true, hasBindPassword: true, defaultRole: {uid: 'r1', name: 'Data entry'}};
    const api = {
      list: jasmine.createSpy('list').and.resolveTo([directory]),
      page: jasmine.createSpy('page').and.resolveTo({items: [], total: 0, page: 1, pages: 0}),
      run: jasmine.createSpy('run').and.resolveTo({data: null, message: '12 people imported.'}),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [CompanyDirectoryPage], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast},
      {provide: AccessService, useValue: {can: () => true}}, {provide: ConfirmService, useValue: {ask: () => Promise.resolve(true)}},
    ]});
    const fixture = TestBed.createComponent(CompanyDirectoryPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;

    page['open'](directory);
    page['edit'].form.defaultRoleUid = null;
    await page['save']();
    const input = api.run.calls.mostRecent().args[1].input;
    expect(api.run.calls.mostRecent().args[0]).toBe(UPDATE_LDAP_CONFIG);
    expect(input.clearDefaultRole).toBeTrue();
    expect('bindPassword' in input).toBeFalse();

    await page['pull'](directory);
    expect(api.run).toHaveBeenCalledWith(PULL_LDAP_USERS, {configUid: 'd1'});
    expect(toast.successSnackbar).toHaveBeenCalledWith('12 people imported.');
  });
});
