import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {saveBlob} from '../../../shared/helpers/format';

/** One-time display of two-factor recovery codes, with copy and download. */
@Component({
  selector: 'pcw-recovery-codes',
  standalone: true,
  imports: [MatButton, MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recovery-codes.component.html',
  styleUrl: './recovery-codes.component.scss',
})
export class RecoveryCodesComponent {
  readonly codes = input<string[]>([]);
  protected readonly copied = signal(false);

  protected async copy(): Promise<void> {
    await navigator.clipboard?.writeText(this.codes().join('\n'));
    this.copied.set(true); setTimeout(() => this.copied.set(false), 2000);
  }

  protected download(): void {
    saveBlob(new Blob([`Portico recovery codes\n\n${this.codes().join('\n')}\n`], {type: 'text/plain'}), 'portico-recovery-codes.txt');
  }
}
