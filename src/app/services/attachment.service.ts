import {HttpClient} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../environments/environment';

/** What POST /files/upload/ answers (apps/attachments/views.py `_describe`). */
export interface StoredFile {
  uid: string; file_path: string; url: string; name: string; mime: string; size: number; purpose: string; is_public: boolean;
}

/** A stored file read back for display or download. */
export interface FileContent { name: string; mime: string; base64: string; }

export class FileError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The backend's file endpoints (/files/...). Reads go through the session token, because a
 * file's address is not a permission: the backend asks the file's purpose policy on every read.
 */
@Injectable({providedIn: 'root'})
export class AttachmentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.SERVER_URL}/files`;

  async upload(file: File, options: {purpose?: string; fileType?: 'Image' | 'Document'; entityType?: string; entityUid?: string} = {}): Promise<StoredFile> {
    const form = new FormData();
    form.append('file', file);
    form.append('file_type', options.fileType ?? (file.type.startsWith('image/') ? 'Image' : 'Document'));
    form.append('purpose', options.purpose ?? 'general');
    if (options.entityType) form.append('entity_type', options.entityType);
    if (options.entityUid) form.append('entity_uid', options.entityUid);
    const result = await firstValueFrom(this.http.post<StoredFile & {success?: boolean; message?: string}>(`${this.base}/upload/`, form))
      .catch(error => { throw new FileError(error?.error?.message || 'The file could not be uploaded.'); });
    if (!result?.uid) throw new FileError(result?.message || 'The file could not be uploaded.');
    return result;
  }

  /** Read a file by id (preferred) or by its media path. */
  async read(reference: string): Promise<FileContent> {
    const body = UUID.test(reference) ? {uid: reference} : {file_path: reference};
    const result = await firstValueFrom(this.http.post<{file_name?: string; name?: string; mime?: string; base64_string?: string; message?: string}>(`${this.base}/download/`, body))
      .catch(error => { throw new FileError(error?.error?.message || 'The file could not be opened.'); });
    if (!result?.base64_string) throw new FileError(result?.message || 'The file could not be opened.');
    return {name: result.file_name || result.name || 'file', mime: result.mime || 'application/octet-stream', base64: result.base64_string};
  }

  async remove(uid: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.base}/${uid}/`))
      .catch(error => { throw new FileError(error?.error?.message || 'The file could not be removed.'); });
  }

  /** Open file content in a new tab (PDFs and images display; other types download). */
  open(content: FileContent): void {
    const url = URL.createObjectURL(toBlob(content));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  /** Save file content under its own name. */
  download(content: FileContent): void {
    const url = URL.createObjectURL(toBlob(content));
    const link = Object.assign(document.createElement('a'), {href: url, download: content.name});
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export function toBlob(content: {base64: string; mime: string}): Blob {
  const bytes = Uint8Array.from(atob(content.base64), char => char.charCodeAt(0));
  return new Blob([bytes], {type: content.mime});
}
