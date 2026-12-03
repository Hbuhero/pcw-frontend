import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatSelectModule} from '@angular/material/select';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn, TableRowAction} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {DialogService} from '../../../services/dialog.service';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {AttachmentService} from '../../../services/attachment.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, fileSize} from '../../../shared/helpers/format';
import {ALL_ATTACHMENTS_PAGE, DELETE_ATTACHMENT} from '../../../store/entities/system-configuration/files.graphql';

interface StoredFile {
  uid: string; createdAt: string; name: string; fileType: 'Image' | 'Document' | null; mimeType: string; size: number; purpose: string;
  isPublic: boolean; entityType: string; entityUid: string | null; scanStatus: string; uploadedByName: string | null;
}
interface FileRow { uid: string; file: StoredFile; }

/**
 * Every file people have uploaded. Opening one goes through the file service, which asks the file's
 * purpose policy again: being able to list a file doesn't mean being able to read it.
 */
@Component({
  selector: 'pcw-all-files-page',
  standalone: true,
  imports: [MatFormFieldModule, MatSelectModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './all-files.component.html',
  styleUrl: './all-files.component.scss',
})
export class AllFilesComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly files = inject(AttachmentService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly kind = signal<'Image' | 'Document' | null>(null);
  protected readonly list = pagedList(request => this.api.page<StoredFile>(ALL_ATTACHMENTS_PAGE, request, {filtering: {
    ...(this.kind() ? {fileType: this.kind()} : {}), ...(request.search ? {search: request.search} : {}),
  }}), {size: 20});
  protected readonly kindOptions: SelectOption<'Image' | 'Document' | null>[] = [{value: null, label: 'Any'}, {value: 'Document', label: 'Documents'}, {value: 'Image', label: 'Images'}];
  private readonly canDelete = computed(() => this.access.can('can_delete_attachments'));
  private readonly busy = signal<string | null>(null);

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'File'}, {key: 'belongs', label: 'Attached to'}, {key: 'by', label: 'Uploaded'},
    {key: 'size', label: 'Size', align: 'right'},
  ];
  protected readonly rows = computed(() => this.list.rows().map(f => ({
    uid: f.uid, file: f, name: {text: f.name, sub: [f.purpose, f.mimeType].filter(Boolean).join(' · ')},
    belongs: {text: f.entityType || '—', sub: f.entityUid ?? undefined}, by: {text: f.uploadedByName || '—', sub: dateTime(f.createdAt)}, size: fileSize(f.size),
  })));
  protected readonly actions = (row: FileRow): TableRowAction[] => [
    {key: 'open', label: 'Open', icon: 'eye', disabled: this.busy() === row.uid}, {key: 'download', label: 'Download', icon: 'download', disabled: this.busy() === row.uid},
    ...(this.canDelete() ? [{key: 'delete', label: 'Delete', icon: 'trash', danger: true}] : []),
  ];

  protected setKind(kind: 'Image' | 'Document' | null): void { this.kind.set(kind); void this.list.refresh(); }

  protected async act({row, action}: {row: FileRow; action: string}): Promise<void> {
    const file = row.file;
    if (action === 'delete') {
      if (!await this.dialog.confirmation({title: `Delete ${file.name}?`, tone: 'rose', confirmLabel: 'Delete', message: 'It is removed from storage and from what it was attached to.'})) return;
      try { const {message} = await this.api.run(DELETE_ATTACHMENT, {uid: file.uid}); this.toast.successSnackbar(message); void this.list.refresh(); }
      catch (e) { this.toast.errorSnackbar(errorMessage(e)); }
      return;
    }
    this.busy.set(file.uid);
    try {
      const content = await this.files.read(file.uid);
      if (action === 'open') this.files.open(content); else this.files.download(content);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
