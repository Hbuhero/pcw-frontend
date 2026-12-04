/** Selections every document shares, as NCC's store/base.graphql.ts. */

export const responseField = `
  status
  code
  message
`;

export const basePageableGraphqlField = `
  number
  currentPageNumber
  itemsPerPage
  totalElements
  numberOfPages
`;

export const auditFields = `
  createdAt
  updatedAt
  createdByName
  updatedByName
`;
