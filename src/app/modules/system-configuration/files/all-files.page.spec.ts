import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {AttachmentService} from '../../../services/attachment.service';
import {NotificationService} from '../../../services/notification.service';
import {AllFilesPage} from './all-files.page';

describe('AllFilesPage', () => {
  it('opens a file through the file service (which checks the purpose policy), and offers delete only with the permission', async () => {
    const file = {uid: 'f1', name: 'delivery-note.pdf', size: 2048, createdAt: '2026-12-01T08:00:00Z', purpose: 'rental', mimeType: 'application/pdf'};
    const content = {name: 'delivery-note.pdf', mime: 'application/pdf', base64: 'JVBERi0='};
    const files = jasmine.createSpyObj<AttachmentService>('files', ['read', 'open', 'download']);
    files.read.and.resolveTo(content);
    TestBed.configureTestingModule({imports: [AllFilesPage], providers: [
      {provide: ApiService, useValue: {page: () => Promise.resolve({items: [file], total: 1, page: 1, pages: 1})}},
      {provide: AttachmentService, useValue: files},
      {provide: AccessService, useValue: {can: (code: string) => code !== 'can_delete_attachments'}},
      {provide: NotificationService, useValue: jasmine.createSpyObj('toast', ['successSnackbar', 'errorSnackbar'])},
    ]});
    const fixture = TestBed.createComponent(AllFilesPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;

    const row = page['rows']()[0];
    expect(page['actions'](row).map((a: {key: string}) => a.key)).toEqual(['open', 'download']);
    await page['act']({row, action: 'download'});
    expect(files.read).toHaveBeenCalledWith('f1');
    expect(files.download).toHaveBeenCalledWith(content);
  });
});
