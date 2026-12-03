import {PCW_NAVIGATION} from './pcw-navigation.service';

describe('Phase 1 primary navigation',()=>{
  it('has the specified order and labels without an extra primary destination',()=>{
    const labels=PCW_NAVIGATION.flatMap(module=>module.children?.map(child=>child.label) || [module.label]);
    expect(labels).toEqual(['Dashboard','Rentals','Work Log','Breakdowns','Maintenance',
      'Invoices','Customer','Equipments','Operators','System settings']);
  });
});
