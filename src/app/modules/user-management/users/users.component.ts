import {Component, inject, ViewChild} from '@angular/core';
import {Router} from '@angular/router';
import _ from 'lodash';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {DataTablePageableComponent} from '../../../shared/components/tables/data-table-pageable/data-table-pageable.component';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {NotificationService} from '../../../services/notification.service';
import {GraphqlService} from '../../../services/graphql.service';
import {saveBase64} from '../../../shared/helpers/format';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {EXPORT_USERS, USERS_PAGE} from '../../../store/entities/user/user.graphql';
import {User, UserMapFunc, UserSearch} from '../../../store/entities/user/user.model';
import {fetchRoles, toRoleOptions} from '../../../store/entities/role/role.model';
import {UserAddComponent, UserAddDialogData} from './user-add/user-add.component';
import {ImportUsersComponent} from './import-users/import-users.component';

@Component({
  selector: 'users',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly router = inject(Router);
  @ViewChild(DataTablePageableComponent) table?: DataTablePageableComponent;

  title = 'Users';
  addPermission: string[] = ['can_create_user'];
  exportPermission: string[] = ['can_export_users'];
  importPermission: string[] = ['can_pull_ldap_users'];
  query = USERS_PAGE;
  mapFunction = UserMapFunc;
  searchFields = UserSearch;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.user;
  exportFormats = [{value: 'EXCEL', name: 'Excel'}, {value: 'CSV', name: 'CSV'}, {value: 'PDF', name: 'PDF'}, {value: 'WORD', name: 'Word'}];
  exporting = false;

  // keys match the backend `UserFilterInput` (getAllUsersPageable)
  filters: TableFilter[] = [
    {key: 'accountStatus', label: 'Status', options: [
      {value: 'ACTIVE', name: 'Active'}, {value: 'SUSPENDED', name: 'Suspended'}, {value: 'BLOCKED', name: 'Blocked'}]},
    {key: 'isActive', label: 'Active', options: [{value: true, name: 'Active'}, {value: false, name: 'Inactive'}]},
    {key: 'invitationPending', label: 'Invitation', options: [{value: true, name: 'Invited'}, {value: false, name: 'Accepted'}]},
    {key: 'deleted', label: 'Records', allLabel: 'Current', options: [{value: true, name: 'Deleted'}]},
    {key: 'roleUid', label: 'Role', allLabel: 'Any role', options: fetchRoles(this.graphqlService).pipe(map(toRoleOptions))},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'modName', title: 'Name', sortableColumn: 'firstName'},
    {keyword: 'email', title: 'Email', sortableColumn: 'email'},
    {keyword: 'modRoles', title: 'Roles'},
    {keyword: 'modStatus', title: 'Status'},
    {keyword: 'modMfa', title: 'Two-factor'},
    {keyword: 'lastLogin', title: 'Last sign-in', type: TableColumnType.date, sortableColumn: 'lastLogin'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  tableActions: BtnActions[] = [
    {id: 'view', title: 'View', permissions: ['can_view_users'], icon: 'visibility', iconType: IconTypeEnum.SVG},
  ];

  onAdd(): void {
    this.settingsService.openDialogModal({
      component: UserAddComponent,
      width: '640px',
      data: {entity: this.storeEntity} as UserAddDialogData,
    });
  }

  onImport(): void {
    this.settingsService.openDialogModal({component: ImportUsersComponent, width: '480px'});
  }

  btnClicked(ev: {id: string; data: User}): void {
    if (ev?.id === 'view') this.onView(ev.data);
  }

  onView(user: User): void {
    void this.router.navigate(['/admin/users', user?.uid]);
  }

  /** The backend's export (Excel, CSV, PDF, Word) of the rows the table's filters select. */
  async onExport(format: string): Promise<void> {
    this.exporting = true;
    try {
      const response: any = await this.graphqlService.query({
        query: EXPORT_USERS,
        variables: {format, filtering: _.omitBy(this.table?.filterValues ?? {}, _.isNil)},
      });
      const result = response?.data?.exportUsers;
      if (result?.status && result?.data) {
        saveBase64(result.data.contentBase64, result.data.fileName, result.data.mimeType);
      } else {
        this.notificationService.errorMessage(result?.message || 'The export could not be prepared.');
      }
    } finally {
      this.exporting = false;
    }
  }
}
