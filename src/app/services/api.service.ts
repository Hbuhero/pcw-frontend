import {Injectable, inject} from '@angular/core';
import {Router} from '@angular/router';
import {Apollo} from 'apollo-angular';
import {DocumentNode, Kind, OperationDefinitionNode} from 'graphql';
import {Observable, firstValueFrom} from 'rxjs';

/** The backend's envelope (`Response.build_response` / `Page.build_response`). */
export interface Envelope<T> {
  status?: boolean; code?: number; message?: string;
  data?: T | null; dataList?: T[] | null; content?: T[] | null;
  page?: {number?: number; totalElements?: number; numberOfPages?: number} | null;
}

export interface Page<T> { items: T[]; total: number; page: number; pages: number; }

/** A refusal or failure, carrying the backend's message and code for the person and the caller. */
export class ApiError extends Error {
  constructor(message: string, readonly code: number | null = null) { super(message); }
}

export interface PageRequest {
  page?: number; size?: number; sortBy?: string; sortDirection?: 'ASC' | 'DESC';
  /** Free-text search over these fields (OR), as SearchDataDto.searchFields. */
  search?: string; searchFields?: string[];
  /** Explicit criteria when there is no free-text search, combined with `combination` (default AND). */
  criteria?: Array<{fieldName: string; searchType: string; fieldValue: unknown}>; combination?: 'AND' | 'OR';
}

/** SearchDataDto for a page request; filters travel separately as the operation's filter input. */
export function searchDto(request: PageRequest = {}): Record<string, unknown> {
  // Without a sort, newest first by `id`: every model has it, unlike `createdAt` (users and
  // login history don't), and it is the backend's own default.
  const dto: Record<string, unknown> = {pageableParam: {
    pageNumber: request.page || 1, itemsPerPage: request.size || 15,
    sortBy: request.sortBy || 'id', sortDirection: request.sortDirection || 'DESC',
  }};
  const term = request.search?.trim();
  if (term && request.searchFields?.length) {
    dto['searchCombinationType'] = 'OR';
    dto['searchFields'] = request.searchFields.map(fieldName => ({fieldName, searchType: 'Like', fieldValue: term}));
  } else if (request.criteria?.length) {
    dto['searchCombinationType'] = request.combination || 'AND';
    dto['searchFields'] = request.criteria;
  }
  return dto;
}

/**
 * The one way screens talk to the GraphQL API. Every document is a static constant in a
 * `store/entities/**.graphql.ts` file, so `make validate-fe` checks all of them against the
 * schema. The operation's root field is read from the document, and the envelope is unwrapped
 * here: callers get data or an ApiError with the backend's own message.
 */
@Injectable({providedIn: 'root'})
export class ApiService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  /** A `Response` operation: its `data`. */
  async get<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
    return (await this.envelope<T>(document, variables, 'query')).data as T;
  }

  /** A `Response` operation that must return a record: its `data`, or an ApiError when there is none. */
  async one<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
    const data = await this.get<T | null>(document, variables);
    if (data === null || data === undefined) throw new ApiError('This record could not be found.');
    return data;
  }

  /** A mutation that returns the saved record: just the record. */
  async save<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
    const {data, message} = await this.run<T | null>(document, variables);
    if (data === null || data === undefined) throw new ApiError(message || 'The server returned no record.');
    return data;
  }

  /** A `Response` operation whose result is a list: its `dataList`. */
  async list<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T[]> {
    return ((await this.envelope<T>(document, variables, 'query')).dataList ?? []).filter((row): row is T => row !== null);
  }

  /** A `Page` operation. `variables` holds the filter input; `request` becomes `searchDto`. */
  async page<T>(document: DocumentNode, request: PageRequest = {}, variables: Record<string, unknown> = {}): Promise<Page<T>> {
    const result = await this.envelope<T>(document, {...variables, searchDto: searchDto(request)}, 'query');
    return {
      items: (result.content ?? []).filter((row): row is T => row !== null),
      total: result.page?.totalElements ?? 0, page: result.page?.number ?? request.page ?? 1, pages: result.page?.numberOfPages ?? 1,
    };
  }

  /** A mutation: its `data` and the backend's confirmation message. */
  async run<T = unknown>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<{data: T; message: string}> {
    const result = await this.envelope<T>(document, variables, 'mutation');
    return {data: result.data as T, message: result.message || 'Saved.'};
  }

  /** A query whose root field is not wrapped in the envelope (e.g. `getAuditedEntities: [String]`). */
  async raw<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
    const field = rootField(document);
    const response = await firstValueFrom(this.apollo.query<Record<string, T>>({query: document, variables, fetchPolicy: 'network-only', errorPolicy: 'all'}))
      .catch(error => { throw failure(error); });
    if (response.errors?.length) throw new ApiError(response.errors[0].message);
    return response.data?.[field] as T;
  }

  private async envelope<T>(document: DocumentNode, variables: Record<string, unknown>, kind: 'query' | 'mutation'): Promise<Envelope<T>> {
    const request: Observable<EnvelopeResponse<T>> = kind === 'query'
      ? this.apollo.query<Record<string, Envelope<T>>>({query: document, variables, fetchPolicy: 'network-only', errorPolicy: 'all'})
      : this.apollo.mutate<Record<string, Envelope<T>>>({mutation: document, variables, errorPolicy: 'all'});
    const response = await firstValueFrom(request).catch(error => { throw failure(error); });
    try { return readEnvelope(document, response); }
    catch (error) { followSessionRestriction(this.router, error); throw error; }
  }
}

/** What Apollo hands back for an envelope operation. */
export type EnvelopeResponse<T> = {data?: Record<string, Envelope<T>> | null; errors?: ReadonlyArray<{message: string}>};

/**
 * The envelope rules, shared by ApiService and the store effects: the root field is read from the
 * document, GraphQL errors and `status: false` become an ApiError with the backend's message and code.
 */
export function readEnvelope<T>(document: DocumentNode, response: EnvelopeResponse<T>): Envelope<T> {
  if (response.errors?.length) throw new ApiError(response.errors[0].message);
  const result = response.data?.[rootField(document)];
  if (!result) throw new ApiError('The server returned no result. Try again.');
  if (result.status !== true) throw new ApiError(result.message || 'The request could not be completed.', result.code ?? null);
  return result;
}

/**
 * The session was restricted while in use (e.g. an administrator required a new password): the only
 * way forward is the completion screen.
 */
export function followSessionRestriction(router: Router, error: unknown): void {
  const code = (error as ApiError)?.code;
  if (code === 8015 || code === 8016) void router.navigateByUrl('/auth/complete');
}

function rootField(document: DocumentNode): string {
  const operation = document.definitions.find((d): d is OperationDefinitionNode => d.kind === Kind.OPERATION_DEFINITION);
  const selection = operation?.selectionSet.selections[0];
  if (!selection || selection.kind !== Kind.FIELD) throw new Error('A document must select exactly one root field.');
  return selection.alias?.value ?? selection.name.value;
}

/** Any thrown Apollo or network error as an ApiError a person can read. */
export function failure(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const candidate = error as {message?: string; networkError?: {message?: string}; graphQLErrors?: Array<{message?: string}>};
  return new ApiError(candidate?.graphQLErrors?.[0]?.message || (candidate?.networkError ? 'Could not reach the server. Check your connection and try again.' : candidate?.message) || 'Something went wrong. Try again.');
}

/** Message for any error a screen catches. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  return (error as Error)?.message || fallback;
}
