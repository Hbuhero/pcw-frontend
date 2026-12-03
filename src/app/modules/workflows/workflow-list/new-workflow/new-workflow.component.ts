import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {CREATE_WORKFLOW, CREATE_WORKFLOW_FROM_TEMPLATE, WORKFLOW_TEMPLATES} from '../../../../store/entities/workflow/workflow.graphql';
import {WorkflowStatus} from '../../../../shared/domain/workflow';

interface Template {
  key: string; name: string; description: string; area: string; governs: string; startsWhen: string; workedBy: string; stepCount: number;
  installedUid: string | null; installedStatus: WorkflowStatus | null;
}
export const WORKFLOW_KEY = /^[a-z][a-z0-9_.-]*$/;
export const workflowKeyRule = AppValidators.rule('workflowKey', v => WORKFLOW_KEY.test(v), 'Use lower-case letters, digits, _ . or -, starting with a letter.');

/** Start a workflow, empty or from a template an app ships with. Closes with the new workflow's uid. */
@Component({
  selector: 'pcw-new-workflow',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-workflow.component.html',
})
export class NewWorkflowComponent implements DialogCloseGuard {
  private readonly ref = inject(MatDialogRef<NewWorkflowComponent, string>);
  private readonly api = inject(ApiService);

  protected readonly templates = signal<Template[]>([]);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    source: ['blank' as 'blank' | 'template'],
    templateKey: [null as string | null],
    name: ['', AppValidators.requiredText],
    key: ['', [AppValidators.requiredText, workflowKeyRule]],
    description: [''],
  });
  protected readonly source = toSignal(this.form.controls.source.valueChanges, {initialValue: this.form.controls.source.value});
  private readonly templateKey = toSignal(this.form.controls.templateKey.valueChanges, {initialValue: null});
  protected readonly templateHint = computed(() => {
    const t = this.templates().find(x => x.key === this.templateKey());
    return t ? [t.governs, t.workedBy ? `Worked by ${t.workedBy}.` : '', `${t.stepCount} steps.`].filter(Boolean).join(' ') : null;
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  constructor() {
    this.api.list<Template>(WORKFLOW_TEMPLATES).then(list => this.templates.set(list), () => undefined);
    // A template is required only when starting from one.
    this.form.controls.source.valueChanges.pipe(takeUntilDestroyed()).subscribe(source => {
      const control = this.form.controls.templateKey;
      control.setValidators(source === 'template' ? Validators.required : null);
      control.updateValueAndValidity();
    });
    // Picking a template fills whatever the person hasn't typed yet.
    this.form.controls.templateKey.valueChanges.pipe(takeUntilDestroyed()).subscribe(key => {
      const t = this.templates().find(x => x.key === key);
      if (!t) return;
      const {name, key: wfKey, description} = this.form.controls;
      if (!name.value) name.setValue(t.name);
      if (!wfKey.value && !t.installedUid) wfKey.setValue(t.key);
      if (!description.value) description.setValue(t.description);
    });
  }

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    const input = {key: f.key.trim(), name: f.name.trim(), description: f.description.trim()};
    this.saving.set(true); this.serverError.set(null);
    try {
      const created = f.source === 'template'
        ? await this.api.save<{uid: string}>(CREATE_WORKFLOW_FROM_TEMPLATE, {input: {...input, templateKey: f.templateKey}})
        : await this.api.save<{uid: string}>(CREATE_WORKFLOW, {input});
      this.ref.close(created.uid);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
