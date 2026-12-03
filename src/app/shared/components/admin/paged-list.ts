import {DestroyRef, inject, signal} from '@angular/core';
import {Page, PageRequest} from '../../../services/api.service';
import {TableSort} from '../data-table/data-table.model';

export interface PagedListOptions {
  size?: number; sort?: TableSort | null;
  /** Load on creation. Default true; pass false when the screen must wait (e.g. for a selection). */
  immediate?: boolean;
}

/**
 * Server-side paging, search and sort for one list, as signals. The screen supplies only how to
 * fetch a page; out-of-order responses are dropped, search is debounced, and errors carry the
 * backend's message.
 *
 *   readonly users = pagedList(request => this.api.page<User>(USERS_PAGE, request, {filtering: this.filters()}));
 *   <app-data-table [rows]="users.rows()" [total]="users.total()" [page]="users.page()" (pageChange)="users.setPage($event)" …/>
 *
 * Call it in a field initializer or constructor (it registers cleanup with DestroyRef).
 */
export function pagedList<T>(fetch: (request: PageRequest) => Promise<Page<T>>, options: PagedListOptions = {}) {
  const rows = signal<T[]>([]), total = signal(0), page = signal(1), size = signal(options.size ?? 15);
  const search = signal(''), sort = signal<TableSort | null>(options.sort ?? null);
  const loading = signal(false), error = signal<string | null>(null);
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  inject(DestroyRef).onDestroy(() => { sequence++; if (timer) clearTimeout(timer); });

  async function reload(): Promise<void> {
    const request = ++sequence;
    loading.set(true); error.set(null);
    try {
      const current = sort();
      const result = await fetch({
        page: page(), size: size(), search: search().trim() || undefined,
        ...(current ? {sortBy: current.key, sortDirection: current.direction === 'asc' ? 'ASC' : 'DESC'} : {}),
      });
      if (request !== sequence) return;
      rows.set(result.items); total.set(result.total);
    } catch (e) {
      if (request === sequence) { rows.set([]); total.set(0); error.set((e as Error)?.message || 'This list could not be loaded.'); }
    } finally {
      if (request === sequence) loading.set(false);
    }
  }

  if (options.immediate !== false) void reload();

  return {
    rows: rows.asReadonly(), total: total.asReadonly(), page: page.asReadonly(), size: size.asReadonly(),
    search: search.asReadonly(), sort: sort.asReadonly(), loading: loading.asReadonly(), error: error.asReadonly(),
    reload,
    /** Back to page one, e.g. after a filter changed. */
    refresh(): Promise<void> { page.set(1); return reload(); },
    setPage(value: number): void { page.set(value); void reload(); },
    setSize(value: number): void { size.set(value); page.set(1); void reload(); },
    setSort(value: TableSort): void { sort.set(value); page.set(1); void reload(); },
    setSearch(value: string): void {
      search.set(value); page.set(1);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void reload(), 300);
    },
  };
}

export type PagedList<T> = ReturnType<typeof pagedList<T>>;
