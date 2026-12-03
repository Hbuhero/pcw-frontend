import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {ButtonComponent} from '../../shared/ui';
import {saveBlob} from '../../shared/helpers/format';

/** One-time display of two-factor recovery codes, with copy and download. */
@Component({
  selector: 'pcw-recovery-codes',
  standalone: true,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notice" role="status">
      <strong>Save these recovery codes now.</strong>
      <span>Each one signs you in once if you lose your phone. They won't be shown again.</span>
    </div>
    <ul class="codes" aria-label="Recovery codes">
      @for (code of codes(); track code) { <li>{{ code }}</li> }
    </ul>
    <div class="actions">
      <ea-button variant="secondary" size="md" icon="copy" (pressed)="copy()">{{ copied() ? 'Copied' : 'Copy' }}</ea-button>
      <ea-button variant="secondary" size="md" icon="download" (pressed)="download()">Download</ea-button>
    </div>
  `,
  styles: [`
    :host { display:grid; gap:12px; }
    .notice { display:grid; gap:4px; padding:12px 16px; border-radius:8px; border:1px solid var(--color-warning); font-size:14px; line-height:20px; }
    .codes { display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:8px; margin:0; padding:0; list-style:none; }
    .codes li { padding:8px 12px; border-radius:8px; background:var(--color-surface-subtle); font:600 14px/20px ui-monospace, monospace; text-align:center; }
    .actions { display:flex; gap:8px; flex-wrap:wrap; }
  `],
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
