import {TestBed} from '@angular/core/testing';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {SAVE_ATTACHMENT_DEFINITION} from '../../../store/entities/system-configuration/files.graphql';
import {AttachmentRulesPage} from './attachment-rules.page';

describe('AttachmentRulesPage', () => {
  it('drops file types of the other kind when the kind changes, and sends a blank size as the system limit', async () => {
    const extensions = [{kind: 'Document', extension: 'pdf', label: 'PDF'}, {kind: 'Image', extension: 'jpg', label: 'JPEG'}, {kind: 'Image', extension: 'png', label: 'PNG'}];
    const api = {
      list: jasmine.createSpy('list').and.callFake(async (doc: {definitions: Array<{name?: {value: string}; selectionSet?: unknown}>}) =>
        JSON.stringify(doc).includes('getAllowedFileExtensions') ? extensions : []),
      one: jasmine.createSpy('one').and.resolveTo({definitionsTotal: 0, definitionsActive: 0, definitionsInUse: 0, filesTotal: 0, filesImages: 0, filesDocuments: 0, storageBytes: 0}),
      run: jasmine.createSpy('run').and.resolveTo({data: null, message: 'Saved.'}),
    };
    TestBed.configureTestingModule({imports: [AttachmentRulesPage], providers: [
      {provide: ApiService, useValue: api}, {provide: AccessService, useValue: {can: () => true}},
      {provide: NotificationService, useValue: jasmine.createSpyObj('toast', ['successSnackbar', 'errorSnackbar'])},
    ]});
    const fixture = TestBed.createComponent(AttachmentRulesPage);
    await fixture.whenStable();
    const page = fixture.componentInstance as unknown as Record<string, any>;

    page['edit'].start();
    Object.assign(page['edit'].form, {nameEn: 'Equipment photo', allowedExtensions: ['pdf']});
    page['setKind']('Image');
    expect(page['edit'].form.allowedExtensions).toEqual([]);
    expect(page['extensionOptions']().map((o: {value: string}) => o.value)).toEqual(['jpg', 'png']);

    page['edit'].form.allowedExtensions = ['jpg'];
    await page['save']();
    expect(api.run).toHaveBeenCalledWith(SAVE_ATTACHMENT_DEFINITION, {input: {name: {en: 'Equipment photo', sw: ''}, description: {en: '', sw: ''},
      kind: 'Image', allowedExtensions: ['jpg'], maxSizeMb: 0, isActive: true}});
  });
});
