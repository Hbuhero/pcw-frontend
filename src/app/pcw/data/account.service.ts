import {HttpClient} from '@angular/common/http';
import {Injectable, effect, inject, signal} from '@angular/core';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../environments/environment';
import {PROFILE_FIELDS, PcwAccessService, PcwProfile, toProfile} from './pcw-access.service';

interface Envelope<T> { status?: boolean; code?: number; message?: string; data?: T | null }

export interface ProfileChanges {
  firstName?: string; middleName?: string; lastName?: string; phone?: string;
  gender?: 'MALE' | 'FEMALE' | null; dateOfBirth?: string | null; photo?: string;
}

const CHANGE_PASSWORD = gql`mutation PcwChangeMyPassword($input: ChangePasswordInput!) {
  changeMyPassword(input: $input) { status code message }
}`;

const UPDATE_PROFILE = gql`mutation PcwUpdateMyProfile($input: UpdateProfileInput!) {
  updateMyProfile(input: $input) { status code message data { ${PROFILE_FIELDS} } }
}`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const PHOTO_MAX_MB = 5;

/** An account action the server refused, carrying its message for the person. */
export class AccountError extends Error {}

/**
 * Self-service account actions: password, profile, photo. The photo is a protected file, so it is
 * fetched with the session token and shown from a data URL (an <img src> would carry no token).
 */
@Injectable({providedIn: 'root'})
export class AccountService {
  private readonly apollo = inject(Apollo);
  private readonly http = inject(HttpClient);
  private readonly access = inject(PcwAccessService);
  private readonly files = `${environment.SERVER_URL}/files`;
  private readonly cache = new Map<string, string>();

  /** The signed-in person's photo, ready for <img src>; null while loading or when there is none. */
  readonly photoUrl = signal<string | null>(null);

  constructor() {
    effect(() => { void this.showPhoto(this.access.profile()?.photo ?? ''); });
  }

  async changePassword(oldPassword: string, newPassword: string, confirmPassword: string): Promise<string> {
    const result = await this.mutate<Envelope<unknown>>(CHANGE_PASSWORD, {input: {oldPassword, newPassword, confirmPassword}}, 'changeMyPassword');
    return result.message || 'Your password has been changed.';
  }

  async updateProfile(changes: ProfileChanges): Promise<PcwProfile> {
    const result = await this.mutate<Envelope<Partial<PcwProfile>>>(UPDATE_PROFILE, {input: changes}, 'updateMyProfile');
    const profile = toProfile(result.data);
    if (profile) this.access.profile.set(profile);
    return profile!;
  }

  /** Upload a new photo and make it the profile photo. */
  async replacePhoto(file: File): Promise<void> {
    if (!PHOTO_TYPES.includes(file.type)) throw new AccountError('Choose a PNG, JPEG or WebP image.');
    if (file.size > PHOTO_MAX_MB * 1024 * 1024) throw new AccountError(`Choose an image under ${PHOTO_MAX_MB} MB.`);
    const form = new FormData();
    form.append('file', file);
    form.append('file_type', 'Image');
    form.append('purpose', 'profile-photo');
    const uploaded = await firstValueFrom(this.http.post<{success?: boolean; message?: string; uid?: string}>(`${this.files}/upload/`, form))
      .catch(error => { throw new AccountError(error?.error?.message || 'The photo could not be uploaded.'); });
    if (!uploaded?.uid) throw new AccountError(uploaded?.message || 'The photo could not be uploaded.');
    this.cache.set(uploaded.uid, URL.createObjectURL(file));
    await this.updateProfile({photo: uploaded.uid});
  }

  private async showPhoto(reference: string): Promise<void> {
    if (!reference) { this.photoUrl.set(null); return; }
    const cached = this.cache.get(reference);
    if (cached) { this.photoUrl.set(cached); return; }
    this.photoUrl.set(null);
    try {
      // Stored as a file id (preferred) or, by older clients, a media path.
      const body = UUID.test(reference) ? {uid: reference} : {file_path: reference};
      const file = await firstValueFrom(this.http.post<{mime?: string; base64_string?: string}>(`${this.files}/download/`, body));
      if (!file?.base64_string) return;
      const url = `data:${file.mime || 'image/jpeg'};base64,${file.base64_string}`;
      this.cache.set(reference, url);
      if (this.access.profile()?.photo === reference) this.photoUrl.set(url);
    } catch { /* No photo is a valid state: the initials show instead. */ }
  }

  private async mutate<T extends Envelope<unknown>>(mutation: ReturnType<typeof gql>, variables: object, field: string): Promise<T> {
    const response = await firstValueFrom(this.apollo.mutate<Record<string, T>>({mutation, variables, errorPolicy: 'all'}))
      .catch(() => { throw new AccountError('The server could not be reached. Try again.'); });
    if (response.errors?.length) throw new AccountError(response.errors[0].message);
    const result = response.data?.[field];
    if (!result?.status) throw new AccountError(result?.message || 'That change could not be saved.');
    return result;
  }
}
