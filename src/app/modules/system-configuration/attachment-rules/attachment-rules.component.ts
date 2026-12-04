import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {CounterCardComponent} from '../../../shared/components/counter-card/counter-card.component';
import {DataColumn, TableRowAction} from '../../../shared/components/data-table/data-table.model';
import {fileSize} from '../../../shared/helpers/format';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {
  ALLOWED_FILE_EXTENSIONS, ATTACHMENT_DEFINITIONS, ATTACHMENT_STATS, DELETE_ATTACHMENT_DEFINITION,
} from '../../../store/entities/attachment-rule/attachment-rule.graphql';
import {AttachmentRule, AttachmentStats, FileExtension} from '../../../store/entities/attachment-rule/attachment-rule.model';
import {AttachmentRuleAddComponent, AttachmentRuleAddDialogData} from './attachment-rule-add/attachment-rule-add.component';

/**
 * The kinds of document people may attach (a CV, a delivery note, an equipment photo), each with the
 * file types and size it accepts, and what is stored so far.
 */
@Component({
  selector: 'attachment-rules',
  standalone: true,
  imports: [SharedModule, CounterCardComponent],
  templateUrl: './attachment-rules.component.html',
  styleUrl: './attachment-rules.component.scss',
})
export class AttachmentRulesComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  readonly fileSize = fileSize;

  storeEntity = StoreItemEntity.attachmentRule;
  managePermission = ['can_manage_attachment_settings'];
  stats = signal<AttachmentStats | null>(null);
  rules = toSignal(this.store.select(selectStoreItems(this.storeEntity)), {initialValue: [] as AttachmentRule[]});
  extensions = toSignal(
    this.graphqlService.queryObservable({query: ALLOWED_FILE_EXTENSIONS}).pipe(map(({data}: any) => (data?.getAllowedFileExtensions?.dataList ?? []) as FileExtension[])),
    {initialValue: [] as FileExtension[]},
  );

  columns: DataColumn[] = [
    {key: 'name', label: 'Document type'}, {key: 'kind', label: 'Kind'}, {key: 'types', label: 'File types'},
    {key: 'size', label: 'Largest', align: 'right'}, {key: 'state', label: '', type: 'chip'},
  ];
  rows = computed(() => (this.rules() ?? []).map((d: AttachmentRule) => ({
    uid: d.uid, rule: d, name: {text: d.name?.en || d.code, sub: d.description?.en || undefined, strong: true}, kind: d.kind,
    types: d.allowedExtensions?.length ? d.allowedExtensions.map(e => e.toUpperCase()).join(', ') : 'Any',
    size: d.maxSizeMb ? `${d.maxSizeMb} MB` : 'System limit', state: d.isActive ? null : {label: 'Off', tone: 'neutral'},
  })));
  rowActions = (): TableRowAction[] => [
    {key: 'edit', label: 'Edit', icon: 'edit'},
    {key: 'delete', label: 'Delete', icon: 'trash', danger: true},
  ];

  ngOnInit(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({query: ATTACHMENT_DEFINITIONS, entity: this.storeEntity, isNotFiltering: true, filtering: {}}));
    void this.loadStats();
  }

  async loadStats(): Promise<void> {
    const response: any = await this.graphqlService.query({query: ATTACHMENT_STATS});
    const result = response?.data?.getAttachmentStats;
    if (result?.status) this.stats.set(result.data);
  }

  onAdd(rule?: AttachmentRule): void {
    this.settingsService
      .openDialogModal({component: AttachmentRuleAddComponent, width: '640px', data: {rule, extensions: this.extensions(), entity: this.storeEntity} as AttachmentRuleAddDialogData})
      .subscribe(() => this.loadStats());
  }

  onRowAction({row, key}: {row: any; key: string}): void {
    if (key === 'edit') return this.onAdd(row.rule);
    if (key === 'delete') return this.onDelete(row.rule);
  }

  private onDelete(rule: AttachmentRule): void {
    this.notificationService
      .confirmation({title: `Delete ${rule.name?.en || rule.code}?`, message: 'Only a type with no files can be deleted. One that has files can be turned off instead.'})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_ATTACHMENT_DEFINITION, input: {uid: rule.uid}, id: rule.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }
}
