import {Component} from '@angular/core';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType} from '../../../shared/interfaces/table.interface';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {MY_ACTIVITY, MY_LOGIN_HISTORY, MY_SECURITY_EVENTS} from '../../../store/entities/account/account.graphql';
import {AuditLogMapFunc} from '../../../store/entities/audit-log/audit-log.model';
import {AuthEventMapFunc, LoginHistoryMapFunc} from '../../../store/entities/sign-in/sign-in.model';

type ActivityView = 'logins' | 'security' | 'changes';

/** The signed-in person's own sign-ins, security events and changes (backend deep link /admin/profile/activity). */
@Component({
  selector: 'activity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './activity.component.html',
  styleUrl: './activity.component.scss',
})
export class ActivityComponent {
  view: ActivityView = 'logins';
  views: Array<{key: ActivityView; label: string}> = [{key: 'logins', label: 'Sign-ins'}, {key: 'security', label: 'Security events'}, {key: 'changes', label: 'Changes'}];
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter};

  loginQuery = MY_LOGIN_HISTORY;
  loginEntity = StoreItemEntity.myLogin;
  loginMapFunction = LoginHistoryMapFunc;
  loginColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'loggedInAt', title: 'When', type: TableColumnType.date, sortableColumn: 'loggedInAt'},
    {keyword: 'modDevice', title: 'Device'},
    {keyword: 'provider', title: 'Signed In With'},
    {keyword: 'ipAddress', title: 'IP Address'},
    {keyword: 'modNewDevice', title: ''},
  ];

  eventQuery = MY_SECURITY_EVENTS;
  eventEntity = StoreItemEntity.mySecurityEvent;
  eventMapFunction = AuthEventMapFunc;
  eventColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modEvent', title: 'Event', sortableColumn: 'eventType'},
    {keyword: 'modStatus', title: 'Result'},
    {keyword: 'errorMessage', title: 'Reason'},
    {keyword: 'ipAddress', title: 'IP Address'},
  ];

  changeQuery = MY_ACTIVITY;
  changeEntity = StoreItemEntity.myActivity;
  changeMapFunction = AuditLogMapFunc;
  changeColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modAction', title: 'Action', sortableColumn: 'action'},
    {keyword: 'modRecord', title: 'Record'},
    {keyword: 'modelName', title: 'Record Type'},
  ];
}
