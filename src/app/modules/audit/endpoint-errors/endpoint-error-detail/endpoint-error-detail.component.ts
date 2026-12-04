import {Component, inject} from '@angular/core';
import {FormControl} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../shared/shared.module';
import {dateTime} from '../../../../shared/helpers/format';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {
  REOPEN_ENDPOINT_ERROR, RESOLVE_ENDPOINT_ERROR, RESOLVE_SIMILAR_ENDPOINT_ERRORS,
} from '../../../../store/entities/endpoint-log/endpoint-log.graphql';
import {EndpointLog, variablesText} from '../../../../store/entities/endpoint-log/endpoint-log.model';

export interface EndpointErrorDetailData {
  log: EndpointLog;
  entity: StoreItemEntity;
}

/**
 * One server error: message, request, traceback and variables. With can_manage_endpoint_logs it is
 * resolved (alone, or with every error like it) or reopened here; the saved log replaces the row in the store.
 */
@Component({
  selector: 'endpoint-error-detail',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './endpoint-error-detail.component.html',
  styleUrl: './endpoint-error-detail.component.scss',
})
export class EndpointErrorDetailComponent {
  private readonly dialogRef = inject(MatDialogRef<EndpointErrorDetailComponent>);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly data: EndpointErrorDetailData = inject(MAT_DIALOG_DATA);

  readonly log = this.data.log;
  readonly managePermission = ['can_manage_endpoint_logs'];
  readonly dateTime = dateTime;
  readonly variables = variablesText(this.log.variables);
  readonly note = new FormControl('', {nonNullable: true});
  busy: 'resolve' | 'similar' | 'reopen' | null = null;

  resolve(): void {
    this.busy = 'resolve';
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      mutation: RESOLVE_ENDPOINT_ERROR, input: {uid: this.log.uid, note: this.note.value.trim() || null}, entity: this.data.entity, isInput: false,
    }));
  }

  reopen(): void {
    this.busy = 'reopen';
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      mutation: REOPEN_ENDPOINT_ERROR, input: {uid: this.log.uid}, entity: this.data.entity, isInput: false,
    }));
  }

  /** Resolves every open error like this one; the list shows the change on its next load. */
  async resolveSimilar(): Promise<void> {
    this.busy = 'similar';
    try {
      const response: any = await this.graphqlService.mutate({
        mutation: RESOLVE_SIMILAR_ENDPOINT_ERRORS, variables: {uid: this.log.uid, note: this.note.value.trim() || null},
      });
      const result = response?.data?.resolveSimilarEndpointErrors;
      if (result?.status) {
        this.notificationService.successMessage(result?.message);
      } else {
        this.notificationService.errorMessage(result?.message);
      }
    } finally {
      this.busy = null;
    }
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
