/** Shapes every entity shares, as NCC's store/base.entity.ts (PCW's backend: apps/core/graphql/response.py). */

/** Contract scalars. Decimal text is never converted to floating-point money. */
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Decimal = string;
export type Maybe<T> = T | null;
export type NullableList<T> = Maybe<Array<Maybe<T>>>;

export interface PageMetadataObject {
  number?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  currentPageNumber?: number;
  nextPageNumber?: number;
  previousPageNumber?: number;
  numberOfPages?: number;
  itemsPerPage?: number;
  totalElements?: number;
  pagesNumberArray?: number[];
}

export interface ResponseObject {
  status?: boolean;
  code?: number;
  message?: string;
}

/** The envelope: `Response.build_response` (data, dataList) and `Page.build_response` (content, page). */
export interface BaseResponse<T> extends ResponseObject {
  data?: T;
  content?: T;
  dataList?: T;
  page?: PageMetadataObject;
}

/** Fields every record carries (BaseModel: UUIDv7 uid, timestamps, actor names). */
export interface BaseEntityResponse {
  id?: string;
  uid?: UUID;
  active?: boolean;
  createdAt?: ISODateTime;
  updatedAt?: ISODateTime;
  createdByName?: Maybe<string>;
  updatedByName?: Maybe<string>;
}

/** The first root field of a GraphQL response: the envelope, as NCC reads it (`Object.values(data)[0]`). */
export function firstResult<T = any>(data: unknown): BaseResponse<T> | undefined {
  return data ? Object.values(data as Record<string, BaseResponse<T>>)[0] : undefined;
}
