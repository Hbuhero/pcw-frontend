import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogModule} from '@angular/material/dialog';
import {ModalHeaderComponent} from '../../../../shared/components/modal-header/modal-header.component';
import {ChangesComponent} from '../../../../shared/components/admin/changes/changes.component';
import {RecordHistoryComponent} from '../../../../shared/components/admin/record-history/record-history.component';
import {dateTime} from '../../../../shared/helpers/format';
import {AuditLog} from '../../../../store/entities/audit-log/audit-log.model';

/** One audit entry in a side sheet: who, from where, the field diff, and the record's full history. */
@Component({
  selector: 'pcw-audit-log-detail',
  standalone: true,
  imports: [MatDialogModule, ModalHeaderComponent, ChangesComponent, RecordHistoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-log-detail.component.html',
  styleUrl: './audit-log-detail.component.scss',
})
export class AuditLogDetailComponent {
  protected readonly log = inject<AuditLog>(MAT_DIALOG_DATA);
  protected readonly dateTime = dateTime;
}
