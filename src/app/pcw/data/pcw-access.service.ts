import {Injectable, computed, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {firstValueFrom} from 'rxjs';
import {StorageService} from '../../services/storage.service';

/** The signed-in person, as the header and the profile page need them. */
export interface PcwProfile {
  uid: string; email: string; firstName: string; middleName: string; lastName: string; fullName: string;
  phone: string; gender: string | null; dateOfBirth: string | null; photo: string; hasPassword: boolean;
}

interface MeResult {
  meQuery?: {status: boolean; message?: string; data?: {
    authorities?: string[]; roles?: Array<{name: string}>;
    attributes?: Partial<PcwProfile> | null;
  }};
}

export const PROFILE_FIELDS = 'uid email firstName middleName lastName fullName phone gender dateOfBirth photo hasPassword';

const ME = gql`query PcwMe {
  meQuery { status message data {
    authorities roles { name }
    attributes { ${PROFILE_FIELDS} }
  } }
}`;

export function toProfile(raw: Partial<PcwProfile> | null | undefined): PcwProfile | null {
  if (!raw) return null;
  return {
    uid: raw.uid ?? '', email: raw.email ?? '', firstName: raw.firstName ?? '', middleName: raw.middleName ?? '',
    lastName: raw.lastName ?? '', fullName: raw.fullName ?? '', phone: raw.phone ?? '', gender: raw.gender ?? null,
    dateOfBirth: raw.dateOfBirth ?? null, photo: raw.photo ?? '', hasPassword: raw.hasPassword ?? true,
  };
}

@Injectable({providedIn: 'root'})
export class PcwAccessService {
  private readonly apollo = inject(Apollo);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  readonly authorities = signal<string[]>([]);
  readonly roles = signal<string[]>([]);
  readonly profile = signal<PcwProfile | null>(null);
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
        this.roles.set((me.data.roles || []).map(role => role.name));
        this.profile.set(toProfile(me.data.attributes));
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
    this.authorities.set([]);
    this.roles.set([]);
    this.profile.set(null);
  }
}
