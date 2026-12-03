import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, Validators, FormGroup} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {LDAP_CONFIG_CHOICES, PULL_LDAP_USERS} from '../../../../store/entities/user-management/users.graphql';

/** Create accounts for directory (LDAP) users who don't have one yet. Closes with true after importing. */
@Component({
  selector: 'pcw-import-users',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-users.component.html',
})
export class ImportUsersComponent implements DialogCloseGuard {
  private readonly ref = inject(MatDialogRef<ImportUsersComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly directories = signal<SelectOption<string>[] | null>(null);
  protected readonly directory = new FormControl<string | null>(null, Validators.required);
  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */
  protected readonly form = new FormGroup({directory: this.directory});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try {
      const configs = await this.api.list<{uid: string; name: string}>(LDAP_CONFIG_CHOICES, {filtering: {isActive: true}});
      this.directories.set(configs.map(c => ({value: c.uid, label: c.name})));
      if (configs.length === 1) this.directory.setValue(configs[0].uid);
    } catch (e) { this.directories.set([]); this.serverError.set(errorMessage(e)); }
  }

  protected async pull(form: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.directory, form)) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(PULL_LDAP_USERS, {configUid: this.directory.value});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
