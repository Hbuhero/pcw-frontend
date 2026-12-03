import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {RESET_SYSTEM_SETTING, UPDATE_SYSTEM_SETTING} from '../../../store/entities/system-configuration/settings.graphql';
import {fromDraft, SystemSetting, SystemSettingsPage, toDraft} from './system-settings.page';

const setting = (over: Partial<SystemSetting>): SystemSetting => ({key: 'k', group: 'Password policy', name: 'K', description: '', type: 'STRING', value: '',
  defaultValue: '', isChanged: false, choices: null, minimum: null, maximum: null, public: false, ...over});

describe('system settings values', () => {
  it('checks whole numbers against the range the backend declares', () => {
    const minLength = setting({type: 'INTEGER', minimum: 8, maximum: 128});
    expect(fromDraft(minLength, '12')).toEqual({value: 12});
    expect(fromDraft(minLength, '4').error).toBe('Use 8 or more.');
    expect(fromDraft(minLength, '9.5').error).toBe('Enter a whole number.');
  });

  it('edits a list one item per line and sends an array', () => {
    const domains = setting({type: 'LIST', value: ['a.co.tz', 'b.co.tz']});
    expect(toDraft(domains)).toBe('a.co.tz\nb.co.tz');
    expect(fromDraft(domains, 'a.co.tz\n\n c.co.tz , d.co.tz')).toEqual({value: ['a.co.tz', 'c.co.tz', 'd.co.tz']});
  });
});

describe('SystemSettingsPage', () => {
  it('saves a changed setting with its typed value, and resets one to its default', async () => {
    const lockout = setting({key: 'LOGIN_MAX_ATTEMPTS', type: 'INTEGER', value: 5, defaultValue: 5, minimum: 1, maximum: 20});
    const api = {
      list: jasmine.createSpy('list').and.resolveTo([lockout]),
      run: jasmine.createSpy('run').and.callFake(async (doc: unknown) => doc === UPDATE_SYSTEM_SETTING
        ? {data: {...lockout, value: 3, isChanged: true}, message: 'Setting saved.'} : {data: lockout, message: 'Setting reset.'}),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['successSnackbar', 'errorSnackbar']);
    TestBed.configureTestingModule({imports: [SystemSettingsPage], providers: [
      {provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast}, {provide: AccessService, useValue: {can: () => true}},
    ]});
    const fixture = TestBed.createComponent(SystemSettingsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as {
      edit(key: string, value: string): void; save(s: SystemSetting): Promise<void>; reset(s: SystemSetting): Promise<void>;
      dirty(s: SystemSetting): boolean; settings(): SystemSetting[];
    };

    page.edit('LOGIN_MAX_ATTEMPTS', '3');
    expect(page.dirty(lockout)).toBeTrue();
    await page.save(lockout);
    expect(api.run).toHaveBeenCalledWith(UPDATE_SYSTEM_SETTING, {key: 'LOGIN_MAX_ATTEMPTS', value: 3});
    expect(page.settings()[0].isChanged).toBeTrue();
    expect(page.dirty(page.settings()[0])).toBeFalse();

    await page.reset(page.settings()[0]);
    expect(api.run).toHaveBeenCalledWith(RESET_SYSTEM_SETTING, {key: 'LOGIN_MAX_ATTEMPTS'});
    expect(toast.successSnackbar).toHaveBeenCalledWith('Setting reset.');
  });
});
