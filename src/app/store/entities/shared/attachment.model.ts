export interface Attachment {
  id: string;
  uuid: string;
  created_at: string;
  updated_at: string;
  name: string;
  minio_id: string;
  size: number;
  mime_type: string;
  file_extension: string;
  order: any
}

export interface AttachmentDtoInput {
  base64String: string;
  fileName: string;
}

export interface AttachmentToSave {
  fileName: string;
  filePath: string;
}
