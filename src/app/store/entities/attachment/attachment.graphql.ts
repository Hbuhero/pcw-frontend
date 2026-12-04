import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const ALL_ATTACHMENTS_PAGE = gql`query AllAttachmentsPage($searchDto: SearchDataDto!, $filtering: AttachmentFilterInput) {
  getAttachmentsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message
    content { uid createdAt name fileType mimeType size purpose isPublic entityType entityUid scanStatus uploadedByName downloadUrl }
    page { ${basePageableGraphqlField} }
  }
}`;

export const DELETE_ATTACHMENT = gql`mutation DeleteAttachment($uid: UUID!) {
  deleteAttachment(uid: $uid) { status code message }
}`;
