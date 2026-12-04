import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export type FileKind = 'Document' | 'Image';

export interface Localized {
  en: string | null;
  sw: string | null;
}

export interface AttachmentRule {
  id?: string;
  uid: string;
  code: string;
  kind: FileKind;
  maxSizeMb: number | null;
  isActive: boolean;
  name: Localized;
  description: Localized;
  allowedExtensions: string[];
}

export interface FileExtension {
  kind: FileKind;
  extension: string;
  label: string;
  mime: string;
}

export interface AttachmentStats {
  definitionsTotal: number;
  definitionsActive: number;
  definitionsInUse: number;
  filesTotal: number;
  filesImages: number;
  filesDocuments: number;
  storageBytes: number;
}

export const FILE_KIND_OPTIONS: Option[] = [
  {value: 'Document', name: 'Document (PDF, Word, spreadsheets)'}, {value: 'Image', name: 'Image (photos and scans)'},
];
