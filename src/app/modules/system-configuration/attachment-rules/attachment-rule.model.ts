export type FileKind = 'Document' | 'Image';
export interface Localized { en: string | null; sw: string | null; }
export interface AttachmentDefinition {
  uid: string; code: string; kind: FileKind; maxSizeMb: number | null; isActive: boolean; name: Localized; description: Localized; allowedExtensions: string[];
}
export interface FileExtension { kind: FileKind; extension: string; label: string; mime: string; }
export interface AttachmentStats {
  definitionsTotal: number; definitionsActive: number; definitionsInUse: number; filesTotal: number; filesImages: number; filesDocuments: number; storageBytes: number;
}
export interface AttachmentRuleFormData { definition: AttachmentDefinition | null; extensions: FileExtension[]; }
