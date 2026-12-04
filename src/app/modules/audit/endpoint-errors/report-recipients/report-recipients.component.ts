import {Component, DestroyRef, inject, OnInit} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormGroup} from '@angular/forms';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, map, shareReplay} from 'rxjs/operators';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType, Option} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {initializedPageableParameter} from '../../../../shared/interfaces/global-interfaces';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {ERROR_REPORT_RECIPIENTS, SET_ERROR_REPORT_RECIPIENTS} from '../../../../store/entities/endpoint-log/endpoint-log.graphql';
import {ReportRecipient} from '../../../../store/entities/endpoint-log/endpoint-log.model';
import {USERS_PAGE} from '../../../../store/entities/user/user.graphql';

/**
 * Who gets the daily error report. Current recipients are always offered, so a person the user
 * list can't show (no can_view_users) is never silently dropped.
 */
@Component({
  selector: 'report-recipients',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './report-recipients.component.html',
})
export class ReportRecipientsComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<ReportRecipientsComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly recipients$: Observable<ReportRecipient[]> = this.graphqlService
    .queryObservable({query: ERROR_REPORT_RECIPIENTS})
    .pipe(map(({data}: any) => (data?.getErrorReportRecipients?.dataList ?? []) as ReportRecipient[]), shareReplay(1));
  private readonly people$: Observable<Option[]> = this.graphqlService
    .queryObservable({
      query: USERS_PAGE,
      variables: {searchDto: {pageableParam: {...initializedPageableParameter, itemsPerPage: 500, sortBy: 'firstName', sortDirection: 'ASC'}}, filtering: {isActive: true}},
    })
    .pipe(
      map(({data}: any) => (data?.getAllUsersPageable?.content ?? []).map((u: any) => ({value: u.uid, name: u.fullName || u.email}))),
      catchError(() => of([] as Option[])),
    );

  saveLoading = false;
  form!: FormGroup;
  title = 'Daily Error Report';
  fields: FieldConfig[] = [
    {
      type: FieldType.select, label: 'Recipients', key: 'userUids', multiple: true, rowClass: 'col-span-12',
      hint: 'They receive the summary of new and unresolved errors.',
      options: combineLatest([this.recipients$, this.people$]).pipe(map(([recipients, people]) => [
        ...people,
        ...recipients.filter(r => !people.some(p => p.value === r.userUid)).map(r => ({value: r.userUid, name: r.userName || r.userEmail})),
      ])),
    },
    {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
  ];

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {userUids: []});
    this.recipients$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(recipients => this.form.patchValue({userUids: recipients.map(r => r.userUid)}));
  }

  async submitForm(value: {userUids: string[]}): Promise<void> {
    this.saveLoading = true;
    try {
      const response: any = await this.graphqlService.mutate({mutation: SET_ERROR_REPORT_RECIPIENTS, variables: {userUids: value.userUids ?? []}});
      const result = response?.data?.setErrorReportRecipients;
      if (result?.status) {
        this.notificationService.successMessage(result?.message);
      } else {
        this.notificationService.errorMessage(result?.message);
      }
    } finally {
      this.saveLoading = false;
    }
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
