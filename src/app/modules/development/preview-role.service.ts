import {Injectable, signal} from '@angular/core';

export type PreviewRole = 'DATA_ENTRY' | 'SUPER_ADMIN';

/** The role the /development previews render as (development builds only; no session). */
@Injectable({providedIn: 'root'})
export class PreviewRoleService {
  readonly role = signal<PreviewRole>('DATA_ENTRY');

  toggle(): void {
    this.role.update((role) => role === 'SUPER_ADMIN' ? 'DATA_ENTRY' : 'SUPER_ADMIN');
  }
}
