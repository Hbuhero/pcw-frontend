import {Observable} from 'rxjs';
import {map, shareReplay} from 'rxjs/operators';
import {initializedPageableParameter, SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';
import {GraphqlService} from '../../../services/graphql.service';
import {ROLE_CHOICES} from './role.graphql';

export interface Role {
  id?: string;
  uid: string;
  name: string;
  description: string;
  isSystem: boolean;
  active: boolean;
  permissionCount: number;
  userCount: number;
  permissions?: Array<{uid: string; code: string}>;
}

export interface RoleChoice {
  uid: string;
  name: string;
  description: string;
  isSystem: boolean;
}

export interface Permission {
  uid: string;
  code: string;
  name: string;
  description: string;
  accessLevel: string | null;
}

export interface PermissionGroup {
  uid: string;
  name: string;
  description: string;
  permissions: Permission[];
}

export const RoleSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
  {fieldName: 'description', searchType: SearchOperationType.Like},
];

export const RoleMapFunc = (data: Role) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modDescription: data?.description || '—',
  modKind: data?.isSystem ? 'Built in' : data?.active === false ? 'Inactive' : 'Custom',
});

/** Every active role for a picker: one large page, as NCC's fetchRoles (there is no unpaged roles query). */
export function fetchRoles(graphql: GraphqlService): Observable<RoleChoice[]> {
  return graphql.queryObservable({
    query: ROLE_CHOICES,
    variables: {
      searchDto: {pageableParam: {...initializedPageableParameter, itemsPerPage: 500, sortBy: 'name', sortDirection: 'ASC'}},
      filtering: {active: true},
    },
  }).pipe(
    map(({data}: any) => (data?.getAllRolesPageable?.content ?? []) as RoleChoice[]),
    shareReplay(1),
  );
}

export function toRoleOptions(roles: RoleChoice[]): Option[] {
  return roles.map((role) => ({value: role.uid, name: role.name}));
}
