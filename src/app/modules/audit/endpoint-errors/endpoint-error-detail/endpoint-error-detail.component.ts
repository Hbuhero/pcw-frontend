import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl} from '@angular/forms';
import {DocumentNode} from 'graphql';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {StatusChipComponent} from '../../../../shared/components/status-chip/status-chip.component';
import {dateTime} from '../../../../shared/helpers/format';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {REOPEN_ENDPOINT_ERROR, RESOLVE_ENDPOINT_ERROR, RESOLVE_SIMILAR_ENDPOINT_ERRORS} from '../../../../store/entities/audit/audit.graphql';
import {EndpointErrorDetailData} from '../endpoint-log.model';

/**
 * One server error in a side sheet: message, request, traceback and variables. With
 * can_manage_endpoint_logs it is resolved (alone, or with every error like it) or reopened here.
 * Closes with true when its state changed, so the list reloads.
 */
@Component({
  selector: 'pcw-endpoint-error-detail',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './endpoint-error-detail.component.html',
  styleUrl: './endpoint-error-detail.component.scss',
})
export class EndpointErrorDetailComponent implements DialogCloseGuard {
  private readonly data = inject<EndpointErrorDetailData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EndpointErrorDetailComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly log = this.data.log;
  protected readonly canManage = this.data.canManage;
  protected readonly dateTime = dateTime;
  protected readonly note = new FormControl('', {nonNullable: true});
  protected readonly busy = signal<'resolve' | 'similar' | 'reopen' | null>(null);
  protected readonly variables = variablesText(this.log.variables);

  canClose = (): boolean => !this.busy();

  protected async resolve(similar: boolean): Promise<void> {
    await this.act(similar ? 'similar' : 'resolve', similar ? RESOLVE_SIMILAR_ENDPOINT_ERRORS : RESOLVE_ENDPOINT_ERROR,
      {uid: this.log.uid, note: this.note.value.trim() || null});
  }

  protected reopen(): Promise<void> {
    return this.act('reopen', REOPEN_ENDPOINT_ERROR, {uid: this.log.uid});
  }

  private async act(kind: 'resolve' | 'similar' | 'reopen', document: DocumentNode, variables: Record<string, unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(kind);
    try {
      const {message} = await this.api.run(document, variables);
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}

function variablesText(value: unknown): string {
  if (!value || (typeof value === 'object' && !Object.keys(value as object).length)) return '';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}
