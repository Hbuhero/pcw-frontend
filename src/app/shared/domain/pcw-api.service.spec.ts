import {TestBed} from '@angular/core/testing';
import {Apollo} from 'apollo-angular';
import {of} from 'rxjs';
import {PcwApiService} from './pcw-api.service';

describe('Business GraphQL adapter',()=>{
  let api:PcwApiService;
  let apollo:{query:jasmine.Spy;mutate:jasmine.Spy};
  beforeEach(()=>{
    apollo={query:jasmine.createSpy('query'),mutate:jasmine.createSpy('mutate')};
    TestBed.configureTestingModule({providers:[PcwApiService,{provide:Apollo,useValue:apollo}]});
    api=TestBed.inject(PcwApiService);
  });

  it('sends one-based paging and server-side search, preserving the returned total',async()=>{
    apollo.query.and.returnValue(of({data:{breakdownsPageable:{status:true,code:9001,message:'OK',content:[{uid:'incident-1'}],
      page:{number:2,totalElements:27}}}}));
    const result=await api.page<{uid:string}>('breakdownsPageable','BreakdownFilterInput','uid',{
      page:2,size:15,filtering:{repairStatus:'OPEN'},search:'excavator',searchFields:['equipment__code','description'],
    });
    expect(result).toEqual({items:[{uid:'incident-1'}],total:27,page:2});
    const variables=apollo.query.calls.mostRecent().args[0].variables;
    expect(variables.searchDto.pageableParam).toEqual({pageNumber:2,itemsPerPage:15,sortBy:'createdAt',sortDirection:'DESC'});
    expect(variables.searchDto.searchCombinationType).toBe('OR');
    expect(variables.searchDto.searchFields).toEqual([
      {fieldName:'equipment__code',searchType:'Like',fieldValue:'excavator'},
      {fieldName:'description',searchType:'Like',fieldValue:'excavator'},
    ]);
    expect(variables.filtering).toEqual({repairStatus:'OPEN'});
  });

  it('surfaces business failures returned inside successful HTTP responses',async()=>{
    apollo.mutate.and.returnValue(of({data:{recordRepair:{status:false,code:10802,message:'Record changed. Reload and try again.',data:null}}}));
    await expectAsync(api.command('recordRepair','RecordRepairInput',{incidentUid:'incident-1'},'uid'))
      .toBeRejectedWith(jasmine.objectContaining({message:'Record changed. Reload and try again.',code:10802}));
  });

  it('passes exact decimal strings and input versions without coercion',async()=>{
    apollo.mutate.and.returnValue(of({data:{recordRepair:{status:true,code:9001,data:{uid:'repair-1'}}}}));
    const input={incidentUid:'incident-1',expectedVersion:4,cost:'900719925474099312345.67'};
    await api.command('recordRepair','RecordRepairInput',input,'uid');
    expect(apollo.mutate.calls.mostRecent().args[0].variables).toEqual({input});
  });
});
