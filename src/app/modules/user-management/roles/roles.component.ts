import {Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {SharedModule} from '../../../shared/shared.module';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {ROLES_PAGE} from '../../../store/entities/role/role.graphql';
import {Role, RoleMapFunc, RoleSearch} from '../../../store/entities/role/role.model';
import {RoleAddComponent, RoleAddDialogData} from './role-add/role-add.component';

@Component({
  selector: 'roles',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly router = inject(Router);

  title = 'Roles and permissions';
  addPermission: string[] = ['can_create_role'];
  query = ROLES_PAGE;
  mapFunction = RoleMapFunc;
  searchFields = RoleSearch;
  searchDto: SearchDataDtoInput = {
    pageableParam: {...initializedPageableParameter, sortBy: 'name', sortDirection: 'ASC'},
    searchCombinationType: SearchCombinationType.OR,
  };
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.role;

  // keys match the backend `RoleFilterInput` (getAllRolesPageable)
  filters: TableFilter[] = [
    {key: 'active', label: 'Status', options: [{value: true, name: 'Active'}, {value: false, name: 'Inactive'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'name', title: 'Role', sortableColumn: 'name'},
    {keyword: 'modDescription', title: 'What it is for'},
    {keyword: 'permissionCount', title: 'Permissions'},
    {keyword: 'userCount', title: 'People'},
    {keyword: 'modKind', title: 'Kind'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  tableActions: BtnActions[] = [
    {id: 'view', title: 'Open', permissions: ['can_view_roles'], icon: 'visibility', iconType: IconTypeEnum.SVG},
  ];

  onAdd(): void {
    this.settingsService.openDialogModal({
      component: RoleAddComponent,
      width: '520px',
      data: {entity: this.storeEntity} as RoleAddDialogData,
    });
  }

  btnClicked(ev: {id: string; data: Role}): void {
    if (ev?.id === 'view') this.onView(ev.data);
  }

  onView(role: Role): void {
    void this.router.navigate(['/admin/roles', role?.uid]);
  }
}
