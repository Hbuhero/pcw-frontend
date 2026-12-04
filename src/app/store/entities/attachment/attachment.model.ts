import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {dateTime, fileSize} from '../../../shared/helpers/format';

export interface StoredFile {
  id?: string;
  uid: string;
  createdAt: string;
  name: string;
  fileType: string;
  mimeType: string;
  size: number;
  purpose: string;
  isPublic: boolean;
  entityType: string | null;
  entityUid: string | null;
  scanStatus: string;
  uploadedByName: string | null;
  downloadUrl: string | null;
}

export const StoredFileSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
];

export const StoredFileMapFunc = (f: StoredFile) => ({
  ...f,
  id: f?.id ?? f?.uid,
  modKind: [f?.purpose, f?.mimeType].filter(Boolean).join(' · ') || '—',
  modBelongs: f?.entityType || '—',
  modBy: [f?.uploadedByName || '—', dateTime(f?.createdAt)].join(' · '),
  modSize: fileSize(f?.size),
});
