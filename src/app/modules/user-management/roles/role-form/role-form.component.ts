import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit, trimmed} from '../../../../shared/helpers/forms';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {CREATE_ROLE} from '../../../../store/entities/user-management/roles.graphql';

/** Name a new role. Closes with the new role's uid, so the list can open it to choose permissions. */
@Component({
  selector: 'pcw-role-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './role-form.component.html',
})
export class RoleFormComponent implements DialogCloseGuard {
  private readonly ref = inject(MatDialogRef<RoleFormComponent, string>);
  private readonly api = inject(ApiService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [AppValidators.requiredText, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async create(form: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, form)) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const role = await this.api.save<{uid: string}>(CREATE_ROLE, {input: trimmed(this.form.getRawValue())});
      this.ref.close(role.uid);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
