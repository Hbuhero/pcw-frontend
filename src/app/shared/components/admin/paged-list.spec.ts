import {TestBed, fakeAsync, flushMicrotasks, tick} from '@angular/core/testing';
import {Page, PageRequest} from '../../../services/api.service';
import {pagedList} from './paged-list';

const page = <T>(items: T[], total = items.length): Page<T> => ({items, total, page: 1, pages: 1});

describe('pagedList', () => {
  it('loads on creation and passes paging, search and sort to the fetcher', fakeAsync(() => {
    const requests: PageRequest[] = [];
    const list = TestBed.runInInjectionContext(() => pagedList<string>(async request => { requests.push(request); return page(['a'], 31); }, {size: 10}));
    flushMicrotasks();
    expect(list.rows()).toEqual(['a']); expect(list.total()).toBe(31);
    list.setSort({key: 'name', direction: 'asc'}); flushMicrotasks();
    expect(requests.at(-1)).toEqual(jasmine.objectContaining({page: 1, size: 10, sortBy: 'name', sortDirection: 'ASC'}));
    list.setSearch('  ali '); tick(300); flushMicrotasks();
    expect(requests.at(-1)?.search).toBe('ali');
  }));

  it('drops a slower, older response that arrives after a newer one', fakeAsync(() => {
    let resolveFirst!: (value: Page<string>) => void;
    let call = 0;
    const list = TestBed.runInInjectionContext(() => pagedList<string>(() => ++call === 1
      ? new Promise(resolve => resolveFirst = resolve) : Promise.resolve(page(['new']))));
    list.setPage(2); flushMicrotasks();
    resolveFirst(page(['old'])); flushMicrotasks();
    expect(list.rows()).toEqual(['new']);
  }));

  it('shows the backend message when a page fails', fakeAsync(() => {
    const list = TestBed.runInInjectionContext(() => pagedList<string>(() => Promise.reject(new Error('You do not have permission.'))));
    flushMicrotasks();
    expect(list.error()).toBe('You do not have permission.'); expect(list.loading()).toBeFalse();
  }));
});
