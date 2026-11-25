import {Injectable, inject} from '@angular/core';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {DocumentNode} from 'graphql';
import {firstValueFrom} from 'rxjs';
import {PageResponse, Response, SearchDataDto, SearchFieldsDto} from '../interfaces';

export class PcwApiError extends Error {
  constructor(message: string, readonly code: number | null = null) { super(message); }
}

const PAGE_FIELDS = 'status code message content { %FIELDS% } page { number totalElements hasNextPage numberOfPages }';
const RESULT_FIELDS = 'status code message data { %FIELDS% }';

/** Business API adapter. Field names and selections are constants owned by feature pages. */
@Injectable({providedIn: 'root'})
export class PcwApiService {
  private readonly apollo = inject(Apollo);

  private unwrap<T>(payload: Record<string, Response<T> | PageResponse<T>> | null | undefined, key: string): Response<T> | PageResponse<T> {
    const result = payload?.[key];
    if (!result) throw new PcwApiError('The server returned no result. Try again.');
    if (result.status !== true) throw new PcwApiError(result.message || 'The request could not be completed.', result.code);
    return result;
  }

  private failure(error: unknown): never {
    if (error instanceof PcwApiError) throw error;
    const candidate = error as {message?: string; networkError?: {message?: string}; graphQLErrors?: Array<{message?: string}>};
    throw new PcwApiError(candidate?.graphQLErrors?.[0]?.message || candidate?.networkError?.message || candidate?.message || 'Could not connect. Try again.');
  }

