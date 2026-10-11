import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MediasUploadService } from '../../../services/medias-upload.service';
import { environment } from '../../../../environments/environment';
import { AttachmentService } from '../../../services/attachment.service';
import { IconComponent } from '../../ui/core/icon.component';

@Component({
  selector: 'app-profile-photo-upload',
  standalone: true,
  imports: [IconComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: ProfilePhotoUploadComponent,
      multi: true,
    },
  ],
  templateUrl: './profile-photo-upload.component.html',
  styleUrl: './profile-photo-upload.component.scss',
})
export class ProfilePhotoUploadComponent implements ControlValueAccessor {
  baseUrl: string = environment.MEDIA_URL;

  @Input() accept = 'image/png,image/jpeg';

  @Input() maxSizeMb = 5;

  @Output() imageUploaded = new EventEmitter<string>();

  /**
   * UUID tracked by the form.
   */
  value: string | null = null;

  /**
   * Actual URL used to display the image.
   */
  imageUrl: string | null = null;

  uploading = false;
  disabled = false;

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(
    private uploadService: MediasUploadService,
    private attachmentService: AttachmentService,
  ) {}

  writeValue(uuid: string | null): void {
    this.value = uuid;

    this.imageUrl = uuid ? this.getImageUrl(uuid) : null;
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  private uploadFile(file: File): void {
    try {
      this.uploading = true;

      // this.uploadService.uploadSingle(file).subscribe({
      //   next: (response: any) => {
      //     const uuid = response?.data?.uuid;

      //     if (!uuid) {
      //       console.error('Upload response did not contain a UUID');
      //       return;
      //     }

      //     this.value = uuid;
      //     this.imageUrl = this.getImageUrl(uuid);

      //     // Update the form control
      //     this.onChange(uuid);

      //     // Optional event
      //     this.imageUploaded.emit(uuid);

      //     this.uploading = false;
      //   },

      //   error: (err) => {
      //     console.error('Image upload failed', err);

      //     this.uploading = false;
      //   },
      // });
      this.attachmentService.saveAttachment(file).then((data) => {
            const uuid = data?.uuid;
            if (!uuid) {
              console.error('Upload response did not contain a UUID');
              return;
            }
            this.value = uuid;
            this.imageUrl = this.getImageUrl(uuid);
            // Update the form control
            this.onChange(uuid);
            // Optional event
            this.imageUploaded.emit(uuid);
            this.uploading = false;
      });
    } catch (error) {
      console.error('Image upload failed', error);

      this.uploading = false;
    }
  }

  onFileSelected(event: Event): void {
    if (this.disabled || this.uploading) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.onTouched();

    if (!this.validateFile(file)) {
      input.value = '';
      return;
    }

    this.uploadFile(file);

    input.value = '';
  }

  private getImageUrl(uuid: string): string {
    return `${this.baseUrl}/${uuid}/download_file`;
  }

  private validateFile(file: File): boolean {
    const maxSize = this.maxSizeMb * 1024 * 1024;

    if (file.size > maxSize) {
      console.error(`Image must be smaller than ${this.maxSizeMb}MB`);

      return false;
    }

    return true;
  }
}
