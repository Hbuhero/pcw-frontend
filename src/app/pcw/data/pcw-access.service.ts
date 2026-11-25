import {Injectable, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {firstValueFrom} from 'rxjs';
import {StorageService} from '../../services/storage.service';

interface MeResult {
  meQuery?: {status: boolean; message?: string; data?: {
    authorities?: string[]; roles?: Array<{name: string}>;
    attributes?: {email?: string; fullName?: string; firstName?: string; lastName?: string};
  }};
}

const ME = gql`query PcwMe {
  meQuery { status message data {
    authorities roles { name }
    attributes { email fullName firstName lastName }
  } }
}`;

@Injectable({providedIn: 'root'})
export class PcwAccessService {
  private readonly apollo = inject(Apollo);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  readonly authorities = signal<string[]>([]);
  readonly roles = signal<string[]>([]);
  readonly displayName = signal('Staff account');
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
        const user = me.data.attributes;
        this.displayName.set(user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Staff account');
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
    this.displayName.set('Staff account');
  }
}
