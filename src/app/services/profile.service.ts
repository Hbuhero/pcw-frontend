import {Injectable, inject} from '@angular/core';
import {NgxPermissionsService} from 'ngx-permissions';
import {GraphqlService} from './graphql.service';
import {StorageService} from './storage.service';
import {ME} from '../store/entities/account/account.graphql';

/** The signed-in person's profile as the header and the account page read it. */
export interface Profile {
  uid: string; email: string; firstName: string; middleName: string; lastName: string; fullName: string;
  phone: string; gender: string | null; dateOfBirth: string | null; photo: string; hasPassword: boolean;
}

interface MeResult {
  meQuery?: {status: boolean; message?: string; data?: {
    authorities?: string[]; roles?: Array<{name: string}>; attributes?: Partial<Profile> | null;
  }};
}

export function toProfile(raw: Partial<Profile> | null | undefined): Profile | null {
  if (!raw) return null;
  return {
    uid: raw.uid ?? '', email: raw.email ?? '', firstName: raw.firstName ?? '', middleName: raw.middleName ?? '',
    lastName: raw.lastName ?? '', fullName: raw.fullName ?? '', phone: raw.phone ?? '', gender: raw.gender ?? null,
    dateOfBirth: raw.dateOfBirth ?? null, photo: raw.photo ?? '', hasPassword: raw.hasPassword ?? true,
  };
}

/**
 * NCC-parity profile + permissions loader: runs meQuery, writes the keys NCC keeps in StorageService
 * ('userProfile', 'fullName', 'username'), and hands the authorities to ngx-permissions. No signals,
 * no session restriction tracking — callers read from StorageService / NgxPermissionsService.
 */
@Injectable({providedIn: 'root'})
export class ProfileService {
  private readonly graphqlService = inject(GraphqlService);
  private readonly storage = inject(StorageService);
  private readonly permissionsService = inject(NgxPermissionsService);

  private pending: Promise<void> | null = null;
  private loadedToken: string | null = null;

  async ensureLoaded(): Promise<void> {
    const token = this.storage.get('currentClient') as string | null;
    if (!token) { this.clear(); return; }
    if (this.loadedToken === token) return;
    if (this.pending) return this.pending;
    this.pending = (async () => {
      try {
        const response: {data?: MeResult; errors?: Array<{message: string}>} = await this.graphqlService.query({query: ME});
        if (response.errors?.length) throw new Error(response.errors[0].message);
        const me = response.data?.meQuery;
        if (!me?.status || !me.data) throw new Error(me?.message || 'Your profile could not be loaded.');
        const profile = toProfile(me.data.attributes);
        this.storage.set('userProfile', profile);
        this.storage.set('fullName', profile?.fullName || '');
        this.storage.set('username', profile?.email || '');
        const roles = (me.data.roles || []).map(role => role.name);
        this.storage.set('roles', roles);
        this.storage.set('authorities', me.data.authorities || []);
        // As NCC: authorities + role names + NO_PERMISSION all go into ngx-permissions so templates and guards hit one store.
        this.permissionsService.loadPermissions([...(me.data.authorities || []), ...roles, 'NO_PERMISSION']);
        this.loadedToken = token;
      } finally { this.pending = null; }
    })();
    return this.pending;
  }

  async refresh(): Promise<void> { this.loadedToken = null; await this.ensureLoaded(); }

  clear(): void {
    this.loadedToken = null;
    this.permissionsService.flushPermissions();
    this.storage.remove('userProfile');
    this.storage.remove('fullName');
    this.storage.remove('username');
    this.storage.remove('authorities');
    this.storage.remove('roles');
  }
}
