import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {SheetLine, SheetUnit} from '../../../../../store/entities/worksheet/worksheet.model';
import {WorksheetDialog, WorksheetDialogData, fromIso, notBefore, toIso} from '../worksheet-dialog';

export interface SiteMoveDialogData extends WorksheetDialogData { line: SheetLine; unit: SheetUnit; movedOn: string; }

/** Sentinel option value: type a site that isn't on the rental yet. */
export const NEW_SITE = '__new__';

@Component({
  selector: 'pcw-site-move-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-move-dialog.component.html',
})
export class SiteMoveDialogComponent extends WorksheetDialog<SiteMoveDialogData> {
  protected readonly NEW_SITE = NEW_SITE;
  protected readonly sites = this.data.sheet.sites || [];
  protected readonly minDate = fromIso(this.data.unit.startDate);
  protected readonly form = inject(FormBuilder).group({
    movedOn: [fromIso(this.data.movedOn) as Date | null, [Validators.required, notBefore(this.data.unit.startDate)]],
    site: [NEW_SITE as string],
    newSite: ['', AppValidators.requiredText],
  });

  constructor() {
    super();
    // The new-site name is only asked for, and only required, while "Create new site" is chosen.
    this.form.controls.site.valueChanges.subscribe(site => {
      const name = this.form.controls.newSite;
      if (site === NEW_SITE) name.enable(); else name.disable();
    });
  }

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const {movedOn, site, newSite} = this.form.getRawValue();
    void this.send({field: 'moveWorksheetSite', input: {itemUid: this.data.line.itemUid, equipmentUid: this.data.unit.equipmentUid, movedOn: toIso(movedOn)!,
      siteName: site === NEW_SITE ? (newSite || '').trim() : site!}}, 'Site change saved.');
  }
}
