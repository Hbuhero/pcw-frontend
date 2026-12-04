import {Component, DestroyRef, inject, OnInit} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormGroup, Validators} from '@angular/forms';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Router} from '@angular/router';
import {map, shareReplay} from 'rxjs/operators';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {CREATE_WORKFLOW, CREATE_WORKFLOW_FROM_TEMPLATE, WORKFLOW_TEMPLATES} from '../../../../store/entities/workflow/workflow.graphql';
import {WORKFLOW_KEY, WorkflowTemplate} from '../../../../store/entities/workflow/workflow.model';

interface NewWorkflowForm { templateKey: string | null; name: string; key: string; description: string; }

/** The key rule, shared with the details dialog. */
export const workflowKeyValidations = [
  {message: 'Field is required', validator: Validators.required, name: 'required'},
  {message: 'Use lower-case letters, digits, _ . or -, starting with a letter.', validator: Validators.pattern(WORKFLOW_KEY), name: 'pattern'},
];

/** Start a workflow, empty or from a template an app ships with; then open its designer. */
@Component({
  selector: 'new-workflow',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './new-workflow.component.html',
})
export class NewWorkflowComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<NewWorkflowComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly templates$ = this.graphqlService.queryObservable({query: WORKFLOW_TEMPLATES})
    .pipe(map(({data}: any) => (data?.getWorkflowTemplates?.dataList ?? []) as WorkflowTemplate[]), shareReplay(1));
  private templates: WorkflowTemplate[] = [];

  saveLoading = false;
  form!: FormGroup;
  title = 'New Workflow';
  fields: FieldConfig[] = [
    {
      type: FieldType.select, label: 'Start From', key: 'templateKey', rowClass: 'col-span-12',
      hint: 'A template is a design an app ships with. You design the steps on the next screen; it stays a draft until you publish it.',
      options: this.templates$.pipe(map(list => [
        {value: null, name: 'An empty design'},
        ...list.map(t => ({value: t.key, name: t.installedUid ? `${t.name} (already installed)` : t.name})),
      ])),
    },
    {type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', rowClass: 'col-span-12 md:col-span-6',
      validations: [{message: 'Field is required', validator: Validators.required, name: 'required'}]},
    {type: FieldType.input, inputType: 'text', label: 'Key', key: 'key', placeholder: 'rental_approval', rowClass: 'col-span-12 md:col-span-6',
      hint: 'How the system refers to it. Lower case, no spaces; can\'t change once published.', validations: workflowKeyValidations},
    {type: FieldType.textarea, label: 'What It Is For', key: 'description', rowClass: 'col-span-12'},
    {type: FieldType.button, label: 'Create', rowClass: 'col-span-12'},
  ];

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {templateKey: null, name: '', key: '', description: ''});
    this.templates$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(list => (this.templates = list));
    // picking a template fills whatever the person hasn't typed yet
    this.form.get('templateKey')!.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(key => {
      const t = this.templates.find(x => x.key === key);
      if (!t) return;
      const {name, key: wfKey, description} = this.form.controls;
      if (!name.value) name.setValue(t.name);
      if (!wfKey.value && !t.installedUid) wfKey.setValue(t.key);
      if (!description.value) description.setValue(t.description);
    });
  }

  async submitForm(value: NewWorkflowForm): Promise<void> {
    const input = {key: value.key.trim(), name: value.name.trim(), description: (value.description ?? '').trim()};
    this.saveLoading = true;
    try {
      const response: any = await this.graphqlService.mutate(value.templateKey
        ? {mutation: CREATE_WORKFLOW_FROM_TEMPLATE, variables: {input: {...input, templateKey: value.templateKey}}}
        : {mutation: CREATE_WORKFLOW, variables: {input}});
      const result = value.templateKey ? response?.data?.createWorkflowFromTemplate : response?.data?.createWorkflow;
      if (result?.status && result?.data?.uid) {
        // the new design opens straight in its designer
        this.notificationService.successMessageWithRedirect(result?.message, `/admin/workflows/designs/${result.data.uid}`);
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
