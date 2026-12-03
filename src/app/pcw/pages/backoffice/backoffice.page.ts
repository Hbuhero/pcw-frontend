import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ButtonComponent} from '../../../shared/ui/actions/actions.components';
import {ConfirmService} from '../../../shared/ui/overlays/overlays.components';
import {AuthService} from '../../../services/auth.service';
import {PcwAccessService} from '../../data/pcw-access.service';

/** Sample landing page for the temporary BACKOFFICE role; a placeholder until the back office is designed. */
@Component({
  selector: 'pcw-backoffice', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <header><strong>Portico</strong><span>Back office</span>
      <ea-button variant="secondary" (pressed)="signOut()">Sign out</ea-button></header>
    <main>
      <p class="kicker">BACK OFFICE</p>
      <h1>Welcome, {{ access.displayName() }}</h1>
      <p>This is a sample page for back-office accounts. The tools for this area are still being designed.</p>
      <div class="cards">
        <section><h2>Invoices</h2><p>Coming soon.</p></section>
        <section><h2>Payments</h2><p>Coming soon.</p></section>
        <section><h2>Reports</h2><p>Coming soon.</p></section>
      </div>
    </main>
  `,
  styles: [`
    :host { display:block; min-height:100dvh; background:var(--color-canvas); color:var(--color-text); }
    header { display:flex; align-items:center; gap:12px; padding:12px 24px; border-bottom:1px solid var(--color-border); background:var(--color-surface); }
    header span { flex:1; color:var(--color-text-secondary); font-size:14px; }
    main { max-width:960px; margin:0 auto; padding:40px 16px; }
    .kicker { margin:0 0 8px; font-size:12px; letter-spacing:.08em; color:var(--color-text-secondary); }
    h1 { margin:0 0 8px; font-size:28px; line-height:36px; font-weight:600; }
    .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:16px; margin-top:32px; }
    section { padding:20px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); }
    h2 { margin:0 0 4px; font-size:16px; } section p { margin:0; color:var(--color-text-secondary); }
  `],
})
export class BackofficePage {
  protected readonly access = inject(PcwAccessService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);

  protected async signOut(): Promise<void> {
    if (await this.confirm.ask({title: 'Sign out of Portico?', message: 'You will need to sign in again to continue.', confirmLabel: 'Sign out'})) {
      await this.auth.logout(); this.access.clear();
    }
  }
}
