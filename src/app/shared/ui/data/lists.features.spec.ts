import {TestBed} from '@angular/core/testing';
import {DataTableComponent, DataRow, TableRowAction} from './lists.components';

describe('Data table controls', () => {
  const rows: DataRow[] = [
    {uid: 'one', name: 'One', code: 'A-1'},
    {uid: 'two', name: 'Two', code: 'A-2'},
  ];

  function createTable() {
    TestBed.configureTestingModule({imports: [DataTableComponent]});
    const fixture = TestBed.createComponent(DataTableComponent);
    fixture.componentRef.setInput('columns', [
      {key: 'name', label: 'Name', sortable: true},
      {key: 'code', label: 'Code', sortable: true},
    ]);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('showToolbar', true);
    fixture.componentRef.setInput('total', 12);
    fixture.detectChanges();
    return fixture;
  }

  it('emits search and Add intent while the host controls the results', () => {
    const fixture = createTable();
    const search = jasmine.createSpy();
    const add = jasmine.createSpy();
    fixture.componentInstance.searchChange.subscribe(search);
    fixture.componentInstance.add.subscribe(add);
    fixture.componentRef.setInput('addLabel', 'Add record');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type=search]') as HTMLInputElement;
    input.value = 'One';
    input.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('.toolbar-actions .primary') as HTMLButtonElement).click();

    expect(search).toHaveBeenCalledWith('One');
    expect(add).toHaveBeenCalledTimes(1);
  });

  it('hides columns through the controlled visibility output', () => {
    const fixture = createTable();
    const changed = jasmine.createSpy();
    const sorted = jasmine.createSpy();
    fixture.componentInstance.columnVisibilityChange.subscribe(changed);
    fixture.componentInstance.sortChange.subscribe(sorted);

    const headerMenu = fixture.nativeElement.querySelector('thead details') as HTMLDetailsElement;
    headerMenu.open = true;
    (headerMenu.querySelectorAll('button')[1] as HTMLButtonElement).click();
    expect(sorted).toHaveBeenCalledWith({key: 'name', direction: 'desc'});

    fixture.componentInstance.setColumnVisible('code', false);
    expect(changed).toHaveBeenCalledWith(['name']);

    fixture.componentRef.setInput('visibleColumnKeys', ['name']);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(1);

    fixture.componentInstance.setAllColumns(true);
    expect(changed).toHaveBeenCalledWith(['name', 'code']);
  });

  it('emits menu actions with the original row without opening it', () => {
    const fixture = createTable();
    const actions = (_row: DataRow): TableRowAction[] => [{key: 'view', label: 'View'}];
    const selected = jasmine.createSpy();
    const opened = jasmine.createSpy();
    fixture.componentRef.setInput('rowActions', actions);
    fixture.componentRef.setInput('clickable', true);
    fixture.componentInstance.menuAction.subscribe(selected);
    fixture.componentInstance.rowClick.subscribe(opened);
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector('tbody details') as HTMLDetailsElement;
    menu.open = true;
    (menu.querySelector('button') as HTMLButtonElement).click();

    expect(selected).toHaveBeenCalledOnceWith({row: rows[0], action: 'view'});
    expect(opened).not.toHaveBeenCalled();
    expect(menu.open).toBeFalse();
  });

  it('keeps selection on other pages and emits page size and last-page intent', () => {
    const fixture = createTable();
    const selected = jasmine.createSpy();
    const page = jasmine.createSpy();
    const size = jasmine.createSpy();
    fixture.componentRef.setInput('selectable', true);
    fixture.componentRef.setInput('selectedIds', ['off-page']);
    fixture.componentRef.setInput('pageSize', 5);
    fixture.componentInstance.selectionChange.subscribe(selected);
    fixture.componentInstance.pageChange.subscribe(page);
    fixture.componentInstance.pageSizeChange.subscribe(size);
    fixture.detectChanges();

    fixture.componentInstance.selectAll(true);
    expect(selected).toHaveBeenCalledWith(['off-page', 'one', 'two']);

    const last = fixture.nativeElement.querySelector('[aria-label="Last page"]') as HTMLButtonElement;
    last.click();
    expect(page).toHaveBeenCalledWith(3);

    const picker = fixture.nativeElement.querySelector('.page-size select') as HTMLSelectElement;
    picker.value = '20';
    picker.dispatchEvent(new Event('change'));
    expect(size).toHaveBeenCalledWith(20);
  });
});
