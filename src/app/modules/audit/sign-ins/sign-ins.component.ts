import {Component} from '@angular/core';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {AUTH_EVENTS_PAGE, LOGIN_HISTORY_PAGE} from '../../../store/entities/sign-in/sign-in.graphql';
import {AUTH_EVENT_OPTIONS, AuthEventMapFunc, AuthEventSearch, LoginHistoryMapFunc, LoginHistorySearch} from '../../../store/entities/sign-in/sign-in.model';

type SignInView = 'logins' | 'events';

/** Everyone's sign-ins and authentication events (failed logins, lockouts, password and two-factor changes). */
@Component({
  selector: 'sign-ins',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sign-ins.component.html',
  styleUrl: './sign-ins.component.scss',
})
export class SignInsComponent {
  title = 'Sign-ins';
  view: SignInView = 'logins';
  views: {key: SignInView; label: string}[] = [{key: 'logins', label: 'Sign-ins'}, {key: 'events', label: 'Authentication events'}];
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;

  loginQuery = LOGIN_HISTORY_PAGE;
  loginEntity = StoreItemEntity.loginHistory;
  loginMapFunction = LoginHistoryMapFunc;
  loginSearchFields = LoginHistorySearch;
  loginSearchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'loggedInAt'}, searchCombinationType: SearchCombinationType.OR};
  // keys match the backend `LoginHistoryFilterInput`
  loginFilters: TableFilter[] = [{key: 'isNewDevice', label: 'Device', allLabel: 'Any', options: [{value: true, name: 'New devices only'}]}];
  loginColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'loggedInAt', title: 'When', type: TableColumnType.date, sortableColumn: 'loggedInAt'},
    {keyword: 'modPerson', title: 'Person'},
    {keyword: 'userEmail', title: 'Email'},
    {keyword: 'modDevice', title: 'Device'},
    {keyword: 'provider', title: 'Signed In With'},
    {keyword: 'ipAddress', title: 'IP Address'},
    {keyword: 'modNewDevice', title: ''},
  ];

  eventQuery = AUTH_EVENTS_PAGE;
  eventEntity = StoreItemEntity.authEvent;
  eventMapFunction = AuthEventMapFunc;
  eventSearchFields = AuthEventSearch;
  eventSearchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  // keys match the backend `AuthenticationEventFilterInput`
  eventFilters: TableFilter[] = [{key: 'eventType', label: 'Event', allLabel: 'Any', options: AUTH_EVENT_OPTIONS}];
  eventColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modEvent', title: 'Event', sortableColumn: 'eventType'},
    {keyword: 'modPerson', title: 'Person'},
    {keyword: 'modStatus', title: 'Result', sortableColumn: 'status'},
    {keyword: 'errorMessage', title: 'Reason'},
    {keyword: 'ipAddress', title: 'IP Address'},
  ];
}
