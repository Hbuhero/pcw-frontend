import {HttpEvent, HttpHandler, HttpInterceptor, HttpRequest} from '@angular/common/http';
import {Observable} from 'rxjs';
import {Injectable} from "@angular/core";
import {StorageService} from "../services/storage.service";


@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(
    private storageService: StorageService
  ) {
  }

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const currentClient = this.storageService.get('currentClient');
    const currentLanguage = localStorage.getItem('lang') || 'en';
    const modifiedHeaders = (currentClient && request?.headers?.has('Authorization') === false) ?
      {Authorization: `Bearer ${currentClient}`} : {};

    request = request.clone({
      setHeaders: {
        ...modifiedHeaders,
        'Accept-Language': currentLanguage,
      }
    });
    return next.handle(request);
  }
}
