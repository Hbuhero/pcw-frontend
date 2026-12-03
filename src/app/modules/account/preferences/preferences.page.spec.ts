import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {PreferencesPage} from './preferences.page';

describe('PreferencesPage', () => {
  it('rolls a toggle back and shows the backend message when saving fails', async () => {
    const api = {
      list: jasmine.createSpy('list').and.resolveTo([{category: 'security', name: 'Security', description: '', channel: 'EMAIL', mandatory: false, enabled: true}]),
      run: jasmine.createSpy('run').and.rejectWith(new Error('Preferences are locked.')),
    };
    const toast = jasmine.createSpyObj<NotificationService>('toast', ['errorSnackbar', 'successSnackbar']);
    TestBed.configureTestingModule({imports: [PreferencesPage], providers: [{provide: ApiService, useValue: api}, {provide: NotificationService, useValue: toast}]});
    const fixture = TestBed.createComponent(PreferencesPage);
    await fixture.whenStable(); fixture.detectChanges();
    const box: HTMLInputElement = fixture.nativeElement.querySelector('input[type=checkbox]');
    expect(box.checked).toBeTrue();
    box.checked = false; box.dispatchEvent(new Event('change'));
    await fixture.whenStable(); fixture.detectChanges();
    expect(api.run).toHaveBeenCalledWith(jasmine.anything(), {input: {category: 'security', channel: 'EMAIL', enabled: false}});
    expect(toast.errorSnackbar).toHaveBeenCalledWith('Preferences are locked.');
    expect((fixture.nativeElement.querySelector('input[type=checkbox]') as HTMLInputElement).checked).toBeTrue();
  });
});
