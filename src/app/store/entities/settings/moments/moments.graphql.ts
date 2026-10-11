import gql from "graphql-tag";
import {baseField, basePageableGraphqlField, responseField} from "../../../base.graphql";

export const mediaMoment = `
${baseField}
description
approvalStatus
rejectionReason
approvedBy {
  uuid
  id
  isActive
  createdAt
  email
  firstName
  lastName
  profilePhoto
}
likesCount
destinations {
  id
  uuid
  isActive
  createdAt
  momentType
  attraction {
    name
    description
  }
}
medias {
  id
  uuid
  isActive
  createdAt
  media {
    uuid
    id
    isActive
    createdAt
    updatedAt
    name
    minioId
    size
    mimeType
    fileExtension
  }
  ordering
  isDefault
}
`
export const GET_ALL_MEDIA_MOMENTS = gql `
query GetAllMediaMoments($filtering: MomentsFilterInput!) {
  getAllMediaMoments(filtering: $filtering) {
    response {
      ${responseField}
    }
    page {
      ${basePageableGraphqlField}
    }
    data {
      ${mediaMoment}
    }
  }
}
`;

export const APPROVE_REJECT_MEDIA_MOMENTS = gql `
mutation ApproveRejectMoment($input: MomentsApprovalInput!) {
  approveRejectMoment(input: $input) {
    response {
      ${responseField}
    }
    data {
      ${mediaMoment}
    }
  }
}
`;

export const DELETE_MEDIA_MOMENTS = gql `
mutation DeleteMoment($momentUuid: String!) {
  deleteMoment(momentUuid: $momentUuid) {
    response {
      ${responseField}
    }
  }
}
`

