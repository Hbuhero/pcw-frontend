import {Component, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../shared/shared.module';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DELETE_LDAP_CONFIG, LDAP_CONFIGS} from '../../../store/entities/ldap-directory/ldap-directory.graphql';
import {LdapDirectory} from '../../../store/entities/ldap-directory/ldap-directory.model';
import {PULL_LDAP_USERS} from '../../../store/entities/user/user.graphql';
import {DirectoryAddComponent, DirectoryAddDialogData} from './directory-add/directory-add.component';

/** LDAP directories people can sign in with, matched by email domain. */
@Component({
  selector: 'company-directory',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './company-directory.component.html',
  styleUrl: './company-directory.component.scss',
})
export class CompanyDirectoryComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);

  storeEntity = StoreItemEntity.ldapDirectory;
  managePermission = ['can_manage_ldap_config'];
  pullPermission = ['can_pull_ldap_users'];
  pulling: string | null = null;
  directories = toSignal(this.store.select(selectStoreItems(this.storeEntity)), {initialValue: [] as LdapDirectory[]});

  ngOnInit(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({query: LDAP_CONFIGS, entity: this.storeEntity, isNotFiltering: true, filtering: {}}));
  }

  onAdd(directory?: LdapDirectory): void {
    this.settingsService.openDialogModal({
      component: DirectoryAddComponent,
      width: '640px',
      data: {directory, entity: this.storeEntity} as DirectoryAddDialogData,
    });
  }

  onDelete(directory: LdapDirectory): void {
    this.notificationService
      .confirmation({title: `Delete ${directory.name}?`, message: `People @${directory.emailDomain} can no longer sign in with their company password.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_LDAP_CONFIG, input: {uid: directory.uid}, id: directory.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }

  onPull(directory: LdapDirectory): void {
    this.notificationService
      .confirmation({title: `Import people from ${directory.name}?`, message: 'Everyone found under the search base gets an account. Existing accounts are left as they are.'})
      .then(async ({isConfirmed}) => {
        if (!isConfirmed) return;
        this.pulling = directory.uid;
        try {
          const response: any = await this.graphqlService.mutate({mutation: PULL_LDAP_USERS, variables: {configUid: directory.uid}});
          const result = response?.data?.pullLdapUsers;
          if (result?.status) {
            this.notificationService.successMessage(result?.message);
          } else {
            this.notificationService.errorMessage(result?.message);
          }
        } finally {
          this.pulling = null;
        }
      });
  }
}
