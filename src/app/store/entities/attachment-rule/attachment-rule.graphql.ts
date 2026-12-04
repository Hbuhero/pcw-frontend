import gql from 'graphql-tag';

export const ATTACHMENT_DEFINITION_FIELDS = `uid code kind maxSizeMb isActive name { en sw } description { en sw } allowedExtensions`;

export const ATTACHMENT_DEFINITIONS = gql`query AttachmentDefinitions($filtering: AttachmentDefinitionFilterInput) {
  getAttachmentDefinitions(filtering: $filtering) { status code message dataList { ${ATTACHMENT_DEFINITION_FIELDS} } }
}`;

export const ATTACHMENT_STATS = gql`query AttachmentStats {
  getAttachmentStats { status code message data {
    definitionsTotal definitionsActive definitionsDocuments definitionsImages definitionsInUse filesTotal filesImages filesDocuments storageBytes
  } }
}`;

export const ALLOWED_FILE_EXTENSIONS = gql`query AllowedFileExtensions {
  getAllowedFileExtensions { status code message dataList { kind extension label mime } }
}`;

export const SAVE_ATTACHMENT_DEFINITION = gql`mutation SaveAttachmentDefinition($input: AttachmentDefinitionInput!) {
  saveAttachmentDefinition(input: $input) { status code message data { ${ATTACHMENT_DEFINITION_FIELDS} } }
}`;

export const DELETE_ATTACHMENT_DEFINITION = gql`mutation DeleteAttachmentDefinition($uid: UUID!) {
  deleteAttachmentDefinition(uid: $uid) { status code message }
}`;
