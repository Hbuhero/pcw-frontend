import {DocumentNode} from 'graphql';
import {firstResult} from '../store/base.entity';
import {GraphqlService} from './graphql.service';

/**
 * NCC's status rule for the stateful operations services (rentals, work logs, worksheets,
 * maintenance): every call goes through GraphqlService, and a result whose `status` is not true
 * becomes an OperationError carrying the backend's message. Screens call GraphqlService directly
 * and check `result?.status` inline, as NCC does; these services make dozens of calls whose callers
 * already handle a thrown error, so the rule lives here once instead of in every method.
 */
export class OperationError extends Error {
  constructor(message: string, readonly code: number | null = null) {
    super(message);
  }
}

export interface PageRequest {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface Page<T> {
  items: T[];
  total: number;
}

/** SearchDataDto for one page; newest first by `id` (every model has it) unless a sort is given. */
export function searchDtoOf(request: PageRequest = {}): Record<string, unknown> {
  return {
    pageableParam: {
      pageNumber: request.page || 1,
      itemsPerPage: request.size || 15,
      sortBy: request.sortBy || 'id',
      sortDirection: request.sortDirection || 'DESC',
    },
  };
}

/** A rejected call (network down, GraphQL error without data) as a message a person can read. */
async function sent<R>(call: Promise<R>): Promise<R> {
  try {
    return await call;
  } catch (error) {
    const candidate = error as {message?: string; networkError?: unknown; graphQLErrors?: Array<{message?: string}>};
    if (candidate?.networkError) throw new OperationError('Could not reach the server. Check your connection and try again.');
    const message = candidate?.graphQLErrors?.[0]?.message || String(candidate?.message ?? '').replace(/^(Error: )+/, '');
    throw new OperationError(message || 'Something went wrong. Try again.');
  }
}

function checked<T>(response: {data?: unknown; errors?: ReadonlyArray<{message: string}>} | undefined) {
  if (response?.errors?.length && !response.data) throw new OperationError(response.errors[0].message);
  const result = firstResult<T>(response?.data);
  if (!result) throw new OperationError('The server returned no result. Try again.');
  if (result.status !== true) throw new OperationError(result.message || 'The request could not be completed.', result.code ?? null);
  return result;
}

/** A query's `data` (may be null). */
export async function queryData<T>(graphql: GraphqlService, query: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
  return checked<T>(await sent(graphql.query({query, variables}))).data as T;
}

/** A query that must return a record. */
export async function queryRecord<T>(graphql: GraphqlService, query: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
  const data = await queryData<T | null>(graphql, query, variables);
  if (data === null || data === undefined) throw new OperationError('This record could not be found.');
  return data;
}

/** A pageable query: `request` becomes `searchDto`, `variables` carries the filter input. */
export async function queryPage<T>(graphql: GraphqlService, query: DocumentNode, request: PageRequest = {},
                                   variables: Record<string, unknown> = {}): Promise<Page<T>> {
  const result = checked<T[]>(await sent(graphql.query({query, variables: {...variables, searchDto: searchDtoOf(request)}})));
  return {items: (result.content ?? []).filter((row): row is T => row !== null), total: result.page?.totalElements ?? 0};
}

/** A mutation: its `data` and the backend's confirmation message. */
export async function mutateData<T = unknown>(graphql: GraphqlService, mutation: DocumentNode,
                                              variables: Record<string, unknown> = {}): Promise<{data: T; message: string}> {
  const result = checked<T>(await sent(graphql.mutate({mutation, variables})));
  return {data: result.data as T, message: result.message || 'Saved.'};
}

/** A mutation that returns the saved record: just the record. */
export async function mutateRecord<T = unknown>(graphql: GraphqlService, mutation: DocumentNode,
                                                variables: Record<string, unknown> = {}): Promise<T> {
  const {data, message} = await mutateData<T | null>(graphql, mutation, variables);
  if (data === null || data === undefined) throw new OperationError(message || 'The server returned no record.');
  return data;
}
