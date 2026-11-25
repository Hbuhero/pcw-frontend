/** Contract scalars. Decimal text is never converted to floating-point money. */
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Decimal = string;
export type Maybe<T> = T | null;
export type NullableList<T> = Maybe<Array<Maybe<T>>>;
export interface RecordDates { uid: UUID; createdAt: ISODateTime; updatedAt: ISODateTime; }
/** apps/core/graphql/response.py; not the starter's nested BaseResponse. */
export interface Response<T> {
  status: Maybe<boolean>; code: Maybe<number>; message: Maybe<string>;
  data: Maybe<T>; dataList: NullableList<T>;
}
export interface PageMetadata {
  number: Maybe<number>; hasNextPage: Maybe<boolean>; hasPreviousPage: Maybe<boolean>;
  currentPageNumber: Maybe<number>; nextPageNumber: Maybe<number>; previousPageNumber: Maybe<number>;
  numberOfPages: Maybe<number>; itemsPerPage: Maybe<number>; totalElements: Maybe<number>;
  pagesNumberArray: NullableList<number>;
}
export interface PageResponse<T> {
  status: Maybe<boolean>; code: Maybe<number>; message: Maybe<string>;
  content: NullableList<T>; page: Maybe<PageMetadata>;
}
export interface PageableParam {
  pageNumber: number; itemsPerPage: number; sortBy?: Maybe<string>; sortDirection?: Maybe<string>;
}
export type SearchOperation = 'Equals' | 'NotEqual' | 'GreaterThan' | 'GreaterThanEqual'
  | 'LessThan' | 'LessThanEqual' | 'Between' | 'Like' | 'NotLike' | 'In' | 'NotIn' | 'IsNull' | 'IsNotNull';
export interface SearchFieldsDto {
  fieldName: string; searchType: SearchOperation; fieldValue?: Maybe<string>; fieldValues?: NullableList<string>;
}
export interface SearchDataDto {
  pageableParam: PageableParam; searchCombinationType?: Maybe<'AND' | 'OR'>;
  searchFields?: NullableList<SearchFieldsDto>;
}
