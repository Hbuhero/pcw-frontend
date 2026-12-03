import {TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, provideRouter} from '@angular/router';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ConfirmService} from '../../../shared/ui';
import {REVOKE_USER_SESSIONS} from '../../../store/entities/user-management/users.graphql';
import {UserDetailPage} from './user-detail.page';

describe('UserDetailPage', () => {
  const user = {uid: 'u1', email: 'a@b.tz', firstName: 'Asha', middleName: '', lastName: 'Mussa', fullName: 'Asha Mussa', phone: '', accountType: 'Internal',
    authProvider: null, accountStatus: 'ACTIVE', isActive: true, mfaEnabled: false, invitationPending: false, deleted: false, lastLogin: null,
    dateJoined: '2026-01-01T00:00:00Z', roles: [], gender: null, dateOfBirth: null, photo: '', isVerified: true, mustChangePassword: false,
    passwordChangedAt: null, invitedAt: null, updatedAt: null, mfaRecoveryCodesRemaining: null, pendingConsents: [], hasPassword: true};

  function setup(permissions: string[], confirmed = true) {
    const api = {
      one: jasmine.createSpy('one').and.resolveTo(user), list: jasmine.createSpy('list').and.resolveTo([]),
      page: jasmine.createSpy('page').and.resolveTo({items: [], total: 0, page: 1, pages: 1}),
      run: jasmine.createSpy('run').and.resolveTo({data: null, message: 'Signed out of 3 sessions.'}),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [UserDetailPage], providers: [provideRouter([]),
      {provide: ActivatedRoute, useValue: {snapshot: {paramMap: convertToParamMap({uid: 'u1'})}}},
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast},
      {provide: ConfirmService, useValue: {ask: jasmine.createSpy('ask').and.resolveTo(confirmed)}},
      {provide: AccessService, useValue: {can: (code: string) => permissions.includes(code)}},
    ]});
    return {fixture: TestBed.createComponent(UserDetailPage), api, toast};
  }

  const labels = (el: HTMLElement) => Array.from(el.querySelectorAll('ea-button')).map(b => b.textContent!.trim());

  it('offers only the actions the person may take and that fit the account', async () => {
    const {fixture} = setup(['can_view_users', 'can_revoke_user_sessions']);
    await fixture.whenStable(); fixture.detectChanges();
    const shown = labels(fixture.nativeElement);
    expect(shown).toContain('Sign out everywhere');
    expect(shown).not.toContain('Deactivate');          // needs can_edit_user
    expect(shown).not.toContain('Reset two-factor sign-in'); // permission missing and two-factor is off
  });

  it('confirms, runs the action document and shows the backend message', async () => {
    const {fixture, api, toast} = setup(['can_view_users', 'can_revoke_user_sessions']);
    await fixture.whenStable(); fixture.detectChanges();
    const button = Array.from(fixture.nativeElement.querySelectorAll('ea-button') as NodeListOf<Element>).find((b: Element) => b.textContent!.includes('Sign out everywhere')) as HTMLElement;
    button.querySelector('button')!.click();
    await fixture.whenStable();
    expect(api.run).toHaveBeenCalledWith(REVOKE_USER_SESSIONS, {uid: 'u1'});
    expect(toast.successSnackbar).toHaveBeenCalledWith('Signed out of 3 sessions.');
  });

  it('does nothing when the confirmation is declined', async () => {
    const {fixture, api} = setup(['can_view_users', 'can_revoke_user_sessions'], false);
    await fixture.whenStable(); fixture.detectChanges();
    const button = Array.from(fixture.nativeElement.querySelectorAll('ea-button') as NodeListOf<Element>).find((b: Element) => b.textContent!.includes('Sign out everywhere')) as HTMLElement;
    button.querySelector('button')!.click();
    await fixture.whenStable();
    expect(api.run).not.toHaveBeenCalled();
  });
});
