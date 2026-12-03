import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {MatIconButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';

/**
 * Show/hide for a password field: `<input matInput #pw type="password"/>`
 * `<app-password-toggle matSuffix [input]="pw"/>`. Flips the input's type, keeps the label and
 * pressed state honest for screen readers.
 */
@Component({
  selector: 'app-password-toggle',
  standalone: true,
  imports: [MatIconButton, MatIcon],
  template: `
    <button mat-icon-button type="button" [attr.aria-label]="shown() ? 'Hide password' : 'Show password'"
            [attr.aria-pressed]="shown()" (click)="toggle()">
      <mat-icon [svgIcon]="shown() ? 'eyeOff' : 'eye'"/>
    </button>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordToggleComponent {
  readonly input = input.required<HTMLInputElement>();
  protected readonly shown = signal(false);

  protected toggle(): void {
    this.shown.update(v => !v);
    this.input().type = this.shown() ? 'text' : 'password';
  }
}
