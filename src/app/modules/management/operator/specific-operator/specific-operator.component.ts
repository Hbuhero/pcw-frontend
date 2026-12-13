import {Component, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../shared/shared.module';
import {AuthService} from '../../../../services/auth.service';
import {ProfileService} from '../../../../services/profile.service';
import {NotificationService} from '../../../../services/notification.service';
import {SettingsService} from '../../../../services/settings.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {OPERATOR_DETAIL, SAVE_OPERATOR} from '../../../../store/entities/operator/operator.graphql';
import {Operator, toOperatorInput} from '../../../../store/entities/operator/operator.model';
import {dateOnly} from '../../../../shared/helpers/format';
import {OperatorAddComponent, OperatorAddDialogData} from '../operator-add/operator-add.component';

const FIELDS: Array<{key: keyof Operator; label: string; format?: (value: unknown) => string}> = [
  {key: 'name', label: 'Operator name'},
  {key: 'phone', label: 'Phone'},
  {key: 'dateOfBirth', label: 'Date of birth', format: (value) => dateOnly(value as string | null)},
  {key: 'licenceNumber', label: 'Licence number'},
  {key: 'nextOfKinName', label: 'Next of kin'},
  {key: 'nextOfKinPhone', label: 'Next of kin phone'},
];

/** One operator, read from the store: a save anywhere (the edit dialog, the list) updates this page too. */
@Component({
  selector: 'specific-operator',
  standalone: true,
  imports: [SharedModule, RouterLink],
  templateUrl: './specific-operator.component.html',
  styleUrl: './specific-operator.component.scss',
})
export class SpecificOperatorComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  protected readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  protected readonly storeEntity = StoreItemEntity.operator;
  protected readonly record = toSignal(this.store.select(selectFilterStoreItem(this.storeEntity, {uid: this.uid})), {initialValue: undefined});
  protected readonly fields = FIELDS;
  managePermission: string[] = ['can_manage_operators'];

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    await this.profileService.ensureLoaded();
    if (this.canView()) this.load();
  }

  canView(): boolean {
    return this.auth.hasPermission('can_view_operators');
  }

  get operator(): Operator | undefined {
    return this.record() as Operator | undefined;
  }

  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({
      query: OPERATOR_DETAIL,
      entity: this.storeEntity,
      filtering: {uid: this.uid},
      isNotFiltering: true,
      useUpsert: true,
    }));
  }

  edit(): void {
    this.settingsService.openDialogModal({
      component: OperatorAddComponent,
      width: '640px',
      data: {operator: this.operator, entity: this.storeEntity} as OperatorAddDialogData,
    });
  }

  deactivate(): void {
    const operator = this.operator;
    if (!operator) return;
    this.notificationService
      .confirmation({title: 'Deactivate operator?', message: `${operator.name || 'This operator'} will no longer be offered for new assignments; past work keeps the name.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(StoreItemActions.createUpdateStoreItem({
          mutation: SAVE_OPERATOR,
          input: toOperatorInput(operator, {active: false}),
          entity: this.storeEntity,
          isInput: true,
        }));
      });
  }

  display(value: unknown): string {
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }
}
