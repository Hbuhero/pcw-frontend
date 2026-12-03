import {TestBed} from '@angular/core/testing';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {Router} from '@angular/router';
import {of} from 'rxjs';
import {ApiError, ApiService} from './api.service';

const PAGE = gql`query P($searchDto:SearchDataDto!,$filtering:BreakdownFilterInput){ getBreakdownPageable(searchDto:$searchDto,filters:$filtering){ status content{uid} page{number totalElements numberOfPages} } }`;
const SAVE = gql`mutation S($input:RecordRepairInput!){ recordRepair(input:$input){ status code message data{uid} } }`;

describe('ApiService', () => {
  let api: ApiService;
  let apollo: {query: jasmine.Spy; mutate: jasmine.Spy};
  beforeEach(() => {
    apollo = {query: jasmine.createSpy('query'), mutate: jasmine.createSpy('mutate')};
    TestBed.configureTestingModule({providers: [ApiService, {provide: Apollo, useValue: apollo}]});
    api = TestBed.inject(ApiService);
  });

  it('sends one-based paging and server-side search, and reads the root field from the document', async () => {
    apollo.query.and.returnValue(of({data: {getBreakdownPageable: {status: true, content: [{uid: 'incident-1'}], page: {number: 2, totalElements: 27, numberOfPages: 2}}}}));
    const result = await api.page<{uid: string}>(PAGE, {page: 2, size: 15, search: 'excavator', searchFields: ['equipment__code', 'description']},
      {filtering: {repairStatus: 'OPEN'}});
    expect(result).toEqual({items: [{uid: 'incident-1'}], total: 27, page: 2, pages: 2});
    const variables = apollo.query.calls.mostRecent().args[0].variables;
    expect(variables.searchDto.pageableParam).toEqual({pageNumber: 2, itemsPerPage: 15, sortBy: 'createdAt', sortDirection: 'DESC'});
    expect(variables.searchDto.searchCombinationType).toBe('OR');
    expect(variables.searchDto.searchFields).toEqual([
      {fieldName: 'equipment__code', searchType: 'Like', fieldValue: 'excavator'},
      {fieldName: 'description', searchType: 'Like', fieldValue: 'excavator'},
    ]);
    expect(variables.filtering).toEqual({repairStatus: 'OPEN'});
  });

  it('surfaces business refusals returned inside successful HTTP responses, with their code', async () => {
    apollo.mutate.and.returnValue(of({data: {recordRepair: {status: false, code: 10802, message: 'Record changed. Reload and try again.', data: null}}}));
    await expectAsync(api.save(SAVE, {input: {incidentUid: 'incident-1'}}))
      .toBeRejectedWith(jasmine.objectContaining({message: 'Record changed. Reload and try again.', code: 10802}));
  });

  it('passes exact decimal strings through without coercion', async () => {
    apollo.mutate.and.returnValue(of({data: {recordRepair: {status: true, code: 9001, data: {uid: 'repair-1'}}}}));
    const input = {incidentUid: 'incident-1', expectedVersion: 4, cost: '900719925474099312345.67'};
    await api.save(SAVE, {input});
    expect(apollo.mutate.calls.mostRecent().args[0].variables).toEqual({input});
  });

  it('reports GraphQL errors as ApiError', async () => {
    apollo.query.and.returnValue(of({errors: [{message: 'Cannot query field'}]}));
    await expectAsync(api.page(PAGE)).toBeRejectedWith(jasmine.any(ApiError));
  });

  it('sends a session the backend restricted mid-use to the completion screen', async () => {
    const router = TestBed.inject(Router); spyOn(router, 'navigateByUrl').and.resolveTo(true);
    apollo.mutate.and.returnValue(of({data: {recordRepair: {status: false, code: 8016, message: 'Change your password to continue.'}}}));
    await expectAsync(api.save(SAVE, {input: {}})).toBeRejectedWith(jasmine.objectContaining({code: 8016}));
    expect(router.navigateByUrl).toHaveBeenCalledWith('/auth/complete');
  });
});
