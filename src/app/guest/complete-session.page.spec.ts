import {TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {signal} from '@angular/core';
import {AccessService, SessionState} from '../services/access.service';
import {AccountService} from '../services/account.service';
import {ApiService} from '../services/api.service';
import {AuthService} from '../services/auth.service';
import {CompleteSessionPage} from './complete-session.page';

describe('CompleteSessionPage', () => {
  const state = (patch: Partial<SessionState>): SessionState =>
    ({restrictionCode: null, pendingConsents: [], mfaEnabled: false, recoveryCodesRemaining: null, pendingEmail: '', lastLogin: null, ...patch});

  function create(session: SessionState, afterRefresh: SessionState = session) {
    const current = signal<SessionState | null>(session);
    const access = {session: current, refresh: jasmine.createSpy('refresh').and.callFake(async () => current.set(afterRefresh)), clear: () => undefined};
    const account = {changePassword: jasmine.createSpy('changePassword').and.resolveTo('Changed')};
    TestBed.configureTestingModule({imports: [CompleteSessionPage], providers: [
      {provide: AccessService, useValue: access}, {provide: AccountService, useValue: account},
      {provide: ApiService, useValue: {run: jasmine.createSpy('run').and.resolveTo({data: null, message: ''})}},
      {provide: AuthService, useValue: {logout: () => Promise.resolve()}},
    ]});
    const router = TestBed.inject(Router); spyOn(router, 'navigateByUrl').and.resolveTo(true);
    const fixture = TestBed.createComponent(CompleteSessionPage);
    return {fixture, access, account, current, router};
  }

  it('asks for the password first when the backend requires a change (8016)', async () => {
    const {fixture} = create(state({restrictionCode: 8016, pendingConsents: ['terms']}));
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Choose a new password');
  });

  it('moves on to the app once the backend reports nothing outstanding', async () => {
    const {fixture, account, router} = create(state({restrictionCode: 8016}), state({restrictionCode: 8016}));
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as {oldPassword: {set(v: string): void}; newPassword: {set(v: string): void};
      confirmPassword: {set(v: string): void}; changePassword(): Promise<void>; access: {session: {set(v: SessionState): void}}};
    page.oldPassword.set('old'); page.newPassword.set('New-pass1!'); page.confirmPassword.set('New-pass1!');
    TestBed.inject(AccessService).refresh = jasmine.createSpy('refresh').and.callFake(async () => (TestBed.inject(AccessService).session as ReturnType<typeof signal<SessionState | null>>).set(state({})));
    await page.changePassword();
    expect(account.changePassword).toHaveBeenCalledWith('old', 'New-pass1!', 'New-pass1!');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });
});
