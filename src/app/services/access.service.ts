import {Injectable, computed, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {Apollo} from 'apollo-angular';
import {NgxPermissionsService} from 'ngx-permissions';
import {firstValueFrom} from 'rxjs';
import {StorageService} from './storage.service';
import {ME, PROFILE_FIELDS} from '../store/entities/account/account.graphql';
export {PROFILE_FIELDS};

/** The signed-in person, as the header and the profile page need them. */
export interface Profile {
  uid: string; email: string; firstName: string; middleName: string; lastName: string; fullName: string;
  phone: string; gender: string | null; dateOfBirth: string | null; photo: string; hasPassword: boolean;
}

/** Restrictions and security state of the signed-in session (meQuery). */
export interface SessionState {
  /** 8015 two-factor enrolment required, 8016 password change required; null when unrestricted. */
  restrictionCode: number | null;
  pendingConsents: string[];
  mfaEnabled: boolean; recoveryCodesRemaining: number | null;
  pendingEmail: string; lastLogin: string | null;
}

export const MFA_ENROLMENT_REQUIRED = 8015;
export const PASSWORD_CHANGE_REQUIRED = 8016;

interface MeResult {
  meQuery?: {status: boolean; message?: string; data?: {
    authorities?: string[]; roles?: Array<{name: string}>; restrictionCode?: number | null;
    attributes?: (Partial<Profile> & {mfaEnabled?: boolean; mfaRecoveryCodesRemaining?: number | null; pendingEmail?: string;
      pendingConsents?: string[] | null; lastLogin?: string | null}) | null;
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

@Injectable({providedIn: 'root'})
export class AccessService {
  private readonly apollo = inject(Apollo);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly permissionsService = inject(NgxPermissionsService);
  readonly authorities = signal<string[]>([]);
  readonly roles = signal<string[]>([]);
  readonly profile = signal<Profile | null>(null);
  readonly session = signal<SessionState | null>(null);
  /** The session must finish something (password, two-factor, consents) before using the app. */
  readonly restricted = computed(() => {
    const state = this.session();
    return !!state && (!!state.restrictionCode || state.pendingConsents.length > 0);
  });
  /** Full name for menus and titles. */
  readonly displayName = computed(() => {
    const user = this.profile();
    return user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Staff account';
  });
  /** What the header button shows: the first name when there is one, otherwise the full name. */
  readonly shortName = computed(() => this.profile()?.firstName?.trim() || this.displayName());
  readonly initials = computed(() => {
    const user = this.profile();
    const parts = [user?.firstName, user?.lastName].filter(Boolean) as string[];
    const source = parts.length ? parts : this.displayName().split(/\s+/);
    return source.slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('');
  });
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private pending: Promise<void> | null = null;
  private loadedToken: string | null = null;

  /** Any of the permissions. */
  canAny(permissions: readonly string[]): boolean { return permissions.some(permission => this.can(permission)); }

  /** Reload meQuery, e.g. after the person changed something the session state depends on. */
  async refresh(): Promise<void> { this.loadedToken = null; await this.ensureLoaded(); }

  can(permission: string): boolean {
    if (this.router.url.startsWith('/development/')) return true;
    return this.authorities().includes(permission);
  }

  async ensureLoaded(): Promise<void> {
    const token = this.storage.get('currentClient') as string | null;
    if (!token) { this.clear(); return; }
    if (this.loadedToken === token) return;
    if (this.pending) return this.pending;
    this.loading.set(true);
    this.error.set(null);
    this.pending = (async () => {
      try {
        const response = await firstValueFrom(this.apollo.query<MeResult>({query: ME, fetchPolicy: 'network-only', errorPolicy: 'all'}));
        if (response.errors?.length) throw new Error(response.errors[0].message);
        const me = response.data?.meQuery;
        if (!me?.status || !me.data) throw new Error(me?.message || 'Your access could not be loaded.');
        this.authorities.set(me.data.authorities || []);
        // As NCC: the authorities also feed ngx-permissions (*ngxPermissionsOnly in the shared tables),
        // with NO_PERMISSION for actions that need none.
        this.permissionsService.loadPermissions([...(me.data.authorities || []), 'NO_PERMISSION']);
        this.roles.set((me.data.roles || []).map(role => role.name));
        const attributes = me.data.attributes;
        this.profile.set(toProfile(attributes));
        this.session.set({
          restrictionCode: me.data.restrictionCode ?? null, pendingConsents: attributes?.pendingConsents ?? [],
          mfaEnabled: !!attributes?.mfaEnabled, recoveryCodesRemaining: attributes?.mfaRecoveryCodesRemaining ?? null,
          pendingEmail: attributes?.pendingEmail ?? '', lastLogin: attributes?.lastLogin ?? null,
        });
        this.loadedToken = token;
      } catch (error) {
        this.authorities.set([]);
        this.roles.set([]);
        this.error.set((error as Error)?.message || 'Your access could not be loaded.');
      } finally { this.loading.set(false); this.pending = null; }
    })();
    return this.pending;
  }

  clear(): void {
    this.loadedToken = null;
    this.permissionsService.flushPermissions();
    this.authorities.set([]);
    this.roles.set([]);
    this.profile.set(null);
    this.session.set(null);
  }
}