  async page<T>(field: string, filterType: string, fields: string, options: {
    page?: number; size?: number; filtering?: Record<string, unknown>; sortBy?: string; sortDirection?: 'ASC' | 'DESC';
    search?: string; searchFields?: string[]; filterArgument?: 'filters'|'filtering'; criteria?: SearchFieldsDto[]; combination?: 'AND'|'OR';
  } = {}): Promise<{items: T[]; total: number; page: number}> {
    const selection = PAGE_FIELDS.replace('%FIELDS%', fields);
    const document = gql(`query PcwPage($searchDto: SearchDataDto!, $filtering: ${filterType}) {
      ${field}(searchDto: $searchDto, ${options.filterArgument || 'filters'}: $filtering) { ${selection} }
    }`);
    const searchDto: SearchDataDto = {pageableParam: {
      pageNumber: options.page || 1, itemsPerPage: options.size || 15,
      sortBy: options.sortBy || 'createdAt', sortDirection: options.sortDirection || 'DESC',
    }};
    if (options.search?.trim() && options.searchFields?.length) {
      searchDto.searchCombinationType = 'OR';
      searchDto.searchFields = options.searchFields.map(fieldName => ({fieldName, searchType: 'Like', fieldValue: options.search!.trim()}));
    } else if (options.criteria?.length) {
      searchDto.searchCombinationType = options.combination || 'AND';
      searchDto.searchFields = options.criteria;
    }
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, PageResponse<T>>>({
        query: document, variables: {searchDto, filtering: options.filtering || {}}, fetchPolicy: 'network-only', errorPolicy: 'all',
      }));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as PageResponse<T>;
      return {items: (result.content || []).filter((item): item is T => item !== null), total: result.page?.totalElements || 0, page: result.page?.number || 1};
    } catch (error) { this.failure(error); }
  }

  async pageBare<T>(field: string, fields: string, options: {page?: number; size?: number} = {}): Promise<{items: T[]; total: number; page: number}> {
    const selection = PAGE_FIELDS.replace('%FIELDS%', fields);
    const document = gql(`query PcwPageBare($searchDto: SearchDataDto!) { ${field}(searchDto: $searchDto) { ${selection} } }`);
    const searchDto: SearchDataDto = {pageableParam: {pageNumber: options.page || 1, itemsPerPage: options.size || 15, sortBy: 'createdAt', sortDirection: 'DESC'}};
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, PageResponse<T>>>({query: document, variables: {searchDto}, fetchPolicy: 'network-only', errorPolicy: 'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as PageResponse<T>;
      return {items: (result.content || []).filter((item): item is T => item !== null), total: result.page?.totalElements || 0, page: result.page?.number || 1};
    } catch (error) { this.failure(error); }
  }

  async one<T>(field: string, fields: string, uid: string): Promise<T> {
    const document = gql(`query PcwOne($uid: UUID!) { ${field}(uid: $uid) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} } }`);
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, Response<T>>>({
        query: document, variables: {uid}, fetchPolicy: 'network-only', errorPolicy: 'all',
      }));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as Response<T>;
      if (!result.data) throw new PcwApiError('This record could not be found.');
      return result.data;
    } catch (error) { this.failure(error); }
  }

  async queryFor<T>(field: string, argument: string, argumentType: string, fields: string, value: string): Promise<T> {
    const document = gql(`query PcwRelated($value: ${argumentType}!) { ${field}(${argument}: $value) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} } }`);
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, Response<T>>>({query: document, variables: {value}, fetchPolicy: 'network-only', errorPolicy: 'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as Response<T>;
      if (!result.data) throw new PcwApiError('This record could not be found.');
      return result.data;
    } catch (error) { this.failure(error); }
  }

  async listFor<T>(field: string, argument: string, value: string, fields: string): Promise<T[]> {
    const document = gql(`query PcwList($value: UUID!) { ${field}(${argument}: $value) { ${fields} } }`);
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, T[]>>({query: document, variables: {value}, fetchPolicy: 'network-only', errorPolicy: 'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      return response.data?.[field] || [];
    } catch (error) { this.failure(error); }
  }

  /** Execute a feature-owned query and unwrap the standard result envelope. */
  async read<T>(query: DocumentNode, field: string, variables: Record<string, unknown> = {}): Promise<T> {
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, Response<T>>>({query, variables, fetchPolicy:'network-only', errorPolicy:'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      return (this.unwrap<T>(response.data, field) as Response<T>).data as T;
    } catch (error) { this.failure(error); }
  }

  /** Preserve server totals and page boundaries in feature stores. */
  async readPage<T>(query: DocumentNode, field: string, variables: Record<string, unknown> = {}): Promise<{items:T[];total:number;page:number}> {
    try {
      const response = await firstValueFrom(this.apollo.query<Record<string, PageResponse<T>>>({query, variables, fetchPolicy:'network-only', errorPolicy:'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as PageResponse<T>;
      return {items:(result.content || []).filter((row):row is T=>row!==null), total:result.page?.totalElements || 0, page:result.page?.number || 1};
    } catch (error) { this.failure(error); }
  }

  async command<T>(field: string, inputType: string, input: Record<string, unknown>, fields: string): Promise<T> {
    const document = gql(`mutation PcwCommand($input: ${inputType}!) { ${field}(input: $input) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} } }`);
    return this.execute<T>(document, field, {input});
  }

  async commandFor<T>(field: string, inputType: string, uidArgument: string, uid: string, input: Record<string, unknown>, fields: string): Promise<T> {
    const document = gql(`mutation PcwCommandFor($uid: UUID!, $input: ${inputType}!) {
      ${field}(${uidArgument}: $uid, input: $input) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} }
    }`);
    return this.execute<T>(document, field, {uid, input});
  }

  async commandUid<T>(field: string, uid: string, fields: string): Promise<T> {
    const document = gql(`mutation PcwCommandUid($uid: UUID!) { ${field}(uid: $uid) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} } }`);
    return this.execute<T>(document, field, {uid});
  }

  async commandArgs<T>(field: string, declarations: string, argumentsText: string, variables: Record<string, unknown>, fields: string): Promise<T> {
    const document = gql(`mutation PcwCommandArgs(${declarations}) { ${field}(${argumentsText}) { ${RESULT_FIELDS.replace('%FIELDS%', fields)} } }`);
    return this.execute<T>(document, field, variables);
  }

  private async execute<T>(document: ReturnType<typeof gql>, field: string, variables: Record<string, unknown>): Promise<T> {
    try {
      const response = await firstValueFrom(this.apollo.mutate<Record<string, Response<T>>>({mutation: document, variables, errorPolicy: 'all'}));
      if (response.errors?.length) throw new PcwApiError(response.errors[0].message);
      const result = this.unwrap<T>(response.data, field) as Response<T>;
      if (!result.data) throw new PcwApiError(result.message || 'The server returned no record.');
      return result.data;
    } catch (error) { this.failure(error); }
  }
}
