import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild
} from '@angular/core';
import {UntypedFormGroup} from '@angular/forms';
import {Subject} from 'rxjs';
import {FieldConfig} from '../field.interface';
import {AttachmentService} from "../../../../services/attachment.service";
import {getFileExtension, mediaUrl} from "../../../helpers/functions.helper";

export interface UploadedMedia {
  fileName: string
  fileSize?: any;
  fileType?: string
  isImage: boolean
  isPdf: boolean
  filePath: string
  ogFilePath?: string
  fileProgessSize: any
  base64?: string
  fileProgress: number,
  ngUnsubscribe?: any
}

@Component({
  selector: 'app-attachment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attachment.component.html',
  styleUrl: './attachment.component.scss',
  standalone: false
})
export class AttachmentComponent implements OnInit {
  @Output() fieldValue = new EventEmitter();
  @Output() viewAttachedAttachment = new EventEmitter();
  @Input() field?: FieldConfig;

  group: UntypedFormGroup = new UntypedFormGroup({});
  uploadedMedia: Array<UploadedMedia> = [];
  accept?: string;
  isUploading = false;

  @ViewChild('inputFile') inputFile!: ElementRef<HTMLInputElement>;
  @ViewChild('dropZone') dropZone!: ElementRef<HTMLDivElement>;

  fileSizeUnit = 1024;

