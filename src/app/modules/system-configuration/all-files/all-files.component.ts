import {Component, inject} from '@angular/core';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../shared/shared.module';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {AttachmentService} from '../../../services/attachment.service';
import {NotificationService} from '../../../services/notification.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {ALL_ATTACHMENTS_PAGE, DELETE_ATTACHMENT} from '../../../store/entities/attachment/attachment.graphql';
import {StoredFile, StoredFileMapFunc, StoredFileSearch} from '../../../store/entities/attachment/attachment.model';

/**
 * Every file people have uploaded. Opening one goes through the file service, which asks the file's
 * purpose policy again: being able to list a file doesn't mean being able to read it.
 */
@Component({
  selector: 'all-files',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './all-files.component.html',
  styleUrl: './all-files.component.scss',
})
export class AllFilesComponent {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly files = inject(AttachmentService);
  private readonly notificationService = inject(NotificationService);

  title = 'All Files';
  query = ALL_ATTACHMENTS_PAGE;
  mapFunction = StoredFileMapFunc;
  searchFields = StoredFileSearch;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.storedFile;

  // keys match the backend `AttachmentFilterInput` (getAttachmentsPageable)
  filters: TableFilter[] = [
    {key: 'fileType', label: 'Kind', allLabel: 'Any', options: [{value: 'Document', name: 'Documents'}, {value: 'Image', name: 'Images'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'name', title: 'File', sortableColumn: 'name'},
    {keyword: 'modKind', title: 'Purpose'},
    {keyword: 'modBelongs', title: 'Attached To'},
    {keyword: 'modBy', title: 'Uploaded'},
    {keyword: 'modSize', title: 'Size', sortableColumn: 'size'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  tableActions: BtnActions[] = [
    {
      id: 'more',
      title: 'View more',
      permissions: [],
      icon: 'more_vert',
      iconType: IconTypeEnum.SVG,
      children: [
        {id: 'open', title: 'Open', permissions: [], icon: 'eye', iconType: IconTypeEnum.SVG},
        {id: 'download', title: 'Download', permissions: [], icon: 'download', iconType: IconTypeEnum.SVG},
        {id: 'delete', title: 'Delete', permissions: ['can_delete_attachments'], icon: 'trash', iconType: IconTypeEnum.SVG, danger: true},
      ],
    },
  ];

  async btnClicked(ev: {id: string; data: StoredFile}): Promise<void> {
    const file = ev?.data;
    if (ev?.id === 'delete') return this.onDelete(file);
    try {
      const content = await this.files.read(file.uid);
      if (ev?.id === 'open') this.files.open(content);
      if (ev?.id === 'download') this.files.download(content);
    } catch {
      this.notificationService.errorMessage('The file could not be read.');
    }
  }

  private onDelete(file: StoredFile): void {
    this.notificationService
      .confirmation({title: `Delete ${file.name}?`, message: 'It is removed from storage and from what it was attached to.'})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_ATTACHMENT, input: {uid: file.uid}, id: file.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }
}
