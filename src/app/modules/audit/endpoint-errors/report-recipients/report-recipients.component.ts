import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormControl, FormGroup} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {SearchFieldComponent} from '../../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {ERROR_REPORT_RECIPIENTS, SET_ERROR_REPORT_RECIPIENTS} from '../../../../store/entities/audit/audit.graphql';
import {USERS_PAGE} from '../../../../store/entities/user-management/users.graphql';

interface Recipient { uid: string; userUid: string; userName: string; userEmail: string; }

/**
 * Who gets the daily error report. Current recipients stay listed while searching, so a search
 * never hides (and so never silently drops) someone already chosen. Closes with true once saved.
 */
@Component({
  selector: 'pcw-report-recipients',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './report-recipients.component.html',
  styleUrl: './report-recipients.component.scss',
})
export class ReportRecipientsComponent implements DialogCloseGuard {
  private readonly ref = inject(MatDialogRef<ReportRecipientsComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly recipientUids = new FormControl<string[]>([], {nonNullable: true});

  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */

  protected readonly form = new FormGroup({recipientUids: this.recipientUids});
  protected readonly peopleSearch = signal('');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  private readonly recipients = signal<Recipient[]>([]);
  private readonly people = signal<Array<{uid: string; label: string}>>([]);
  private searchSeq = 0;

  protected readonly chips = computed<SelectOption<string>[]>(() => {
    const chips = new Map<string, string>();
    this.recipients().forEach(r => chips.set(r.userUid, r.userName || r.userEmail));
    this.people().forEach(p => chips.set(p.uid, p.label));
    return [...chips].map(([value, label]) => ({value, label}));
  });

  canClose = (): boolean => !this.saving();

  constructor() {
    this.api.list<Recipient>(ERROR_REPORT_RECIPIENTS).then(list => {
      this.recipients.set(list);
      this.recipientUids.setValue(list.map(r => r.userUid));
    }, e => this.serverError.set(errorMessage(e))).finally(() => this.loading.set(false));
    void this.searchPeople('');
  }

  protected async searchPeople(term: string): Promise<void> {
    this.peopleSearch.set(term);
    const seq = ++this.searchSeq;
    try {
      const page = await this.api.page<{uid: string; fullName: string | null; email: string}>(USERS_PAGE, {size: 20},
        {filtering: {isActive: true, ...(term.trim() ? {search: term.trim()} : {})}});
      if (seq === this.searchSeq) this.people.set(page.items.map(u => ({uid: u.uid, label: u.fullName || u.email})));
    } catch { /* Without can_view_users only current recipients are listed. */ }
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(SET_ERROR_REPORT_RECIPIENTS, {userUids: this.recipientUids.value});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