  constructor(
    private attachmentService: AttachmentService,
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit() {
    this.accept = this.field?.acceptType ? this.field.acceptType.join() : '';
    let value = this.group?.controls[this.field?.key as string]?.value;
    try {
      value = JSON.parse(value);
    } catch (e) {
    }
    if (!value) return;
    if (value) {
      if (Array.isArray(value)) {
        this.uploadedMedia = [...value]?.map((z: UploadedMedia) => {
          return {
            ...z,
            isImage: /\.(jpg|jpeg|png)$/i.test(z?.filePath),
            isPdf: /\.pdf$/i.test(z?.filePath),
            ogFilePath: z?.filePath,
            filePath: mediaUrl(z?.filePath),
          }
        })
      } else if (typeof value === 'string') {
        this.uploadedMedia.push({
          fileName: value?.substring(value?.lastIndexOf("/") + 1),
          fileProgessSize: 100,
          fileProgress: 100,
          fileSize: 100,
          ogFilePath: value,
          filePath: mediaUrl(value),
          isImage: /\.(jpg|jpeg|png)$/i.test(value),
          isPdf: /\.pdf$/i.test(value),
        });
      } else {
        this.uploadedMedia.push({
          ...value,
          fileProgessSize: 100,
          fileProgress: 100,
          fileSize: 100,
          ogFilePath: value?.filePath,
          filePath: mediaUrl(value?.filePath),
        });
      }
      this.setFormValue();
    }
  }

  onFileSelected(event: any) {
    const files: File[] = event?.target?.files || [];
    this.processFiles(files);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer?.files;
    if (files && files.length) {
      this.processFiles(Array.from(files));
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dropZone.nativeElement.classList.add('dragover');
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dropZone.nativeElement.classList.remove('dragover');
  }

  processFiles(files: File[]) {

    for (const file of files) {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = (event: any) => {
        const filePath = event.target.result;
        if (this.field.multiple) {
          this.uploadedMedia.push({
            fileName: file.name,
            fileSize: this.getFileSize(file.size) + ' ' + this.getFileSizeUnit(file.size),
            fileType: file.type,
            isImage: file.type.startsWith('image/'),
            isPdf: file.type === 'application/pdf',
            filePath,
            fileProgessSize: 0,
            base64: filePath,
            fileProgress: 0,
            ngUnsubscribe: new Subject<any>(),
          });
        } else {
          this.uploadedMedia = [{
            fileName: file.name,
            fileSize: this.getFileSize(file.size) + ' ' + this.getFileSizeUnit(file.size),
            fileType: file.type,
            isImage: file.type.startsWith('image/'),
            isPdf: file.type === 'application/pdf',
            filePath,
            fileProgessSize: 0,
            base64: filePath,
            fileProgress: 0,
            ngUnsubscribe: new Subject<any>(),
          }];
        }
        this.startProgress(file, this.uploadedMedia.length - 1);
      };
    }
  }

  async startProgress(file: File, index: number) {
    const filteredFile = this.uploadedMedia[index];
    if (!filteredFile) return;

    let fileSize = this.getFileSize(file.size);
    let fileSizeInWords = this.getFileSizeUnit(file.size);

    for (let f = 0; f < fileSize; f += fileSize * 0.02) {
      filteredFile.fileProgessSize = f.toFixed(2) + ' ' + fileSizeInWords;
      filteredFile.fileProgress = Math.min(100, Math.round((f / fileSize) * 100));
      await this.fakeWaiter(20);
      this.cdr.detectChanges();
    }

    if (this.field?.uploadAttachment) {
      this.isUploading = true;
      // const res = await this.attachmentService.saveAttachment(
      //   filteredFile
      // );
      // if (res?.filePath) {
      //   this.uploadedMedia[index].filePath = res.filePath;
      //   this.uploadedMedia[index].ogFilePath = res.filePath;
      //   this.isUploading = false;
      //   this.setFormValue();
      // }
    } else {
      this.setFormValue();
    }
  }

  fakeWaiter(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  removeFile(idx: number) {
    this.uploadedMedia.splice(idx, 1);
    this.inputFile.nativeElement.value = '';
    this.setFormValue();
  }

  setFormValue() {
    const files = this.field?.multiple ? this.uploadedMedia : this.uploadedMedia[0];
    this.group?.controls[this.field?.key as string]?.setValue(files);
    this.fieldValue.emit({
      value: files,
      field: this.field,
      object: files
    });
  }

  formatFile(event: UploadedMedia) {
    const extensionList = [
      "data:image/jpeg;base64,",
      "data:image/jpg;base64,",
      "data:application/pdf;base64,",
      "data:image/svg+xml;base64,",
      "data:image/png;base64,",
      "data:text/csv;base64,",
      "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,",
      "data:video/mp4;base64,",
      "data:video/webm;base64,"
    ];
    let formatted = event.base64;
    extensionList.forEach(prefix => {
      if (formatted?.includes(prefix)) {
        formatted = formatted.replace(prefix, "");
      }
    });
    return formatted;
  }

  getFileSize(fileSize: number): number {
    if (fileSize < this.fileSizeUnit) return fileSize;
    if (fileSize < this.fileSizeUnit ** 2) return parseFloat((fileSize / this.fileSizeUnit).toFixed(2));
    if (fileSize < this.fileSizeUnit ** 3) return parseFloat((fileSize / this.fileSizeUnit ** 2).toFixed(2));
    return fileSize;
  }

  getFileSizeUnit(fileSize: number) {
    if (fileSize < this.fileSizeUnit) return 'bytes';
    if (fileSize < this.fileSizeUnit ** 2) return 'KB';
    if (fileSize < this.fileSizeUnit ** 3) return 'MB';
    return 'GB';
  }

  includeCheck(param: string, extension: string) {
    return param?.includes(extension)
  }

  startsWithCheck(param: string, extension: string) {
    return param?.startsWith(extension)
  }

  endsWithCheck(param: string, extension: string) {
    return param?.endsWith(extension)
  }

  async openFile(event: UploadedMedia) {
    // Stored files are read through the session (the backend checks the file's policy);
    // a file picked in this form is opened from its local content.
    if (event?.filePath?.startsWith('http') || event?.ogFilePath) {
      const content = await this.attachmentService.read(event?.ogFilePath || event?.filePath);
      this.attachmentService.open(content);
      return;
    }
    const base64 = this.formatFile({...event});
    this.attachmentService.open({name: event?.fileName, mime: event?.fileType || 'application/octet-stream', base64});
  }

}
