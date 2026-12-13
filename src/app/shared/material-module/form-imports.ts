import {ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatChipsModule} from '@angular/material/chips';
import {MatNativeDateModule} from '@angular/material/core';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatRadioModule} from '@angular/material/radio';
import {MatSelectModule} from '@angular/material/select';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatTooltipModule} from '@angular/material/tooltip';
import {FieldErrorPipe} from '../pipes/field-error.pipe';
import {PasswordToggleComponent} from '../components/password-toggle/password-toggle.component';
import {ModalHeaderComponent} from '../components/modal-header/modal-header.component';
import {SaveAreaComponent} from '../components/save-area/save-area.component';

/**
 * The standalone counterpart of NCC's MaterialModule for forms: one import gives a component
 * reactive forms, Material's fields, buttons and icons, the error pipe and the password toggle.
 * `imports: [...FORM_IMPORTS]`
 */
export const FORM_IMPORTS = [
  ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule, MatRadioModule,
  MatSlideToggleModule, MatButtonToggleModule, MatChipsModule, MatButtonModule, MatIconModule, MatTooltipModule,
  MatDatepickerModule, MatNativeDateModule, FieldErrorPipe, PasswordToggleComponent,
] as const;

/** FORM_IMPORTS plus what a dialog component needs: the dialog directives, header and save area. */
export const DIALOG_FORM_IMPORTS = [...FORM_IMPORTS, MatDialogModule, ModalHeaderComponent, SaveAreaComponent] as const;
