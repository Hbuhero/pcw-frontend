import {LoggingService} from './logging.service';
import {inject, Injectable} from '@angular/core';
import {Attachment} from "../store/entities/shared/attachment.model";
import * as fromGql from "../store/entities/shared/attachment.graphql";
import {UPLOAD_ATTACHMENT} from "../store/entities/shared/attachment.graphql";
import {NotificationService} from "./notification.service";
import {GraphqlService} from "./graphql.service";
import {BaseResponse} from "../common/interfaces/global-interfaces";
import {ViewPdfInPopupComponent} from "../shared/components/view-pdf-in-popup/view-pdf-in-popup.component";
import {MatDialog} from "@angular/material/dialog";
import {Store} from "@ngrx/store";
import {AppState} from "../store";
import {setLoadingState} from "../store/entities/shared/loading-state/loading-state.actions";

import {HttpClient, HttpHeaders} from "@angular/common/http";
import {Validators} from '@angular/forms';
import {firstValueFrom} from "rxjs";
import {environment} from "../../environments/environment";
import {map} from "rxjs/operators";

@Injectable({
  providedIn: 'root'
})
export class AttachmentService {
  private readonly http = inject(HttpClient);
  private readonly notificationService: NotificationService = inject(NotificationService)
  private readonly apollo: GraphqlService = inject(GraphqlService)
  private readonly dialog: MatDialog = inject(MatDialog)
  private readonly store: Store<AppState> = inject(Store<AppState>)
  requiredDocsArray: any;


  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async saveAttachment(file: File, showResponse: boolean = true): Promise<Attachment> {
    this.store.dispatch(setLoadingState({loadingState: {id: 'attachmentUpload', isLoading: true}}))

    const headers = new HttpHeaders({
      Accept: 'application/json',
    });

    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadedData = await firstValueFrom(
        this.http.post<any>(environment.AUTH_SERVER_URL + '/api/uploads/upload_single_file?storage_backend=cloudflare ', formData, {headers})
          .pipe(map((attachmentResponse) => {
            if (showResponse && attachmentResponse?.response?.success) {
              this.notificationService.successMessage(attachmentResponse?.response?.message)
            }
            return attachmentResponse?.data;
          }))
      );
      return uploadedData;
    } catch (e) {
      LoggingService.error(e);
      this.notificationService.errorSnackbar('Internal Server Error');
      return null;
    } finally {
      this.store.dispatch(setLoadingState({loadingState: {id: 'attachmentUpload', isLoading: false}}))
    }
  }

  async readAttachment(filePath: string): Promise<Attachment> {
    try {
      this.store.dispatch(setLoadingState({loadingState: {id: 'attachmentRead', isLoading: true}}))
      const response = await this.apollo.query({
        query: fromGql.READ_ATTACHMENT_BY_PATH,
        variables: {filePath}
      });
      const result: BaseResponse<Attachment> = Object.values(Object.values(response)[0])[0];
      this.store.dispatch(setLoadingState({loadingState: {id: 'attachmentRead', isLoading: false}}))
      if (result?.response?.status) {
        return result.data;
      } else {
        throw Error(result.response.message)
      }
    } catch (e) {
      this.notificationService.errorMessage(e?.message);
    }
    return null;
  }

  viewPdfInModal(base64: string,
                 title = 'PDF Attachment', width = '80%',
                 fileType: string = 'PDF') {
    const dialogRef = this.dialog.open(ViewPdfInPopupComponent,
      {
        width,
        data: {base64, title, fileType}
      });
    return dialogRef.afterClosed();
  }

}
