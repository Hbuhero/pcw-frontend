import {Injectable} from '@angular/core';
import {HttpClient, HttpHeaders} from "@angular/common/http";
import {from, Observable, switchMap} from "rxjs";
import {environment} from "../../environments/environment";
import {LoggingService} from "./logging.service";
import {StorageService} from "./storage.service";

@Injectable({
  providedIn: 'root'
})
export class MediasUploadService {
  private readonly SINGLE_UPLOAD_URL = `${environment.MEDIA_URL}/upload_single_file`;
  private readonly MULTIPLE_UPLOAD_URL = `${environment.MEDIA_URL}/upload_files`;
  private readonly MAX_DIMENSION = 1920;
  private readonly WEBP_QUALITY = 0.8;

  constructor(private http: HttpClient, private storageService: StorageService) {
  }

  uploadSingle(file: File, useClaudFlare?: boolean, useClaudFlareStream?: boolean): Observable<string> {
    return from(this.compressImage(file)).pipe(
      switchMap(compressed => {
        const formData = new FormData();
        formData.append('file', compressed);

        const headers = this.getAuthHeaders();
        const flare = useClaudFlareStream ? '?stream=true' : useClaudFlare ? '?storage_backend=cloudflare' : '';
        return this.http.post<string>(this.SINGLE_UPLOAD_URL + flare, formData, {
          headers,
        });
      })
    );
  }

  uploadMultiple(files: File[], useClaudFlare?: boolean, useClaudFlareStream?: boolean): Observable<string[]> {
    return from(Promise.all(files.map(file => this.compressImage(file)))).pipe(
      switchMap(compressedFiles => {
        const formData = new FormData();

        compressedFiles.forEach(file => {
          formData.append('files', file);
        });

        const headers = this.getAuthHeaders();
        const flare = useClaudFlareStream ? '?stream=true' : useClaudFlare ? '?storage_backend=cloudflare' : '';
        return this.http.post<string[]>(this.MULTIPLE_UPLOAD_URL + flare, formData, {
          headers
        });
      })
    );
  }

  // Downscales to MAX_DIMENSION and re-encodes as WebP before upload; falls back to the

  private getAuthToken(): string | null {
    return this.storageService.get('currentClient');

  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.getAuthToken();
    return new HttpHeaders({
      Authorization: token ? `Bearer ${token}` : ''
    });
  }

  // original file for non-images or if compression doesn't actually shrink it.
  private async compressImage(file: File): Promise<File> {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      return file;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, this.MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
      const width = Math.round(bitmap.width * scale);
      const height = Math.round(bitmap.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return file;
      }
      ctx.drawImage(bitmap, 0, 0, width, height);

      const blob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, 'image/webp', this.WEBP_QUALITY)
      );
      if (!blob || blob.size >= file.size) {
        return file;
      }

      const newName = file.name.replace(/\.[^.]+$/, '') + '.webp';
      return new File([blob], newName, {type: 'image/webp'});
    } catch (e) {
      LoggingService.warn('Image compression failed, uploading original file', e);
      return file;
    }
  }
}


